import bpy, sys, math, mathutils
argv = sys.argv[sys.argv.index('--')+1:]
kind, view, out, W, H, S = argv[0], argv[1], argv[2], int(argv[3]), int(argv[4]), int(argv[5])
MODE = argv[6] if len(argv) > 6 else 'plate'
WITH_PLANTS = MODE == 'plants'
if WITH_PLANTS: MODE = 'plate'
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
def tb(x,y,z): return (x, -z, y)   # three.js -> blender
SHELF_D = 0.24
GOBO_FOV = 14
LEN = 1.32
# ---------- wall: lime plaster ----------
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, SHELF_D, 0.6), rotation=(math.radians(90),0,0))
wall = bpy.context.object; wall.scale = (8, 5, 1)
m = bpy.data.materials.new('plaster'); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links
bsdf = N['Principled BSDF']
tc = N.new('ShaderNodeTexCoord')
n1 = N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 3.0; n1.inputs['Detail'].default_value = 6; n1.inputs['Roughness'].default_value = 0.6
n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 60; n2.inputs['Detail'].default_value = 10; n2.inputs['Roughness'].default_value = 0.7
vor = N.new('ShaderNodeTexVoronoi'); vor.inputs['Scale'].default_value = 9; vor.feature = 'SMOOTH_F1' if hasattr(vor,'feature') else 'F1'
for n in (n1, n2, vor): L.new(tc.outputs['Object'], n.inputs['Vector'])
ramp = N.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color = (0.80,0.78,0.745,1); ramp.color_ramp.elements[1].color = (0.90,0.885,0.86,1)
L.new(n1.outputs['Fac'], ramp.inputs['Fac']); L.new(ramp.outputs['Color'], bsdf.inputs['Base Color'])
mix = N.new('ShaderNodeMath'); mix.operation = 'ADD'
mul = N.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = 0.6
L.new(vor.outputs['Distance'], mul.inputs[0]); L.new(n2.outputs['Fac'], mix.inputs[0]); L.new(mul.outputs[0], mix.inputs[1])
bump = N.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.22; bump.inputs['Distance'].default_value = 0.002
L.new(mix.outputs[0], bump.inputs['Height']); L.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
bsdf.inputs['Roughness'].default_value = 0.92
wall.data.materials.append(m)
# ---------- shelf ----------
METAL = kind in ('metal', 'black')
T = 0.028 if METAL else 0.036
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, SHELF_D/2, -T/2))
shelf = bpy.context.object; shelf.scale = (LEN, SHELF_D, T)
bpy.ops.object.transform_apply(scale=True)
bv = shelf.modifiers.new('bevel','BEVEL'); bv.width = 0.0025 if METAL else 0.003; bv.segments = 3
def worn_steel(name, seed=0.0):
    """Dark grey industrial steel: old paint, edges rubbed to bare metal, scratches, grime, rust freckles."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links
    b = N['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord')
    def noise(scale, detail=8, rough=0.6, stretch=(1,1,1), rot=0.0, w=None):
        mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch
        mp.inputs['Rotation'].default_value = (0, 0, math.radians(rot)); mp.inputs['Location'].default_value = (seed*3.1, seed*1.7, seed*2.3)
        L.new(tc.outputs['Object'], mp.inputs['Vector'])
        nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = detail; nz.inputs['Roughness'].default_value = rough
        L.new(mp.outputs['Vector'], nz.inputs['Vector']); return nz.outputs['Fac']
    def rng(src, a, b_, lo=0.0, hi=1.0):
        mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = a; mr.inputs['From Max'].default_value = b_
        mr.inputs['To Min'].default_value = lo; mr.inputs['To Max'].default_value = hi; mr.clamp = True
        L.new(src, mr.inputs['Value']); return mr.outputs['Result']
    def math_(op, x, y):
        n = N.new('ShaderNodeMath'); n.operation = op; n.use_clamp = True
        for i, v in enumerate((x, y)):
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: L.new(v, n.inputs[i])
        return n.outputs[0]
    # edges: AO "inside" is low on sharp convex edges
    ao = N.new('ShaderNodeAmbientOcclusion'); ao.inside = True; ao.samples = 8; ao.inputs['Distance'].default_value = 0.006
    edge = rng(ao.outputs['AO'], 0.5, 0.8, 1.0, 0.0)
    edge = math_('MULTIPLY', edge, rng(noise(40, 10, 0.7), 0.38, 0.62))
    # scratches: very stretched noise, two directions, thresholded to thin lines
    sc1 = math_('MULTIPLY', rng(noise(3, 12, 0.7, (1, 260, 1), 4), 0.475, 0.5), rng(noise(3, 12, 0.7, (1, 260, 1), 4), 0.525, 0.5))
    sc2 = math_('MULTIPLY', rng(noise(2.2, 12, 0.7, (1, 340, 1), -31), 0.48, 0.5), rng(noise(2.2, 12, 0.7, (1, 340, 1), -31), 0.52, 0.5))
    patchy = rng(noise(6, 4, 0.5), 0.45, 0.7)                       # scratches cluster in places
    scratch = math_('MULTIPLY', math_('MAXIMUM', sc1, sc2), patchy)
    bare = math_('MAXIMUM', edge, math_('MULTIPLY', scratch, 0.85))
    # rust freckles + grime
    sep = N.new('ShaderNodeSeparateXYZ'); geo = N.new('ShaderNodeNewGeometry'); L.new(geo.outputs['Normal'], sep.inputs[0])
    top = rng(sep.outputs['Z'], 0.5, 0.9)                          # rust and wear pool on the top surface
    stain = rng(noise(3.2, 10, 0.72), 0.5, 0.66) if kind == 'metal' else rng(noise(3.2, 10, 0.72), 0.58, 0.7)
    rust = math_('MAXIMUM', rng(noise(28, 6, 0.65), 0.64, 0.72), math_('MULTIPLY', stain, math_('ADD', math_('MULTIPLY', top, 0.75), 0.25)))
    rust = math_('MULTIPLY', rust, rng(noise(60, 8, 0.7), 0.25, 0.55, 0.55, 1.0))
    rust = math_('MAXIMUM', rust, math_('MULTIPLY', edge, rng(noise(12, 6, 0.6), 0.6, 0.7)))
    grime = rng(noise(2.5, 6, 0.55), 0.35, 0.75)
    # colours
    if kind == 'black': paint_lo = (0.012, 0.012, 0.013, 1); paint_hi = (0.022, 0.022, 0.023, 1)
    else: paint_lo = (0.07, 0.085, 0.10, 1); paint_hi = (0.12, 0.135, 0.15, 1)   # worn blue-grey (Alex's reference)
    c = N.new('ShaderNodeMix'); c.data_type = 'RGBA'; c.inputs['A'].default_value = paint_lo; c.inputs['B'].default_value = paint_hi
    L.new(grime, c.inputs['Factor'])
    def over(prev, fac, col):
        x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; L.new(prev, x.inputs['A']); x.inputs['B'].default_value = col; L.new(fac, x.inputs['Factor']); return x.outputs['Result']
    rc = N.new('ShaderNodeMix'); rc.data_type = 'RGBA'; rc.inputs['A'].default_value = (0.09, 0.035, 0.014, 1); rc.inputs['B'].default_value = (0.22, 0.09, 0.03, 1)
    L.new(noise(14, 8, 0.6), rc.inputs['Factor'])
    x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; L.new(c.outputs['Result'], x.inputs['A']); L.new(rc.outputs['Result'], x.inputs['B']); L.new(rust, x.inputs['Factor'])
    col = x.outputs['Result']
    col = over(col, bare, (0.42, 0.41, 0.40, 1))
    L.new(col, b.inputs['Base Color'])
    L.new(math_('MULTIPLY', bare, 1.0), b.inputs['Metallic'])
    # roughness: satin paint 0.5-0.7, rust 0.9, bare 0.32
    r = rng(noise(9, 8, 0.6), 0.3, 0.7, 0.68, 0.86)
    rr = N.new('ShaderNodeMix'); rr.data_type = 'FLOAT'; L.new(r, rr.inputs['A']); rr.inputs['B'].default_value = 0.92; L.new(rust, rr.inputs['Factor'])
    rb = N.new('ShaderNodeMix'); rb.data_type = 'FLOAT'; L.new(rr.outputs['Result'], rb.inputs['A']); rb.inputs['B'].default_value = 0.38; L.new(bare, rb.inputs['Factor'])
    L.new(rb.outputs['Result'], b.inputs['Roughness'])
    if 'Specular IOR Level' in b.inputs: b.inputs['Specular IOR Level'].default_value = 0.3
    # bump: dings (big soft), pitting, scratch grooves
    h = math_('ADD', math_('MULTIPLY', rng(noise(1.6, 2, 0.4), 0.3, 0.7), 0.6), math_('MULTIPLY', noise(70, 6, 0.7), 0.15))
    h = math_('SUBTRACT', h, math_('MULTIPLY', scratch, 0.25))
    h = math_('ADD', h, math_('MULTIPLY', rust, 0.15))
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.35; bp.inputs['Distance'].default_value = 0.0015
    L.new(h, bp.inputs['Height']); L.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m
if METAL:
    # a couple of real dents in the top and front: subdivide and push in
    shelf.modifiers.remove(bv)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.subdivide(number_cuts=40); bpy.ops.object.mode_set(mode='OBJECT')
    for v in shelf.data.vertices:
        p = v.co
        for cx, cy, r, d in ((-0.21, 0.02, 0.05, 0.0035), (0.47, 0.01, 0.035, 0.0025), (0.12, 0.15, 0.06, 0.0015)):
            dist = math.hypot(p.x-cx, p.y-cy)
            if dist < r:
                f = 0.5*(1+math.cos(math.pi*dist/r))
                if p.y < 0.003: p.y += d*f        # front face pushed back
                if p.z > -0.001: p.z -= d*f*0.6   # top pressed down
        p.z -= 0.004 * (1 - (2*p.x/LEN)**2) * (0.5 if p.y > 0 else 1)   # slight sag
    bv = shelf.modifiers.new('bevel','BEVEL'); bv.width = 0.0025; bv.segments = 3; bv.limit_method = 'ANGLE'
    shelf.data.materials.append(worn_steel('steel', 0.0))
    bm = worn_steel('bracket', 4.2)
    for x in (-LEN*0.33, LEN*0.33):
        # heavy angle bracket: wall plate + arm under the shelf + diagonal gusset
        for loc, sc_ in [((x, SHELF_D-0.005, -T-0.085), (0.045, 0.01, 0.17)), ((x, SHELF_D*0.56, -T-0.005), (0.045, SHELF_D*0.86, 0.01))]:
            bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.scale = sc_; o.data.materials.append(bm)
            o.modifiers.new('bv','BEVEL').width = 0.0015
        a = mathutils.Vector((x, SHELF_D-0.008, -T-0.15)); bpt = mathutils.Vector((x, SHELF_D*0.35, -T-0.01))
        mid = (a+bpt)/2; d = bpt-a
        bpy.ops.mesh.primitive_cube_add(size=1, location=mid); o = bpy.context.object
        o.scale = (0.012, 0.012, d.length); o.rotation_euler = d.to_track_quat('Z','X').to_euler(); o.data.materials.append(bm)
        for z in (-T-0.035, -T-0.14):   # bolt heads on the wall plate
            bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.0075, depth=0.006, location=(x, SHELF_D-0.013, z), rotation=(math.radians(90),0,0))
            o = bpy.context.object; o.data.materials.append(bm)
else:
    m = bpy.data.materials.new('oak'); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links
    b = N['Principled BSDF']
    im = N.new('ShaderNodeTexImage'); im.image = bpy.data.images.load('/home/user/shelf/site/oak.jpg')
    tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (0.75, 3.0, 3.0)
    L.new(tc.outputs['Object'], mp.inputs['Vector']); L.new(mp.outputs['Vector'], im.inputs['Vector']); im.projection = 'BOX'; im.projection_blend = 0.2
    L.new(im.outputs['Color'], b.inputs['Base Color'])
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.08; bp.invert = True
    L.new(im.outputs['Color'], bp.inputs['Height']); L.new(bp.outputs['Normal'], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = 0.55
    if 'Coat Weight' in b.inputs: b.inputs['Coat Weight'].default_value = 0.15
    shelf.data.materials.append(m)
# ---------- late sun through a tree (after Alex's reference photos) ----------
import random
random.seed(11)
D3 = mathutils.Vector((-0.55, 0.52, 0.65)).normalized()          # three.js: towards the sun
D = mathutils.Vector(tb(*D3))
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 6.5; sun.angle = math.radians(1.1); sun.color = (1.0, 0.66, 0.36)
so = bpy.data.objects.new('sun', sun); sc.collection.objects.link(so)
so.rotation_euler = (-D).to_track_quat('-Z', 'Y').to_euler()
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.64, 0.86, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.32
Wc = mathutils.Vector(tb(0, 0.1, -SHELF_D))                       # middle of the wall in view
up = mathutils.Vector((0, 0, 1))
U = -D.cross(up).normalized(); V = -U.cross(D).normalized()
def P(t, u, v): return Wc + D * t + U * u + V * v
dark = bpy.data.materials.new('caster'); dark.use_nodes = True
db = dark.node_tree.nodes['Principled BSDF']; db.inputs['Base Color'].default_value = (0.04, 0.05, 0.03, 1); db.inputs['Roughness'].default_value = 0.8
casters = []
def add(o): o.data.materials.append(dark); casters.append(o); return o
# far canopy: soft blobs, leaving a lit opening around the shelf
for i in range(120):
    u = random.uniform(-2.0, 1.8); v = random.uniform(-0.8, 1.3)
    if ((u + 0.1) / 0.7) ** 2 + ((v - 0.05) / 0.3) ** 2 < 1: continue
    if v < -0.35 and u < 0.3 and random.random() < 0.7: continue
    r = random.uniform(0.07, 0.24)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r, location=P(random.uniform(5.5, 8.0), u, v))
    o = add(bpy.context.object); o.scale = (1, random.uniform(0.5, 1), random.uniform(0.6, 1.2))
# a few soft blobs inside the opening, so leaf shade falls across the pots and shelf (Alex: ground them)
r2 = random.Random(5)
for (u, v, r) in [(-0.18, 0.02, 0.2), (0.27, -0.14, 0.17), (0.1, 0.2, 0.13), (-0.05, -0.26, 0.13)]:
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r, location=P(r2.uniform(5.5, 7.0), u + r2.uniform(-0.04, 0.04), v + r2.uniform(-0.04, 0.04)))
    o = add(bpy.context.object); o.scale = (1, r2.uniform(0.5, 1), r2.uniform(0.6, 1.2))
# trunk: a leaning shadow on the right
cu = bpy.data.curves.new('trunk', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1; cu.bevel_resolution = 4
sp = cu.splines.new('BEZIER'); sp.bezier_points.add(2)
for i, (u, v, r) in enumerate([(1.15, -1.4, 0.34), (0.95, 0.0, 0.26), (1.45, 1.6, 0.2)]):
    bp = sp.bezier_points[i]; bp.co = P(3.6, u, v); bp.handle_left_type = bp.handle_right_type = 'AUTO'; bp.radius = r
add(bpy.data.objects.new('trunk', cu)); sc.collection.objects.link(casters[-1])
# near twigs: thin stems with small leaves, sharp shadows
bpy.ops.mesh.primitive_circle_add(vertices=16, radius=0.5, fill_type='NGON', location=(0, 0, -50))
proto = add(bpy.context.object)
def twig(u0, v0, ang, length, t, n_leaves):
    pts = []; x, y, a = u0, v0, ang
    for i in range(10):
        pts.append((x, y)); a += random.uniform(-0.08, 0.08); x += math.cos(a) * length / 9; y += math.sin(a) * length / 9
    cu = bpy.data.curves.new('tw', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 0.0016
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for i, (x, y) in enumerate(pts):
        p = P(t, x, y); sp.points[i].co = (p.x, p.y, p.z, 1)
    o = bpy.data.objects.new('tw', cu); sc.collection.objects.link(o); add(o)
    for k in range(n_leaves):
        f = random.uniform(0.2, 0.97); i = int(f * 9); x = pts[i][0] + (pts[i+1][0] - pts[i][0]) * (f * 9 - i); y = pts[i][1] + (pts[i+1][1] - pts[i][1]) * (f * 9 - i)
        side = random.choice((-1, 1)); la = ang + math.pi + side * random.uniform(0.4, 1.2)
        L_ = random.uniform(0.022, 0.04); Wd = L_ * random.uniform(0.45, 0.6)
        o = proto.copy(); sc.collection.objects.link(o); casters.append(o)
        o.location = P(t + random.uniform(-0.04, 0.04), x + math.cos(la) * L_ * 0.6, y + math.sin(la) * L_ * 0.6)
        q = D.to_track_quat('Z', 'Y')
        o.rotation_euler = (q @ mathutils.Quaternion((0, 0, 1), la) @ mathutils.Quaternion((1, 0, 0), random.uniform(-0.8, 0.8))).to_euler()
        o.scale = (L_, Wd, 1)
twig(-0.95, 0.42, -0.62, 1.05, 0.55, 46)
twig(-0.35, 0.55, -0.95, 0.75, 0.45, 30)
twig(0.25, 0.62, -1.05, 0.55, 0.7, 22)
for o in casters:
    o.visible_camera = False
    if o.type == 'MESH' and o is not proto: pass
proto.location = (0, 0, -50)
# ---------- the scanned plants, placed exactly as the page places them ----------
if WITH_PLANTS:
    sys.path.insert(0, '/home/user/plate'); import plantmat
    PL = [('/tmp/mat/spekboom-01-v2.glb', '01', 137), ('/tmp/mat/spekboom-02-v2.glb', '02', 135)]
    for i, (path, n, labelDeg) in enumerate(PL):
        before = set(bpy.data.objects); mats_before = set(bpy.data.materials)
        bpy.ops.import_scene.gltf(filepath=path)
        new = [o for o in bpy.data.objects if o not in before]
        for m in set(bpy.data.materials) - mats_before: m.name = m.name.split('.')[0]   # so plantmat finds them
        plantmat.setup(n, cycles=True)
        for m in set(bpy.data.materials) - mats_before: m.name = m.name + f'_p{n}'
        pts = [o.matrix_world @ v.co for o in new if o.type == 'MESH' for v in o.data.vertices]
        cx = (min(p.x for p in pts) + max(p.x for p in pts)) / 2; cy = (min(p.y for p in pts) + max(p.y for p in pts)) / 2; mz = min(p.z for p in pts)
        model = bpy.data.objects.new(f'model{n}', None); sc.collection.objects.link(model); model.location = (-cx, -cy, -mz)
        for o in new:
            if o.parent is None: o.parent = model
        spin = bpy.data.objects.new(f'spin{n}', None); sc.collection.objects.link(spin)
        yaw = math.radians(-labelDeg + (-14 if i % 2 else 14))
        hx = (i - 0.5) * 0.36
        spin.location = tb(hx, -0.004 * (1 - (2 * hx / LEN) ** 2), -SHELF_D / 2 + 0.01); spin.rotation_euler = (0, 0, yaw)
        model.parent = spin
# ---------- camera (matches the page) ----------
d = 1.604 if view == 'desk' else 2.46
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.sensor_fit = 'VERTICAL'; cam.data.angle_y = math.radians(28)
cam.location = tb(0, 0.12 + d*0.16, -0.12 + d)
look = mathutils.Vector(tb(0, 0.12, -0.12))
cam.rotation_euler = (look - cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.clip_start = 0.05
if MODE == 'gobo':
    T3 = mathutils.Vector((0, 0.15, -0.12)); pos3 = T3 + D3 * 6
    cam.location = tb(*pos3); cam.data.sensor_fit = 'VERTICAL'; cam.data.angle_y = math.radians(GOBO_FOV)
    cam.rotation_euler = (mathutils.Vector(tb(*T3)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cam.data.clip_start = 1
    for o in sc.objects:
        if o.type == 'MESH' and o not in casters: o.hide_render = True
    bpy.ops.mesh.primitive_plane_add(size=3, location=tb(*T3))
    rcv = bpy.context.object; rcv.rotation_euler = D.to_track_quat('Z', 'Y').to_euler()
    wm = bpy.data.materials.new('white'); wm.use_nodes = True; wm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (1, 1, 1, 1)
    wm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1; rcv.data.materials.append(wm)
    w.node_tree.nodes['Background'].inputs[1].default_value = 0
    sun.color = (1, 1, 1); sun.energy = 2.2
# ---------- render ----------
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = S
sc.cycles.use_denoising = True
try: sc.cycles.denoiser = 'OPENIMAGEDENOISE'
except Exception: pass
sc.render.resolution_x = W; sc.render.resolution_y = H; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX' if MODE == 'plate' else 'Standard'; sc.view_settings.look = 'None'; sc.view_settings.exposure = 0.55 if MODE == 'plate' else 0
sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 92
sc.render.filepath = out
import time; t=time.time()
bpy.ops.render.render(write_still=True)
print('RENDER_SECONDS', round(time.time()-t,1))

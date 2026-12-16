# The magazine on the Journals shelf, rendered like the sketchbook photos: top-down, soft window light,
# transparent background (the site adds the drop shadow). Cover = art/mag/cover.webp.
# Run with Blender's Python module (pip install bpy==5.3.1, Python 3.13):
#   python tools/render/magazine-mockup.py -- 160        (the number is Cycles samples)
# then trim the transparent border and save as art/mag/magazine-mockup.webp.
import bpy, bmesh, math, os, sys
from mathutils import Vector
REPO=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
S=float(sys.argv[-1]) if sys.argv[-1].replace('.','').isdigit() else 64
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
W,H,T=0.210,0.275,0.003   # magazine: 210 x 275 mm, ~2.2 mm thick
def mat(name):
    m=bpy.data.materials.new(name);m.use_nodes=True;return m,m.node_tree.nodes,m.node_tree.links
# ---- cover (top sheet, gently bowed toward the fore-edge, bottom-right corner lifting) ----
bm=bmesh.new()
nx,ny=84,110
verts=[[None]*(ny+1) for _ in range(nx+1)]
for i in range(nx+1):
    for j in range(ny+1):
        u,v=i/nx,j/ny
        x,y=u*W,v*H
        z=T+0.0009*u**2                                  # bow up toward the open edge
        c=max(0,(u-0.78)/0.22)*max(0,(0.2-v)/0.2)        # bottom-right corner curl
        z+=0.006*(c**2)
        z+=0.00025*math.sin(u*3.1)*math.sin(v*2.0)      # paper is never flat
        verts[i][j]=bm.verts.new((x,y,z))
uv_layer=bm.loops.layers.uv.new()
for i in range(nx):
    for j in range(ny):
        f=bm.faces.new((verts[i][j],verts[i+1][j],verts[i+1][j+1],verts[i][j+1]))
        for l,(a,b) in zip(f.loops,[(i,j),(i+1,j),(i+1,j+1),(i,j+1)]):
            l[uv_layer].uv=(a/nx,b/ny)
me=bpy.data.meshes.new('cover');bm.to_mesh(me);bm.free()
cover=bpy.data.objects.new('cover',me);sc.collection.objects.link(cover)
for p in me.polygons:p.use_smooth=True
sol=cover.modifiers.new('s','SOLIDIFY');sol.thickness=0.00028;sol.offset=-1
bev=cover.modifiers.new('b','BEVEL');bev.width=0.00012;bev.segments=2
m,n,l=mat('cover');b=n['Principled BSDF']
img=n.new('ShaderNodeTexImage');img.image=bpy.data.images.load(os.path.join(REPO,'art/mag/cover.webp'));img.extension='EXTEND'
l.new(img.outputs['Color'],b.inputs['Base Color'])
b.inputs['Roughness'].default_value=0.32
b.inputs['Coat Weight'].default_value=0.15;b.inputs['Coat Roughness'].default_value=0.18
tc=n.new('ShaderNodeTexCoord');nz=n.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=2400;nz.inputs['Detail'].default_value=6
l.new(tc.outputs['Object'],nz.inputs['Vector'])
bp=n.new('ShaderNodeBump');bp.inputs['Strength'].default_value=0.05;bp.inputs['Distance'].default_value=0.00005
l.new(nz.outputs['Fac'],bp.inputs['Height']);l.new(bp.outputs['Normal'],b.inputs['Normal'])
# a faint scuff/fingerprint layer in the coat roughness
nz2=n.new('ShaderNodeTexNoise');nz2.inputs['Scale'].default_value=60;nz2.inputs['Detail'].default_value=4
l.new(tc.outputs['Object'],nz2.inputs['Vector'])
mr=n.new('ShaderNodeMapRange');mr.inputs['To Min'].default_value=0.12;mr.inputs['To Max'].default_value=0.32
l.new(nz2.outputs['Fac'],mr.inputs['Value']);l.new(mr.outputs['Result'],b.inputs['Coat Roughness'])
cover.data.materials.append(m)
# ---- page block: stacked sheets seen at the edges ----
bpy.ops.mesh.primitive_cube_add(size=1)
pg=bpy.context.object;pg.name='pages';pg.scale=(W-0.0006,H-0.0004,T-0.0004);pg.location=((W-0.0006)/2+0.0006,H/2,(T-0.0004)/2+0.00012)
bpy.ops.object.transform_apply(scale=True)
bv=pg.modifiers.new('b','BEVEL');bv.width=0.0002;bv.segments=2
m,n,l=mat('pages');b=n['Principled BSDF']
tc=n.new('ShaderNodeTexCoord');wv=n.new('ShaderNodeTexWave');wv.wave_type='BANDS';wv.bands_direction='Z'
wv.inputs['Scale'].default_value=1.0;wv.inputs['Distortion'].default_value=2.0;wv.inputs['Detail'].default_value=3
mp=n.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(40,40,3400)
l.new(tc.outputs['Object'],mp.inputs['Vector']);l.new(mp.outputs['Vector'],wv.inputs['Vector'])
cr=n.new('ShaderNodeValToRGB');cr.color_ramp.elements[0].color=(0.80,0.79,0.76,1);cr.color_ramp.elements[1].color=(0.95,0.94,0.92,1)
l.new(wv.outputs['Fac'],cr.inputs['Fac']);l.new(cr.outputs['Color'],b.inputs['Base Color'])
b.inputs['Roughness'].default_value=0.85
pg.data.materials.append(m)
# ---- spine fold: the cover wrapping round the stapled spine ----
bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=T/2+0.00015,depth=H,location=(0.0005,H/2,T/2+0.0001),rotation=(math.pi/2,0,0))
sp=bpy.context.object;sp.name='spine'
for p in sp.data.polygons:p.use_smooth=True
m,n,l=mat('spine');b=n['Principled BSDF'];b.inputs['Base Color'].default_value=(0.02,0.03,0.02,1);b.inputs['Roughness'].default_value=0.35;b.inputs['Coat Weight'].default_value=0.25
sp.data.materials.append(m)
# ---- staples peeking at the spine ----
for yy in (H*0.27,H*0.73):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(-T/2+0.00045,yy,T/2+0.0001))
    st=bpy.context.object;st.scale=(0.00025,0.012,0.00045)
    m,n,l=mat('steel');b=n['Principled BSDF'];b.inputs['Base Color'].default_value=(0.75,0.75,0.77,1);b.inputs['Metallic'].default_value=1;b.inputs['Roughness'].default_value=0.3
    st.data.materials.append(m)
# ---- light: big soft window light from the top-left, a dim fill ----
bpy.ops.object.light_add(type='AREA',location=(-0.85,0.8,1.0))
k=bpy.context.object;k.data.size=1.2;k.data.energy=46;k.data.color=(1.0,0.96,0.9)
k.rotation_euler=(Vector((W/2,H/2,0))-k.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.light_add(type='AREA',location=(0.7,-0.3,0.9))
f=bpy.context.object;f.data.size=1.2;f.data.energy=8;f.data.color=(0.9,0.94,1.0)
f.rotation_euler=(Vector((W/2,H/2,0))-f.location).to_track_quat('-Z','Y').to_euler()
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs['Strength'].default_value=0.08
# ---- camera: straight down, long lens, like the sketchbook photos ----
bpy.ops.object.camera_add(location=(W/2+0.16,H/2-0.2,1.4))
cam=bpy.context.object;cam.rotation_euler=(math.atan(0.2/1.4),math.atan(0.16/1.4),0);cam.data.lens=140;cam.data.sensor_width=36;sc.camera=cam
sc.render.engine='CYCLES';sc.cycles.samples=int(S);sc.cycles.use_denoising=True;sc.cycles.device='CPU'
sc.render.film_transparent=True
sc.render.resolution_x=1000;sc.render.resolution_y=1300;sc.render.resolution_percentage=100
sc.view_settings.view_transform='Standard'
sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA'
sc.render.filepath=os.path.join(REPO,'art/mag/magazine-mockup-render.png')
bpy.ops.render.render(write_still=True)

"""
Make a model for the 3D pose studio (EDITOR-POSE.md) from a .blend file.

    python3 -I export_model.py <file.blend> <object name> <out.glb> <keep 0-1>

Keeps one mesh object, without its modifiers (a subdivided render mesh would be far too heavy),
optionally decimated to <keep> of its triangles; merges split seams, shades smooth, drops UVs and
vertex colours (the studio draws its own materials), centres it and scales it to 1 unit. Then:

    npx @gltf-transform/cli optimize out.glb cms/public/pose/<id>.glb --compress meshopt --simplify false

and add <id> to MODELS in cms/src/model/poses.ts. Runs with Blender's Python (pip install bpy).
What was used (17 Dec 2026):
    skull: aoost_skull_hero_final_sgvjdagc_refined.blend, Skull_Scuffed, 1, then --simplify-ratio 0.6
           --simplify-error 0.0004 (437k → 262k triangles, 1.1 MB)
    clover: aoost_clover_metal.blend, Clover_original, 0.12 (1.5M → 180k triangles, 0.7 MB); the
           remeshed "Clover" object has rings in its surface that its Blender material hides
"""
import sys

import bpy  # first: bmesh and mathutils come with it
import bmesh
import mathutils

src, keep, out, ratio = sys.argv[-4:]
ratio = float(ratio)

bpy.ops.wm.open_mainfile(filepath=src)
for o in list(bpy.data.objects):
    if o.name != keep:
        bpy.data.objects.remove(o, do_unlink=True)
o = bpy.data.objects[keep]
if o.name not in bpy.context.view_layer.objects:
    bpy.context.scene.collection.objects.link(o)
o.hide_render = False
o.hide_set(False)
o.hide_viewport = False
for m in list(o.modifiers):
    o.modifiers.remove(m)
bpy.context.view_layer.objects.active = o
o.select_set(True)

if ratio < 1:
    d = o.modifiers.new("decimate", "DECIMATE")
    d.ratio = ratio
    bpy.ops.object.modifier_apply(modifier="decimate")
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# Close split seams, smooth shading everywhere.
bm = bmesh.new()
bm.from_mesh(o.data)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=max(o.dimensions) * 4e-4)
bm.to_mesh(o.data)
bm.free()
for p in o.data.polygons:
    p.use_smooth = True
for a in ("sharp_edge", "sharp_face"):
    if a in o.data.attributes:
        o.data.attributes.remove(o.data.attributes[a])
while o.data.uv_layers:
    o.data.uv_layers.remove(o.data.uv_layers[0])
for a in list(o.data.color_attributes):
    o.data.color_attributes.remove(a)

# Centre on the bounds, longest side 1.
corners = [mathutils.Vector(c) for c in o.bound_box]
lo = mathutils.Vector([min(c[i] for c in corners) for i in range(3)])
hi = mathutils.Vector([max(c[i] for c in corners) for i in range(3)])
o.data.transform(mathutils.Matrix.Translation(-(lo + hi) / 2))
o.data.transform(mathutils.Matrix.Scale(1 / max(hi - lo), 4))
o.location = (0, 0, 0)

print("triangles", sum(len(p.vertices) - 2 for p in o.data.polygons))
bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True, export_materials="NONE", export_yup=True, export_apply=True, export_normals=True)

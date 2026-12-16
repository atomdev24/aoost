"""Real surfaces for the scanned plants: waxy leaves, satin pot, paper label, matte soil.
Used to build the page's GLBs and, with cycles=True, for the Blender plate (adds leaf subsurface)."""
import bpy
MAPS = '/home/user/plate/maps'
def _img(nt, path, noncolor=True):
    n = nt.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(path)
    if noncolor: n.image.colorspace_settings.name = 'Non-Color'
    return n
def _uv_src(nt):
    for n in nt.nodes:
        if n.type == 'TEX_IMAGE' and any(l.to_socket.name == 'Base Color' for l in n.outputs['Color'].links): return n
def _rough_from(nt, b, path):
    t = _img(nt, path); sep = nt.nodes.new('ShaderNodeSeparateColor')
    nt.links.new(t.outputs['Color'], sep.inputs['Color']); nt.links.new(sep.outputs['Green'], b.inputs['Roughness'])
def setup(n, cycles=False):
    for m in bpy.data.materials:
        if not m.use_nodes: continue
        nt = m.node_tree; b = nt.nodes.get('Principled BSDF')
        if b is None: continue
        if m.name.startswith('default_tex0') or 'plant' in m.name.lower():
            for x in list(nt.nodes):
                if x.type in ('NORMAL_MAP',) or (x.type == 'TEX_IMAGE' and x != _uv_src(nt)): nt.nodes.remove(x)
            _rough_from(nt, b, f'{MAPS}/p{n}_rough.png')
            nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = 0.6
            nt.links.new(_img(nt, f'{MAPS}/p{n}_normal.png').outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
            b.inputs['Coat Weight'].default_value = 0.18; b.inputs['Coat Roughness'].default_value = 0.35
            b.inputs['Specular IOR Level'].default_value = 0.5
            if cycles:   # spekboom leaves are fleshy: a little light goes through
                col = _uv_src(nt)
                b.inputs['Subsurface Weight'].default_value = 0.12
                b.inputs['Subsurface Radius'].default_value = (0.9, 1.0, 0.35)
                b.inputs['Subsurface Scale'].default_value = 0.004
        elif m.name == 'PotMat':
            _rough_from(nt, b, f'{MAPS}/pot{n}_rough.png'); b.inputs['Specular IOR Level'].default_value = 0.22
        elif m.name in ('FeetMat', 'HoleRim'):
            b.inputs['Roughness'].default_value = 0.55
        elif m.name == 'LabelFlapMat':
            b.inputs['Roughness'].default_value = 0.9
        elif m.name == 'SoilMat':
            b.inputs['Roughness'].default_value = 0.97; b.inputs['Specular IOR Level'].default_value = 0.3

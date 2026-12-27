"""Original Lakesville street kit. Run in a fresh Blender process; see README.md."""
import argparse
import math
import random
import sys
from functools import lru_cache
from math import cos, sin, pi, tau, radians
from pathlib import Path
from shutil import copyfile

import bpy
import bmesh
from mathutils import Vector, Euler

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from qa import audit, sha256

# Hex colors in sRGB; the Principled shader and GLB factors need linear RGB.
PALETTE = {
    'porcelain': ('FFFDF4', .74), 'sand': ('F1E2C1', .81), 'stone': ('B4ACA0', .84),
    'paving': ('F4F2EB', .84), 'grass': ('E8EBD6', .88),
    'jade': ('407E7B', .46, .08), 'lagoon': ('5C9290', .42, .10), 'pine': ('294C4D', .50),
    'scooter_paint': ('497774', .28, .25),
    'slate': ('DDDDE4', .63), 'seam': ('45484B', .68), 'iron': ('303336', .39, .62),
    'brass': ('BB995F', .36, .66), 'aluminium': ('C3C7C7', .28, .8),
    'glass': ('3B4B50', .13, .30), 'sky': ('83999A', .19, .34),
    'dome': ('C6BDAE', .46, .12), 'dome_rib': ('B0A798', .53, .14),
    'teak': ('E7D0B5', .62), 'honey': ('FFECDA', .56), 'cocoa': ('593D32', .78),
    'clay': ('FFF1E7', .85), 'terracotta': ('A96248', .8),
    'chili': ('B64A38', .38), 'mango': ('DBAA55', .49), 'mint': ('A9BDB0', .43),
    'rubber': ('212121', .86), 'saddle': ('E0DBD6', .73), 'light': ('FFEDC4', .21),
    'shrub': ('546346', .88), 'shrub_tip': ('6C7952', .88),
    'bark': ('704632', .93), 'branch': ('855634', .86), 'leaves': ('37835B', .89),
    'sprout': ('76AC43', .9), 'canopy': ('509939', .9), 'lime': ('A6C94D', .9),
}

# Texture stem, world metres per repeat, and tangent-space normal strength.
SURFACES = {
    'porcelain': ('plaster', 1, .28), 'sand': ('plaster', 1, .36),
    'paving': ('paving', 1.8, .54), 'grass': ('grass', 2.51, .68),
    'clay': ('brick', 1.7, .62), 'slate': ('roof', 1.5, .74),
    'teak': ('wood', 1.5, .47), 'honey': ('wood', 1.5, .42),
    'saddle': ('vinyl', .4, .31),
}


@lru_cache(None)
def surface_image(stem, channel, color_space):
    ext = 'png' if channel == 'mr' else 'jpg'
    img = bpy.data.images.load(str(HERE/'textures'/f'{stem}-{channel}.{ext}'), check_existing=True)
    img.colorspace_settings.name = color_space
    return img


def material(name):
    color, rough, *metal = PALETTE[name]
    def linear(v):
        return v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
    rgba = tuple(linear(b / 255) for b in bytes.fromhex(color)) + (1.,)
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = rgba
    inputs = mat.node_tree.nodes['Principled BSDF'].inputs
    inputs['Base Color'].default_value = rgba
    inputs['Roughness'].default_value = rough
    inputs['Metallic'].default_value = metal[0] if metal else 0
    if name in SURFACES:
        stem, _, strength = SURFACES[name]
        nodes, links = mat.node_tree.nodes, mat.node_tree.links
        uv = nodes.new('ShaderNodeUVMap')
        uv.uv_map = 'UVMap'

        def image_node(channel, color_space):
            node = nodes.new('ShaderNodeTexImage')
            node.image = surface_image(stem, channel, color_space)
            links.new(uv.outputs['UV'], node.inputs['Vector'])
            return node

        base = image_node('base', 'sRGB')
        tint = nodes.new('ShaderNodeMix')
        tint.data_type = 'RGBA'
        tint.blend_type = 'MULTIPLY'
        tint.inputs[0].default_value = 1
        tint.inputs[7].default_value = rgba
        links.new(base.outputs['Color'], tint.inputs[6])
        links.new(tint.outputs[2], inputs['Base Color'])

        normal = nodes.new('ShaderNodeNormalMap')
        normal.uv_map = 'UVMap'
        normal.inputs['Strength'].default_value = strength
        links.new(image_node('normal', 'Non-Color').outputs['Color'], normal.inputs['Color'])
        links.new(normal.outputs['Normal'], inputs['Normal'])

        channels = nodes.new('ShaderNodeSeparateColor')
        links.new(image_node('mr', 'Non-Color').outputs['Color'], channels.inputs['Color'])
        links.new(channels.outputs['Green'], inputs['Roughness'])
        links.new(channels.outputs['Blue'], inputs['Metallic'])
    if name == 'light':
        inputs['Emission Color'].default_value = rgba
        inputs['Emission Strength'].default_value = .55
    if name in {'glass', 'scooter_paint'}:
        inputs['Coat Weight'].default_value = .45
        inputs['Coat Roughness'].default_value = .09 if name == 'glass' else .19
    return mat


@lru_cache(None)
def cube_template(size, radius, segments):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector(tuple(a*b for a, b in zip(v.co, size)))
    if radius:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(radius, min(size)*.48),
                        segments=segments, affect='EDGES', profile=.5)
    bm.verts.index_update()
    result = [tuple(v.co) for v in bm.verts], [tuple(v.index for v in f.verts) for f in bm.faces]
    bm.free()
    return result


class Model:
    """Build in metres, Z up, fronts facing -Y; collapse parts into one multi-material mesh."""
    def __init__(self, name):
        self.name = name
        self.xyz, self.faces, self.surfaces = [], [], []
        self.slots = {}

    def add(self, color, coords, faces, center=(0, 0, 0), rot=(0, 0, 0), smooth=False):
        base = len(self.xyz)
        matrix = Euler(rot).to_matrix() if isinstance(rot, tuple) else rot
        origin = Vector(center)
        self.xyz.extend(origin + matrix @ Vector(v) for v in coords)
        slot = self.slots.setdefault(color, len(self.slots))
        for f in faces:
            self.faces.append(tuple(base+i for i in f))
            self.surfaces.append((slot, smooth and len(f) <= 4))

    def box(self, color, center, size, bevel=0, rot=(0, 0, 0), segments=1):
        self.add(color, *cube_template(size, bevel, segments), center, rot)

    def lathe(self, color, center, rings, n=24, smooth=True, rot=(0, 0, 0)):
        # Closed solid of revolution, list of (height, radius) bottom to top.
        points = [(r*cos(tau*i/n), r*sin(tau*i/n), z) for z, r in rings for i in range(n)]
        top = len(points)-n
        faces = [tuple(reversed(range(n))), tuple(range(top, top+n))]
        for k in range(0, top, n):
            for j in range(n):
                a, b = k+j, k+(j+1) % n
                faces.append((a, b, b+n, a+n))
        self.add(color, points, faces, center, rot, smooth)

    def rod(self, color, start, end, r, r2=None, n=12):
        direction = Vector(end)-Vector(start)
        self.lathe(color, start, [(0, r), (direction.length, r if r2 is None else r2)],
                   n, n >= 12, direction.to_track_quat('Z', 'Y').to_matrix())

    def beam(self, color, start, end, width, depth=None, bevel=0):
        a, b = Vector(start), Vector(end)
        self.box(color, (a+b)/2, (width, depth or width, (b-a).length), bevel,
                 (b-a).to_track_quat('Z', 'Y').to_matrix())

    def oval(self, color, center, radii, rot=(0, 0, 0), faceted=False):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=2 if faceted else 3, radius=1)
        bm.verts.index_update()
        self.add(color, [tuple(x*r for x, r in zip(v.co, radii)) for v in bm.verts],
                 [tuple(v.index for v in f.verts) for f in bm.faces], center, rot, not faceted)
        bm.free()

    def ring(self, color, center, radius, tube, rot=(0, 0, 0), n=32, m=8):
        pts, faces = [], []
        for i in range(n):
            for j in range(m):
                r = radius+tube*cos(tau*j/m)
                pts.append((r*cos(tau*i/n), r*sin(tau*i/n), tube*sin(tau*j/m)))
                a, b = i*m, ((i+1) % n)*m
                k = (j+1) % m
                faces.append((a+j, b+j, b+k, a+k))
        self.add(color, pts, faces, center, rot, True)

    def label(self, color, text, center, width, height, depth=.012):
        # Blender's built-in vector font; turn glyphs into real geometry before export.
        font = bpy.data.curves.new('type', 'FONT')
        font.body, font.align_x, font.align_y = text, 'CENTER', 'CENTER'
        font.resolution_u, font.extrude, font.space_character = 4, .01, 1.1
        obj = bpy.data.objects.new('type', font)
        bpy.context.scene.collection.objects.link(obj)
        evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        mesh = evaluated.to_mesh()
        bounds = list(zip(*(v.co for v in mesh.vertices)))
        mid = [(min(axis)+max(axis))*.5 for axis in bounds]
        scale = [d/(max(axis)-min(axis)) for axis, d in zip(bounds, (width, height, depth))]
        self.add(color, [tuple((v.co[i]-mid[i])*scale[i] for i in range(3)) for v in mesh.vertices],
                 [tuple(f.vertices) for f in mesh.polygons], center, (pi/2, 0, 0))
        evaluated.to_mesh_clear()
        bpy.data.objects.remove(obj, do_unlink=True)
        bpy.data.curves.remove(font)

    def finish(self, mats):
        mesh = bpy.data.meshes.new(self.name)
        if self.name == 'house':
            self.xyz = [(x*.96, y*.96, z*.92) for x,y,z in self.xyz]
        mesh.from_pydata(self.xyz, [], self.faces)
        for slot in self.slots:
            mesh.materials.append(mats[slot])
        for f, (index, smooth) in zip(mesh.polygons, self.surfaces):
            f.material_index, f.use_smooth = index, smooth
        # Triangulate before projecting to avoid collapsed UVs on curved/nonplanar quads.
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.triangulate(bm, faces=list(bm.faces))
        # Font tessellation can emit collinear fill triangles on straight strokes.
        for face in list(bm.faces):
            a, b, c = (v.co for v in face.verts)
            if (b-a).cross(c-a).length <= 1e-10:
                bm.faces.remove(face)
        bm.normal_update()
        uv = bm.loops.layers.uv.new('UVMap')
        slot_names = tuple(self.slots)
        for f in bm.faces:
            surface = slot_names[f.material_index]
            k = max(range(3), key=lambda i: abs(f.normal[i]))
            sign = 1 if f.normal[k] >= 0 else -1
            repeat = SURFACES[surface][1] if surface in SURFACES else 1
            # Roof courses run along the eaves on all four slopes, measured on the slope.
            roof_slope = surface == 'slate' and .25 < f.normal.z < .985
            if roof_slope:
                tangent = Vector((-f.normal.y, f.normal.x, 0)).normalized()
                up = f.normal.cross(tangent)
            for loop in f.loops:
                p = loop.vert.co
                if roof_slope:
                    u, v = p.dot(tangent), p.dot(up)
                elif surface in SURFACES and k == 1:
                    u, v = -sign*p.x, p.z
                else:
                    u, v = sign*p[(k+1) % 3], p[(k+2) % 3]
                loop[uv].uv = (u/repeat, v/repeat)
        bm.to_mesh(mesh)
        bm.free()
        mesh.update()
        if mesh.validate(verbose=True):
            raise ValueError(f'{self.name}: invalid input mesh')
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        print(f'{self.name}: {len(mesh.vertices)} Blender verts, {len(mesh.polygons)} tris')
        return obj


def planter(m, x, y, z, size):
    m.lathe('terracotta', (x,y,z), [(0,.21*size), (.46*size,.3*size), (.51*size,.31*size)], 10, False)
    m.rod('cocoa', (x,y,z+.51*size), (x,y,z+.52*size), .26*size)
    for i in range(9):
        t = i*tau/9
        m.oval(('shrub','shrub_tip')[i%2], (x+.19*size*cos(t), y+.19*size*sin(t), z+(.73+.07*(i%2))*size),
               (.076*size,.12*size,.38*size), (0,.55+.28*(i%2),t), True)


def gate(m):
    # Two clear traffic lanes with a central glazed guard kiosk.
    for s in [-1, 1]:
        x = s*5.58
        m.box('paving', (x,0,.135), (1.24,2.05,.27), .035)
        m.box('porcelain', (x,0,2.48), (.94,1.74,4.54), .033, segments=2)
        m.box('jade', (x,-.865,2.59), (.47,.08,4.14), .019)
        for j in [-1,1]:
            m.box('brass', (x+j*.115,-.913,2.59), (.025,.022,4.02), .006)
        m.box('jade', (s*7,0,.76), (2.1,.74,1.52), .06)
        m.box('porcelain', (s*7,0,1.55), (2.2,.85,.14), .04)
        m.box('porcelain', (s*7,-.73,.19), (2.4,.78,.38), .034)
        m.box('grass', (s*7,-.73,.385), (2.26,.66,.024), .005)
        for i in range(6):
            m.oval(('shrub','shrub_tip')[i%2], (s*(6.05+.38*i),-.74,.53), (.27,.24,.24), faceted=True)
        for j in range(4):
            m.box('porcelain', (s*(6.54+.29*j),.03,1.96-.11*j), (.16,.62,.89-.22*j), .03)
        m.box('light', (s*3.1,-.78,4.42), (2.4,.14,.055), .02)
    m.box('jade', (0,0,4.57), (13.5,2.86,.29), .042, segments=2)
    m.box('porcelain', (0,0,5.04), (13.16,2.58,.81), .043, segments=2)
    m.box('jade', (0,0,5.50), (13.48,2.83,.17), .033, segments=2)
    m.box('brass', (0,-1.425,5.48), (13.08,.022,.026), .005)
    m.label('pine','RELIFE  GREENVILLE',(.58,-1.303,5.16),6.88,.33,.036)
    m.label('jade','L A K E S V I L L E',(.58,-1.303,4.864),3.76,.152,.036)
    for i in [-1,1]:
        m.oval('lagoon' if i>0 else 'jade',(-3.58+.14*i,-1.314,5.117),(.106,.026,.221),(0,.72*i,0))
        m.box('brass',(-3.58,-1.312,4.902+.059*i),(.44+.14*i,.052,.029),.01)
    m.box('paving',(0,0,.11),(1.94,4.72,.22),.051,segments=2)
    m.box('porcelain',(0,0,1.51),(1.53,2.33,2.68),.075)
    m.box('glass',(0,0,1.92),(1.56,2.36,1.35),.025)
    for s in [-1,1]:
        for j in [-1,0,1]:
            m.box('iron',(s*.766,j*1.16,1.92),(.08,.08,1.4),.01)
        m.box('iron',(0,s*1.183,1.92),(.043,.035,1.4),.007)
    for z in [1.22,2.62]:
        m.box('pine',(0,0,z),(1.65,2.42,.1),.025)
    m.box('jade',(0,0,2.93),(1.93,2.83,.24),.06)
    m.box('porcelain',(0,0,3.7),(.78,1.23,1.46),.055)
    m.label('pine','POS',(0,-1.18,.8),.67,.22,.04)
    planter(m,.59,-1.78,.22,.67)


def window(m, x, y, z, width, height, turn=0, frame='porcelain'):
    def part(color, u, v, h, w, d, t):
        m.box(color, (x+u*cos(turn)-v*sin(turn), y+u*sin(turn)+v*cos(turn), z+h),
              (w,d,t), .012, (0,0,turn))
    part('iron',0,0,0,width+.13,.14,height+.13)
    part('glass',0,-.078,0,width,.035,height)
    for i in [-1,0,1]:
        part(frame,i*width/2,-.107,0,.068,.088,height+.1)
    for i in [-.5,.215,.5]:
        part(frame,0,-.108,height*i,width+.07,.092,.06)
    part(frame,0,-.13,-height/2-.065,width+.3,.31,.11)


def hip(m,x,y,z,w,d,h,ridge):
    # Tile courses live in PBR maps while ridge and hip caps break the silhouette.
    a,b,c = w/2,d/2,ridge/2
    pts = [(-a,-b,0),(a,-b,0),(a,b,0),(-a,b,0),(-c,0,h),(c,0,h)]
    faces = [(3,2,1,0),(0,1,5,4),(1,2,5),(2,3,4,5),(3,0,4)]
    m.add('slate',pts,faces,(x,y,z))
    m.box('seam',(x,y,z-.055),(w,d,.12),.023)
    m.box('porcelain',(x,y,z-.22),(w-.18,d-.18,.1),.02)
    m.rod('seam',(x-c,y,z+h),(x+c,y,z+h),.081)
    for s in [-1,1]:
        for t in [-1,1]:
            m.rod('seam',(x+s*a,y+t*b,z),(x+s*c,y,z+h),.062,n=10)


def house(m):
    m.box('stone',(0,0,.17),(8.54,7.15,.34),.06)
    m.box('sand',(0,0,3.4),(8.2,6.8,6.3),.055)
    for z in [.45,3.32,6.43]:
        m.box('porcelain',(0,0,z),(8.38,6.99,.22),.035)
    # The photographed running bond supplies continuous mortar and face relief.
    m.box('clay',(-2.04,-3.5,3.45),(3.4,.38,6.09),.019)
    for z in (1.86,4.98):
        window(m,-2.04,-3.755,z,2.17,1.72)
        for side in [-1,1]:
            for y in [-1.62,1.55]:
                window(m,4.1*side,y,z,1.41,1.52,side*pi/2,'iron')
            window(m,side*2.14,3.4,z,1.74,1.62,pi)
    m.box('cocoa',(1.09,-3.48,1.56),(1.51,.19,2.43),.035)
    m.box('teak',(1.09,-3.594,1.56),(1.29,.064,2.29),.02)
    for i in range(7):
        m.box('honey',(.592+.166*i,-3.63,1.57),(.034,.03,2.12),.009)
    m.rod('brass',(1.52,-3.7,1.13),(1.52,-3.7,1.84),.032)
    window(m,2.94,-3.41,1.81,1.22,1.74,frame='iron')
    window(m,1.82,-3.41,4.78,2.67,2.32,frame='iron')
    m.box('paving',(1.79,-4.16,.105),(4.64,1.86,.21),.026)
    m.box('porcelain',(1.79,-4.02,.28),(4.49,1.49,.16),.03)
    for x in (-.19,3.74):
        m.box('porcelain',(x,-4.43,1.81),(.23,.26,2.94),.018)
        m.box('stone',(x,-4.43,.68),(.38,.41,.64),.03)
    m.box('porcelain',(1.77,-4,3.34),(4.63,1.67,.21),.026)
    m.box('teak',(1.77,-4.84,3.36),(4.48,.058,.118),.014)
    for i in range(18):
        m.box('iron',(-.32+i*.246,-4.68,3.95),(.039,.06,1),.009)
    for z in (3.58,4.43):
        m.box('iron',(1.77,-4.68,z),(4.33,.079,.084),.016)
        for x in (-.32,3.86):
            m.box('iron',(x,-4.04,z),(.08,1.29,.08),.01)
    for i in range(6):
        m.box('teak',(3.77,-3.57-i*.2,4.89),(.12,.081,2.82),.016)
    for x in [-.07,3.65]:
        m.box('iron',(x,-3.49,2.28),(.14,.22,.48),.02)
        m.box('light',(x,-3.596,2.28),(.115,.052,.29),.02)
    planter(m,3.13,-4.28,.36,.9)
    planter(m,-2.97,-4.13,0,1.19)
    hip(m,0,-.24,6.62,8.91,8.42,1.63,2.38)


def arch(m,x,y,z,r,turn):
    # Closed glazed lancet panel, outlined with a continuous contrasting surround.
    def pt(u,v,h):
        return (x+u*cos(turn)-v*sin(turn),y+u*sin(turn)+v*cos(turn),z+h)
    curve = [(r,0)] + [(r*(1-t*t),1.68+r*(1.45*t-.36*t*t)) for t in (i/10 for i in range(11))]
    curve += [(-u,h) for u,h in reversed(curve[:-1])]
    n = len(curve)
    points = [pt(u,v,h) for v in [-.04,.04] for u,h in curve]
    faces = [tuple(range(n)),tuple(reversed(range(n,2*n)))]
    faces += [(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
    m.add('glass',points,faces)
    for (u,h),(u1,h1) in zip(curve,curve[1:]):
        m.rod('porcelain',pt(u,-.06,h),pt(u1,-.06,h1),.087,n=8)
    for i in [-.5,0,.5]:
        m.rod('brass',pt(i*r,-.052,.03),pt(i*r,-.052,1.67),.027,n=8)
    m.rod('brass',pt(-r,-.055,1.67),pt(r,-.055,1.67),.035)
    for i in range(5):
        a = pi*i/4
        m.rod('brass',pt(0,-.064,1.67),pt(.84*r*cos(a),-.064,1.67+.84*r*sin(a)),.023,n=8)


def finial(m,x,y,z,s):
    m.lathe('brass',(x,y,z),[(h*s,r*s) for h,r in [(0,.16),(.17,.12),(.21,.18),(.33,.12),(.72,.035)]])
    # Tapered open gold arc, its tips turn toward the right.
    pts = [(x+s*.35*cos(a),y,z+s*(.99+.35*sin(a))) for a in [radians(46+268*i/24) for i in range(25)]]
    for i in range(24):
        m.rod('brass',pts[i],pts[i+1],s*(.009+.084*sin(pi*i/24)),s*(.009+.084*sin(pi*(i+1)/24)),8)


def masjid(m):
    m.box('paving',(0,0,.17),(10.44,8.98,.34),.037)
    m.box('porcelain',(0,0,.39),(10.22,8.81,.16),.047)
    m.box('sand',(0,.26,2.41),(9.56,7.55,3.96),.07)
    for side in [-1,1]:
        for i in range(4):
            arch(m,side*4.78,-2.41+1.77*i,.79,.64,side*pi/2)
        for x in [2.28,3.91]:
            arch(m,side*x,-3.53,.75,.62,0)
        for x in [1.17,3.49]:
            arch(m,side*x,4.04,.76,.78,pi)
    for i in range(3):
        m.box('porcelain',(0,-4.88+i*.31,.078*(i+1)),(3.96-i*.21,1.45,.156*(i+1)),.025)
    for x in [-4.52,-1.58,1.58,4.52]:
        m.lathe('porcelain',(x,-4.1,0),[(.47,.25),(.74,.25),(.85,.157),(3.38,.157),(3.71,.31),(4.12,.31)],12,False)
        for z in [.77,3.38]:
            m.lathe('brass',(x,-4.1,z),[(0,.212),(.085,.212)],12)
    m.box('jade',(0,-3.8,2.55),(3.05,.65,4.24),.048)
    arch(m,0,-4.135,.47,1.14,0)
    m.label('porcelain','MASJID AL BARAKAH',(0,-4.15,3.69),2.36,.216,.045)
    for z,w,d,h,c in [(4.15,10.5,9.29,.23,'porcelain'),(4.37,10.72,9.46,.24,'jade'),(4.55,10.38,9.17,.13,'seam')]:
        m.box(c,(0,-.04,z),(w,d,h),.043)
    for x in [-4.76,4.76]:
        for y in [-4.17,4.13]:
            m.box('porcelain',(x,y,4.77),(.66,.66,.48),.043)
            m.lathe('jade',(x,y,5.01),[(0,.38),(.18,.35),(.46,.065)],12)
            m.rod('brass',(x,y,5.4),(x,y,5.75),.058,.01)
    m.lathe('porcelain',(0,0,4.59),[(0,3.08),(.24,3.08),(.36,2.92),(1,2.92)],32,False)
    for i in range(32):
        a = tau*(i+.5)/32
        m.box('pine',(2.916*cos(a),2.916*sin(a),5.24),(.054,.32,.39),.026,(0,0,a))
    m.lathe('brass',(0,0,5.49),[(0,3.01),(.16,3.01),(.25,2.72)],48)
    profile = [(0,2.57),(.36,2.78),(.73,2.84),(1.1,2.82),(1.5,2.68),(1.91,2.41),(2.29,2.02),(2.63,1.53),(2.96,.86),(3.38,.11)]
    m.lathe('dome',(0,0,5.72),profile,64)
    for j in range(16):
        a = tau*j/16
        line = [(r*cos(a),r*sin(a),5.72+z) for z,r in profile]
        for p,q in zip(line,line[1:]):
            m.rod('dome_rib',p,q,.024,n=6)
    finial(m,0,0,9.04,1.14)
    x,y = 5.71,2.46
    m.lathe('porcelain',(x,y,0),[(0,1.12),(.57,1.12),(.93,.94),(5,.89),(5.4,.71),(9.38,.6),(9.71,1.05),(9.98,1.05)],12,False)
    for z,r in [(.54,1.15),(4.74,.98),(5.31,.87),(8.91,.68),(9.82,1.11),(11.21,.84)]:
        m.lathe('jade',(x,y,z),[(0,r),(.17,r)],24)
        m.ring('brass',(x,y,z+.17),r,.041)
    for i in range(12):
        a = tau*i/12
        m.box('jade',(x+.654*cos(a),y+.654*sin(a),7.14),(.12,.116,2.97),.024,(0,0,a))
        m.rod('porcelain',(x+.61*cos(a),y+.61*sin(a),9.93),(x+.61*cos(a),y+.61*sin(a),11.25),.077)
    m.lathe('jade',(x,y,11.38),[(0,.74),(.26,.81),(.67,.64),(1.31,.083)],32)
    finial(m,x,y,12.62,.72)


def warung(m):
    m.box('paving',(0,-.48,.08),(4.69,4.04,.16),.025)
    m.box('teak',(0,1.35,1.48),(4.2,.16,2.7),.02)
    for s in [-1,1]:
        x = s*2.02
        m.box('honey',(x,.16,1.44),(.14,2.44,2.57),.025)
        for i in range(11):
            m.box('teak',(s*2.096,-.99+i*.222,1.45),(.036,.031,2.49),.007)
        for y in [-1.19,1.31]:
            m.box('pine',(x,y,1.5),(.19,.19,2.69),.02)
        m.beam('teak',(x,-1.22,1.81),(x,-2.03,2.26),.072)
    m.box('jade',(-.37,-1.12,.633),(3.14,.26,.95),.02)
    for i in range(16):
        m.box('lagoon',(-1.84+.196*i,-1.27,.63),(.112,.056,.84),.01)
    m.box('teak',(-.37,-1.19,1.13),(3.32,.79,.139),.033)
    m.box('mango',(-.37,-1.584,1.129),(3.21,.034,.034),.008)
    for z in [.71,1.39,2.03]:
        m.box('cocoa',(0,1.01,z),(3.91,.51,.105),.017)
        for j in range(15):
            x = -1.73+.244*j
            h = (.31,.46,.36,.25)[j%4]
            c = ('jade','chili','mint','mango','porcelain')[int(z*3+j//2)%5]
            m.lathe(c,(x,.92,z+.06),[(0,.083),(.62*h,.083),(.77*h,.045),(h,.045)],8,False)
            m.rod('porcelain',(x,.92,z+.13),(x,.92,z+.21),.086,n=8)
    # Serving display with a frame, three stacks of bowls, and lidded drink jars.
    for x in [-1.79,-.54]:
        for y in [-1.4,-.98]:
            m.box('aluminium',(x,y,1.57),(.044,.044,.78),.007)
    for z in [1.56,1.955]:
        m.box('sky',(-1.165,-1.19,z),(1.34,.514,.044),.011)
    for j in range(3):
        x = -1.59+j*.42
        for z in [1.217,1.588]:
            m.lathe('porcelain',(x,-1.18,z),[(0,.092),(.112,.173),(.14,.175)],12)
            m.oval(('mango','terracotta','sprout')[j],(x,-1.18,z+.14),(.154,.154,.085),faceted=True)
    for j in range(3):
        x = -.23+.29*j
        m.rod(('chili','mango','mint')[j],(x,-1.23,1.204),(x,-1.23,1.57),.119)
        m.rod('brass',(x,-1.23,1.57),(x,-1.23,1.62),.125)
    for x in [-1.1,.14]:
        for i in range(3):
            a = i*tau/3
            m.rod('teak',(x+.22*cos(a),-2.03+.22*sin(a),.16),(x+.145*cos(a),-2.03+.145*sin(a),.71),.041)
        m.ring('iron',(x,-2.03,.35),.192,.021)
        m.lathe('honey',(x,-2.03,.7),[(0,.246),(.09,.246),(.11,.218)])
    m.box('pine',(0,0,2.82),(4.86,3.52,.162),.031,(.075,0,0))
    for j in range(22):
        m.box('jade',(-2.32+j*.221,0,2.912),(.054,3.49,.054),.016,(.075,0,0))
    for i in range(15):
        x,c = (i-7)*.31, 'porcelain' if i%2 else 'terracotta'
        m.box(c,(x,-1.667,2.444),(.31,1.27,.073),.01,(.35,0,0))
        m.box(c,(x,-2.251,2.164),(.31,.061,.19),.022)
        m.rod(c,(x,-2.29,2.095),(x,-2.224,2.095),.154,n=20)
    m.box('honey',(0,-1.16,3.197),(3.785,.18,.807),.067,segments=2)
    m.box('pine',(0,-1.255,3.197),(3.659,.058,.69),.048)
    m.label('light','WARUNG  DANAU',(0,-1.30,3.272),3.21,.285,.052)
    m.label('mint','KOPI   /   NASI   /   ES TEH',(0,-1.3,3),2.28,.127,.052)
    for x in [-1.71,1.71]:
        m.rod('iron',(x,-.47,2.24),(x,-.47,2.84),.026)
        m.lathe('mango',(x,-.47,2.18),[(0,.207),(.074,.2),(.25,.061)])
        m.oval('light',(x,-.47,2.167),(.109,.109,.12))
    planter(m,1.92,-1.75,.16,.99)


def motorbike(m):
    axle = (pi/2,0,0)
    for x in [-.645,.645]:
        center = (x,0,.276)
        m.ring('rubber',center,.214,.062,axle,40,12)
        m.ring('aluminium',center,.158,.022,axle)
        m.rod('iron',(x,-.086,.276),(x,.086,.276),.052,n=24)
        for i in range(6):
            a = tau*i/6
            m.rod('aluminium',(x,0,.276),(x+.151*cos(a),0,.276+.151*sin(a)),.019,.011,8)
        m.ring('iron',(x,-.038,.276),.099,.018,axle)
        m.rod('brass',(x,-.099,.276),(x,.099,.276),.025)
    # Smooth swept shells: cross sections along the wheelbase (x, z, half-width, half-height).
    def shell(color, sections, n=16):
        points = [(x,b*cos(tau*j/n),z+h*sin(tau*j/n)) for x,z,b,h in sections for j in range(n)]
        end = len(points)-n
        faces = [tuple(reversed(range(n))), tuple(range(end,end+n))]
        for k in range(0,end,n):
            for j in range(n):
                a,b = k+j,k+(j+1)%n
                faces.append((a,b,b+n,a+n))
        m.add(color,points,faces,smooth=True)
    shell('iron',[(-.87,.638,.111,.045),(-.56,.54,.176,.078),(-.17,.352,.185,.123),(.28,.293,.177,.064),(.446,.596,.13,.077)])
    m.box('rubber',(.071,0,.322),(.585,.414,.064),.027,segments=3)
    for s in [-1,1]:
        m.rod('iron',(-.674,.082*s,.276),(-.208,.105*s,.381),.038)
        m.rod('aluminium',(.645,.088*s,.276),(.443,.088*s,.817),.026)
        m.rod('scooter_paint',(.645,.088*s,.276),(.54,.088*s,.554),.041)
        m.rod('brass',(-.685,.08*s,.278),(-.559,.111*s,.615),.021)
        m.rod('mint',(-.69,.193*s,.697),(-.315,.194*s,.595),.009)
    shell('scooter_paint',[(-.957,.727,.065,.035),(-.822,.689,.152,.105),(-.594,.641,.206,.131),(-.332,.599,.206,.152),(-.171,.531,.166,.166),(-.106,.466,.121,.123)])
    shell('saddle',[(-.9,.815,.064,.028),(-.815,.815,.149,.062),(-.559,.795,.192,.074),(-.376,.769,.185,.078),(-.2,.745,.17,.074),(-.099,.728,.104,.053),(-.081,.73,.061,.019)])
    shell('scooter_paint',[(.211,.346,.162,.052),(.324,.524,.212,.245),(.427,.73,.224,.18),(.544,.77,.214,.14),(.635,.765,.133,.051)])
    shell('mint',[(.382,.56,.152,.052),(.506,.647,.166,.083),(.623,.748,.144,.049)])
    shell('scooter_paint',[(.438,.514,.056,.016),(.524,.557,.091,.027),(.65,.583,.097,.026),(.787,.55,.086,.023),(.855,.499,.043,.015)])
    m.box('chili',(-.933,0,.737),(.078,.188,.059),.027,segments=2)
    m.box('iron',(-.924,0,.615),(.037,.232,.104),.01,(0,.313,0))
    m.oval('iron',(-.479,.104,.309),(.265,.074,.119))
    m.rod('iron',(-.832,-.162,.289),(-.375,-.162,.229),.076,.059,24)
    m.rod('aluminium',(-.78,-.198,.303),(-.434,-.198,.251),.051)
    m.rod('rubber',(-.85,-.162,.292),(-.825,-.162,.289),.041)
    m.rod('iron',(.418,0,.776),(.371,0,1.024),.046)
    m.rod('aluminium',(.365,-.316,1.025),(.365,.316,1.025),.022)
    m.oval('scooter_paint',(.409,0,1.022),(.139,.214,.104))
    for c,x,r in [('aluminium',.519,.095),('light',.541,.078)]:
        m.rod(c,(x-.028,0,1.036),(x+.014,0,1.036),r,n=32)
    for s in [-1,1]:
        m.rod('rubber',(.365,.228*s,1.025),(.365,.356*s,1.025),.027)
        m.rod('iron',(.377,.189*s,1.026),(.394,.305*s,1.226),.01)
        m.oval('iron',(.394,.315*s,1.232),(.033,.073,.051))
        m.oval('sky',(.379,.315*s,1.232),(.024,.065,.043))
        m.oval('mango',(.501,.154*s,1.035),(.035,.041,.033))


def tree(m):
    rng = random.Random(327)
    m.lathe('bark',(0,0,0),[(0,.362),(.39,.253),(1.42,.195),(2.61,.149),(3.9,.073)],9,False)
    for j in range(7):
        a = tau*j/7
        m.rod('bark',(.681*cos(a),.681*sin(a),.042),(0,0,.274),.041,.167,7)
    for layer, count in enumerate([7,5,3]):
        for j in range(count):
            a = tau*j/count+layer*1.37
            d = rng.uniform(1.22,1.78)-.491*layer
            z = 3.43+layer*.83+rng.uniform(-.225,.225)
            p = Vector((d*cos(a),d*sin(a),z))
            elbow = Vector((.64*p.x,.64*p.y,z-.972))
            m.rod('bark',(0,0,1.21+layer*.81),elbow,.13-.02*layer,.086,8)
            m.rod('branch',elbow,p,.087,.039,7)
            m.rod('branch',elbow,p+Vector((-.55*sin(a),.55*cos(a),-.18)),.056,.019,6)
            for k in range(3):
                offset = Vector((.43*cos(a+2*k),.43*sin(a+2*k),k*.321-.139))
                shade = ('leaves','canopy','sprout','lime')[min(3,k+(layer==2))]
                m.oval(shade,p+offset,(rng.uniform(.739,1.032),.798,.573),(.11,.15,a+k),True)


BUILDERS = [gate,house,masjid,warung,motorbike,tree]
LAYOUT = {'gate':(0,-5,0), 'house':(-9,5.65,0), 'masjid':(4.54,7.4,0),
          'warung':(11.61,-4.72,0), 'motorbike':(9.49,-7.82,0), 'tree':(-11.3,-4.11,0)}


def export(path, objects):
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.context.view_layer.update()
    status = bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB',
        use_selection=True, export_yup=True, export_texcoords=True, export_normals=True,
        export_extras=True,
        export_materials='EXPORT', export_animations=False, export_cameras=False, export_lights=False)
    if 'FINISHED' not in status:
        raise RuntimeError(f'glTF export failed: {path}')


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--out', type=Path, default=HERE/'rebuild')
    p.add_argument('--tree-glb', type=Path, help='Use a delivered tree for the combined layout')
    p.add_argument('--render', choices=['all','combined',*LAYOUT])
    p.add_argument('--width', type=int, default=1200)
    p.add_argument('--samples', type=int, default=12)
    args = p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    out = args.out.resolve()
    if out == HERE:
        p.error('Use a separate --out directory to preserve the delivered assets.')
    out.mkdir(parents=True,exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.scale_length = 1
    mats = {key:material(key) for key in PALETTE}
    objects = []
    for build in BUILDERS:
        if build == tree and args.tree_glb:
            src = args.tree_glb.resolve()
            bpy.ops.import_scene.gltf(filepath=str(src))
            obj, = bpy.context.selected_objects
            if obj.type != 'MESH' or obj.name != 'tree':
                raise ValueError('Expected a single tree mesh in --tree-glb')
            dest = out/'tree.glb'
            if src != dest:
                copyfile(src, dest)
            obj['source_glb_sha256'] = sha256(dest)
            objects.append(obj)
            continue
        model = Model(build.__name__)
        build(model)
        obj = model.finish(mats)
        export(out/(obj.name+'.glb'), [obj])
        objects.append(obj)
    for obj in objects:
        obj.location = LAYOUT[obj.name]
    export(out/'combined.glb',objects)
    audit(out)
    if args.render:
        from previews import render
        render(scene, objects, args.render, out, args.width, args.samples)


if __name__ == '__main__':
    main()

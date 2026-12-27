"""Standalone Lakesville shade tree. Run with Blender 4.5 --background --python tree_v2.py."""
import argparse
import json
import random
import struct
import sys
from math import cos, sin, tau
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

HERE = Path(__file__).resolve().parent
TRI_BUDGET = 6500
UP = Vector((0, 0, 1))


def bark():
    """Periodic grain, with vertical furrows broken up by lighter patches."""
    rng = np.random.default_rng(46)
    v, u = np.mgrid[:512, :256] / np.array([512, 256])[:, None, None]

    def noise(w, h):
        field = rng.standard_normal((h, w))
        x, y = u * w, v * h
        i, j = x.astype(int), y.astype(int)
        fx, fy = x - i, y - j
        k, l = (i + 1) % w, (j + 1) % h
        return ((1 - fx) * field[j, i] + fx * field[j, k]) * (1 - fy) + (
            (1 - fx) * field[l, i] + fx * field[l, k]) * fy

    u += .011 * noise(7, 5) + .004 * noise(21, 16)
    u %= 1
    grooves = .8 * noise(39, 7) + .3 * noise(86, 15) + .18 * noise(163, 54)
    value = (10 * noise(8, 9) + 7 * noise(17, 26) + 12 * grooves
             - 26 * np.exp(-20 * grooves**2) + 7 * rng.standard_normal(v.shape))
    return np.clip([100, 87, 71] + value[..., None], 0, 255)


def spray():
    """Draw a compound leaf spray from the petiole up. UV origin is bottom left."""
    rng = random.Random(917)
    image = np.zeros((512, 512, 4))
    image[:, :, :3] = [91, 118, 48]  # bleed under alpha for non-premultiplied mipmaps

    def paint(a, b, width, color, leaf=False):
        dx, dy = b - a
        length = np.hypot(dx, dy)
        x0, y0 = np.maximum(0, np.minimum(a, b) - width - 2).astype(int)
        x1, y1 = np.minimum(512, np.maximum(a, b) + width + 2).astype(int)
        y, x = np.mgrid[y0:y1, x0:x1]
        t = ((x-a[0]) * dx + (y-a[1]) * dy) / length**2
        s = ((x-a[0]) * dy - (y-a[1]) * dx) / length
        radius = width * (1 - .7 * t)
        gain = np.ones_like(t)
        if leaf:
            arch = np.sin(np.pi * t.clip(0, 1))
            s += rng.uniform(-.33, .33) * width * arch
            radius = width * arch**.74
            gain += .12 * np.sign(s) + .24 * (np.abs(s) < .65) + .22 * (t - .5)
        mask = (t >= 0) & (t <= 1) & (np.abs(s) < radius)
        tile = image[y0:y1, x0:x1]
        tile[mask, :3] = gain[mask, None] * color
        tile[mask, 3] = 255

    base = np.array([256, 2])
    stem = np.array([15, 443])
    paint(base, base + stem, 4.4, [112, 91, 49])
    fronds = [(base + .55 * stem, base + stem)]
    for i in range(12):
        t = .1 + i * .061
        root = base + stem * t
        dx = (-1 if i % 2 else 1) * (182 - 230 * (t - .34)**2) * rng.uniform(.75, 1.03)
        tip = root + [dx, rng.uniform(75, 146) - 50 * (t - .4)]
        paint(root, tip, 2.5, [114, 108, 53])
        fronds.append((root, tip))
    for a, b in fronds:
        dx, dy = b - a
        for i in range(14):
            t = .14 + .061 * i
            p = a + t * (b-a)
            angle = rng.uniform(.62, 1.34) * (-1 if i % 2 else 1) * (1 - .45 * t)
            if i == 13:
                angle = 0
            direction = np.array([dx*cos(angle)-dy*sin(angle), dy*cos(angle)+dx*sin(angle)])
            q = p + direction * rng.uniform(39, 66) / np.hypot(dx, dy)
            light = rng.uniform(.62, 1.22) * (.86 + .27 * t)
            color = np.array([rng.uniform(81, 118), 132, rng.uniform(40, 68)]) * light
            paint(p, q, rng.uniform(7, 13), color, True)
    return image


def material(name, pixels, masked=False):
    h, w, channels = pixels.shape
    image = bpy.data.images.new(name, width=w, height=h, alpha=masked)
    rgba = np.ones((h, w, 4), dtype=np.float32)
    rgba[:, :, :channels] = pixels / 255
    image.pixels.foreach_set(rgba.ravel())
    image.pack()
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.use_backface_culling = not masked
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    shader = nodes['Principled BSDF']
    shader.inputs['Roughness'].default_value = .81 if masked else .94
    tex = nodes.new('ShaderNodeTexImage')
    tex.image = image
    # Vertex tint stores the darker heart of the crown and the foot of the trunk.
    tint = nodes.new('ShaderNodeVertexColor')
    tint.layer_name = 'Tint'
    mul = nodes.new('ShaderNodeMix')
    mul.data_type = 'RGBA'
    mul.blend_type = 'MULTIPLY'
    mul.inputs[0].default_value = 1
    links.new(tex.outputs['Color'], mul.inputs['A'])
    links.new(tint.outputs['Color'], mul.inputs['B'])
    links.new(mul.outputs['Result'], shader.inputs['Base Color'])
    if masked:
        clip = nodes.new('ShaderNodeMath')
        clip.operation = 'GREATER_THAN'
        clip.inputs[1].default_value = .32
        links.new(tex.outputs['Alpha'], clip.inputs[0])
        links.new(clip.outputs[0], shader.inputs['Alpha'])
    return mat


def radial(angle, reach, rise):
    return Vector((cos(angle) * reach, sin(angle) * reach, rise))


class Tree:
    def __init__(self):
        self.rng = random.Random(354)
        self.points, self.faces, self.uvs, self.slots, self.tints = [], [], [], [], []

    def quad(self, indices, uv, slot):
        self.faces.append(indices)
        self.uvs.extend(uv)
        self.slots.append(slot)

    def limb(self, path, radii, sides):
        # Transport a ring along the centreline, so bark follows the bend without flipping.
        axis = Vector((1, 0, 0)) if sides == 14 else UP
        seam = self.rng.random()
        grain = [self.rng.uniform(.86, 1.15) for _ in range(sides)]
        v = 0
        for i, (p, r) in enumerate(zip(path, radii)):
            tangent = (path[min(i+1, len(path)-1)] - path[max(i-1, 0)]).normalized()
            other = tangent.cross(axis).normalized()
            axis = other.cross(tangent)
            start = len(self.points)
            for j in range(sides):
                angle = j * tau / sides
                q = p + (axis*cos(angle) + other*sin(angle)) * (r * grain[j])
                q.z = max(q.z, 0)
                self.points.append(q)
                tint = min(1., .45 + q.z)
                self.tints.append((tint, tint, tint, 1))
            if i:
                last, v = v, v + (p-path[i-1]).length / 2.4
                for j in range(sides):
                    a, b = start+j, start+(j+1) % sides
                    u, w = seam + j/sides, seam + (j+1)/sides
                    self.quad((a-sides, b-sides, b, a), [(u,last),(w,last),(w,v),(u,v)], 0)

    def leaves(self, origin, angle, count):
        rand = self.rng.uniform
        for k in range(count):
            a = angle + k * 2.4 + rand(-.44, .44)
            el = rand(-.65, .86) if k else rand(.75, 1.42)
            stem = radial(a, cos(el), sin(el))
            tilt = rand(-1.4, 1.4)
            right = radial(a - tau/4, cos(tilt), 0) + radial(a, -sin(el), cos(el)) * sin(tilt)
            tip = origin + stem * rand(.69, 1.15)
            span = right * rand(.36, .56)
            base = len(self.points)
            self.points.extend([origin-span, origin+span, tip+span, tip-span])
            value = min(1., (.33 + .13 * (tip.z - 3) + .12 * tip.xy.length) * rand(.74, 1.25))
            tint = (value * rand(.73, 1), value, value * rand(.72, 1), 1)
            self.tints.extend([tint] * 4)
            u = k % 2
            self.quad(range(base, base+4), [(u,0),(1-u,0),(1-u,1),(u,1)], 1)

    def grow(self):
        rand = self.rng.uniform
        trunk = list(map(Vector, [(0,0,0), (0,0,.19), (.02,.03,.57), (.1,.02,1.31),
                                  (.06,.01,1.86), (-.1,.04,2.42), (-.24,.18,2.96),
                                  (-.22,.24,3.54), (-.07,.28,4.18), (.15,.39,4.68)]))
        self.limb(trunk, [.39,.305,.24,.207,.183,.15,.12,.097,.068,.029], 14)
        for i in range(7):
            a = i * tau/7 + rand(-.24,.24)
            self.limb([trunk[2], radial(a,.27,.2), radial(a+.1,.46,.075),
                       radial(a+.23,rand(.61,.87),.013)], [.105,.131,.068,.012], 7)

        for i in range(12):
            a = i * 2.4 + rand(-.22,.22)
            root = trunk[3 + i//2]
            reach = rand(1.31,1.93) * (1 - .59*(i/11)**2)
            rise = rand(1.19,1.66) - .036*i
            elbow = root + radial(a-.13, reach*.67, rise*.84)
            tip = root + radial(a+.08, reach, rise)
            r = .112 - .005*i
            self.limb([root, root+radial(a,.31,.38), elbow, elbow.lerp(tip,.54)+UP*.07, tip],
                      [r, r*.89, r*.71, r*.46, r*.32], 8)
            for j in range(3):
                b = a + (j-1)*1.14 + rand(-.37,.37)
                start = (elbow, tip, elbow.lerp(tip,.54)+UP*.07)[j]
                bend = start + radial(b,rand(.32,.61),rand(.19,.42))
                end = bend + radial(b+.26,rand(.25,.56),rand(-.08,.48))
                self.limb([start, bend, end], [.045,.024,.009], 6)
                self.leaves(bend, b, 2)
                for k in range(3):
                    c = b + (k-1)*1.38 + rand(-.43,.43)
                    bud = bend if k == 0 else end
                    fork = bud + radial(c,.24,rand(.09,.3))
                    shoot = fork + radial(c+.36,rand(.14,.32),rand(-.16,.28))
                    self.limb([bud, fork, shoot], [.018,.011,.003], 4)
                    self.leaves(shoot, c, 6)

    def finish(self):
        mesh = bpy.data.meshes.new('tree')
        mesh.from_pydata(self.points, [], self.faces)
        mesh.materials.append(material('Fissured bark', bark()))
        mesh.materials.append(material('Leaf sprays', spray(), True))
        for face, slot in zip(mesh.polygons, self.slots):
            face.material_index = slot
            face.use_smooth = not slot
        uv = mesh.uv_layers.new(name='UVMap')
        uv.data.foreach_set('uv', np.asarray(self.uvs, np.float32).ravel())
        colors = mesh.color_attributes.new(name='Tint', type='BYTE_COLOR', domain='POINT')
        colors.data.foreach_set('color', np.asarray(self.tints, np.float32).ravel())
        mesh.update()
        if mesh.validate(verbose=True):
            raise ValueError('Invalid tree geometry')
        obj = bpy.data.objects.new('tree', mesh)
        bpy.context.scene.collection.objects.link(obj)
        return obj


def export(obj, path):
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.context.view_layer.update()
    result = bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', use_selection=True,
        export_yup=True, export_vertex_color='NAME', export_vertex_color_name='Tint',
        export_all_vertex_colors=False, export_animations=False, export_cameras=False, export_lights=False)
    if 'FINISHED' not in result:
        raise RuntimeError('GLB export failed')
    raw = path.read_bytes()
    size, = struct.unpack_from('<I', raw, 12)
    doc = json.loads(raw[20:20+size])
    parts = doc['meshes'][0]['primitives']
    counts = [doc['accessors'][p['indices']]['count']//3 for p in parts]
    if sum(counts) > TRI_BUDGET or len(parts) != 2:
        raise ValueError(f'Geometry budget exceeded: {counts}')
    if any('COLOR_0' not in p['attributes'] for p in parts):
        raise ValueError('Vertex tint lost in export')
    images = doc.get('images', [])
    if len(images) != 2 or not all('bufferView' in im for im in images):
        raise ValueError('Both textures must be embedded')
    leaves = next(m for m in doc['materials'] if m['name'] == 'Leaf sprays')
    if leaves.get('alphaMode') != 'MASK' or not leaves.get('doubleSided'):
        raise ValueError('Leaf alpha clip or back faces lost in export')
    print(f'{path}: {sum(counts)}/{TRI_BUDGET} tris {counts}, {len(raw)} bytes')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--out', type=Path, default=HERE)
    parser.add_argument('--width', type=int, default=1440)
    parser.add_argument('--samples', type=int, default=12)
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    out = args.out.resolve()
    out.mkdir(exist_ok=True, parents=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    tree = Tree()
    tree.grow()
    obj = tree.finish()
    export(obj, out/'tree.glb')
    if args.samples:
        sys.dont_write_bytecode = True
        sys.path.insert(0, str(HERE))
        from previews import render
        scene.cycles.transparent_max_bounces = 48
        render(scene, [obj], 'tree', out, args.width, args.samples)


if __name__ == '__main__':
    main()

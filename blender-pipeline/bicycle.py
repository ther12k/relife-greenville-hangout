"""Build the Lakesville city bicycle with Blender 4.5 LTS."""
import argparse
import json
import sys
from math import acos, atan2, cos, pi, radians, sin, tau
from pathlib import Path

import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from generate import Model, PALETTE, export, material
from previews import ANGLES, render
from qa import check, inspect

REAR_X, FRONT_X = -.555, .555
AXLE_Z = .349
CRANK = (-.135, 0, .286)
SEAT = (-.322, 0, .805)
HEAD_TOP = (.315, 0, .917)
HEAD_BOTTOM = (.372, 0, .749)
AXLE_ROTATION = (pi / 2, 0, 0)
TRIANGLE_BUDGET = 8_000

FINISHES = {
    'bicycle enamel': ('427D75', .29, .18),
    'tyre rubber': ('252629', .55),
    'gum sidewall': ('9D7850', .71),
    'brushed alloy': ('C9CFCD', .29, .78),
    'polished steel': ('D9DCD9', .19, .85),
    'dark hardware': ('2C3235', .42, .25),
    'brown vinyl': ('724B34', .47),
    'warm silver': ('E2CAA0', .35, .42),
    'ivory lens': ('F4E9D5', .22),
    'red reflector': ('AA282B', .23),
    'amber reflector': ('DD911D', .27),
}


def wheel_profile(model, profile, segments, wheel_x, start=0, end=tau):
    """Sweep a closed (radius, lateral offset, face material) section around an axle."""
    full_circle = end - start == tau
    section_size = len(profile)
    row_count = segments if full_circle else segments + 1
    points = []
    for i in range(row_count):
        angle = start + (end - start) * i / segments
        points.extend((wheel_x + r * cos(angle), y, AXLE_Z + r * sin(angle))
                      for r, y, _ in profile)
    faces = []
    for i in range(segments):
        a, b = i * section_size, (i + 1) % row_count * section_size
        for j in range(section_size):
            k = (j + 1) % section_size
            faces.append((a + j, b + j, b + k, a + k))
    if not full_circle:
        faces.extend([tuple(range(section_size)),
                      tuple(reversed(range(len(points) - section_size, len(points))))])
    face_start = len(model.faces)
    model.add(profile[0][2], points, faces, smooth=True)
    for i in range(segments * section_size):
        name = profile[i % section_size][2]
        slot = model.slots.setdefault(name, len(model.slots))
        model.surfaces[face_start + i] = (slot, True)


def tube(model, finish, sections, reference=(0, 1, 0), sides=8):
    """Sweep a round tube through (center, radius) sections."""
    centers = [Vector(center) for center, _ in sections]
    points = []
    for i, (center, (_, radius)) in enumerate(zip(centers, sections)):
        tangent = (centers[min(i + 1, len(centers) - 1)] - centers[max(i - 1, 0)]).normalized()
        across = tangent.cross(Vector(reference)).normalized()
        up = tangent.cross(across)
        for j in range(sides):
            angle = tau * j / sides
            points.append(center + radius * (across * cos(angle) + up * sin(angle)))
    last = len(points) - sides
    faces = [tuple(reversed(range(sides))), tuple(range(last, last + sides))]
    for a in range(0, last, sides):
        for j in range(sides):
            k = (j + 1) % sides
            faces.append((a + j, a + k, a + sides + k, a + sides + j))
    model.add(finish, points, faces, smooth=True)


def build_wheel(model, x, rear):
    rubber, gum, alloy = 'tyre rubber', 'gum sidewall', 'brushed alloy'
    wheel_profile(model, [
        (.312, .014, rubber), (.322, .020, gum), (.339, .019, rubber),
        (.347, .009, rubber), (.349, 0, rubber), (.347, -.009, rubber),
        (.339, -.019, gum), (.322, -.020, rubber), (.312, -.014, rubber),
    ], 48, x)
    wheel_profile(model, [
        (.318, .014, alloy), (.318, -.014, alloy), (.305, -.013, alloy),
        (.298, -.007, alloy), (.298, .007, alloy), (.305, .013, alloy),
    ], 48, x)
    model.lathe(alloy, (x, 0, AXLE_Z),
                [(-.058, .013), (-.038, .013), (-.032, .024), (-.023, .017),
                 (.023, .017), (.032, .024), (.038, .013), (.058, .013)],
                n=12, rot=AXLE_ROTATION)
    for i in range(32):
        angle = i * tau / 32
        side = (-1) ** i
        hub_angle = angle + (.59 if i % 4 < 2 else -.59)
        model.rod('polished steel',
                  (x + .020 * cos(hub_angle), .031 * side, AXLE_Z + .020 * sin(hub_angle)),
                  (x + .303 * cos(angle), .003 * side, AXLE_Z + .303 * sin(angle)),
                  .0013, n=4)
    for side in (-1, 1):
        model.rod('dark hardware', (x, side * .054, AXLE_Z),
                  (x, side * .068, AXLE_Z), .010, n=6)
    # Fender edges turn inward around the tyre. The rear one continues lower.
    paint = 'bicycle enamel'
    wheel_profile(model, [
        (.355, .026, paint), (.367, .020, paint), (.371, 0, paint),
        (.367, -.020, paint), (.355, -.026, paint), (.353, -.025, paint),
        (.365, -.018, paint), (.368, 0, paint), (.365, .018, paint),
        (.353, .025, paint),
    ], 20 if rear else 18, x, radians(36 if rear else 55), radians(208 if rear else 197))
    stay_angle = radians(174 if rear else 164)
    for side in (-1, 1):
        model.rod(alloy, (x, .054 * side, AXLE_Z),
                  (x + .356 * cos(stay_angle), .026 * side,
                   AXLE_Z + .356 * sin(stay_angle)), .0028, n=5)
    # The clipped reflector spans the wheel centreline at a visible spoke crossing.
    model.box('amber reflector', (x + .169, 0, AXLE_Z - .148),
              (.071, .012, .022), .003, (0, .58, 0))


def build_frame(model):
    paint, alloy = 'bicycle enamel', 'brushed alloy'
    model.rod(paint, CRANK, SEAT, .019, .016)
    model.rod(paint, HEAD_BOTTOM, HEAD_TOP, .025, .023)
    tube(model, paint, [(CRANK, .025), ((.035, 0, .345), .027),
                        ((.205, 0, .474), .024), ((.310, 0, .628), .023),
                        ((.353, 0, .765), .022)], sides=12)
    tube(model, paint, [((-.246, 0, .596), .013), ((-.040, 0, .554), .015),
                        ((.125, 0, .582), .015), ((.263, 0, .682), .014),
                        ((.354, 0, .801), .013)], sides=10)
    for side in (-1, 1):
        rear_end = (REAR_X, .056 * side, AXLE_Z)
        model.rod(paint, rear_end, (-.151, .027 * side, .292), .010, .013, n=8)
        model.rod(paint, rear_end, (-.310, .008 * side, .753), .009, .010, n=8)
        tube(model, paint, [((.385, .017 * side, .737), .014),
                            ((.424, .042 * side, .658), .014),
                            ((.482, .051 * side, .489), .012),
                            ((.519, .053 * side, .404), .010),
                            ((FRONT_X, .055 * side, AXLE_Z), .008)])
    model.rod(alloy, (.365, 0, .725), (.383, 0, .767), .028)
    model.rod(alloy, (.312, 0, .909), (.307, 0, .931), .025)
    model.rod(alloy, (-.311, 0, .775), (-.361, 0, .917), .012)
    model.rod(paint, (-.313, 0, .782), (-.327, 0, .823), .019)


def build_saddle_and_controls(model):
    alloy, vinyl = 'brushed alloy', 'brown vinyl'
    sections = [(-.516, .925, .018, .010), (-.497, .927, .069, .018),
                (-.443, .923, .088, .023), (-.395, .919, .064, .022),
                (-.350, .917, .032, .018), (-.271, .916, .022, .014),
                (-.238, .921, .016, .012), (-.224, .921, .007, .007)]
    sides = 12
    points = [(x, width * cos(tau * j / sides), z + height * sin(tau * j / sides))
              for x, z, width, height in sections for j in range(sides)]
    last = len(points) - sides
    faces = [tuple(reversed(range(sides))), tuple(range(last, last + sides))]
    for a in range(0, last, sides):
        for j in range(sides):
            k = (j + 1) % sides
            faces.append((a + j, a + k, a + sides + k, a + sides + j))
    model.add(vinyl, points, faces, smooth=True)

    model.rod(alloy, (.312, 0, .925), (.287, 0, 1.049), .013)
    model.rod(alloy, (.287, 0, 1.046), (.355, 0, 1.060), .017)
    half_bar = [(.354, .049, 1.059), (.349, .106, 1.064), (.316, .159, 1.085),
                (.270, .205, 1.105), (.225, .246, 1.111), (.181, .285, 1.111)]
    bar = [(x, -y, z) for x, y, z in reversed(half_bar)] + half_bar
    tube(model, alloy, [(p, .011) for p in bar], reference=(0, 0, 1), sides=10)
    for side in (-1, 1):
        grip_start, grip_end = [(x, y * side, z) for x, y, z in (half_bar[3], half_bar[-1])]
        model.rod(vinyl, grip_start, grip_end, .018, .019)
        model.rod('warm silver', grip_end, (.177, .289 * side, 1.111), .017, n=8)
        model.rod(alloy, (.279, .202 * side, 1.096), (.244, .266 * side, 1.096), .005, n=6)
        tube(model, 'dark hardware', [((.277, .203 * side, 1.090), .0024),
                                     ((.362, .127 * side, 1.052), .0024),
                                     ((.408, .063 * side, .974), .0024),
                                     ((.396, .036 * side, .871), .0024),
                                     ((.365, .026 * side, .782), .0024)], sides=5)
    model.rod('dark hardware', (.414, 0, .766), (.451, 0, .788), .010, n=8)
    model.rod(alloy, (.436, 0, .790), (.479, 0, .791), .028)
    model.rod('ivory lens', (.479, 0, .791), (.486, 0, .791), .024)


def build_drivetrain(model):
    paint, alloy = 'bicycle enamel', 'brushed alloy'
    rear = (REAR_X, AXLE_Z)
    front = (CRANK[0], CRANK[2])
    large, small = .102, .048
    dx, dz = front[0] - rear[0], front[1] - rear[1]
    bearing = atan2(dz, dx)
    tangent = acos((small - large) / (dx * dx + dz * dz) ** .5)
    outline = []
    for (x, z), radius, angles, steps in [
        (front, large, (bearing - tangent, bearing + tangent), 18),
        (rear, small, (bearing + tangent, bearing + tau - tangent), 12),
    ]:
        start, end = angles
        for i in range(steps + 1):
            a = start + (end - start) * i / steps
            outline.append((x + radius * cos(a), z + radius * sin(a), x, z))
    n = len(outline)
    points = [(x + (x - cx) * inset, y, z + (z - cz) * inset)
              for y, inset in [(-.040, -.09), (-.047, 0), (-.069, 0), (-.077, -.08)]
              for x, z, cx, cz in outline]
    faces = [tuple(reversed(range(n))), tuple(range(3 * n, 4 * n))]
    for a in range(0, 3 * n, n):
        for j in range(n):
            k = (j + 1) % n
            faces.append((a + j, a + k, a + n + k, a + n + j))
    model.add(paint, points, faces, smooth=True)

    cx, _, cz = CRANK
    model.rod(alloy, (cx, -.086, cz), (cx, .076, cz), .021)
    model.rod('dark hardware', (cx, .036, cz), (cx, .061, cz), .032)
    for side in (-1, 1):
        px, pz = cx + .109 * side, cz + .119 * side
        model.beam(alloy, (cx, .079 * side, cz), (px, .105 * side, pz), .023, .014, .003)
        model.rod(alloy, (px, .103 * side, pz), (px, .200 * side, pz), .006, n=8)
        model.box('dark hardware', (px, .158 * side, pz), (.069, .091, .016), .003)
        for edge in (-1, 1):
            model.box('amber reflector', (px + .034 * edge, .158 * side, pz),
                      (.004, .064, .010), .001)


def build_rack(model):
    alloy = 'brushed alloy'
    for side in (-1, 1):
        y = .068 * side
        model.rod(alloy, (REAR_X, .058 * side, AXLE_Z), (-.760, y, .743), .006, n=8)
        model.rod(alloy, (-.323, .020 * side, .733), (-.409, y, .753), .005, n=8)
        tube(model, alloy, [((-.408, y, .755), .007), ((-.754, y, .755), .007),
                            ((-.784, y * .84, .749), .007), ((-.794, 0, .744), .007)],
             reference=(0, 0, 1))
    for x in (-.436, -.518, -.600, -.682, -.757):
        model.rod(alloy, (x, -.068, .751), (x, .068, .751), .0048, n=6)
    model.box('dark hardware', (-.799, 0, .723), (.023, .063, .032), .004)
    model.box('red reflector', (-.814, 0, .723), (.012, .053, .024), .004)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, default=HERE)
    parser.add_argument('--width', type=int, default=1200)
    parser.add_argument('--samples', type=int, default=24)
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
    out = args.out.resolve()
    out.mkdir(parents=True, exist_ok=True)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.scale_length = 1
    PALETTE.update(FINISHES)
    materials = {name: material(name) for name in FINISHES}
    enamel = materials['bicycle enamel'].node_tree.nodes['Principled BSDF'].inputs
    enamel['Coat Weight'].default_value = .28
    enamel['Coat Roughness'].default_value = .23

    model = Model('bicycle')
    build_wheel(model, REAR_X, rear=True)
    build_wheel(model, FRONT_X, rear=False)
    build_frame(model)
    build_saddle_and_controls(model)
    build_drivetrain(model)
    build_rack(model)
    bike = model.finish(materials)
    check(len(bike.data.polygons) <= TRIANGLE_BUDGET, 'Bicycle exceeds triangle budget')
    path = out / 'bicycle.glb'
    export(path, [bike])
    metrics, nodes = inspect(path)
    check(list(nodes) == ['bicycle'], 'Expected a single mesh named bicycle')
    check(metrics['triangles'] <= TRIANGLE_BUDGET, 'GLB exceeds triangle budget')
    print(json.dumps(metrics, indent=2), flush=True)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    status = bpy.ops.import_scene.gltf(filepath=str(path))
    check('FINISHED' in status, 'Bicycle GLB import failed')
    bike, = bpy.context.selected_objects
    check(bike.type == 'MESH' and bike.name == 'bicycle', 'Unexpected imported bicycle')
    ANGLES['bicycle'] = (20, 13)
    render(bpy.context.scene, [bike], 'bicycle', out, args.width, args.samples)


if __name__ == '__main__':
    main()

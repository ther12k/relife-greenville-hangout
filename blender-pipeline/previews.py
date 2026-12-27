"""Cycles CPU studio views; created only after the last GLB export."""
from math import radians, sin, cos
import bpy
from mathutils import Vector

# azimuth from street, elevation
ANGLES = {'gate':(14,12), 'house':(29,21), 'masjid':(20,17), 'warung':(24,15),
          'motorbike':(25,14), 'tree':(26,15), 'combined':(16,33)}


def render(scene, objects, selection, out, width, samples):
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = samples
    scene.cycles.max_bounces = 4
    scene.cycles.use_denoising = True
    scene.render.resolution_x = width
    scene.render.resolution_y = round(width*2/3)
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    scene.render.threads_mode = 'FIXED'
    scene.render.threads = 2
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.world = bpy.data.worlds.new('Skylight')
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (.72,.854,1,1)
    bg.inputs['Strength'].default_value = .81
    bpy.ops.object.light_add(type='SUN', location=(-6,-8,12))
    sun = bpy.context.object
    sun.rotation_euler = Vector((.44,.59,-.92)).to_track_quat('-Z','Y').to_euler()
    sun.data.energy = 3.35
    sun.data.angle = radians(11)
    sun.data.color = (1,.873,.721)
    bpy.ops.mesh.primitive_plane_add(size=480, location=(0,0,-.001))
    floor = bpy.data.materials.new('Studio')
    floor.diffuse_color = (.52,.62,.605,1)
    bpy.context.object.data.materials.append(floor)
    bpy.ops.object.camera_add()
    cam = scene.camera = bpy.context.object
    cam.data.type = 'ORTHO'
    cam.data.clip_end = 500
    for key in ANGLES if selection=='all' else [selection]:
        az,el = map(radians,ANGLES[key])
        direction = Vector((sin(az)*cos(el),-cos(az)*cos(el),sin(el)))
        q = (-direction).to_track_quat('-Z','Y')
        cam.rotation_euler = q.to_euler()
        points = []
        for obj in objects:
            obj.hide_render = key!='combined' and key!=obj.name
            if not obj.hide_render:
                points.extend(q.inverted() @ (obj.matrix_world @ v.co) for v in obj.data.vertices)
        axes = list(zip(*points))
        center = Vector([(min(a)+max(a))/2 for a in axes])
        span = [max(a)-min(a) for a in axes]
        cam.data.ortho_scale = max(span[0],1.5*span[1])*1.145
        cam.location = q @ center + direction*75
        scene.render.filepath = str(out/(key+'.png'))
        bpy.ops.render.render(write_still=True)

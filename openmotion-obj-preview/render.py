import bpy, math, sys
from mathutils import Vector, Matrix
from pathlib import Path

source, output = sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.obj_import(filepath=source, forward_axis='Y', up_axis='Z')
meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
rotation = Matrix.Rotation(math.pi/2, 4, 'X')
points = [rotation @ o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
lo = Vector(min(p[i] for p in points) for i in range(3))
hi = Vector(max(p[i] for p in points) for i in range(3))
center = (lo + hi) / 2
origin = Vector((center.x, center.y, lo.z))
scale = 1 / max(hi-lo)
for o in meshes:
    o.matrix_world = Matrix.Scale(scale, 4) @ Matrix.Translation(-origin) @ rotation @ o.matrix_world
height = (hi.z-lo.z)*scale
target = Vector((0, 0, height*.49))
def aim(o, target):
    o.rotation_euler = (target-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.mesh.primitive_plane_add(size=200, location=(0,0,-.004))
floor = bpy.data.materials.new('Studio floor')
floor.diffuse_color = (.23,.27,.32,1)
bpy.context.object.data.materials.append(floor)
bpy.ops.object.camera_add(location=(1.65,-3.15,1.9))
camera = bpy.context.object
aim(camera,target)
camera.data.type='ORTHO'
camera.data.ortho_scale=1.56
scene=bpy.context.scene
scene.camera=camera
scene.world=bpy.data.worlds.new('Studio ambience')
scene.world.use_nodes=True
nodes = scene.world.node_tree.nodes
nodes.clear()
background = nodes.new('ShaderNodeBackground')
world_output = nodes.new('ShaderNodeOutputWorld')
scene.world.node_tree.links.new(background.outputs[0], world_output.inputs[0])
background.inputs[0].default_value=(.67,.76,.91,1)
background.inputs[1].default_value=.28
for name, pos, energy, size in [
    ('Key',(-2,-3,4),520,2.8),
    ('Fill',(2.8,-1.6,2.3),210,2.4),
    ('Rim',(0.1,2,3.2),430,2.1),
]:
    lamp=bpy.data.lights.new(name,'AREA')
    lamp.energy, lamp.shape, lamp.size=energy,'DISK',size
    obj=bpy.data.objects.new(name,lamp)
    scene.collection.objects.link(obj)
    obj.location=pos
    aim(obj,target)
scene.render.engine='CYCLES'
scene.cycles.samples=24
scene.cycles.use_denoising=True
scene.render.resolution_x=1200
scene.render.resolution_y=1200
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.render.filepath=output
print(f'Imported {len(meshes)} meshes, bounds={tuple(hi-lo)}, materials={len(bpy.data.materials)}', flush=True)
bpy.ops.render.render(write_still=True)

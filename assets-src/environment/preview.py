from lib.clay import *
import sys
asset=sys.argv[1]
verify(asset)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.render.threads_mode='FIXED'
scene.render.threads=4
scene.cycles.device='CPU'
scene.cycles.samples=16
scene.cycles.use_denoising=True
scene.cycles.max_bounces=4
scene.render.resolution_percentage=100
scene.render.resolution_x=scene.render.resolution_y=480
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.world=bpy.data.worlds.new('Dusk')
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.031,.055,.127,1)
for mat in bpy.data.materials:
    if mat.node_tree:
        for item in mat.node_tree.nodes:
            if item.type=='VERTEX_COLOR':item.layer_name='Color'
def lamp(p,power,size,color,target=None):
    data=bpy.data.lights.new('Softbox','AREA' if target else 'POINT')
    light=bpy.data.objects.new(data.name,data)
    scene.collection.objects.link(light)
    light.location=p
    data.energy=power
    data.color=color
    if target:
        data.shape='DISK'
        data.size=size
        light.rotation_euler=(V(target)-V(p)).to_track_quat('-Z','Y').to_euler()
    else:data.shadow_soft_size=size
if asset=='inn':
    lamp((0,-5,2.8),485,6,(1,.84,.705),(0,1,2.4))
    lamp((-4,-7,9),1250,7,(1,.824,.683),(0,1,2))
    lamp((6,-5,4),630,6,(.79,.85,1),(0,1,3))
    lamp((-2,4,11),1300,5,(.58,.74,1),(0,0,3))
    for s in rooms:
        lamp(scene.objects['Lamp_'+s].location+V((0,-.23,-.12)),28,.255,(1,.52,.2))
    lamp(scene.objects['FireAnchor'].location+V((0,-.19,.19)),24,.2,(1,.31,.084))
else:
    arrangement={
      'Tree1':(-1.92,1.56),'Tree2':(-.58,1.56),'Tree3':(.57,1.56),'LampPost':(1.64,1.56),'Fence':(.32,.533),
      'Mug':(-2,.17),'Pillow':(-1.19,.17),'Candle':(-.388,.17),'Guestbook':(.295,.17),
      'KeepAcorn':(.964,.17),'KeepHoneyJar':(1.388,.17),'KeepFeather':(1.831,.17),'KeepCarrot':(2.174,.17),'KeepBell':(2.55,.17)}
    for j,s in enumerate(sleep):arrangement['Blanket_'+s]=((j%3-1)*1.86+(j//3)*.9,-1.36-j//3*.785)
    lamp((-3,-4,5),490,4,(1,.83,.68),(0,0,.61))
    lamp((3,-2,3),259,3,(.86,.91,1),(0,0,.61))
    lamp((0,3,4),402,3,(.6,.76,1),(0,0,.6))
    bpy.ops.mesh.primitive_plane_add(size=120,location=(0,0,-.003))
    ground=bpy.data.materials.new('ground');ground.use_nodes=True
    ground.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.058,.08,.137,1)
    bpy.context.object.data.materials.append(ground)
camera=bpy.data.cameras.new('Lens')
cam=bpy.data.objects.new('Lens',camera)
scene.collection.objects.link(cam);scene.camera=cam
camera.type='ORTHO'
for view in sys.argv[2:]:
    if asset=='inn':
        focus=(0,1,3.25);size=12.32;tilt=.115
        scene.objects['Door'].rotation_mode='XYZ'
        scene.objects['Door'].rotation_euler.z=-pi/2 if view=='door_open' else 0
        if view in rooms or view=='door_open':
            j=rooms.index(view) if view in rooms else 0
            focus=((j%3-1)*3.36,1.32,1.153+2.56*(j//3));size=3.54;tilt=.102
    else:
        focus=(0,0,.61);size=6.12;tilt=.635
    yaw={'three_quarter':.61,'side':pi*.5}.get(view,0)
    if asset=='props':
        for name,(x,y) in arrangement.items():
            o=scene.objects[name]
            if name.startswith('Blanket'):
                if view=='side':x=(sleep.index(name[8:])-2)*.83;y=-2.33
                elif view=='three_quarter':y-=1.334 if y<-2 else .29
            elif not name.startswith('Tree') and name not in ('LampPost','Fence'):y=-.557
            if name=='Fence' and view=='side':x=2.621;y=1.11
            o.location=Matrix.Rotation(yaw,3,'Z')@V((x,y,.24 if name.startswith('Blanket') else 0))
            if view=='detail':
                o.hide_render=not name.startswith('Keep')
                o.location=((['KeepAcorn','KeepHoneyJar','KeepFeather','KeepCarrot','KeepBell'].index(name)-2)*.42,0,0) if not o.hide_render else (0,0,0)
                focus=(0,0,.21);size=2.21
            else:o.hide_render=False
    camera.ortho_scale=size
    direction=V((sin(yaw)*cos(tilt),-cos(yaw)*cos(tilt),sin(tilt)))
    cam.location=V(focus)+direction*19
    cam.rotation_euler=(-direction).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=str(QA/(asset+'_'+view+'.png'))
    bpy.ops.render.render(write_still=True)



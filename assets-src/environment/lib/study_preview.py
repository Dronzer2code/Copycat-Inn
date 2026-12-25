"""Small Cycles contact views of re-imported study pieces. No studio objects exported."""
from .clay import *

def render(parts,views,draft):
    verify('study',OUT/('study.tmp.glb' if draft else 'study.glb'))
    sc=bpy.context.scene
    sc.render.engine='CYCLES'
    sc.render.threads_mode='FIXED'
    sc.render.threads=4
    sc.cycles.device='CPU'
    sc.cycles.samples=16
    sc.cycles.use_denoising=True
    sc.cycles.max_bounces=3
    sc.render.resolution_x=sc.render.resolution_y=480
    sc.render.resolution_percentage=100
    sc.view_settings.view_transform='AgX'
    sc.view_settings.look='AgX - Medium High Contrast'
    sc.world=bpy.data.worlds.new('Evening')
    sc.world.use_nodes=True
    sc.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.064,.105,.21,1)
    for mat in bpy.data.materials:
        if mat.node_tree:
            for item in mat.node_tree.nodes:
                if item.type=='VERTEX_COLOR':item.layer_name='Color'
    def light(pos,power,tint,width):
        d=bpy.data.lights.new('Softbox','AREA')
        o=bpy.data.objects.new(d.name,d)
        sc.collection.objects.link(o)
        o.location=pos
        o.rotation_euler=(V((0,0,.73))-V(pos)).to_track_quat('-Z','Y').to_euler()
        d.shape='DISK';d.size=width;d.energy=power;d.color=tint
    light((-3,-4,4.6),370,(1,.815,.639),3)
    light((3,-3,2.4),195,(.735,.85,1),3)
    light((1.2,2.6,4),390,(.55,.69,1),2.6)
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.002))
    ground=bpy.data.materials.new('Twilight')
    ground.use_nodes=True
    ground.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.063,.106,.204,1)
    bpy.context.object.data.materials.append(ground)
    cam_data=bpy.data.cameras.new('Lens')
    cam_data.type='ORTHO'
    camera=bpy.data.objects.new('Lens',cam_data)
    sc.collection.objects.link(camera)
    sc.camera=camera
    hand_offset=sc.objects['ClockAnchor'].location.copy()
    clock=['StudyClock','ClockHand','ClockAnchor']
    items=['SnowFort','Snowball','Sled']
    for view in views:
        show=clock+parts+items
        where={n:(0,0,0) for n in show}
        spin={}
        size=3.97;tilt=.29;yaw=0;h=.967
        cam_data.type='ORTHO'
        if view=='distance':
            show=clock;cam_data.type='PERSP';cam_data.angle=pi/4;tilt=0;h=1.15
        elif view=='clock':
            show=clock;size=2.57;tilt=.065;yaw=.103;h=1.15
        elif view=='snowman':
            show=parts;size=1.56;tilt=.116;yaw=-.123;h=.677
        elif view=='items':
            show=items;size=2.164;tilt=.516;yaw=.088;h=.212
            where.update(Sled=(-.226,-.48,0),SnowFort=(0,.434,0),Snowball=(.539,-.57,.122))
            spin['Sled']=1.135
        elif view in ('all','front','three_quarter','side'):
            for n in clock:where[n]=(-1.139,.618,0)
            for n in parts:where[n]=(.018,-.12,0)
            where.update(Sled=(-.837,-1.365,0),SnowFort=(1.013,.485,0),Snowball=(.782,-.61,.122))
            spin['Sled']=1.158
            if view=='three_quarter':yaw=.584
            if view=='side':yaw=pi/2
            if view=='front':tilt=.145
        else:raise ValueError(view)
        for name in required['study']:
            o=sc.objects[name];o.hide_render=name not in show
            o.rotation_mode='XYZ'
            o.rotation_euler=(0,0,spin.get(name,0))
            o.location=Matrix.Rotation(yaw,3,'Z')@V(where[name])
        sc.objects['ClockHand'].location+=hand_offset
        if view=='all':sc.objects['ClockHand'].rotation_euler.y=pi/3
        cam_data.ortho_scale=size
        focus=V((-.035 if view=='snowman' else 0,0,h))
        direction=V((sin(yaw)*cos(tilt),-cos(yaw)*cos(tilt),sin(tilt)))
        camera.location=focus+direction*9
        camera.rotation_euler=(-direction).to_track_quat('-Z','Y').to_euler()
        sc.render.filepath=str(QA/('study_'+view+'.png'))
        bpy.ops.render.render(write_still=True)

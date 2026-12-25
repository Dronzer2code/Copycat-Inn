"""Run from the repository root. Supply one guest and one or more view names."""
import sys, json, struct
from pathlib import Path
from lib import cast
from lib.publish import publish_glb
from lib.clay import *


name,*views=sys.argv[1:]
meters=dict(pip=.55,curl=.46,bramble=1.25,olive=.75,tofu=.65,mochi=.60)[name]
out=Path('public/models',name+'.glb').resolve()
qa=Path('qa/assets').resolve()
qa.mkdir(exist_ok=True,parents=True)
out.parent.mkdir(exist_ok=True,parents=True)
expected=dict(Body='Root',Head='Body',EarL='Head',EarR='Head',ArmL='Body',ArmR='Body',LegL='Body',LegR='Body',Tail='Body',Face='Head')
expected.update(dict(bramble=dict(CapTip='Head'),olive=dict(Specs='Head'),tofu=dict(EarTipL='EarL',EarTipR='EarR'),mochi=dict(Tail2='Tail',Tail3='Tail2')).get(name,{}))
required=set('blinkL blinkR smile surprise sleepy'.split())
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    sc.render.threads_mode='FIXED'
    sc.render.threads=4
    sc.render.engine='CYCLES'
    sc.cycles.device='CPU'
    sc.cycles.samples=16
    sc.cycles.max_bounces=3
    sc.cycles.use_denoising=True
    sc.render.resolution_x=sc.render.resolution_y=480
    sc.render.resolution_percentage=100
    sc.view_settings.view_transform='AgX'
    sc.view_settings.look='AgX - Medium High Contrast'
    return sc

def check(strict):
    bpy.context.view_layer.update()
    obs=bpy.context.scene.objects
    assert obs['Root'].matrix_world.translation.length<1e-6
    for child,parent in expected.items():
        assert obs[child].parent==obs[parent],child
    tris=0
    points=[]
    for ob in obs:
        assert (ob.scale-V((1,1,1))).length<1e-5
        if ob.type!='MESH':continue
        points.extend(ob.matrix_world@v.co for v in ob.data.vertices)
        tris+=len(ob.data.loop_triangles)
        assert ob.data.color_attributes
    for o,keys in [('Face',required),('Body',{'inhale'})]:
        blocks=obs[o].data.shape_keys.key_blocks
        print(o,list(blocks.keys()))
        assert keys<=set(blocks.keys())
        for k in keys:
            assert max((v.co-b.co).length for v,b in zip(blocks[k].data,blocks[0].data))>.001
    lo=V(map(min,zip(*points)))
    hi=V(map(max,zip(*points)))
    print('Nodes',list(obs.keys()),'tris',tris,'XYZ glTF bounds',tuple(round(v,5) for v in (lo.x,lo.z,-hi.y,hi.x,hi.z,-lo.y)))
    assert abs(lo.z)<.0001 and abs(hi.z-meters)<.0001
    for j in [0,1]:
        assert abs(sum(obs['Leg'+lr].matrix_world.translation[j] for lr in 'LR'))<.0001
    face=obs['Face']
    assert sum((face.matrix_world@v.co).y for v in face.data.vertices)<0
    if strict:assert tris<=8000
    return tris

def publish():
    tmp=qa/(name+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(tmp),export_format='GLB',export_animations=False,
        export_vertex_color='ACTIVE',export_morph_normal=True,export_try_sparse_sk=True,
        export_yup=True)
    data=tmp.read_bytes()
    print('Bytes',len(data))
    info=json.loads(data[20:20+struct.unpack_from('<I',data,12)[0]])
    assert len(data)<=600000 and len(info['materials'])<=6
    assert all('uri' not in b for b in info['buffers'])
    assert all('COLOR_0' in p['attributes'] for m in info['meshes'] for p in m['primitives'])
    assert all('scale' not in n and 'rotation' not in n for n in info['nodes'])
    sc=reset()
    bpy.ops.import_scene.gltf(filepath=str(tmp),merge_vertices=False)
    assert check(True)==count
    publish_glb(out, data)
    tmp.unlink()
    return sc

def studio(sc):
    sc.world=bpy.data.worlds.new('Sky')
    sc.world.use_nodes=True
    sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.54,.62,.78,1)
    def place(ob,loc,target):
        ob.location=V(loc)*meters
        ob.rotation_euler=(V(target)-V(loc)).to_track_quat('-Z','Y').to_euler()
    for pos,power,col,size in [((-1.3,-1.6,2.7),89,(1,.83,.67),1.6),((1.3,-2,1.3),39,(.83,.90,1),2),((.6,1.3,1.9),99,(1,.74,.52),1)]:
        bpy.ops.object.light_add(type='AREA')
        light=bpy.context.object
        light.data.energy=power*meters**2
        light.data.color=col
        light.data.shape='DISK'
        light.data.size=size*meters
        place(light,pos,(0,0,.45))
    bpy.ops.mesh.primitive_plane_add(size=200)
    ground=bpy.data.materials.new('Backdrop')
    ground.diffuse_color=(.29,.35,.46,1)
    bpy.context.object.data.materials.append(ground)
    bpy.ops.object.camera_add()
    cam=sc.camera=bpy.context.object
    cam.data.type='ORTHO'
    cam.data.ortho_scale=meters*(1.36 if name in ['mochi','curl'] else 1.23)
    cam.data.clip_start=.01
    def render(view):
        poses=dict(maximum=dict(smile=1,surprise=1,blinkL=1,blinkR=1,sleepy=1,inhale=1),blink=dict(blinkL=1,blinkR=1),wink=dict(blinkL=1,smile=1),
                   sleepy=dict(sleepy=1,blinkL=1,blinkR=1),
                   mix=dict(smile=.55,surprise=.5,blinkR=.6,sleepy=.24,inhale=.75),
                   beam=dict(smile=1,blinkL=1,blinkR=1))
        weights=poses.get(view,{view:1})
        for o in ['Face','Body']:
            for sk in sc.objects[o].data.shape_keys.key_blocks:sk.value=weights.get(sk.name,0)
        for sign,lr in sides:
            if name=='tofu':
                sc.objects['EarTip'+lr].rotation_mode='XYZ'
                sc.objects['EarTip'+lr].rotation_euler.y=sign*radians(24 if view=='bend' else 0)
        if name=='mochi':
            for joint in ['Tail2','Tail3']:
                sc.objects[joint].rotation_mode='XYZ'
                sc.objects[joint].rotation_euler.z=radians(20 if view=='bend' else 0)
        a=radians(dict(bend=-28,three_quarter=41,side=90,back=154,mix=20,inhale=25).get(view,0))
        place(cam,(3*sin(a),-3*cos(a),.89),(0,0,.5))
        sc.render.filepath=str(qa/(name+'_'+view+'.png'))
        bpy.ops.render.render(write_still=True)
    for v in views:render(v)

sc=reset()
if 'verify' in views:
    views.remove('verify')
    bpy.ops.import_scene.gltf(filepath=str(out),merge_vertices=False)
    count=check(True)
else:
    init()
    getattr(cast,name)()
    build(meters/height())
    count=check(False)
if 'publish' in views:
    views.remove('publish')
    sc=publish()
if 'draft' in views:
    views.remove('draft')
    sc.render.resolution_percentage=70
    sc.cycles.samples=4
if views:studio(sc)

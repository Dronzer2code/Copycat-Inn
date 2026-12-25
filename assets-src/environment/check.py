"""Run on the two shipped files without rebuilding or modifying them."""
from lib.clay import *
import numpy as np

def inspect(name):
    path=OUT/(name+'.glb')
    binary=path.read_bytes()
    doc=json.loads(binary[20:20+struct.unpack_from('<I',binary,12)[0]])
    assert not doc.get('extensionsUsed') and not doc.get('cameras')
    assert len(doc['buffers'])==1 and 'uri' not in doc['buffers'][0]
    verify(name)
    objs=bpy.context.scene.objects
    pp=[p for m in doc['meshes'] for p in m['primitives']]
    assert all('COLOR_0' in p['attributes'] and not p.get('targets') for p in pp)
    assert all(o.type in ('MESH','EMPTY') for o in objs)
    assert all(o.matrix_world.to_3x3()==Matrix.Identity(3) for o in objs)
    assert len(pp)<=25
    xyz={};triangles=[];pieces={}
    for o in objs:
        x,d,y=o.location
        xyz[o.name]=np.array([x,y,-d])
        if o.type=='EMPTY':continue
        v=np.empty(len(o.data.vertices)*3,np.float32)
        o.data.vertices.foreach_get('co',v)
        v=v.reshape(-1,3)[:,[0,2,1]]*[1,1,-1]+xyz[o.name]
        faces=np.empty(len(o.data.loop_triangles)*3,np.int32)
        o.data.loop_triangles.foreach_get('vertices',faces)
        tri=v[faces.reshape(-1,3)]
        assert np.isfinite(tri).all()
        triangles.append(tri)
        pieces[o.name]=tri
        print(o.name,len(tri),v.min(0).round(4),v.max(0).round(4))
    t=np.vstack(triangles)
    print(name,len(pp),'primitives',len(binary),'bytes',len(t),'triangles')
    assert len(t)<=dict(inn=40000,props=12000)[name]
    if name=='props':
        assert all(not p.any() for p in xyz.values())
        return
    assert len(binary)<=2500000
    assert not xyz['Lodge'].any()
    assert all(objs[s].type=='EMPTY' for s in required[name]-{'Door','Mobile'})
    assert xyz['DoorStep'][2]>0 and xyz['Door'][2]<-2
    a,b=t.min(1),t.max(1)
    problems=[]
    for k,point in xyz.items():
        print(k,point.round(4))
        if not k.startswith(('Bed_','Stand_')):continue
        low=point+[-.5,.0001,-.5]
        high=point+[.5,1.25,.5]
        # Conservative triangle AABB test. A zero count excludes even grazing intersections.
        overlapping=np.all((a<high)&(b>low),axis=1)
        if np.any(overlapping):
            q=t[overlapping]
            problems.append((k,len(q),q.min((0,1)).round(4),q.max((0,1)).round(4)))
        x,y,z=point
        hit,loc,*_=bpy.context.scene.ray_cast(bpy.context.evaluated_depsgraph_get(),V((x,-z,y+.01)),V((0,0,-1)),distance=.011)
        if not hit or abs(loc.z-y)>=1e-4:problems.append((k,loc))
    assert not problems,problems
    print('Guest clearances and contact OK')
    routes(xyz,pieces)

def routes(xyz,pieces):
    # Every pair takes the front lane. The ladder has a separate approach in Z.
    from itertools import combinations
    from mathutils.bvhtree import BVHTree
    floor_stands=[xyz['Stand_'+s] for s in rooms]
    sb,st=xyz['StairBottom'],xyz['StairTop']
    assert abs(st[0]+1.68)>=.55 and abs(sb[0]+1.68)>=.55
    static=np.vstack([pieces['Lodge'],pieces['Mobile']])
    hinge=xyz['Door']
    local=pieces['Door']-hinge
    def opened(degrees):
        angle=radians(degrees)
        return local@np.array([[cos(angle),0,sin(angle)],[0,1,0],[-sin(angle),0,cos(angle)]])+hinge
    def bounds(tri):
        return tri.min(1),tri.max(1)
    errors=set()
    def sweep(u,v,bounds_,h=1.25,depth=.5):
        a,b=bounds_
        low=np.minimum(u,v)+[-.5,.0001,-depth]
        high=np.maximum(u,v)+[.5,h,depth]
        hit=np.all((a<high)&(b>low),axis=1)
        if np.any(hit):
            errors.add(str((a[hit].min(0),b[hit].max(0))))
    for angle in [0,90]:
        bound=bounds(np.vstack([static,opened(angle)]))
        for source,target in combinations(floor_stands,2):
            path=[source]
            if source[1]!=target[1]:
                path.extend([[sb[0],sb[1],source[2]],sb,st,[st[0],st[1],target[2]]])
            path.append(target)
            for u,v in zip(path,path[1:]):sweep(u,v,bound)
        if angle==90:
            sweep([-3.36,0,-3.2],floor_stands[0],bound)
        if not errors:print('All 15 pairs clear with door at',-angle,'degrees')
    def tree(t):
        return BVHTree.FromPolygons(t.reshape((-1,3)).tolist(),
            np.arange(t.size//3).reshape((-1,3)).tolist(),all_triangles=True)
    fixed=tree(static)
    for angle in range(91):
        moving=opened(angle)
        overlaps=fixed.overlap(tree(moving))
        if overlaps:
            raise AssertionError(('Door swing',angle,len(overlaps),static[overlaps[0][0]]))
    assert not errors,errors
    print('Open-door approach and inward hinge swing OK')
for name in ['inn','props']:inspect(name)


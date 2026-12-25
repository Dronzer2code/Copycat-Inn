"""Procedural clay modelling in game coordinates (+Y up, +Z front)."""
import bpy
from math import *
from mathutils import Vector as V, Matrix
from mathutils.bvhtree import BVHTree
from functools import lru_cache
import json, struct, random, os
from pathlib import Path

ROOT=Path(__file__).resolve().parents[3]
QA=ROOT/'qa/assets'
OUT=ROOT/'public/models'
rooms=['entry','hearth','pantry','moon','quilt','attic']
sleep=rooms[1:]
required={
 'inn':{'Door','Mobile','Smoke','DoorStep','StairBottom','StairTop','FireAnchor',
        *('Bed_'+s for s in sleep),*(p+s for p in ['Stand_','Lamp_'] for s in rooms)},
 'props':{'Tree1','Tree2','Tree3','LampPost','Fence','Mug','Pillow','Candle','Guestbook',
          'KeepAcorn','KeepHoneyJar','KeepFeather','KeepCarrot','KeepBell',*('Blanket_'+s for s in sleep)}
}
cream='FBEBD3'; snow='EAF1FA'; wood='8A5A3C'; oak='C08A5A'; berry='C8505A'
pink='F2A3A0'; gold='FFC978'; ember='FF8A4C'; sage='7E9B6B'; dusk='4A5480'
dark='563637'; night='1E2A4A'; teal='3E8584'; brass='D79543'
@lru_cache(None)
def rgb(h):
    return V([((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4)])

nodes={}
offset=V()
rot=Matrix.Identity(3)
mat=0
def node(n,p=None,empty=False):
    global current
    current=n
    if n not in nodes:nodes[n]=(offset+rot@V(p or (0,0,0)),{} if not empty else None)
def anchor(n,p):
    nodes[n]=(offset+rot@V(p),None)
def place(p=(0,0,0),angle=0,axis='Z'):
    global offset,rot
    offset=V(p);rot=Matrix.Rotation(angle,3,axis)
def mesh(vs,fs,c,ns=None):
    data=nodes[current][1].setdefault(mat,([],[],[],[]))
    v,f,col,n=data
    start=len(v)
    pts=[offset+rot@V(p) for p in vs]
    v.extend(pts)
    lo=min(p.y for p in pts); span=max(.001,max(p.y for p in pts)-lo)
    for i,p in enumerate(pts):
        base=rgb(c if isinstance(c,str) else c[i])
        t=(p.y-lo)/span
        col.append(base*(.78+.24*t+.025*sin(9*p.x+5*p.z)))
    local=[V() for _ in vs]
    for face in fs:
        if ns is None:
            a,b,d=[pts[j] for j in face[:3]]
            normal=(b-a).cross(d-a).normalized()
            for j in face:local[j]+=normal
        for k in range(1,len(face)-1):
            f.append(tuple(start+face[j] for j in (0,k,k+1)))
    n.extend([rot@V(a).normalized() for a in ns] if ns else [a.normalized() for a in local])

def box(p,size,c,r=.035,angle=0,axis='Z',seg=1):
    # Minkowski sum of a cuboid core and a ball. Share corner arcs across faces.
    h=V(size)*.5
    r=min(r,min(h)*.97)
    m=Matrix.Rotation(angle,3,axis)
    vs=[];ns=[];fs=[];idx={}
    for i in range(3):
        for side in (-1,1):
            j=(i+1)%3;k=(i+2)%3
            grid={}
            for u in range(2*seg+2):
                for w in range(2*seg+2):
                    key=[0]*3
                    key[i]=side*(seg+1)
                    key[j]=u-seg-(u<=seg)
                    key[k]=w-seg-(w<=seg)
                    key=tuple(key)
                    if key not in idx:
                        idx[key]=len(vs)
                        normal=V([copysign(abs(a)-1,a) for a in key]).normalized()
                        core=V([copysign(h[l]-r,a) for l,a in enumerate(key)])
                        vs.append(V(p)+m@(core+normal*r))
                        ns.append(m@normal)
                    grid[u,w]=idx[key]
                    if u*w:
                        q=[grid[u-1,w-1],grid[u,w-1],grid[u,w],grid[u-1,w]]
                        fs.append(q[::side])
    mesh(vs,fs,c,ns)

def rings(rows,c,cap=True,ns=None):
    n=len(rows[0]);f=[]
    for i in range(len(rows)-1):
        for j in range(n):
            a=i*n+j;b=i*n+(j+1)%n
            f.append([a,b,b+n,a+n])
    if cap:f.extend([list(reversed(range(n))),list(range((len(rows)-1)*n,len(rows)*n))])
    mesh(sum(rows,[]),f,c,ns)
def lathe(p,profile,c,n=12,axis='Y',stretch=1,wave=0,cap=True):
    m={'Y':Matrix.Identity(3),'Z':Matrix.Rotation(pi/2,3,'X'),'X':Matrix.Rotation(-pi/2,3,'Z')}[axis]
    rows=[]; colors=[]
    for i,(y,r) in enumerate(profile):
        row=[]
        for j in range(n):
            a=tau*j/n
            row.append(V(p)+m@V((cos(a)*r,y+wave*sin(a*5)*r,-sin(a)*r*stretch)))
            colors.append(c if isinstance(c,str) else c[i])
        rows.append(row)
    rings(rows,colors,cap)
def sp(x,k):return copysign(abs(x)**k,x)
def puff(p,s,c,n=10,l=6,k=.85,angle=0,axis='Z',warp=None):
    rows=[];ns=[]
    m=Matrix.Rotation(angle,3,axis)
    for i in range(l):
        a=(i/(l-1)-.5)*2.84
        row=[]
        for j in range(n):
            b=tau*j/n
            def xyz(power):return (sp(cos(a)*cos(b),power),sp(sin(a),power),-sp(cos(a)*sin(b),power))
            x,y,z=xyz(k)
            v=V([s[t]*u for t,u in enumerate((x,y,z))])
            if warp:v+=V(warp(x,y,z))
            row.append(V(p)+m@v)
            ns.append(m@V([u/s[t] for t,u in enumerate(xyz(2-k))]).normalized())
        rows.append(row)
    rings(rows,c,True,None if warp else ns)
def cord(path,r,c,n=6):
    rows=[];up=None
    for i,p in enumerate(path):
        t=(V(path[min(i+1,len(path)-1)])-V(path[max(i-1,0)])).normalized()
        if up is None:up=t.orthogonal()
        a=up.cross(t).normalized();up=t.cross(a)
        rad=r[i] if isinstance(r,list) else r
        rows.append([V(p)+(a*cos(tau*j/n)+up*sin(tau*j/n))*rad for j in range(n)])
    rings(rows,c)
def count():
    return sum(len(d[1]) for _,g in nodes.values() if g for d in g.values())

def bake(groups,samples):
    verts=[];faces=[]
    for v,f,_,_ in groups:
        start=len(verts)
        faces.extend([(a+start,b+start,d+start) for a,b,d in f]);verts.extend(v)
    tree=BVHTree.FromPolygons(verts,faces,all_triangles=True)
    rng=random.Random(23)
    for v,_,colors,normals in groups:
        for j,(p,normal) in enumerate(zip(v,normals)):
            a=normal.orthogonal().normalized();b=normal.cross(a)
            phase=rng.random()*tau
            shade=0
            for i in range(samples):
                u=(i+.5)/samples
                t=phase+i*2.399963
                ray=normal*sqrt(1-u)+(a*cos(t)+b*sin(t))*sqrt(u)
                d=tree.ray_cast(p+normal*.002,ray,.52)[3]
                if d is not None:shade+=(1-d/.52)**2
            colors[j]*=1-.66*shade/samples

def export(name,samples=12,*,validate=None,publish=True):
    # Direct glTF packing preserves authored normals, pivots and linear Color in COLOR_0.
    assert required[name]<=nodes.keys(),required[name]-nodes.keys()
    groups=[d for _,g in nodes.values() if g for d in g.values()]
    print(name,count(),flush=True)
    assert count()<=dict(inn=40000,props=12000,study=9000)[name]
    if name=='inn':bake(groups,samples)
    else:
        for _,g in nodes.values():
            if g:bake(list(g.values()),samples)
    blob=bytearray()
    doc=dict(asset=dict(version='2.0',generator='Copycat Inn / clay'),scene=0,
             scenes=[dict(nodes=list(range(len(nodes))))],nodes=[],meshes=[],materials=[],
             accessors=[],bufferViews=[])
    def acc(data,kind,fmt,typ):
        while len(blob)%4:blob.append(0)
        pos=len(blob)
        for row in data:blob.extend(struct.pack('<'+fmt,*row))
        info=dict(bufferView=len(doc['bufferViews']),componentType=typ,count=len(data),type=kind)
        if kind=='VEC3':
            info.update(min=list(map(min,zip(*data))),max=list(map(max,zip(*data))))
        if kind=='VEC4':info['normalized']=True
        doc['bufferViews'].append(dict(buffer=0,byteOffset=pos,byteLength=len(blob)-pos))
        doc['accessors'].append(info)
        return len(doc['accessors'])-1
    for label,emission in [('Wool',[0,0,0]),('Honeylight',[1,.47,.12]),('WinterGlass',[.26,.44,.87])]:
        doc['materials'].append(dict(name=label,pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=.86),emissiveFactor=emission))
    for label,(pivot,g) in nodes.items():
        obj=dict(name=label,translation=list(pivot))
        doc['nodes'].append(obj)
        if g is None:continue
        obj['mesh']=len(doc['meshes']);prims=[]
        doc['meshes'].append(dict(name=label,primitives=prims))
        for m,(v,f,col,n) in g.items():
            attrs=dict(POSITION=acc([p-pivot for p in v],'VEC3','3f',5126),NORMAL=acc(n,'VEC3','3f',5126),
                       COLOR_0=acc([(*[max(0,min(65535,round(u*65535))) for u in color],65535) for color in col],'VEC4','4H',5123))
            prims.append(dict(material=m,attributes=attrs,indices=acc([(i,) for face in f for i in face],'SCALAR','H',5123)))
    while len(blob)%4:blob.append(0)
    doc['buffers']=[dict(byteLength=len(blob))]
    header=json.dumps(doc,separators=(',',':')).encode()
    header+=b' '*((-len(header))%4)
    data=struct.pack('<4sIII4s',b'glTF',2,28+len(header)+len(blob),len(header),b'JSON')+header+struct.pack('<I4s',len(blob),b'BIN\0')+blob
    assert name!='inn' or len(data)<=2500000
    path=OUT/(name+'.glb')
    stage=path.with_suffix('.tmp.glb')
    stage.write_bytes(data)
    verify(name,stage)
    if validate:validate(stage,doc)
    if publish:os.replace(stage,path)

def verify(name,path=None):
    path=path or OUT/(name+'.glb')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(path),merge_vertices=False)
    objects=bpy.context.scene.objects
    assert required[name]<=set(objects.keys())
    morphs=[];tri=0;pts=[]
    for o in objects:
        assert o.type in ('MESH','EMPTY')
        assert (o.matrix_world.to_3x3()@V((0,-1,0))-V((0,-1,0))).length<1e-5
        if o.name in nodes:
            x,y,z=nodes[o.name][0]
            assert (o.location-V((x,-z,y))).length<.0001
        if o.type=='MESH':
            tri+=len(o.data.loop_triangles)
            if o.data.shape_keys:morphs.extend(o.data.shape_keys.key_blocks.keys())
            assert len(o.data.color_attributes)
            o.data.color_attributes[0].name='Color'
            for v in o.data.vertices:
                x,z,y=o.matrix_world@v.co;pts.append((x,y,-z))
    print('Nodes',list(objects.keys()),'Morphs',morphs,'triangles',tri,'bytes',path.stat().st_size,
          'bbox',list(map(min,zip(*pts))),list(map(max,zip(*pts))))
    if nodes:assert tri==count()

def tile(p,size,c,r=.025,angle=0,axis='Z'):
    """Single-chamfer inlays with custom normals on the six broad faces."""
    import itertools
    m=Matrix.Rotation(angle,3,axis)
    h=V(size)*.5;r=min(r,min(h)*.93)
    v=[];n=[];f=[];idx={}
    for sign in itertools.product([-1,1],repeat=3):
        for i in range(3):
            idx[sign,i]=len(v)
            v.append(V(p)+m@V([s*(h[j]-(0 if j==i else r)) for j,s in enumerate(sign)]))
            n.append(m@V([s if j==i else 0 for j,s in enumerate(sign)]))
        f.append([idx[sign,i] for i in range(3)])
    for i in range(3):
        j=(i+1)%3;k=(i+2)%3
        for s in [-1,1]:
            q=[sign for sign in itertools.product([-1,1],repeat=3) if sign[i]==s]
            f.append([idx[q[t],i] for t in [0,1,3,2]])
            for t in [-1,1]:
                a,b=[sign for sign in q if sign[j]==t]
                f.append([idx[a,i],idx[b,i],idx[b,j],idx[a,j]])
    for q in f:
        a,b,d=[v[t] for t in q[:3]]
        if (b-a).cross(d-a).dot(a-V(p))<0:q.reverse()
    mesh(v,f,c,n)
def hoop(p,r,w,c,n=20,axis='Z',ratio=1):
    m=Matrix.Rotation(pi/2 if axis=='Y' else 0,3,'X')
    cord([V(p)+m@V((r*cos(tau*i/n),r*ratio*sin(tau*i/n),0)) for i in range(n+1)],w,c,6)

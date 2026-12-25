"""Sculpt in right-handed display coordinates X right, Y up, Z toward camera."""
import bpy
from math import *
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from functools import lru_cache

parts = {}
inks = {}
sides = [(1,'L'),(-1,'R')]
milk='FFE8C9'
pink='FA9792'
ink='3F2025'
bean='24151C'
honey='FFCA76'
berry='CE4057'

@lru_cache(None)
def rgb(h):
    return V([((v/255+.055)/1.055)**2.4 if v>10 else v/3294.6 for v in bytes.fromhex(h)])

def mix(a,b,t):
    return rgb(a).lerp(rgb(b),max(0,min(1,t)))

class Part:
    def __init__(self,name,parent,pivot):
        parts[name]=self
        self.folds=set()
        self.name,self.parent,self.pivot=name,parent,V(pivot)
        self.v,self.f,self.c,self.m,self.targets=[],[],[],[],{}
    def vertex(self,p,c):
        self.v.append(V(p))
        self.c.append(rgb(c) if isinstance(c,str) else V(c))
        return len(self.v)-1
    def poly(self,ids,m):
        self.f.append(ids)
        self.m.append(m)
    def morph(self,key,start,fn,end=None):
        dest=self.targets.setdefault(key,{})
        for j in range(start,len(self.v) if end is None else end):
            dest[j]=V(fn(*self.v[j]))
    def link(self,a,b,m):
        n=max(len(a),len(b))
        for i in range(n):
            self.poly(list(dict.fromkeys([a[i%len(a)],a[(i+1)%len(a)],b[(i+1)%len(b)],b[i%len(b)]])),m)
    def rings(self,rows,n,fn,c,m=0):
        old=None
        for j,row in enumerate(rows):
            ids=[]
            for i in range(1 if row[1]==0 else n):
                a=tau*i/n
                p=fn(row,a)
                ids.append(self.vertex(p,c(*p,j) if callable(c) else c))
            if old:self.link(old,ids,m)
            old=ids
    def loft(self,rows,c,n=14,m=0,warp=None):
        # y, radius X, radius Z, centre X, centre Z
        def pt(r,a):
            y,x,z,u,w=r
            p=(u+x*sin(a),y,w+z*cos(a))
            return warp(*p) if warp else p
        self.rings(rows,n,pt,c,m)
    def plum(self,center,r,c,n=12,k=7,warp=None,m=0):
        x,y,z=center
        rows=[]
        for j in range(k+1):
            a=pi*(j/k-.5)
            q=cos(a) if 0<j<k else 0
            rows.append((y+r[1]*sin(a),r[0]*q,r[2]*q,x,z))
        self.loft(rows,c,n,m,warp)
    def sweep(self,path,c,n=8,m=0,up=(0,0,1)):
        # Parallel-transport the section frame along a curved spine.
        rows=[]
        axis=V(up)
        for j,p in enumerate(path):
            t=(V(path[min(j+1,len(path)-1)][:3])-V(path[max(j-1,0)][:3])).normalized()
            if abs(t.dot(axis))>.999:axis=V((1,0,0)) if abs(t.x)<.9 else V((0,1,0))
            b=t.cross(axis).normalized()
            axis=b.cross(t)
            rows.append((V(p[:3]),p[3],axis,b,p[-1]))
        self.rings(rows,n,lambda r,a:r[0]+r[2]*(cos(a)*r[4])+r[3]*(sin(a)*r[1]),c,m)

def build(scale):
    # Hemispherical visibility bake in rest pose with short-range falloff.
    vs,fs=[],[]
    for p in parts.values():
        fs.extend([[i+len(vs) for i in f] for f in p.f])
        vs.extend(p.v)
    tree=BVHTree.FromPolygons(vs,fs)
    dirs=[]
    for i in range(28):
        a=i*2.39996323
        r=sqrt((i+.5)/28)
        dirs.append((r*cos(a),r*sin(a),sqrt(1-r*r)))
    for j,(name,rough) in enumerate([('Wool',.88),('Glass buttons',.23),('Catchlight',.4),('Thread',.68)]):
        mat=bpy.data.materials.new(name)
        mat.use_nodes=True
        nodes=mat.node_tree.nodes
        bs=nodes.get('Principled BSDF')
        bs.inputs['Roughness'].default_value=rough
        attr=nodes.new('ShaderNodeVertexColor')
        attr.layer_name='Color'
        mat.node_tree.links.new(attr.outputs[0],bs.inputs[0])
        if j==2:
            bs.inputs['Emission Color'].default_value=(1,.97,.86,1)
            bs.inputs['Emission Strength'].default_value=.45
        inks[j]=mat
    def xyz(v):return V((v.x,-v.z,v.y))*scale
    for name,p in parts.items():
        d=bpy.data.meshes.new(name) if p.v else None
        obj=bpy.data.objects.new(name,d)
        bpy.context.collection.objects.link(obj)
        p.obj=obj
        if p.parent:
            par=parts[p.parent]
            obj.parent=par.obj
            obj.location=xyz(p.pivot-par.pivot)
        if not d:continue
        d.from_pydata([xyz(v-p.pivot) for v in p.v],[],p.f)
        slots=sorted(set(p.m))
        for i in slots:d.materials.append(inks[i])
        for poly,i in zip(d.polygons,p.m):
            poly.use_smooth=True
            poly.material_index=slots.index(i)
        d.update()
        colors=d.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
        for i,(v,co,base) in enumerate(zip(d.vertices,p.v,p.c)):
            n=V((v.normal.x,v.normal.z,-v.normal.y))
            a=n.orthogonal().normalized()
            b=n.cross(a)
            ao=0
            for x,y,z in dirs:
                dist=tree.ray_cast(co+n*.04,a*x+b*y+n*z,10)[3]
                if dist is not None:ao+=1-dist/10
            if i in p.folds:ao=3
            value=(1-.43*ao/len(dirs))*(.95+.085*n.y+.06*(co.y/100-.5))
            colors.data[i].color=(*[min(1,t*value) for t in base],1)
        if p.targets:
            obj.shape_key_add(name='Basis')
            for key,changes in p.targets.items():
                sk=obj.shape_key_add(name=key,from_mix=False)
                for i,v in changes.items():sk.data[i].co=xyz(v-p.pivot)
        print(name,len(p.v),sum(len(f)-2 for f in p.f),*p.targets)
    bpy.context.view_layer.update()

def init():
    Part('Root',None,(0,0,0))

def height():
    return max(v.y for p in parts.values() for v in p.v)

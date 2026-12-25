"""Check packed glTF attributes and morph deltas directly in the shipping files."""
import json
import struct
from pathlib import Path
from math import isfinite

def audit(name):
    data=Path('public/models',name+'.glb').read_bytes()
    magic,version,size,length,kind=struct.unpack_from('<4sIII4s',data)
    assert magic==b'glTF' and version==2 and size==len(data)<=600000 and kind==b'JSON'
    g=json.loads(data[20:20+length])
    buf=memoryview(data)[28+length:]
    def read(idx):
        a=g['accessors'][idx]
        dim={'VEC3':3,'VEC4':4,'SCALAR':1}[a['type']]
        def unpack(desc,component,n,d):
            v=g['bufferViews'][desc['bufferView']]
            off=v.get('byteOffset',0)+desc.get('byteOffset',0)
            fmt=struct.Struct('<'+{5126:'f',5125:'I',5123:'H',5121:'B'}[component]*d)
            stride=v.get('byteStride',fmt.size)
            return [fmt.unpack_from(buf,off+i*stride) for i in range(n)]
        vals=unpack(a,a['componentType'],a['count'],dim) if 'bufferView' in a else [(0,)*dim]*a['count']
        if 'sparse' in a:
            s=a['sparse']
            ids=unpack(s['indices'],s['indices']['componentType'],s['count'],1)
            raw=unpack(s['values'],a['componentType'],s['count'],dim)
            for (i,),v in zip(ids,raw):vals[i]=v
        return vals
    assert 'extensionsRequired' not in g and 'images' not in g
    assert len(g['materials'])<=6 and len(g['buffers'])==1 and 'uri' not in g['buffers'][0]
    tris=0
    eyes=set()
    surfaces=[]
    closed=[]
    def above(x,y,z,a,b,c):
        # Orthographic depth against a triangle, in Head's joint space.
        if x<min(a[0],b[0],c[0]) or x>max(a[0],b[0],c[0]):return False
        if y<min(a[1],b[1],c[1]) or y>max(a[1],b[1],c[1]):return False
        ux,uy=b[0]-a[0],b[1]-a[1]
        vx,vy=c[0]-a[0],c[1]-a[1]
        d=ux*vy-uy*vx
        if abs(d)<1e-12:return False
        u=((x-a[0])*vy-(y-a[1])*vx)/d
        v=(ux*(y-a[1])-uy*(x-a[0]))/d
        return min(u,v,1-u-v)>=-1e-6 and a[2]*(1-u-v)+b[2]*u+c[2]*v>z
    for m in g['meshes']:
        keys=m.get('extras',{}).get('targetNames',[])
        for p in m['primitives']:
            assert p.get('mode',4)==4
            tris+=g['accessors'][p['indices']]['count']//3
            attrs=p['attributes']
            pos=read(attrs['POSITION'])
            colors=read(attrs['COLOR_0'])
            assert len(set(colors))>1
            assert len(pos)==len(colors)==len(read(attrs['NORMAL']))
            mat=g['materials'][p['material']]['name']
            def add_surface(points):
                ids=iter(read(p['indices']))
                surfaces.extend((points[i],points[j],points[k]) for (i,),(j,),(k,) in zip(ids,ids,ids))
            if m['name']=='Head':add_surface(pos)
            if not keys:continue
            changes={key:read(t['POSITION']) if 'POSITION' in t else [(0,0,0)]*len(pos) for key,t in zip(keys,p['targets'])}
            assert all(isfinite(c) for vs in changes.values() for v in vs for c in v)
            if m['name']=='Body':
                dx=changes['inhale']
                expansion=max(abs(d[0]/v[0]) for v,d in zip(pos,dx) if abs(v[0])>.01)
                assert .12<=expansion<=.18
            if m['name']=='Face':
                assert set(changes)==set('blinkL blinkR smile surprise sleepy'.split())
                if mat in ['Thread','Wool']:
                    add_surface([tuple(a+b+c for a,b,c in zip(v,l,r)) for v,l,r in zip(pos,changes['blinkL'],changes['blinkR'])])
                for sign,key in [(1,'blinkL'),(-1,'blinkR')]:
                    for v,d in zip(pos,changes[key]):
                        if sign*v[0]<0:assert max(map(abs,d))<1e-6
                        elif g['materials'][p['material']]['name'] in ['Glass buttons','Catchlight']:
                            closed.append(tuple(a+b for a,b in zip(v,d)))
                            eyes.add(key)
    exposed=sum(not any(above(*pt,*tri) for tri in surfaces) for pt in closed)
    print(name,'closed eye vertices uncovered',exposed,'of',len(closed))
    assert not exposed and len(eyes)==2 and tris<=8000
    print(name,tris,size,len(g['materials']),f'{expansion:.2%}',[n['name'] for n in g['nodes']])

if __name__=='__main__':
    import sys
    for guest in sys.argv[1:] or 'pip curl bramble olive tofu mochi'.split():
        audit(guest)

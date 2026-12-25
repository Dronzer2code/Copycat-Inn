from .clay import *

def mask(p,y,z,w,h,d,c,pear=.13,n=24,k=14):
    def warp(X,Y,Z):
        v=(Y-y)/h
        return X*(1-pear*v),Y,Z
    p.plum((0,y,z),(w,h,d),c,n,k,warp)
    def surface(X,Y):
        v=(Y-y)/h
        u=X/(w*(1-pear*v))
        return z+d*sqrt(max(.01,1-u*u-v*v))
    return surface

def patch(p,x,y,w,h,surf,depth,c,n=14,k=3,m=0,bury=.14,shape=None):
    def pos(row,a):
        r=row[1]
        X,Y=x+w*r*sin(a),y+h*r*cos(a)
        if shape:X,Y=shape(X,Y,r)
        return X,Y,surf(X,Y)+depth*sqrt(max(0,1-r*r))-(bury if r==1 else 0)
    p.rings([(0,sin(pi*.5*j/k)) for j in range(k+1)],n,pos,c,m)

def face(head,surf,y,gap,r,scale=1,kind='pip',skin=milk,brow='8C5036'):
    s=scale
    f=Part('Face','Head',head.pivot)
    beak=kind=='olive'
    for sign,lr in sides:
        x=sign*gap
        # Puffy velvet cheeks shift the embroidered blush and little freckles.
        cx=x+sign*r*(1.03 if beak else .88)
        cy=y-(1.39 if beak else 1.21)*r
        a=len(f.v)
        patch(f,cx,cy,r*.86,r*.48,surf,.7*s,lambda X,Y,Z,j:mix('F78381','FFC1A3',j*.32),12,3,bury=.04)
        for dx,dy in [(-.24,.03),(.15,.11)]:
            patch(f,cx+dx*r,cy+dy*r,.34*s,.32*s,surf,.86*s,'FFE3BB',6,1,bury=-.62*s)
        f.morph('smile',a,lambda X,Y,Z:(X,Y+1.55*s,Z+surf(X,Y+1.55*s)-surf(X,Y)+.22*s))
        # Eye dome, two catchlights, and a separate round upper lid seam.
        a=len(f.v)
        def glass(X,Y,Z,j):return mix('20151C','754131',max(0,(y-Y)/r)**2)
        patch(f,x,y,r,r*1.09,surf,r*.52,glass,16,4,1)
        for dx,dy,size in [(-.28,.39,.235),(.34,-.25,.104)]:
            def lens(X,Y):
                return surf(X,Y)+r*.52*sqrt(max(.01,1-((X-x)/r)**2-((Y-y)/(r*1.09))**2))
            patch(f,x+dx*r,y+dy*r,size*r,size*r,lens,.13*s,'FFFAE8',10,2,2,-.03*s)
        def closed(X):return y+r*(.35*((X-x)/r)**2-.24)
        f.morph('blink'+lr,a,lambda X,Y,Z:(X,closed(X)+.014*(Y-y),surf(X,closed(X))-.48*s))
        a=len(f.v)
        arc=[]
        for i in range(11):
            u=pi*(i/10-.5)
            X=x+r*1.04*sin(u)
            Y=y+r*(.06+1.04*cos(u))
            arc.append((X,Y,surf(X,Y)+.09*s,(.40+.23*cos(u))*s if i not in (0,10) else 0))
        f.sweep(arc,bean,7,3)
        f.morph('blink'+lr,a,lambda X,Y,Z:(X,closed(X)+(Y-y-r*(.06+1.04*sqrt(max(0,1-((X-x)/(1.04*r))**2))))*.65,
            Z+surf(X,closed(X))-surf(X,Y)+.24*s))
        # A folded felt lid unfurls above the lash line as the eye shuts.
        # The open fold sits just beneath the forehead.
        prev=None
        dest=f.targets['blink'+lr]
        for j in range(4):
            row=[]
            t=j/3
            for i in range(11):
                u=(i-5)/5
                X=x+u*r
                top=y+r*(.12+1.06*sqrt(max(0,1-u*u)))
                Y=top-.22*s*(1-t)
                idx=f.vertex((X,Y,surf(X,Y)-.39*s),skin)
                f.folds.add(idx)
                v=closed(X)*(1-t)+top*t
                dest[idx]=V((X,v,surf(X,v)+s*(1.02*(1-u*u)*sin(pi*t)-.15)))
                row.append(idx)
            if prev:
                for i in range(10):f.poly([prev[i],prev[i+1],row[i+1],row[i]],0)
            prev=row
        if not beak:
            a=len(f.v)
            by=y+1.68*r
            path=[]
            for i in range(7):
                t=i/3-1
                X=x+sign*t*2.18*s
                Y=by+s*(.45-.65*t*t-.34*t)
                path.append((X,Y,surf(X,Y)+.12*s,s*.73*sin(pi*i/6)**.5 if i not in (0,6) else 0))
            f.sweep(path,brow,6)
            def shift(dy):
                return lambda X,Y,Z:(X,Y+dy(X),Z+surf(X,Y+dy(X))-surf(X,Y))
            f.morph('sleepy',a,shift(lambda X:-1.5*s-.24*(X-x)*sign))
            f.morph('surprise',a,shift(lambda X:1.65*s))
            f.morph('smile',a,shift(lambda X:.65*s+.19*(X-x)*sign))
    ny=y-1.45*s
    my=ny-4.49*s
    if beak:
        ny=y-.9*s
        my=ny-5.31*s
    # The muzzle and lips share a curved foundation.
    def pad(X,Y):
        return surf(X,Y)+(1.52 if not beak else .48)*s*sqrt(max(0,1-(X/(8.9*s))**2-((Y-my)/(6.25*s))**2))
    patch(head,0,my,8.9*s,6.25*s,surf,(1.52 if not beak else .48)*s,'FFF2D7',20,5)
    def nose(X,Y,Z):
        return X*(1+.34*(Y-ny)/(s*(2.75 if beak else 1.72))),Y,Z
    head.plum((0,ny,pad(0,ny)+.68*s),V((2.48,2.75,2.22) if beak else (2.68,1.78,1.94))*s,
              'FBA52E' if beak else ('C65D64' if kind=='tofu' else '47262B'),12,6,nose,0 if beak else 1)
    a=len(f.v)
    params=[]
    def lips(u,v,mode):
        w,h,lift,dy={'rest':(3.18,.94,1.14,0),'smile':(6.55,2.62,2.67,-.98),
                     'surprise':(2.48,2.62,0,-.86),'sleepy':(2.14,1.06,.18,-.18)}[mode]
        X=u*w*s*(.79 if beak else 1)
        Y=my+s*(dy+h*v+lift*u*u)
        return V((X,Y,pad(X,Y)+s*(.51-.26*(u*u+v*v))))
    def pt(row,t):
        u,v=row[1]*sin(t),row[1]*cos(t)
        params.append((u,v))
        return lips(u,v,'rest')
    def mouth(X,Y,Z,j):
        u,v=params[-1]
        return mix('391724','F67577',max(0,min(1,(-v-.1-.35*u*u)*2.15)) if j<5 else 0)
    f.rings([(0,r) for r in [0,.29,.5,.71,.83,1]],20,pt,mouth,3)
    for key in ['smile','surprise','sleepy']:
        f.targets.setdefault(key,{}).update({a+i:lips(u,v,key) for i,(u,v) in enumerate(params)})
    return f

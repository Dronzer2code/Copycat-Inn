from .face import *
import random

def torso(y,h,w,d,c,z=0,warp=None):
    p=Part('Body','Root',(0,y-h*.63,z))
    def pear(X,Y,Z):
        q=1-.21*(Y-y)/h
        v=X*q,Y,z+(Z-z)*q
        return warp(*v) if warp else v
    p.plum((0,y,z),(w,h,d),c,20,12,pear)
    return p

def breath(p,y,h):
    def expand(x,v,z):
        a=.16*max(0,1-((v-y)/h)**2)
        return x*(1+a),v+a*.08*h,z*(1+a)
    p.morph('inhale',0,expand)

def feet(gap,h,w,d,c,z=0):
    for sign,lr in sides:
        x=sign*gap
        p=Part('Leg'+lr,'Body',(x,h*1.55,z))
        def toe(X,Y,Z):
            return X+.12*sign*Z,max(0,Y-.36*h*max(0,1-Y/h)),Z+.35*(h-Y)
        p.plum((x,h,z),(w,h,d),c,12,7,toe)

def mitten(x,top,tip,low,r,c,z,reach):
    for sign,lr in sides:
        p=Part('Arm'+lr,'Body',(x*sign,top,z))
        def gloved(X,Y,Z):
            t=(top-Y)/(top-low)
            return X+sign*((tip-x)*t+2*sin(pi*t)),Y,Z+reach*t
        p.plum((x*sign,(top+low)/2,z),(r,(top-low)/2+r*.56,r),c,12,8,gloved)

def ear(p,x,y,z,w,h,d,c,inside,tilt=.25):
    def bend(X,Y,Z):return X+tilt*(Y-y),Y,Z
    p.plum((x,y,z),(w,h,d),c,12,7,bend)
    p.plum((x,y,z+d*.61),(.66*w,.67*h,d*.46),inside,12,6,bend)

def quills(p,center,radii,rows,length):
    rng=random.Random(24)
    for j,(angle,count) in enumerate(rows):
        for i in range(count):
            a=tau*(i+.49*(j%2))/count+rng.uniform(-.038,.038)
            b=radians(angle+rng.uniform(-3,3))
            direction=V((sin(a)*sin(b),cos(a)*sin(b),-cos(b)))
            start=V(center)+V(radii)*direction
            drift=V((0,-.34,-.56)) if length<12 else V((-.26*cos(a),.26*sin(a),-.32))
            size=length*rng.uniform(.84,1.11)
            w=size*(.86 if angle<85 else .65)
            color=rng.choice(['743F33','90503A','844535','683730'])
            path=[(*start+size*(direction*t+drift*u),w*r) for t,u,r in
                  [(-.58,0,.72),(.10,.08,1),(.63,.73,.56),(.94,1.26,0)]]
            if p.name=='Head' or length>12:
                path.insert(-1,(*start+size*(direction*.86+drift*1.07),w*.24))
            p.sweep(path,lambda x,y,z,k:mix(color,'CB804E',max(0,k-1)*.15),6)

def scarf(p,y,w,d):
    def wrap(X,Y,Z):
        return X,Y+.089*X+1.25*sin(X*.13+Z*.06),Z
    for dy,r in [(0,4.1),(4.6,3.9)]:
        rows=[]
        for i in range(9):
            a=tau*i/8
            rows.append((y+dy+r*sin(a),w+r*cos(a),d+r*cos(a),0,0))
        p.loft(rows,lambda x,v,z,j:mix('9A263F','EC5263',.51+.42*sin(j*pi/4+.6)),22,warp=wrap)
    p.sweep([(-13,y+2,17,0,0),(-13,y,20,4,2.5),(-14,y-5,21,5,2.2),(-12,y-12,21,5,2.1),
             (-11,y-14,21,5,2.1),(-11,y-15.4,21,5,2.1),(-11,y-16.5,21,4.7,2),(-11,y-17.3,21,3.5,1.6),(-11,y-17.7,21,0,0)],
            lambda x,v,z,j:honey if j in [4,5] else berry,12)
    for i in range(5):
        X=2+i*3.7
        Z=22*sqrt(1-(X/25)**2)
        x,v,z=wrap(X,y,Z)
        p.sweep([(x-.5,v+.86,z+.24,0),(x,v,z,.36),(x+.5,v-.86,z-.18,0)],'FFAD83',5)
    p.plum((-13,y+1,20),(5.35,4.94,4.54),berry,10,6)

def pip():
    p=torso(25,22,22,19,lambda x,y,z,j:mix('A45A38',milk,(z-9)*.15))
    p.plum((0,31,-9),(24,24,17),'75442F',14,8)
    quills(p,(0,33,-9),(23,20,15),[(29,5),(62,8),(93,9)],9)
    breath(p,25,22)
    scarf(p,46,21,18)
    feet(11,7.3,8,10,'A7593B')
    mitten(19,37,19,21,5.5,'C27749',4,11)
    Part('Tail','Body',(0,19,-20)).plum((0,17,-22),(5,6,5),'BD764C',10,5)
    h=Part('Head','Body',(0,49,0))
    h.plum((0,70,-3),(33,26,25),'6A372B',20,12)
    quills(h,(0,71,-3),(32,25,23),[(23,5),(50,10),(79,12),(106,16)],10)
    surf=mask(h,70,8,31,22,23,lambda x,y,z,j:mix('EFAD70',milk,(z-6)/15))
    face(h,surf,68,12,4.8)
    for sign,lr in sides:
        e=Part('Ear'+lr,'Head',(sign*23,80,10))
        ear(e,sign*25.7,83.6,10,6,6.6,4.4,'C5794B','FA9A88',sign*.23)
    # A swept widow's peak.
    h.sweep([(-9,92,6,0),(-6,92,10,5,3),(-1,90,16,5,3),(2,87,20,3,2),(2,84,22,0)],'874533',10)

def curl():
    p=Part('Body','Root',(0,24,0))
    p.plum((0,46,0),(41,42,40),'66342B',20,12)
    quills(p,(0,46,0),(40,42,40),[(17,5),(42,11),(68,15),(94,18),(117,17),(139,14),(148,11)],13)
    for v in p.v:
        if v.y<13:v.y=13*exp((v.y-13)/13)
    def puff(x,y,z):
        a=.16*max(0,1-((y-46)/47)**2)
        return x*(1+a),y,z*(1+a*max(0,min(1,(34-z)/25)))
    p.morph('inhale',0,puff)
    feet(12,8,11,15,'9D5137')
    h=Part('Head','Body',(0,46,23))
    surf=mask(h,43,27,26,21,20,lambda x,y,z,j:mix('C17C49',milk,(z-31)/13))
    face(h,surf,42,11.6,5,1.13)
    for sign,lr in sides:
        e=Part('Ear'+lr,'Head',(sign*22,57,28))
        ear(e,sign*23,59,28,5,6,4,'C5794B','FA9A88',sign*.4)
        arm=Part('Arm'+lr,'Body',(sign*22,27,28))
        arm.plum((sign*14,30,39),(6.3,7,7.6),'CC7945',12,7)
    p.plum((0,25,34),(23,6.4,12),berry,20,8,lambda x,y,z:(x,y+.012*x*x,z-.013*x*x))
    for i in range(-2,3):
        x=i*3
        z=46-.025*x*x
        p.sweep([(x-.55,26,z,0),(x,25,z,.39),(x+.55,24,z-.22,0)],'FFBF88',6)
    Part('Tail','Body',(0,19,-24)).plum((0,16,-26),(6,6,6),'A25337',8,5)

def bobble(p,center,r,c):
    def tuft(x,y,z):
        u,v,w=V((x,y,z))-V(center)
        q=1+.052*cos(6*atan2(w,u)+v*.38)*cos(v*.86)
        return center[0]+u*q,y,center[2]+w*q
    p.plum(center,(r,r,r),c,18,10,tuft)

def bramble():
    fur='CC7836'
    p=torso(32,28,33,29,lambda x,y,z,j:mix('A75327','E99543',y/45))
    def belly(X,Y):
        v=(Y-32)/28
        q=1-.21*v
        return 29*q*sqrt(max(.01,1-v*v-(X/(33*q))**2))
    seam=len(p.v)
    patch(p,0,29,23,21,belly,1.65,lambda x,y,z,j:mix('FFC780','FFE0A2',y/47),24,8)
    p.folds.update(range(seam,len(p.v)))
    feet(16,8,10,13,'A95929')
    mitten(24,47,27,24,8.55,fur,5,14)
    Part('Tail','Body',(0,22,-23)).plum((0,22,-27),(7,7.5,7),fur,12,7)
    h=Part('Head','Body',(0,53,0))
    surf=mask(h,73,1,32,24,25,lambda x,y,z,j:mix('BB612A','EF9C48',j/11),.16,28,16)
    face(h,surf,71,13,4.75,1.19,'bramble','EB994C','713622')
    for sign,lr in sides:
        e=Part('Ear'+lr,'Head',(sign*24,86,1))
        e.plum((sign*27,87,7),(9,9.5,5),'BA652E',18,9)
        def inner(x,y):
            return 7+5*sqrt(max(.01,1-((x-sign*27)/9)**2-((y-87)/9.5)**2))
        patch(e,sign*27,87,5.9,6.2,inner,.68,'F29977',16,4,bury=-.01)
    blue='495787'
    light='9BB5D9'
    rows=[(0,87,-2,23,18),(0,89,-2,26,21),(0,91,-2,24,20),(1,94,-2,22,18),
          (3,97,-2,19,16),(7,100,-2,16,14),(12,102,-2,14,12),(18,103,-2,11,10),
          (24,103,-2,9,8),(30,101,-2,7,6),(37,98,-3,6,5),(41,95,-3,4),(43,91,-3,2),(43,89,-3,0)]
    bands=[]
    colors=[]
    for i,(a,b) in enumerate(zip(rows,rows[1:])):
        color=blue if i%4 in (0,1) else light
        if i and color!=colors[-1]:
            bands.append(tuple(.93*v+.07*w for v,w in zip(a,b)))
            colors.append(color)
        bands.append(b)
        colors.append(color)
    h.sweep([rows[0]]+bands,lambda x,y,z,j:colors[max(0,j-1)],24)
    tip=Part('CapTip','Head',(43,91,-3))
    bobble(tip,(43.5,85,-3),7.15,milk)
    h.loft([(89+4*sin(a*pi/6),24+3*cos(a*pi/6),21+3*cos(a*pi/6),0,-1) for a in range(13)],
           milk,32,warp=lambda x,y,z:(x,y+.1*x,z))
    for i in range(-7,8):
        a=i*.149
        x,z=27*sin(a),24*cos(a)-1
        y=89+.10*x
        h.sweep([(x-.55,y-2,z-.56,0),(x,y,z,.42),(x+.55,y+2,z-.56,0)],'D69E65',6)
    for sign,lr in sides:
        for i in [-1,0,1]:
            x=sign*16+i*3.5+sign*1.4
            parts['Leg'+lr].plum((x,6,12.86-i*i*.83),(.8,1.45,.84),'E99A56',8,4)
    for i in range(19):
        a=i*tau/19
        path=[]
        for t in [-.053,0,.053]:
            x,y=21.3*sin(a+t),29+19.4*cos(a+t)
            path.append((x,y,belly(x,y)+.5,0 if t else .44))
        p.sweep(path,'D28A50',5)
    breath(p,32,28)

def olive():
    chest='F6C785'
    p=torso(34,31,34,28,lambda x,y,z,j:mix('99502C',chest,(z-8)/11))
    def bib(x,y):
        v=(y-34)/31
        q=1-.21*v
        return q*28*sqrt(max(.01,1-v*v-(x/(34*q))**2))
    for j in range(3):
        for i in range(3+j%2):
            x=(i-1-j%2*.5)*10
            y=19+j*8+.019*x*x
            path=[]
            for k in range(7):
                u=k/3-1
                X,Y=x+u*3.6,y+u*u*2.3
                path.append((X,Y,bib(X,Y)+.05,0 if k in [0,6] else 1.04))
            p.sweep(path,'BF753E',6)
    breath(p,34,31)
    for sign,lr in sides:
        leg=Part('Leg'+lr,'Body',(sign*13,10,0))
        leg.plum((sign*13,6,2),(7,5,8),'E3842D',10,6)
        for i in range(-1,2):
            leg.plum((sign*13+i*4.5,3.6,7),(3.4,3.6,8-abs(i)),'FFA83C',9,6)
        wing=Part('Arm'+lr,'Body',(sign*29,46,0))
        wing.sweep([(sign*x,y,z,w,d) for x,y,z,w,d in
                    [(24,50,1,0,0),(26,48,2,5,9),(29,45,3,7,12),(32,40,4,8.7,14),(33,34,3,9,14),
                     (34,27,0,8,13),(34,22,-3,6,11),(33,17,-7,4,7),(32,14,-10,2,4),(31,13,-11,0,0)]],
                   lambda x,y,z,j:mix('6D3827','B46B3F',1-j/9),16)
        for i in range(3):
            x=sign*(39.3+1.9*sin(i*pi/2))
            y=32.-i*2
            z=9-i*7
            wing.sweep([(x-sign*3,y+10,z+2,0,0),(x-sign*1.1,y+6,z+1,3.1,4),
                        (x,y+1,z,3.3,5),(x,y-4,z-3,2.7,4.5),
                        (x-sign*.6,y-8,z-6,1.9,3),(x-sign*1.6,y-10,z-8,0,0)],
                       lambda X,Y,Z,j:mix('985432','DF9853',j/6),10)
    tail=Part('Tail','Body',(0,22,-20))
    for i in [-1,0,1]:
        tail.plum((i*8,18,-28),(6.5,5,13),'8C4B30',10,6,lambda x,y,z:(x-i*(z+28)*.25,y+.37*(z+28),z))
    h=Part('Head','Body',(0,48,0))
    base=mask(h,71,0,39,28,29,lambda x,y,z,j:mix('8C4329','C5793B',j/16),.06,28,16)
    def heart(x,y,r):
        return x,y-6*r*r*exp(-(x/6)**2)*max(0,(y-70)/22)
    patch(h,0,70,34,22,base,3.2,milk,44,9,shape=heart)
    def surf(x,y):
        return base(x,y)+3.2*sqrt(max(.01,1-(x/34)**2-((y-70)/22)**2))
    face(h,surf,70,15.3,7.45,1.22,'olive')
    specs=Part('Specs','Head',h.pivot)
    bronze='70392A'
    for sign,lr in sides:
        tuft=Part('Ear'+lr,'Head',(sign*25,87,0))
        tuft.sweep([(sign*x,y,z,w,d) for x,y,z,w,d in
                    [(22,82,0,0,0),(24,85,1,10,8),(27,91,0,8,6),
                     (33,94,-1,5,4),(40,96,-3,2,2),(43,98,-5,0,0)]],
                   lambda x,y,z,j:mix('A86335','673025',j/5),12)
        tuft.sweep([(sign*22,86,1,0),(sign*28,89,4,5),(sign*34,90,4,3),(sign*40,91,3,0)],'C68047',10)
        path=[]
        for i in range(29):
            t=tau*i/28
            x=sign*15.3+10.4*cos(t)
            y=70+11*sin(t)
            path.append((x,y,surf(x,y)+2.25,.83))
        specs.sweep(path,bronze,6,3)
        specs.sweep([(sign*25.7,70,26,1),(sign*31,71,20,.9),(sign*35,72,10,.9),(sign*36,72,6,0)],bronze,6)
    specs.sweep([(-5.4,71,34,.86),(-3,73.7,35,.83),(0,74.2,35,.83),(3,73.7,35,.83),(5.4,71,34,.86)],bronze,7)


def tofu():
    gold='EBA02C'
    butter='FFE197'
    p=torso(20,17,17.2,15,milk)
    def shirt(x,y,z):
        return x,y+.05*x,z
    p.loft([(10,14,13,0,0),(10,18,15,0,0),(11,19,16,0,0),(12,19,16,0,0),
            (13,19.1,16.1,0,0),(16,19,16.4,0,0),(22,18,15,0,0),
            (29,16,13,0,0),(34,13,11,0,0),(37,9,9,0,0)],lambda x,y,z,j:butter if j in (2,3) else gold,24,warp=shirt)
    for y,z in [(16,16.5),(21.4,15.32),(26.6,13.89)]:
        p.plum((0,y,z),(1.5,1.55,.84),'9D5034',10,5)
        p.plum((0,y,z+.59),(.8,.8,.4),butter,8,4)
    for sign,lr in sides:
        p.plum((sign*6,32.8,11.6),(6,3.5,2.6),butter,12,7,lambda x,y,z:(x,y+.24*sign*(x-sign*6),z-.36*sign*(x-sign*6)))
    for i in range(5):
        a=tau*i/5
        x,y=8.5+1.45*sin(a),21.5+1.45*cos(a)
        z=15.1*sqrt(1-(x/18)**2)-.23*(y-22)
        p.plum((x,y,z+.1),(.85,.85,.72),butter,8,4)
    p.plum((8.5,21.5,13.69),(1,1,.7),berry,8,4)
    breath(p,20,17)
    feet(9,6.2,6.8,9.7,milk)
    mitten(15,30,18,17,5.3,milk,3,9)
    for sign,lr in sides:
        arm=parts['Arm'+lr]
        arm.sweep([(sign*14,33,1,0),(sign*15.5,32,2,3.55),(sign*17,30.84,3,4.9),(sign*18,29,4,5.98),(sign*19,25,7,6.25),
                   (sign*19,23,8,6.38),(sign*19,21,9,6.28),(sign*19,20.4,9.5,5.76),(sign*19,20.5,9.6,4)],lambda x,y,z,j:butter if j>=4 else gold,14)
    bobble(Part('Tail','Body',(0,14,-12)),(0,14,-17),6.9,'FFF4D8')
    h=Part('Head','Body',(0,34,0))
    surf=mask(h,53,1,26.5,20.8,21,lambda x,y,z,j:mix('F2C18E','FFF1DA',.48+.45*j/8),.19,28,16)
    face(h,surf,51.5,10.7,3.98,.90,'tofu',milk,'B96D43')
    for sign,lr in sides:
        def tilt(x,y,z):
            t=(y-67)/34
            dx=t*(7 if sign==1 else 12)
            return x+sign*(11+dx),y-4*t*t*(sign<0),z+2+max(0,t-.5)**2*(21 if sign<0 else -12)
        root=Part('Ear'+lr,'Head',tilt(0,67,0))
        tip=Part('EarTip'+lr,root.name,tilt(0,83,0))
        for part,start,end in [(root,0,9),(tip,7,16)]:
            profile=[]
            for j in range(start,end+1):
                u=pi*j/16
                q=sin(u)**.91 if 0<j<16 else 0
                if part==root and j==9:q*=.80
                if part==tip and j==7:q*=.82
                profile.append((82-19*cos(u),7.2*q,4.88*q,0,0))
            if part==root:profile.append((89,0,0,0,0))
            else:profile.insert(0,(75,0,0,0,0))
            def lining(x,y,z,j):
                u=pi*(j+start-int(part==tip))/16
                t=(15-19*cos(u))/34
                depth=z-2-max(0,t-.5)**2*(21 if sign<0 else -12)
                return mix('FFF0D4','F79E99',max(0,min(1,(depth-3.27)*1.5)))
            part.loft(profile,lining,24,warp=tilt)
            part.folds.update(range(len(part.v)))


def mochi():
    rust='EA6929'
    teal='248F8F'
    sea='49B6AC'
    p=torso(24,21,20,17,lambda x,y,z,j:mix('D24C21','FF9136',y/45))
    def bib(x,y):
        v=(y-24)/21
        q=1-.21*v
        return 17*q*sqrt(max(.01,1-v*v-(x/(20*q))**2))
    patch(p,0,26,12,15,bib,1.32,milk,22,7,shape=lambda x,y,r:(x*(1+.01*(y-26)),y))
    breath(p,24,21)
    feet(11,7.2,7.4,9.6,'63302A')
    mitten(15,36,18,20,5.8,lambda x,y,z,j:mix('663029',rust,(y-21)*.15),4,10)
    h=Part('Head','Body',(0,42,0))
    surf=mask(h,61,2,30,21,22,lambda x,y,z,j:mix('E34D1F','FF973D',j/14),.2,28,16)
    for sign,lr in sides:
        e=Part('Ear'+lr,'Head',(sign*20,74,1))
        def bend(x,y,z):
            return x+sign*(21+.36*(y-74)),y,z-.12*(y-74)
        e.loft([(65,0,0,0,0),(70,9,6,0,0),(75,10,7,0,0),(80,8.2,6,0,0),
                (87,5,4,0,0),(91,3.4,3,0,0),(94,1.7,1.5,0,0),(94.5,0,0,0,0)],
               lambda x,y,z,j:mix(rust,'5B2C2A',(y-83)/7),14,warp=bend)
        e.loft([(72,0,0,0,5),(75,6,2,0,5.4),(79,5.8,2.1,0,5.1),
                (84,3.6,1.7,0,4.4),(89,1,1,0,3.1),(90,0,0,0,2.6)],'FFA083',12,warp=bend)

    def masktop(x,y):
        return surf(x,y)+1.4*sqrt(max(0,1-(x/28)**2-((y-51-5.1*(x/28)**2)/9.5)**2))

    # One continuous pelt across the chin. Each column follows a meridian
    # of the pear-shaped head. Roll the hem into the wool behind the cheeks.
    previous=None
    for t in [0,.018,.065,.13,.20,.27,.33,.39,.45,.51,.57,.64,.73,.82,.91,.975,1]:
        row=[]
        for i in range(-22,23):
            a=radians(i*5)
            u=abs(a)
            top=60.5-.9*exp(-((u-.53)/.28)**2)+2.2*exp(-((u-1.04)/.39)**2)-9*(u/1.92)**5
            bottom=40.04+5.9*(u/1.92)**3
            y=bottom+(top-bottom)*t
            v=(y-61)/21
            q=sqrt(1-v*v)
            rim=min(1,t*19,(1-t)*27,(22-abs(i))*.65)
            falloff=2.65 if y<50.8 else 4.65
            tuft=exp(-((u-1.48)/.52)**2-((y-50.8)/falloff)**2)
            x=(30*(1-.2*v)*q+rim*(.37+2.68*tuft)-.9*(1-rim))*sin(a)
            z=2+22*q*cos(a)
            pad=masktop(x,y)-surf(x,y)
            z+=cos(a)*(rim*(.48+1.3*tuft)-1.1*(1-rim))+max(0,1-(u/1.1)**4)*max(0,pad-.48*cos(a))
            row.append(h.vertex((x,y,z),milk))
        if previous:
            for j in range(len(row)-1):
                h.poly([previous[j],previous[j+1],row[j+1],row[j]],0)
        previous=row
    face(h,masktop,60.5,12,4.16,1,'mochi','F47B34','793522')
    def tilt(x,y,z):return x,y+.097*x,z
    h.plum((0,74,-1),(22,16,19),teal,24,12,tilt)
    h.loft([(75+3.8*sin(i*pi/5),20.5+3*cos(i*pi/5),18+3*cos(i*pi/5),0,-1) for i in range(11)],sea,26,warp=tilt)
    for i in range(-7,8):
        a=i*.157
        x,z=23.5*sin(a),21*cos(a)-1
        y=75+.097*x
        h.sweep([(x-.75,y-2.6,z-.75,0),(x,y,z,.58),(x+.75,y+2.6,z-.75,0)],'99E7C8',7)
    bobble(h,(-2,95,-2),7.6,'86D3BB')
    tail=Part('Tail','Body',(0,15,-13))
    mid=Part('Tail2','Tail',(23,17,-24))
    tip=Part('Tail3','Tail2',(43,37,-18))
    tail.sweep([(0,15,-10,0),(4,15,-16,7),(12,15,-22,10),(21,16,-24,11.52),
                (27,19,-24,11),(33,24,-23,0)],'C74B23',18)
    mid.sweep([(14,15,-23,0),(19,16,-24,10.4),(25,18,-24,12.6),(31,21,-23,15),
               (37,26,-22,17),(41,33,-20,17),(43,39,-18,15.8),(44,47,-14,0)],
              lambda x,y,z,j:mix('D7531E','FF923A',(y-17)/18),20)
    tip.sweep([(39,28,-22,0),(42,34,-19,14),(44,39,-18,16.4),(46,46,-16,15),
               (48,53,-14,12.5),(49,60,-13,9),(48,66,-12,5.4),(46,70,-12,2.8),(42,73,-12,0)],
              lambda x,y,z,j:mix('FF882D',milk,(y-36)/7),20)
    for v in tip.v:
        if v.y>48:
            t=sin(6*atan2(v.z+14,v.x-48)+v.y*.095)
            q=1+.065*t*sin(pi*(v.y-48)/24)
            v.x=48+(v.x-48)*q
            v.z=-14+(v.z+14)*q

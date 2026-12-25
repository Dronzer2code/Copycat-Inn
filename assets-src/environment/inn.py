from lib.clay import *
import lib.clay as clay
import sys
from lib.details import *
from lib.walk import *
def star(p,r,c,points=5):
    v=[V(p)+V((0,0,.034))]
    for i in range(points*2):
        a=i*pi/points
        v.append(V(p)+V((sin(a),cos(a),0))*r*(.55 if i%2 else 1))
    v.append(V(p)-V((0,0,.032)))
    mesh(v,[[a,*([i%(points*2)+1,i] if not a else [i,i%(points*2)+1])] for a in [0,len(v)-1] for i in range(1,points*2+1)],c)
def paw(x,y,z,s):
    puff((x,y,z),(.39*s,.29*s,.09*s),pink,12,6)
    for i in [-1.5,-.5,.5,1.5]:
        puff((x+i*.265*s,y+(.51-.09*i*i)*s,z),(.125*s,.163*s,.08*s),pink,8,5,1,-i*.32)
node('Lodge')
box((0,-.43,-.93),(11.72,.58,4.88),snow,.285,seg=2)
for i in range(3):
    box((-3.36,-.08-.08*i,.16+.23*i),(1.88+.16*i,.16,.46),oak,.042)
floors()
ladder()
for i in [-1,1]:
    partition(i*1.68)
    x=i*5.04
    box((x,2.48,-1.38),(.16,4.96,2.76),wood)
    box((x,2.48,0),(.217,5.08,.18),oak,.046)
for i in [-1,1]:
    a=-i*.29
    for y,w,h,c in [(5.69,5.91,.26,dark),(5.94,6,.33,snow)]:
        box((i*2.765,y,-1.38),(w,h,3.46),c,.12,a,seg=2)
box((0,5.04,-1.38),(10.28,.16,2.76),wood)
shell()
box((-1.37,6.56,-1.84),(.69,1.79,.71),berry,.065)
box((-1.37,7.37,-1.84),(.84,.26,.87),dark,.08)
anchor('Smoke',(-1.37,7.54,-1.84))
lathe((0,5.93,.39),[(-.14,.71),(-.09,.8),(.08,.8),(.14,.71)],oak,28,'Z')
lathe((0,5.93,.54),[(-.026,.69),(.026,.67)],dark,28,'Z')
paw(0,5.76,.59,1.13)

accents=[teal,berry,sage,dusk,pink,'25817C']
for index,room in enumerate(rooms):
    cx=(index%3-1)*3.36;fy=2.56*(index//3)
    place((cx,fy,0));node('Lodge')
    c=accents[index]
    woodwork(index)
    if index:
        tile((0,1.2,-2.68),(3.2,2.4,.16),['D3B18E','EDBA87','B8C594','7885B1','DF9793','CEA371'][index])
        tile((0,.3,-2.57),(3.2,.6,.08),wood)
        tile((0,.62,-2.52),(3.2,.074,.105),oak)
    x=[0,.29,-.2,-.445,0,-.17][index]
    anchor('Stand_'+room,(x,0,-.54))
    lx=[-1.191,-1.18,1.17,1.18,-1.2,-1.2][index]
    ly=[1.919,1.88,1.46,1.626,1.38,1.44][index]
    anchor('Lamp_'+room,(lx,ly,-2.12))
    cord([(lx,ly+.22,-2.59),(lx,ly+.22,-2.22),(lx,ly,-2.22)],.046,dark)
    clay.mat=1
    lathe((lx,ly,-2.22),[(-.17,.125),(-.14,.19),(.13,.126),(.17,.098)],gold,12)
    clay.mat=0
    lathe((lx,ly,-2.22),[(-.19,.17),(-.14,.205),(-.118,.19)],brass)
    lamps(lx,ly,c,index)
    if index:
        bed(index,x,c)
        anchor('Bed_'+room,(x,.49,-1.69))
        tile((x,.195,-1.7),(1.68,.3,1.24),wood,.094)
        box((x,.365,-1.746),(1.66,.25,1.24),cream,.115,seg=2)
        tile((x,.562,-2.369),(1.73,.78,.157),c,.077)
        puff((x,.574,-2.251),(.586,.162,.055),cream,12,6,.54)
        tile((x,.292,-1.144),(1.677,.176,.108),c,.047)
    if room=='entry':
        anchor('DoorStep',(0,0,.085))
        doorway()
        node('Door',(-.75,.01,-2.32))
        box((0,.984,-2.317),(1.5,1.94,.137),teal,.061)
        lathe((0,1.405,-2.23),[(-.02,.398),(.061,.38)],brass,20,'Z')
        clay.mat=2
        lathe((0,1.405,-2.169),[(0,.314),(.033,.31)],snow,20,'Z')
        clay.mat=0
        puff((.55,.84,-2.189),(.097,.097,.096),gold)
        entry_detail()
        node('Lodge')
        foyer()
        tile((0,-.014,-1.563),(1.62,.02,.81),brass,.004)
        for i in range(3):cord([(-1.446+i*.222,1.5,-2.58),(-1.446+i*.222,1.5,-2.29)],.046,wood)
    if room=='hearth':
        fireplace()
        anchor('FireAnchor',(-1.074,.24,-1.92))
        box((-1.079,.645,-2.32),(.904,1.29,.5),'A35749',.09)
        box((-1.079,.48,-2.048),(.71,.872,.086),dark)
        box((-1.079,1.25,-2.29),(1.01,.14,.599),oak)

    if room=='pantry':
        pantry()
        box((.12,1.538,-2.39),(2.11,.093,.4),oak)
        for j in range(5):
            lathe((-.69+j*.347,1.584,-2.384),[(0,.11),(.04,.145),(.25,.144),(.29,.108),(.36,.11)], [berry,brass,teal,cream,berry][j])
        puff((1.21,.7,-2.009),(.327,.159,.191),brass)
        tile((1.2,.28,-2.05),(.65,.56,.648),oak)
        for j in range(3):puff((-1.28+.127*j,1.759,-2.38),(.092,.315,.085),sage,8,5,.96,.27*(j-1))
    if room=='moon':
        moonlight(star)
        lathe((-.51,1.51,-2.521),[(-.086,.61),(.082,.613),(.12,.571)],oak,32,'Z')
        clay.mat=2
        lathe((-.51,1.51,-2.4),[(0,.516),(.02,.51)],dusk,32,'Z')
        clay.mat=0
        node('Mobile',(.83,2.4,-1.47))
        for j in [-1,0,1]:
            h=2.024+j*.139
            cord([(.83,2.4,-1.47),(.83+j*.287,h,-1.47)],.009,cream)
            clay.mat=1
            star((.83+j*.287,h,-1.47),.127,gold)
        clay.mat=0
    if room=='quilt':
        patchwork(star)
        for i in range(5):
            for j in range(3):
                tile(((i-2)*.33,1.49+.33*(j-1),-2.532),(.33,.33,.11),[berry,cream,sage,gold][(i+2*j)%4])
        for j in range(5):tile((1.216,.071+.142*j,-2.028),(.622,.14,.48),[teal,berry,brass][j%3])
    if room=='attic':
        skylight(star)
        for i in [-1,1]:
            box((i*.959,1.996,-2.469),(1.55,.146,.183),wood,.037,-i*.48)
        clay.mat=2
        box((.15,1.795,-2.51),(.888,.761,.082),snow)
        clay.mat=0
        box((1.123,.33,-1.837),(.794,.62,.771),wood,.091)
        box((1.123,.68,-1.837),(.832,.214,.782),oak,.09)
    print(room,count())
export('inn',int(sys.argv[1]) if len(sys.argv)>1 else 24)


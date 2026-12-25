from lib.clay import *
import lib.clay as clay
import sys
def loop(p,r,w,c):
    cord([(p[0]+cos(i*pi/8)*r,p[1]+sin(i*pi/8)*r,p[2]) for i in range(17)],w,c,6)
for j,(height,width,c) in enumerate([(2.25,.675,'306365'),(1.71,.603,'466E59'),(1.31,.425,'397875')]):
    node('Tree'+str(j+1))
    lathe((0,0,0),[(0,.124),(.049, .136),(.45,.099)],wood,9)
    for i in range(3):
        w=width*(1-.218*i)
        y=height*(.146+i*.224)
        h=height*(.412 if i==2 else .372)
        for snowcap in [False,True]:
            profile=[(0,.88),(.062,1),(.18,.949),(.54,.55),(.758,.155)] if not snowcap else [(.16,.76),(.161,.951),(.24,.966),(.41,.746),(.86,.322),(.978,.208),(1.026,.096)]
            rows=[]
            for dy,r in profile:
                row=[]
                for k in range(12):
                    a=k*tau/12
                    wave=sin(a*4+i*1.35+j)+.46*sin(2*a+j)
                    radius=w*r*(1+.052*wave)
                    row.append((cos(a)*radius+.067*h*(dy**2)*(j-1),y+h*dy+wave*w*r*.117,-sin(a)*radius))
                rows.append(row)
            rings(rows,snow if snowcap else c)
print('trees',count())
node('LampPost')
lathe((0,0,0),[(0,.192),(.052,.199),(.098,.159),(.163,.11),(.266,.088),(.3,.062),(1.34,.055),(1.44,.134),(1.48,.226),(1.52,.223)],dark)
lathe((0,1.303,0),[(0,.071),(.048,.084),(.076,.071)],brass)
clay.mat=1
lathe((0,1.5,0),[(0,.156),(.085,.186),(.352,.204),(.4,.197)],gold,8)
clay.mat=0
for x in [-1,1]:
    for z in [-1,1]:cord([(x*.117,1.5,z*.117),(x*.153,1.919,z*.153)],.021,wood)
lathe((0,1.89,0),[(-.029,.242),(.016,.29),(.102,.167),(.203,.053)],dark)
lathe((0,1.89,0),[(.009,.26),(.038,.298),(.101,.253),(.214,.088),(.221,.042)],snow,14,wave=.067)
puff((0,2.147,0),(.065,.073,.065),brass)
node('Fence')
for h in [.155,.45]: tile((0,h,-.036),(1.92,.116,.091),oak)
for i in range(-3,4):
    x=i*.29;y=.63+.075*cos(i*2.06)
    tile((x,y/2,.045),(.177,y,.096),wood,.046)
    puff((x,y,.044),(.119,.07,.084),snow,8,5,.62)
node('Mug')
lathe((0,0,0),[(0,.09),(.014,.115),(.054,.132),(.22,.144),(.24,.142),(.244,.125),(.185,.121),(.058,.104)],berry,18,cap=False)
cord([(.113+.093*cos(i*pi/10),.136+.077*sin(i*pi/10),0) for i in range(-5,6)],.027,berry,8)
lathe((0,.205,0),[(0,.13),(.005,.129)],dark,18)
for i in [-1,1]:puff((.047*i,.217,.021*i),(.045,.03,.038),cream,8,5,.57)
for i in [-1,1]:puff((i*.019,.131,.137),(.026,.048,.009),cream,8,5,.7,-i*.61)
node('Pillow')
puff((0,.117,0),(.49,.136,.312),cream,16,8,.58,warp=lambda x,y,z:(0,.042*x*x+.023*z*z-.028*y*(1-x*x),0))
cord([(.492*sp(cos(a),.58),.14+.021*cos(a)**2,.312*sp(sin(a),.58)) for a in [j*pi/16 for j in range(33)]],.012,brass)
print('furniture',count())
for i,s in enumerate(sleep):
    node('Blanket_'+s)
    # Soft rolled throw, pivot against the front top edge of a 1.66-wide mattress.
    c=[berry,sage,dusk,'BD5363',teal][i]
    rows=[]
    colors=[]
    for j,(z,y) in enumerate([(-.12,0),(-.147,.039),(-.111,.091),(-.035,.094),(.046,.076),(.097,.034),(.114,-.091),(.114,-.163),(.105,-.192),(.061,-.203),(.037,-.152),(.024,0)]):
        row=[]
        for t in range(17):
            x=(t-8)/8
            fold=sin(12*x+i*.83)+.5*sin(19*x+i)
            row.append((x*.812,y+.007*fold-.026*x**6,z+.008*fold))
            colors.append([gold,cream,'A9BCE2',pink,'F2BF78'][i] if j in [1,7,8] else c)
        rows.append(row)
    # Surface winds across the bed then toward the viewer.
    v=sum(rows,[]);fs=[]
    for j in range(len(rows)):
        for t in range(16):
            a=j*17+t;b=(j+1)%len(rows)*17+t
            fs.append([a,b,b+1,a+1])
    for t in [0,16]:
        for indices in [[11,0,1,2,3,4,5],[11,5,6,7,8,9,10]]:
            fs.append([j*17+t for j in indices][::1 if t==16 else -1])
    mesh(v,fs,colors)
    for k in range(-3,4):
        x=k*.218
        t=x/.812
        fold=sin(12*t+i*.83)+.5*sin(19*t+i)
        pts=[]
        for j in range(5):
            a=pi*j/2+i*.24
            u=x+(.054*cos(a) if j else 0)
            y=-.05+(.058*sin(a) if j else 0)
            q=(u/.812+1)*8
            def surface(row):
                left=V(rows[row][int(q)])
                right=V(rows[row][int(q)+1])
                return left.lerp(right,q%1)
            top=surface(5);low=surface(6)
            z=top.lerp(low,(top.y-y)/(top.y-low.y)).z
            pts.append((u,y,z+(.005 if j else .018)))
        mesh(pts,[[0,j+1,(j+1)%4+1] for j in range(4)],[gold,cream,'A9BCE2',cream,gold][i])
print('blankets',count())
node('Candle')
lathe((0,0,0),[(0,.107),(.016,.156),(.04,.157),(.052,.134)],brass)
lathe((0,0,0),[(.047,.083),(.069,.101),(.278,.098),(.293,.091),(.274,.057)],cream,14,wave=.066)
cord([(0,.272,0),(.009,.339,0)],.009,dark)
clay.mat=1
puff((.006,.382,0),(.041,.081,.04),gold,10,6,1,warp=lambda x,y,z:(.025*y*y-.02*y*x,.009*y,-.018*y*z))
clay.mat=0
node('Guestbook')
box((0,.061,0),(.718,.12,.475),berry,.026)
for i in [-1,1]:
    box((.169*i,.132,0),(.329,.095,.436),cream,.041,-i*.07)
    for j in range(4):cord([(.169*i-.108,.183+i*.007,.073*j-.128),(.169*i+.108,.183-i*.007,.073*j-.128)],.005,oak,4)
tile((.113,.175,.159),(.071,.019,.228),berry,.008)
node('KeepAcorn')
puff((0,.129,0),(.12,.132,.109),oak,12,7,.94)
lathe((0,.18,0),[(-.022,.107),(-.009,.139),(.031,.138),(.078,.099),(.094,.038)],wood,14,wave=.048)
cord([(0,.26,0),(.002,.302,0),(.034,.332,0)],[.026,.02,.014],dark)
node('KeepHoneyJar')
lathe((0,0,0),[(0,.114),(.036,.149),(.157,.169),(.213,.151),(.249,.108),(.302,.11)],brass,16)
lathe((0,.261,0),[(-.044,.159),(.039,.141),(.065,.117)],berry,16,wave=.126)
lathe((0,.281,0),[(0,.15),(.023,.15)],cream)
puff((0,.136,.16),(.085,.065,.012),cream)
for i in [-1,1]:puff((i*.021,.154,.173),(.018,.028,.007),dusk,6,4,1,-i*.6)
puff((0,.131,.178),(.044,.021,.009),brass,8,4)
for i in [-1,1]:cord([(.012*i,.118,.186),(.012*i,.145,.186)],.004,dark,4)
node('KeepFeather')
for s in [-1,1]:
    puff((.027*s,.209,0),(.055,.177,.03),[teal,'89C2B1'][s>0],12,7,.9,-.36,warp=lambda x,y,z:(.046*y*y,.006*x,0))
cord([(-.004,0,.017),(-.013,.131,.033),(.021,.255,.033),(.106,.363,.019)],[.014,.013,.01,.004],cream)
for i in range(3):
    cord([(.003+.017*i,.156+.052*i,.034),(-.052+.018*i,.184+.052*i,.029)],[.008,.003],cream,5)
node('KeepCarrot')
lathe((0,0,0),[(0,.01),(.04,.036),(.23,.088),(.294,.084),(.318,.059),(.325,.026)],ember,12)
for i in [-1,0,1]:puff((i*.046,.386,0),(.034,.102,.038),sage,8,5,.82,-.52*i)
for i in range(3):
    cord([(-.026,.152+.055*i,[.058,.077,.08][i]),(.001,.155+.055*i,[.067,.083,.087][i]),(.028,.158+.055*i,[.061,.079,.083][i])],.0065,'C95A35',5)
node('KeepBell')
lathe((0,0,0),[(.027,.107),(.021,.145),(.049,.159),(.081,.127),(.166,.107),(.213,.093),(.251,.049),(.25,.02)],brass,16)
hoop((0,.073,0),.139,.011,wood,16,'Y')
hoop((0,.103,0),.125,.009,gold,16,'Y')
loop((0,.281,0),.055,.016,berry)
puff((0,.051,0),(.063,.051,.063),dark)
# Seat every loose piece exactly on its support plane after sculpting.
for label,(_,groups) in nodes.items():
    if label.startswith('Blanket_'):continue
    floor=min(p.y for v,_,_,_ in groups.values() for p in v)
    for v,_,_,_ in groups.values():
        for p in v:p.y-=floor
export('props',int(sys.argv[1]) if len(sys.argv)>1 else 28)

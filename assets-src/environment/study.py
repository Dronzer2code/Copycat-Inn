"""Study mode. Run with no options for verified atomic export.
Use --draft to keep study.tmp.glb for art review, or --view clock|snowman|items|all.
"""
from lib.clay import *
import lib.clay as clay
import sys
import argparse

parts=['Snowman'+s for s in ('Base','Middle','Head','Face','Arms','Scarf','Hat')]
required['study']={'StudyClock','ClockHand','ClockAnchor',*parts,'Snowball','Sled','SnowFort'}
pivot=(0,1.556,.212)
ink='392735'
red='C62F49'
pine='147B7D'
honey='E9A94C'
def disc(p,r,c,n):
    # Flat face normals avoid the radial shadow of a smooth-shaded cylinder cap.
    v=[(p[0]+r*cos(tau*j/n),p[1]+r*sin(tau*j/n),p[2]) for j in range(n)]
    mesh(v,[list(range(n))],c,[(0,0,1)]*n)

def clock():
    node('StudyClock')
    # Turned walnut plinth, little lantern let into the post, carved shoulders.
    lathe((0,0,0),[(0,.222),(.045,.233),(.096,.22),(.13,.171),(.183,.151),
        (.242,.13),(.36,.119),(.404,.17),(.45,.166),(.467,.134)],
        [dark,wood,wood,oak,brass,wood,wood,oak,oak,dark],12)
    clay.mat=1
    lathe((0,.451,0),[(0,.116),(.024,.125),(.308,.13),(.323,.119)],gold,10)
    clay.mat=0
    for dx in [-1,1]:
        for dz in [-1,1]:
            cord([(.09*dx,.43,.09*dz),(.107*dx,.79,.107*dz)],.024,dark,5)
    lathe((0,0,0),[(.76,.152),(.792,.186),(.851,.163),(.88,.124),(.976,.11),(1.06,.127)],
        [dark,wood,oak,brass,wood,wood],12)
    for i in [-1,1]:
        cord([(0,.824,0),(.155*i,.945,0),(.319*i,1.117,0)],[.065,.05,.07],oak,7)
    # Concentric raised bezel, inset cream dial and twelve solid hour batons.
    p=(0,pivot[1],0)
    lathe(p,[(-.168,.49),(-.123,.557),(.046,.577),(.111,.57),(.142,.537),(.159,.509),(.149,.472)],
        [wood,wood,dark,wood,honey,brass,wood],36,'Z',cap=False)
    disk=[(.49*cos(tau*j/36),p[1]+.49*sin(tau*j/36),-.168) for j in range(36)]
    mesh(disk,[list(range(35,-1,-1))],dark,[(0,0,-1)]*36)
    disc((0,p[1],.15),.475,cream,36)
    for i in range(12):
        t=i*pi/6
        tile((.409*sin(t),p[1]+.409*cos(t),.155),
            (.084 if i==0 else .048,.103 if not i else .079,.034),
            '245553' if i==0 else ink,.014,-t)
    # Four sunk brass tacks, aligned between the hour marks.
    for i in range(4):
        a=pi/4+i*pi/2
        puff((.517*sin(a),p[1]+.517*cos(a),.157),(.019,.019,.01),gold,6,4)
    # Small pad print below the hub.
    puff((0,1.348,.154),(.079,.054,.01),oak,10,5)
    for i in [-1.5,-.5,.5,1.5]:
        puff((i*.051,1.438-.019*i*i,.155),(.022,.028,.011),oak,6,4,.93,-i*.305)
    roof_start=len(nodes['StudyClock'][1][0][0])
    # Gabled eaves with a soft, sagging drift.
    for i in [-1,1]:
        box((i*.312,2.048,0),(.737,.119,.443),'843D38',.043,-i*.328)
        puff((i*.322,2.149,0),(.39,.085,.244),snow,14,6,.52,-i*.328,
             warp=lambda x,y,z:(0,.018*cos(5*x+.65*i)*z*z,0))
    # Set crown exactly to height after sculpting.
    verts=nodes['StudyClock'][1][0][0][roof_start:]
    scale=(2.30-1.88)/(max(p.y for p in verts)-1.88)
    for v in verts:
        v.y=1.88+(v.y-1.88)*scale
    # Tiny enamel lozenge at the centre of the lantern guard.
    for i in [-1,1]:
        cord([(0,.481,.115),(.066*i,.605,.131),(0,.736,.12)],.012,wood,5)
    puff((0,.605,.13),(.034,.046,.016),brass,7,4,.78)
    anchor('ClockAnchor',pivot)
    node('ClockHand')
    # Widened heel, soft point, extra offset in front of the minute marks.
    puff((0,.153,0),(.039,.199,.021),red,12,7,.57,
         warp=lambda x,y,z:(-.014*x*y,0,0))
    lathe((0,0,0),[(-.025,.057),(-.008,.071),(.021,.066),(.036,.046)],brass,12,'Z')
    puff((0,0,.036),(.034,.034,.014),gold,8,4)
    print('clock + hand',count())

def packed(pos,size,seed,n=16,l=9,k=.95):
    # Several frequencies at low amplitude keep the snowballs irregular in silhouette.
    def dent(x,y,z):
        f=.027*sin(4*x+seed)*cos(5*z+1.2*y)+.018*cos(6*y-seed+z)*sin(5*z-1)
        return (size[0]*(f*x+.038*y*y),size[1]*(y*f+.018*x*z),size[2]*z*f)
    puff(pos,size,snow,n,l,k,warp=dent)

def snowman():
    node(parts[0])
    packed((0,.239,0),(.348,.285,.319),1,20,12,.92)
    base=nodes[parts[0]][1][0][0]
    for v in base:
        if v.y<.042:v.y=max(0,(v.y-.014)*1.5)
    node(parts[1])
    packed((-.016,.596,0),(.268,.249,.252),2.4,16,9,.91)
    for x,y,z in [(-.027,.621,.249),(-.012,.507,.235)]:
        puff((x,y,z),(.033,.032,.022),dark,8,5,.69,.152)
    node(parts[2])
    packed((.006,.941,.007),(.261,.216,.232),5.7,22,12,.94)
    v,f,_,_=nodes[parts[2]][1][0]
    for q in v:
        if q.y>1.088:q.y-=max(0,.24*q.x+.012)*min(1,(q.y-1.088)/.047)
    surface=BVHTree.FromPolygons(v,f,all_triangles=True)
    def depth(x,y):
        return surface.ray_cast(V((x,y,1)),V((0,0,-1)))[0].z
    node(parts[3])
    for i in [-1,1]:
        x=.006+i*.102
        z=depth(x,.954)
        puff((x,.954,z),(.033,.041,.024),ink,10,6,.87,-i*.063)
        puff((x-.007,.966,z+.022),(.009,.011,.005),snow,6,4)
        cx=.006+i*.154
        puff((cx,.906,depth(cx,.906)+.001),(.044,.019,.012),pink,10,4,.9,i*.65,'Y')
    for i in range(-2,3):
        x=.006+i*.041
        y=.853+.008*i*i
        puff((x,y,depth(x,y)+.006),(.014,.014,.013),ink,7,4,.77,i*.23)
    cord([(.006,.915,.22),(.002,.917,.247),(-.025,.921,.313),(-.051,.932,.355),(-.057,.934,.363)],
         [.035,.039,.026,.013,.004],ember,9)
    print('body and face',count())
    node(parts[4])
    for i in [-1,1]:
        h=.82 if i<0 else .715
        cord([(.153*i,.598,0),(.29*i,.671,.011),(.399*i,.687,.012),(.506*i,h,.037)],
             [.028,.022,.021,.015],wood,7)
        cord([(.318*i,.674,.009),(.342*i,.769,.008),(.331*i,.794,.009)],[.018,.013,.008],wood,6)
        if i>0:
            cord([(.398,.69,.012),(.465,.762,.028),(.474,.795,.02)],[.017,.012,.008],wood,6)
            cord([(.438,.698,.02),(.489,.66,.03)],[.011,.006],wood,6)
    puff((-.546,.883,.044),(.071,.099,.052),red,10,6,.73,.46)
    puff((-.481,.889,.068),(.033,.058,.033),berry,8,5,.8,-.55)
    puff((-.504,.808,.041),(.084,.033,.062),cream,10,5,.6,.46)
    # Little embroidered star sewn onto the mitten.
    for j in range(3):
        a=j*pi/3+.25
        cord([(-.548+i*.03*cos(a),.883+i*.03*sin(a),.096) for i in [-1,1]],.005,cream,4)
    node(parts[5])
    lathe((0,.763,.007),[(-.077,.175),(-.058,.225),(-.03,.235),(.026,.228),(.052,.212),(.066,.183)],
        ['116264',pine,teal,pine,teal,pine],20,stretch=.97,wave=.031)
    for i in [0,1]:
        x=.19+i*.065
        puff((x,.594+.05*i,.197-.082*i),(.057,.182-.031*i,.038),pine,10,6,.53,.24+i*.088)
        for j in range(2):
            tile((x+.03,.461+i*.084+.032*j,.232-.082*i),(.105,.016,.015),gold if j else '8DD1BA',.005,.241)
    # Two-colour knit stitches and a ribbed welt.
    for k in range(-4,4):
        a=k*.209
        def stitch(u,y):
            return (.235*sin(u),y,.227*cos(u)+.007)
        cord([stitch(a-.07,.774),stitch(a,.748),stitch(a+.07,.774)],.0065,'81C6B5',4)
    node(parts[6])
    # Dented stovepipe with a felt band. The key sits on the front.
    place((.024,1.114,.014),-.126)
    lathe((0,0,0),[(-.025,.166),(-.019,.243),(.009,.25),(.026,.212),(.026,.15),
        (.102,.151),(.19,.17),(.214,.158),(.217,.102)],'343044',16,stretch=.91,wave=.024)
    lathe((0,.037,0),[(0,.153),(.008,.16),(.07,.16),(.076,.153)],berry,16,stretch=.928)
    hoop((-.049,.081,.154),.035,.01,gold,10)
    cord([(-.015,.081,.155),(.101,.082,.13)],.012,honey)
    for x in [.066,.092]:
        tile((x,.063,.157-x*.252),(.016,.036,.021),gold,.005)
    place()
    print('with accessories',count())

def toys():
    node('Snowball')
    packed((0,0,0),(.12,.12,.12),3.81,12,7,.96)
    ball=nodes['Snowball'][1][0][0]
    for axis in range(3):
        lo=min(p[axis] for p in ball)
        hi=max(p[axis] for p in ball)
        for p in ball:p[axis]=.24*((p[axis]-lo)/(hi-lo)-.5)
    node('Sled')
    for i in [-1,1]:
        x=i*.186
        cord([(x,.045,-.43),(x,.034,-.393),(x,.034,.244),(x,.05,.354),
              (x,.092,.416),(x,.167,.43),(x,.211,.391),(x,.216,.347)],
              [.021,.034,.034,.033,.031,.029,.022,.013],wood,7)
        for z in [-.224,.191]:
            tile((x,.11,z),(.059,.152,.068),brass,.018)
    for z in [-.228,.194]:
        tile((0,.174,z),(.495,.059,.075),wood)
    for i in range(-1,2):
        tile((i*.158,.214,-.029),(.151,.054,.76),oak)
    puff((0,.261,-.065),(.222,.059,.312),berry,12,6,.467)
    for s in [-1,1]:
        puff((0,.317,-.065+s*.148),(.019,.009,.019),honey,7,4,.85)
    cord([(-.19,.184,.403),(-.175,.05,.512),(-.12,.019,.6),(-.064,.017,.626),(.007,.017,.635),(.076,.017,.626),(.13,.02,.602),(.173,.047,.511),(.19,.184,.403)],.014,brass,6)
    runners=nodes['Sled'][1][0][0]
    floor=min(q.y for q in runners)
    for q in runners:q.y-=floor
    print('with sled',count())
    node('SnowFort')
    # Stagger the joints of two courses around a shallow arc.
    for layer,num in [(0,6),(1,5)]:
        for i in range(num):
            a=.74*(2*(i+.5)/num-1)
            w=1.801/num
            tile((1.2*sin(a),.113+.218*layer,.161-1.2*(1-cos(a))),
                (w,.226+.011*layer*sin(i*6.93),.294),snow,.049,a,'Y')
    cord([(-.357,.391,.108),(-.37,.796,.105)],.018,wood)
    puff((-.37,.8,.105),(.033,.034,.032),brass,7,4)
    # Wavy pennant with a narrow edge.
    vs=[(-.49,.769,.056),(-.49,.58,.056),(-.346,.62,.104),(-.225,.683,.073),(-.346,.733,.104)]
    vs=[(x+.121,y,z+.052) for x,y,z in vs]
    mesh(vs+[(x,y,z-.018) for x,y,z in vs],
        [[0,1,2,4],[4,2,3],[9,7,6,5],[8,7,9]]+[[i,i+5,(i+1)%5+5,(i+1)%5] for i in range(5)],berry)
    print('total',count())

def validate(stage,doc):
    assert stage.stat().st_size<=350000
    assert set(nodes)==required['study']
    assert all('translation' in o and not {'rotation','scale','matrix'}.intersection(o) for o in doc['nodes'])
    assert len(doc['nodes'])==len(doc['scenes'][0]['nodes'])==13
    assert all('children' not in o for o in doc['nodes'])
    assert not set(doc).intersection(('animations','cameras','textures','extensions'))
    assert all('COLOR_0' in p['attributes'] for m in doc['meshes'] for p in m['primitives'])
    for name,(p,g) in nodes.items():
        if name=='ClockAnchor':
            assert (p-V(pivot)).length<1e-6 and g is None
            continue
        assert not p.length
        points=[q for v,f,c,n in g.values() for q in v]
        assert all(abs(n.length-1)<1e-4 for v,f,c,ns in g.values() for n in ns),name
        lo=tuple(round(min(q[j] for q in points),4) for j in range(3))
        hi=tuple(round(max(q[j] for q in points),4) for j in range(3))
        print(name,sum(len(d[1]) for d in g.values()),lo,hi)
        if name in ['StudyClock','SnowmanBase','Sled','SnowFort']:assert abs(lo[1])<.001
        if name=='StudyClock':assert abs(hi[1]-2.30)<.002
        if name=='Snowball':assert lo==(-.12,)*3 and hi==(.12,)*3
        if name=='SnowmanHat':assert 1.33<hi[1]<1.37
        if name=='ClockHand':
            assert .35<hi[1]<.38 and abs(max(points,key=lambda v:v.y).x)<.015
            assert lo[2]+pivot[2]>.172
            # Sweep the complete disc of rotation through an upper bound on the hand's radius.
            radius=max(hypot(q.x,q.y) for q in points)
            assert radius<.37
            face=nodes['StudyClock'][1]
            for v,fs,_,_ in face.values():
                for f in fs:
                    pts=[v[j]-V(pivot) for j in f]
                    if max(p.z for p in pts)<lo[2]:continue
                    # Check separating directions on the dial plane, including the roof pitch.
                    flat=[p.xy for p in pts]
                    axes=flat+[(flat[j]-flat[j-1]).orthogonal() for j in range(3)]
                    assert any(min(s*p.dot(axis.normalized()) for p in flat)>radius
                               for s in (-1,1) for axis in axes),pts
            print('360 degree hand sweep clear, radius',round(radius,4))

def build(draft):
    clock()
    snowman()
    toys()
    export('study',28,validate=validate,publish=not draft)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--draft',action='store_true')
    parser.add_argument('--view',nargs='+')
    args=parser.parse_args()
    if args.view:
        from lib.study_preview import render
        render(parts,args.view,args.draft)
    else:build(args.draft)

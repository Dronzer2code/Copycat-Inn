"""Open circulation through the set. Coordinates in metres, +Z toward the viewer."""
from .clay import *

def arch(x,floor):
    # Elliptic soffit, two narrow bevels and honey-coloured reveals.
    # Each section traverses the arch from left face to right, then up and back.
    sections=[]
    for j in range(13):
        a=pi*j/12
        z=-.55-.53*cos(a)
        h=floor+1.45+.247*sin(a)
        sections.append([(x+u,v,z) for u,v in [
            (-.08,h+.108),(-.102,h+.081),(-.102,h+.028),(-.077,h),
            (.077,h),(.102,h+.028),(.102,h+.081),(.08,h+.108),
            (.08,floor+2.41),(-.08,floor+2.41)]])
    rings(sections,[oak,oak,oak,brass,brass,oak,oak,oak,wood,wood]*13,False)

def partition(x):
    tile((x,2.48,-1.954),(.16,4.96,1.612),wood)
    tile((x,2.48,-1.123),(.205,4.96,.086),oak)
    box((x,2.48,.039),(.207,5.08,.118),oak,.031)
    for floor in [0,2.56]:
        arch(x,floor)
        tile((x,floor+1.483,.037),(.248,.121,.114),wood)

def floorboard(x0,x1,z0,z1,c,y):
    tile(((x0+x1)/2,y,(z0+z1)/2),(x1-x0,.076,z1-z0),c,.013)

def floors():
    tile((0,-.09,-1.38),(10.24,.14,2.76),oak)
    # Through-cut both the upper slab and its planking.
    for x0,x1,z0,z1 in [(-5.12,-2.86,-2.76,0),(-1.79,5.12,-2.76,0),
                        (-2.86,-1.79,-2.76,-2.14),(-2.86,-1.79,-1.06,0)]:
        tile(((x0+x1)/2,2.47,(z0+z1)/2),(x1-x0,.14,z1-z0),wood,.012)
    for i in range(2):
        box((0,i*2.56-.08,.026),(10.34,.16,.11),wood)
        for j in range(5):
            c=['BB7D51',oak,'B9754B'][j%3]
            z0,z1=[(-.56,-.025),(-1.06,-.56),(-1.6,-1.06),(-2.14,-1.6),(-2.63,-2.14)][j]
            spans=[(-5.06,-2.86),(-1.79,5.06)] if i and j in (2,3) else [(-5.06,5.06)]
            if not i and j in (2,3):
                # Recess the muddy mat into the boards so it is a level walking surface.
                spans=[(-5.06,-4.17),(-2.55,5.06)]
                if j==2:floorboard(-4.17,-2.55,-1.158,z1,c,-.038)
                if j==3:floorboard(-4.17,-2.55,z0,-1.968,c,-.038)
            for l,r in spans:floorboard(l,r,z0,z1,c,i*2.56-.038)
    for x in [-2.846,-1.804]:
        tile((x,2.48,-1.6),(.028,.16,1.08),brass,.009)
    for z in [-1.067,-2.133]:
        tile((-2.325,2.48,z),(1.014,.16,.014),oak,.005)

def ladder():
    # Anchors on the climbing line. Rear rungs are just behind the guest's back.
    anchor('StairBottom',(-2.325,0,-1.59))
    anchor('StairTop',(-2.325,2.56,-1.59))
    for x in [-2.505,-1.986]:
        box((x,1.439,-2.196),(.097,2.878,.116),wood,.032)
        tile((x,2.735,-2.192),(.12,.278,.127),oak)
        puff((x,2.899,-2.195),(.076,.078,.075),gold,8,5)
    for i in range(10):
        tile((-2.246,.199+i*.254,-2.159),(.591,.087,.097),oak,.033)

def doorway():
    # Return jambs, wall pieces and casing only. The view through the centre is open.
    for side in [-1,1]:
        tile((side*1.171,1.2,-2.68),(.858,2.4,.16),'D3B18E')
        tile((side*1.171,.303,-2.559),(.858,.606,.103),wood)
        tile((side*1.171,.62,-2.519),(.858,.074,.105),oak)
        tile((side*.805,.998,-2.494),(.131,1.996,.174),dark)
    tile((0,2.174,-2.68),(1.52,.452,.16),'D3B18E')
    tile((0,2.018,-2.486),(1.794,.145,.174),dark)
    # Snow beyond the threshold, with the actual sky supplied by the world.
    puff((0,-.099,-3.041),(1.235,.099,.497),snow,12,5,.69)



"""Build Prince Alexander's single costume on Bramblemoon's child rig.
Run with Blender's Python module, numpy, scikit-image and the tools/ npm dependencies.
"""
from math import sin, cos, pi, tau, sqrt
from common import *
from human import build_human, finish, mix

reset()
paint = material('paint', vcol=True)
H = build_human('alexander', 'child', paint, hexc('ffcca0'), hexc('e89a6a'), hexc('ed8063'),
                dict(iris_cols=('a26733', '502916', '241411'), lash='28150e', brow='643315',
                     brow_w=.003, wing=.001, lash_weight=.055, iris=(.036, .049)), mouth_col='7e3a25')
body, head = H['body'], H['head']
decimate(H['face'], .52)
# Flatten the little smile into a thoughtful expression.
mouth = bpy.data.objects['smile']
for v in mouth.data.vertices:
    v.co.z -= .011 * (v.co.x / .026) ** 2

ruby, sapphire, ink = 'c31236', '18519a', '271923'
gold, light, bronze = 'e7a533', 'ffdf79', 'ac6116'
red, velvet, cream, leather = 'a8122a', '720922', 'fff2d9', '49261f'
parts = {}

def add(parent, obj, color):
    if callable(color):
        vertex_colors(obj, color)
    else:
        flat_color(obj, hexc(color))
    parts.setdefault(parent, []).append(obj)

def oval(parent, pos, size, color, seg=12, axes=None):
    add(parent, ellipsoid('detail', pos, size, paint, seg, axes), color)

def cord(parent, pts, radii, color, loop=False):
    add(parent, tube('trim', pts, radii, paint, 7, closed=loop), color)

def ring(parent, y, r, thickness, color, z=-.025):
    cord(parent, [(r*sin(a), y, z+r*cos(a)) for a in np.arange(32)*tau/32], thickness, color, True)

# A cropped cap, long at the nape, swept high above the brows. Separate pointed locks
# break up its silhouette, with a few strands curving back across the forehead.
def hair(u, v):
    a = u*tau
    b = v*(1.84-.64*cos(a)+.07*sin(7*a))
    r = sin(b)*(.28+.009*sin(13*a+b*2))
    return Vector((sin(a)*r, 1.207+.285*cos(b), -.032+cos(a)*r))

add(head, grid('hair', 64, 20, hair, paint, cap_end=True),
    lambda p,n: mix(hexc('3b2016'), hexc('844420'), .48+.22*sin(34*p.x+19*p.y)+.2*n.y))
for i in range(11):
    x = (i-5)*.046
    sweep = [-.06,-.075,-.06,-.09,-.083,-.075,-.052,.052,.065,.08,.055][i]
    y = [1.14,1.195,1.215,1.254,1.227,1.263,1.198,1.248,1.206,1.18,1.14][i]
    def lock(t):
        xx = x + sweep*(t-.48) + .023*sin(1.35*pi*t+i*.28)
        yy = 1.407*(1-t)+y*t+.01*sin(t*pi*2)
        return (xx, yy, sqrt(max(.006, .277**2-xx**2-(yy-1.205)**2))-.025+.013*sin(pi*t))
    cord(head, [lock(t) for t in np.linspace(0,1,7)], [.021,.038,.044,.043,.031,.015,.001],
         ['64361c','76411f','5a3019'][i%3])
for side in (-1,1):
    for j in range(4):
        z = .077-j*.07
        cord(head, [(side*x,y-j*.022,z) for x,y in [(.215,1.35),(.245,1.285),(.261,1.23),(.28,1.19),(.304,1.20)]],
             [.045,.055,.04,.018,.002], '713418' if j%2 else '854221')

# A chased gold circlet with eight pointed settings and alternating ruby and sapphire cabochons.
def circlet(u, v):
    a = tau*u
    r = .223+.014*v
    return Vector((r*sin(a), 1.387+v*(.052+.126*(1-abs((u*8+.5)%1-.5)*2)**2), r*cos(a)-.025))

crown = grid('crown', 96, 4, circlet, paint)
solidify(crown, .014)
add(head, crown, lambda p,n: mix(hexc('d58a1c'), hexc(light), min(1, (p.y-1.38)*8)))
ring(head, 1.395,.228,.012,light)
for i in range(8):
    a = tau*i/8
    normal = Vector((sin(a),0,cos(a)))
    for d,w,h,col in [(.233,.042,.055,light),(.244,.029,.041,sapphire if i%2 else ruby)]:
        oval(head, (d*sin(a),1.465,d*cos(a)-.025), (w,h,.015), col, 12, frame_from_normal(normal))
    oval(head, (.238*sin(a),1.566,.238*cos(a)-.025), (.013,)*3, light, 8)

# Gold damask, the diamond lattice worked directly into the velvet doublet.
def doublet(u,v):
    a = tau*u
    r = .153-.025*sin(pi*v)+.028*v**5
    return Vector((sin(a)*r, .845-.35*v, cos(a)*r*.82))

def weave(p,n):
    x, y = math.atan2(p.x*.82,p.z)*6/pi, (p.y-.5)*12
    d = min(abs((x+y)%1-.5),abs((x-y)%1-.5))
    return hexc(bronze if d<.06 else light if d<.16 else gold)

add(body, grid('brocade',48,24,doublet,paint,True,True),weave)
for y in [.76,.711,.662]:
    oval(body,(0,y,.116),(.014,.016,.015),bronze,10)
cord(body, [(sin(a)*.14,.611,.116*cos(a)) for a in np.arange(24)*tau/24], .024, leather, True)
oval(body,(0,.61,.137),(.04,.032,.012),light)
oval(body,(0,.61,.147),(.023,.017,.008),ruby)
for side, s in [('l',1),('r',-1)]:
    arm = H['arm_'+side]
    oval(arm,(s*.166,.766,0),(.074,.097,.085),red)
    cord(arm,[(s*.16,.731,0),(s*.162,.68,.008),(s*.158,.586,.014)],[.047,.043,.032],gold)
    oval(arm,(s*.16,.605,.015),(.044,.027,.044),cream)
    oval(arm,(s*.16,.627,.015),(.042,.009,.043),bronze)
    # Each boot and its breeches swing together from a hip pivot.
    x = .074*s
    leg = pivot('hip_'+side,(x,.51,0),body)
    shoe = bpy.data.objects['shoe_'+side]
    bpy.data.objects.remove(shoe, do_unlink=True)
    oval(leg,(x,.45,0),(.091,.106,.102),velvet)
    cord(leg,[(x,.44,0),(x,.31,0),(x,.08,0)],[.058,.049,.043],cream)
    cord(leg,[(x,.305,0),(x,.205,0),(x,.074,0)],[.066,.058,.051],leather)
    oval(leg,(x,.29,0),(.074,.032,.077), '653322')
    oval(leg,(x,.302,0),(.074,.009,.078),gold)
    oval(leg,(x,.066,.04),(.065,.064,.111),leather)
    oval(leg,(x,.023,.042),(.068,.021,.117),ink)
    oval(leg,(x,.093,.085),(.03,.02,.023),gold)

# Fluted mantle, open at the front, cut short enough to clear the heels.
cape = pivot('cape',(0,.847,-.06),body)
def drape(u,v):
    a = (2*u-1)*(2.61-.96*v**.55)
    r = .186+.144*v+.018*sin(9*a)*v
    return Vector((r*sin(a), .86-.715*v+.02*v*cos(9*a), -.035-.17*v-r*.78*cos(a)))

verts = [drape(i/48,j/16) for j in range(17) for i in range(49)]
faces = [(i,i+1,i+50,i+49) for i in range(49*16) if i%49!=48]
cloth = mesh_from('mantle',verts,faces,paint)
solidify(cloth,.012)
smooth(cloth)
add(cape,cloth,lambda p,n: mix(hexc(velvet),hexc('cb1931'), .56+.36*sin(31*p.x)))
for u in (0,1):
    cord(cape,[drape(u,v) for v in np.linspace(0,1,17)],.013,gold)
cord(cape,[drape(i/48,1) for i in range(49)],.021,cream)
oval(body,(0,.847,-.015),(.256,.088,.185),cream,28)
for i in range(18):
    a = tau*(i+.5)/18
    oval(body,(.248*sin(a),.832+.031*(i%2),.18*cos(a)-.015),(.011,.019,.011),ink,8)
for side in [-1,1]:
    oval(body,(.141*side,.823,.115),(.111,.064,.062),cream,16)
    for j in range(3):
        oval(body,(side*(.085+j*.05),.816+.021*(j%2),.173-.009*abs(j-1)),(.009,.016,.009),ink,8)
oval(body,(0,.82,.172),(.053,.055,.024),light)
oval(body,(0,.82,.19),(.034,.037,.017),ruby)

# One painted mesh per moving part. Preserve the independent eye and mouth pivots.
for parent, objects in parts.items():
    keep_parent(join(objects, parent.name+'_finery'), parent)
# Match the head-to-body ratio of the storybook princess, leaving space for the crown.
head.scale = (.86, .86, .86)
head.location.z += .036
finish('alexander',[('front',(0,.8,0),3.3,12,6)])

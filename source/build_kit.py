"""Original procedural fantasy architecture/environment assets. Blender 4.3+.
Run: blender -b -t 6 --python build_kit.py -- OUTPUT_DIR
No downloaded textures or copied game meshes. All dimensions in metres."""
import bpy, bmesh, math, random, json, os, sys, hashlib, pathlib
from mathutils import Vector, Matrix
from math import sin,cos,pi,sqrt
out=pathlib.Path(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else './output').resolve()
out.mkdir(parents=True,exist_ok=True)
for d in ['models','collision']: (out/d).mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
for mat in list(bpy.data.materials): bpy.data.materials.remove(mat)
random.seed(74010)
# sRGB hex to linear values so GLB carries the same surface color.
def linear(v): return v/12.92 if v<=0.04045 else ((v+0.055)/1.055)**2.4
def mat(name,h,rough=.8,metal=0):
    c=[linear(int(h[i:i+2],16)/255) for i in (0,2,4)]+[1]
    m=bpy.data.materials.new(name); m.diffuse_color=c; m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF'); bs.inputs['Base Color'].default_value=c
    bs.inputs['Roughness'].default_value=rough; bs.inputs['Metallic'].default_value=metal
    return m
M={}
for name,h,rough,metal in [
('mortar','a39a89',.96,0),('stone1','9a8b77',.91,0),('stone2','ac9d87',.9,0),('stone3','817662',.91,0),('stone4','b5a791',.89,0),('trim','c6b69a',.85,0),
('brick1','a17458',.91,0),('brick2','b08060',.9,0),('brick3','8d604e',.91,0),('roof1','a3543c',.84,0),('roof2','bd6849',.85,0),('roof3','8f4537',.86,0),('roof4','c27b55',.85,0),('roof5','a75a42',.85,0),
('wood','664731',.86,0),('wood2','8d6642',.88,0),('wood3','a97d51',.82,0),('wood4','543825',.88,0),('glass','50696a',.26,.05),('iron','424c4b',.48,.5),('fancy','d7bb7b',.48,.42),
('bark1','66513c',.9,0),('bark2','7f6549',.88,0),('bark3','4d4234',.91,0),('leaf1','5d7943',.87,0),('leaf2','76944d',.87,0),('leaf3','405f39',.9,0),('leaf4','9aa95f',.84,0),('moss','6e8649',.92,0),
('rock1','777770',.91,0),('rock2','909088',.9,0),('rock3','5d6360',.91,0),('dark1','444e53',.77,0),('dark2','565f62',.82,0),('dark3','6b7474',.83,0),('slate','808982',.78,0),
('flower1','526eb5',.86,0),('flower2','879ed8',.82,0),('flower3','7e79bd',.86,0),('pollen','e6c879',.87,0),('stem','567346',.89,0),('grass','899a62',.93,0),('soil','b09a76',.95,0),('paving','bcb09a',.92,0),('water','4a8a8e',.24,.12),('sand','c4ae86',.92,0),('cliff','5a655d',.93,0)]: M[name]=mat(name,h,rough,metal)
M['proxy']=mat('Collision proxy','ff9448',.75,0)
stone=['stone1','stone2','stone3','stone4']; roof=['roof1','roof2','roof3','roof4','roof5']; leaf=['leaf1','leaf2','leaf3','leaf4']; dark=['dark1','dark2','dark3']
# Rounded/beveled unit cube template. One mesh template, all batches are built in memory.
bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
bmesh.ops.bevel(bm,geom=list(bm.edges)+list(bm.verts),offset=.045,segments=1,affect='EDGES')
bm.verts.ensure_lookup_table(); bm.verts.index_update()
bev_v=[tuple(v.co) for v in bm.verts]; bev_f=[tuple(v.index for v in f.verts) for f in bm.faces]; bm.free()
bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1); bm.verts.ensure_lookup_table(); bm.verts.index_update()
ico_v=[tuple(v.co) for v in bm.verts]; ico_f=[tuple(v.index for v in f.verts) for f in bm.faces]; bm.free()
class Batch:
    def __init__(self): self.v=[]; self.f=[]
    def add(self,v,f):
        off=len(self.v); self.v.extend(v); self.f.extend(tuple(i+off for i in face) for face in f)
class Asset:
    def __init__(self,id,title): self.id=id; self.title=title; self.b={}; self.coll=[]; self.note=''
    def mesh(self,m,v,f): self.b.setdefault(m,Batch()).add(v,f)
    def box(self,m,c,s,rot=(0,0,0),bevel=False):
        if bevel: vs,fs=bev_v,bev_f
        else:
            vs=[(-.5,-.5,-.5),(.5,-.5,-.5),(.5,.5,-.5),(-.5,.5,-.5),(-.5,-.5,.5),(.5,-.5,.5),(.5,.5,.5),(-.5,.5,.5)]
            fs=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
        r=Matrix.Rotation(rot[2],3,'Z')@Matrix.Rotation(rot[1],3,'Y')@Matrix.Rotation(rot[0],3,'X')
        vv=[tuple(r@Vector((p[0]*s[0],p[1]*s[1],p[2]*s[2]))+Vector(c)) for p in vs]
        self.mesh(m,vv,fs)
    def tube(self,m,a,b,r1,r2=None,n=8):
        a,b=Vector(a),Vector(b); axis=(b-a).normalized(); q=axis.cross(Vector((0,0,1)))
        if q.length<.001:q=axis.cross(Vector((0,1,0)))
        q.normalize(); w=axis.cross(q); r2=r1 if r2 is None else r2
        vv=[tuple(c+r*(cos(2*pi*i/n)*q+sin(2*pi*i/n)*w)) for c,r in [(a,r1),(b,r2)] for i in range(n)]
        ff=[tuple(range(n-1,-1,-1)), tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
        self.mesh(m,vv,ff)
    def ico(self,m,c,s,rough=.09,seed=None):
        r=random.Random(seed) if seed is not None else random
        vv=[]
        for p in ico_v:
            k=1+r.uniform(-rough,rough); vv.append(tuple(c[i]+p[i]*s[i]*k for i in range(3)))
        self.mesh(m,vv,ico_f)
    def arch(self,m,cx,y,cz,r0,r1,dep,theta0,theta1,nseg=3):
        # annular sector extruded along Y, front and back; open centre
        v=[]
        for yy in [y-dep/2,y+dep/2]:
            for i in range(nseg+1):
                t=theta0+(theta1-theta0)*i/nseg
                for r in [r0,r1]:v.append((cx+r*cos(t),yy,cz+r*sin(t)))
        s=2*(nseg+1);f=[]
        for i in range(nseg):
            j=2*i
            f.extend([(j,j+1,j+3,j+2),(s+j+2,s+j+3,s+j+1,s+j),(j,j+2,s+j+2,s+j),(j+1,s+j+1,s+j+3,j+3)])
        f.extend([(0,s,s+1,1),(s-2,s-1,2*s-1,2*s-2)])
        self.mesh(m,v,f)
    def collider(self,c,s,kind='solid'):
        self.coll.append({'center_blender_m':list(c),'size_blender_m':list(s),'center_gltf_m':[c[0],c[2],-c[1]],'size_gltf_m':[s[0],s[2],s[1]],'kind':kind})
    def objs(self,prefix=''):
        objs=[]
        for m,b in self.b.items():
            if not b.v:continue
            mesh=bpy.data.meshes.new(self.id+'_'+m);mesh.from_pydata(b.v,[],b.f);mesh.update()
            o=bpy.data.objects.new(prefix+self.id+'__'+m,mesh);bpy.context.collection.objects.link(o);o.data.materials.append(M[m]);objs.append(o)
        return objs
assets=[]
def A(id,title):a=Asset(id,title);assets.append(a);return a
def stone_panel(a,c,width,height,depth,axis='x',z0=0,brick=False):
    # backing mortar plus bevelled exposed block courses, irregular lengths per row.
    x,y=c; palette=['brick1','brick2','brick3'] if brick else stone
    sz=(width,depth,height) if axis=='x' else (depth,width,height)
    a.box('mortar',(x,y,z0+height/2),sz)
    rowh=.29 if not brick else .20; n=max(1,round(height/rowh)); h=height/n
    for j in range(n):
        t=-width/2
        while t<width/2-.015:
            length=min(random.uniform(.42,.75) if not brick else random.uniform(.3,.5),width/2-t)
            if length<.06:break
            w=max(.025,length-.025); cent=t+length/2
            cc=(x+cent,y,z0+h*(j+.5)) if axis=='x' else (x,y+cent,z0+h*(j+.5))
            ss=(w,depth+.035,h-.025) if axis=='x' else (depth+.035,w,h-.025)
            a.box(random.choice(palette),cc,ss,bevel=True);t+=length
# 1. Livable stone/timber cottage. Real openings, no sealed shell masquerading as interior.
a=A('stone-cottage','陶瓦石砌旅舍樣板')
a.note='門洞淨寬1.50m；原創民居，內部有地板、窗、梁。碰撞箱保留開門通道；屋頂不作可行走面。'
W,D,H=8.0,5.8,3.7
a.box('stone3',(0,0,.05),(8.4,6.2,.10),bevel=True);a.collider((0,0,.05),(8.4,6.2,.10),'floor')
# floor boards, warm interior
for j in range(23):a.box(random.choice(['wood2','wood3']),(0,-2.64+j*.24,.135),(7.45,.233,.07))
# front lower/upper and side segment panels respecting openings
panels=[(-3.20,1.60,0,H),(-1.55,1.65,0,1.35),(1.55,1.65,0,1.35),(3.20,1.60,0,H),(-1.55,1.65,2.62,H-2.62),(1.55,1.65,2.62,H-2.62),(0,1.5,2.55,H-2.55)]
# front door adjacent windows at ±1.55, window span extends to ±2.375, as masonry spans above/below
for x,w,z,h in panels:
    stone_panel(a,(x,-D/2),w,h,.32,'x',z);a.collider((x,-D/2,z+h/2),(w,.32,h))
# side and rear walls
for x in [-W/2,W/2]:
    stone_panel(a,(x,0),D,H,.32,'y');a.collider((x,0,H/2),(.32,D,H))
stone_panel(a,(0,D/2),W,H,.32,'x');a.collider((0,D/2,H/2),(W,.32,H))
# door frame + opened wooden leaf turned inward, door jamb
for x in [-.77,.77]: a.box('wood4',(x,-3.1,1.28),(.16,.22,2.56),bevel=True)
a.box('wood4',(0,-3.1,2.58),(1.72,.26,.20),bevel=True)
a.box('trim',(0,-3.18,.16),(1.9,.48,.23),bevel=True)
# door leaf rotates around hinge so room entrance is genuinely accessible
for j in range(7): a.box('wood2',(-.69,-2.76+j*.19,1.30),(.11,.185,2.38),bevel=True)
for z in [.45,2.15]:a.box('iron',(-.62,-2.19,z),(.06,1.38,.10))
# glazed windows with muntins, inset cross bars and lintel.
for x in [-1.55,1.55]:
    a.box('glass',(x,-2.93,1.985),(1.44,.045,1.17))
    for s in [-1,1]:
        a.box('wood4',(x+s*.76,-3.12,1.985),(.14,.19,1.32),bevel=True)
        a.box('wood4',(x,-3.12,1.985+s*.66),(1.65,.20,.14),bevel=True)
    a.box('wood3',(x,-3.13,1.985),(.07,.16,1.18))
    a.box('wood3',(x,-3.13,1.985),(1.48,.16,.07))
    a.box('trim',(x,-3.18,1.32),(1.83,.44,.14),bevel=True)
    a.collider((x,-2.95,1.985),(1.5,.10,1.27))
# beams and corner stone trim
for x in [-4.03,4.03]:
    for y in [-2.94,2.94]:a.box('wood4',(x,y,1.86),(.23,.24,3.72),bevel=True)
for y in [-3.06,3.06]:a.box('wood4',(0,y,3.49),(8.32,.23,.25),bevel=True)
for x in [-4.13,4.13]:a.box('wood4',(x,0,3.49),(.23,6.12,.25),bevel=True)
# gable solid triangle prism end faces x=±W/2, roof ridge along x.
ridge=5.65;eave=3.70; span=3.35; pitch=math.atan2(ridge-eave,span); L=sqrt(span**2+(ridge-eave)**2)
for x in [-4.0,4.0]:
    verts=[(x-.15,-3,3.64),(x-.15,3,3.64),(x-.15,0,5.52),(x+.15,-3,3.64),(x+.15,3,3.64),(x+.15,0,5.52)]
    a.mesh('wood2',verts,[(2,1,0),(3,4,5),(0,1,4,3),(1,2,5,4),(2,0,3,5)])
    a.tube('wood4',(x,-3.1,3.73),(x,0,5.57),.105,.105,6);a.tube('wood4',(x,3.1,3.73),(x,0,5.57),.105,.105,6)
    for y in [-1.8,0,1.8]: a.box('wood4',(x,y,3.68+(1-abs(y)/3)*.96),(.22,.15,(1-abs(y)/3)*1.87))
# roof slopes tiled every 0.32m, staggered horizontal courses; actual bevelled tile blocks
for side in [-1,1]:
    ang=-side*pitch
    a.box('roof3',(0,side*span/2,(ridge+eave)/2),(8.82,L,.13),(ang,0,0),True)
    for row in range(11):
        t=(row+.5)/11*span
        y=side*t; z=ridge-(t/span)*(ridge-eave)+.10
        j=-4.4+(.22 if row%2 else 0)
        while j<4.38:
            l=min(.47,4.40-j)
            if l<.07:break
            a.box(random.choice(roof),(j+l/2,y,z+random.uniform(-.018,.018)),(l-.012,.39,.09),(ang,0,0),True)
            j+=l
    a.box('wood4',(0,side*3.37,3.69),(8.88,.16,.18),bevel=True)
for x in [(-4.25+i*.25) for i in range(35)]:a.tube('roof4',(x-.13,0,5.74),(x+.13,0,5.74),.19,.19,9)
# chimney with stacked actual masonry and cap
for j in range(7):
    for i in [-1,1]:a.box(random.choice(['brick1','brick2','brick3']),(2.66+i*.18,.6,4.7+j*.24),(.35,.60,.225),bevel=True)
a.box('trim',(2.66,.6,6.40),(.86,.8,.14),bevel=True)
a.box('dark1',(2.66,.6,6.48),(.54,.45,.04))
# ground side benches, sign, hanging porch lamp original items
a.box('wood2',(-3.0,-3.65,.55),(1.6,.46,.12),bevel=True)
for x in [-3.62,-2.38]:a.box('wood4',(x,-3.65,.30),(.14,.36,.50))
a.box('wood4',(2.78,-3.33,3.22),(.12,.55,.10))
a.box('wood2',(2.78,-3.62,2.89),(.73,.13,.46),bevel=True)
a.box('fancy',(2.78,-3.705,2.89),(.52,.035,.09),bevel=True)
# 2. Gateway with original parapets, wedge stones, accessible arch (not copied).
a=A('courtyard-gate','石造拱門與矮城牆')
a.note='淨寬3.8m、中央拱洞通行。拱石與側牆為獨立幾何，碰撞以柱與拱頂保守箱體表示。'
for s in [-1,1]:
    stone_panel(a,(s*2.65,0),1.5,5.0,1.35)
    a.collider((s*2.65,0,2.5),(1.5,1.4,5.0))
    for z in [.18,2.55,4.95]:a.box('trim',(s*2.65,0,z),(1.74,1.56,.22),bevel=True)
    for i in range(2):
        a.box('stone2',(s*2.65,(-.43 if i==0 else .43),5.41),(1.45,.53,.75),bevel=True)
    # flanking tapered walls with masonry courses
    stone_panel(a,(s*4.65,0),2.5,2.65,.75)
    a.collider((s*4.65,0,1.325),(2.5,.78,2.65))
    a.box('trim',(s*4.65,0,2.70),(2.62,.94,.20),bevel=True)
    for j in range(3):a.box('stone2',(s*(3.65+j*.98),0,3.02),(.52,.76,.60),bevel=True)
for i in range(15):
    a.arch(stone[i%4],0,0,2.70,1.90,2.37,1.30,i*pi/15+.012,(i+1)*pi/15-.012)
# keystone
a.arch('trim',0,0,2.70,1.85,2.47,1.43,pi*.466,pi*.534)
a.box('trim',(0,0,5.21),(4.2,1.36,.23),bevel=True)
for i in [-1,0,1]: a.box('stone2',(i*1.26,0,5.65),(.75,1.18,.69),bevel=True)
a.collider((0,0,4.96),(3.8,1.25,.5))
# 3. Stair up north + landings
a=A('stone-stair','石階與平台')
a.note='9 級、每級高0.17m、踏面0.38m，逐級碰撞。'
for i in range(9):
    z=(i+1)*.17; y=-1.52+i*.38
    a.box(random.choice(stone),(0,y,z/2),(3.0,.39,z),bevel=True)
    a.box('trim',(0,y-.015,z-.035),(3.06,.4,.07),bevel=True)
    a.collider((0,y,z/2),(3.0,.38,z),'step')
for s in [-1,1]:
    for i in range(9):
        z=(i+1)*.17;a.box('stone3',(s*1.65,-1.52+i*.38,z/2+.14),(.32,.39,z+.28),bevel=True)
        a.collider((s*1.65,-1.52+i*.38,z/2+.14),(.32,.38,z+.28))
a.box('trim',(0,2.18,1.465),(3.64,1.0,.13),bevel=True);a.collider((0,2.18,.765),(3.64,1.0,1.53),'landing')
# 4. Bridge, actual board deck and structural rails.
a=A('timber-bridge','木橋與石橋台')
a.note='約3m淨寬、橋面7.8m長，兩端另有低階踏步；橋面、踏步與護欄碰撞分離。場景需將低階踏步與地形接合。'
for s in [-1,1]:
    stone_panel(a,(0,s*3.55),3.75,.48,.72,'x',0)
    a.collider((0,s*3.55,.24),(3.75,.72,.48),'abutment')
    a.box('wood4',(s*1.32,0,.37),(.28,7.7,.36),bevel=True)
    a.box('wood4',(s*.52,0,.37),(.23,7.7,.28),bevel=True)
    # triangulated bracing underneath
    for y in [-2.6,0,2.6]:
        a.tube('wood2',(s*1.32,y-.6,.12),(s*1.32,y+.6,.5),.12,.12,6)
for i in range(32):a.box(random.choice(['wood2','wood3','wood']), (0,-3.82+i*.246,.57),(3.42,.239,.14),bevel=True)
a.collider((0,0,.57),(3.42,7.88,.14),'deck')
for sign in [-1,1]:
    for step_y,h in [(4.15,.43),(4.57,.22)]:
        a.box('stone2',(0,sign*step_y,h/2),(3.42,.42,h),bevel=True)
        a.collider((0,sign*step_y,h/2),(3.42,.42,h),'step')
for s in [-1,1]:
    for i in range(7):
        y=-3.65+i*1.22
        a.box('wood4',(s*1.62,y,.99),(.18,.18,.98),bevel=True)
        a.box('iron',(s*1.62,y,1.46),(.21,.21,.09),bevel=True)
    for z in [.92,1.40]: a.box('wood2',(s*1.62,0,z),(.17,7.5,.14),bevel=True)
    a.collider((s*1.62,0,1.04),(.18,7.5,.85),'rail')
# 5. Original sculptural waymark: stone plinth, abstract bronze ring and compass sculpture.
a=A('wayfinder-monument','風向紀念雕塑')
a.note='原創羅盤意象雕塑，不對應既有角色或官方造型；僅底座阻擋。'
for z,r,h in [(.13,1.20,.26),(.40,.92,.28),(.72,.60,.36)]:a.tube('trim',(0,0,z-h/2),(0,0,z+h/2),r,r,8)
a.tube('stone2',(0,0,.9),(0,0,2.25),.36,.27,8)
a.tube('iron',(0,0,2.20),(0,0,2.45),.31,.31,8)
# two intersecting bronze loops, handcrafted beveled sector-like tube ring
for ax in [0,pi/2]:
    for i in range(40):
        t=i*2*pi/40;u=(i+1)*2*pi/40
        p=(1.08*cos(t)*cos(ax),1.08*cos(t)*sin(ax),3.30+1.08*sin(t))
        q=(1.08*cos(u)*cos(ax),1.08*cos(u)*sin(ax),3.30+1.08*sin(u))
        a.tube('fancy',p,q,.050,.050,6)
# needle and small abstract star points
a.tube('iron',(0,0,2.36),(0,0,4.44),.065,.065,8)
for ang in [0,pi/2,pi,3*pi/2]:
    v=(cos(ang),sin(ang))
    a.tube('fancy',(0,0,3.3),(v[0]*1.10,v[1]*1.10,3.30),.05,.12,6)
    a.tube('fancy',(v[0]*1.10,v[1]*1.10,3.30),(v[0]*1.43,v[1]*1.43,3.30),.12,0.012,6)
a.collider((0,0,.45),(2.25,2.25,.90));a.collider((0,0,1.55),(.8,.8,1.4))
# 6. Old broadleaf: tapered limb network and faceted, irregular foliage clusters.
a=A('old-wood-tree','原創老林闊葉樹')
a.note='樹幹、分叉、根系及多層冠層皆為幾何；近似樹幹碰撞，不阻擋整個樹冠。'
a.tube('bark1',(0,0,0),(.22,.10,2.3),.57,.39,12)
a.tube('bark2',(.22,.10,2.3),(-.11,.21,4.8),.39,.22,11)
a.tube('bark1',(-.11,.21,4.8),(.48,.1,6.6),.22,.08,10)
for i in range(8):
    th=i*2*pi/8+random.uniform(-.2,.2);v=(cos(th),sin(th))
    a.tube('bark3',(v[0]*1.12,v[1]*1.12,.03),(v[0]*.36,v[1]*.36,.76),.12,.22,7)
for i in range(10):
    th=i*2*pi/10+random.uniform(-.35,.35);z=2.4+i*.27;length=random.uniform(1.8,3.0)
    p=(cos(th)*length*.62,sin(th)*length*.62,z+1.0); q=(cos(th)*length,sin(th)*length,z+2.0)
    a.tube('bark1',(0,.12,z),p,.21,.12,9);a.tube('bark2',p,q,.12,.035,8)
    for j in range(3):
        ang=th+(j-1)*.7
        r=(q[0]+cos(ang)*.72,q[1]+sin(ang)*.72,q[2]+random.uniform(.1,.75))
        a.tube('bark2',q,r,.055,.012,6)
        a.ico(random.choice(leaf),r,(random.uniform(1.15,1.6),random.uniform(.9,1.35),random.uniform(.75,1.18)),.21)
    a.ico(random.choice(leaf),q,(1.25,1.14,1.02),.16)
for i in range(6):
    th=i*pi/3; a.ico(random.choice(leaf),(.4+cos(th)*.8,.1+sin(th)*.8,6.65+random.uniform(-.25,.35)),(1.2,1.3,1.02),.13)
a.collider((.1,0,1.95),(1.10,1.10,3.9),'trunk')
# 7. Mossy rock cluster
a=A('mossy-boulders','自然岩石與苔蘚')
a.note='兩個中型岩塊及碎石，苔蘚為低面數附著幾何；碰撞採保守箱體。'
for j,(x,y,sx,sy,sz) in enumerate([(-.67,.08,1.0,.76,.74),(.75,.23,.68,.53,.54),(.12,-.48,.45,.36,.32),(-1.28,-.53,.28,.24,.19)]):
    a.ico(['rock1','rock2','rock3'][j%3],(x,y,sz*.65),(sx,sy,sz),.22,seed=72+j)
    for i in range(5):
        dx=random.uniform(-.60,.60)*sx;dy=random.uniform(-.6,.6)*sy
        a.ico('moss',(x+dx,y+dy,sz*1.32),(sx*.25,sy*.25,.08),.10)
    if j<2:a.collider((x,y,sz*.48),(sx*1.45,sy*1.4,sz*.96),'rock')
# 8. Flowers cluster plus blade leaves
a=A('blueflower-clump','藍紫色野花草叢')
a.note='花瓣、花莖與葉片為幾何；不設阻擋碰撞；分批實例化植被可減輕 draw calls。'
for i in range(23):
    x=random.uniform(-.58,.58);y=random.uniform(-.53,.53);h=random.uniform(.22,.59);dx=random.uniform(-.05,.05);dy=random.uniform(-.05,.05)
    top=(x+dx,y+dy,h)
    a.tube('stem',(x,y,0),top,.012,.007,5)
    for j in range(2):
        th=random.uniform(0,2*pi);z=h*(.32+j*.23);p=(x+cos(th)*.17,y+sin(th)*.17,z+.065)
        a.mesh('leaf2',[(x,y,z),(p[0]-sin(th)*.038,p[1]+cos(th)*.038,p[2]-.03),p,(p[0]+sin(th)*.038,p[1]-cos(th)*.038,p[2]-.03)],[(0,1,2,3),(3,2,1,0)])
    if i<17:
        for j in range(5):
            th=j*2*pi/5; u=Vector((cos(th),sin(th),0));v=Vector((-sin(th),cos(th),0));o=Vector(top)
            pv=[tuple(o+u*r+v*w+Vector((0,0,k))) for r,w,k in [(0.008,0,0),(.045,-.025,.008),(.083,0,.015),(.045,.025,.008),(.047,0,.026)]]
            a.mesh(random.choice(['flower1','flower2','flower3']),pv,[(0,1,4),(1,2,4),(2,3,4),(3,0,4)])
        a.tube('pollen',(top[0],top[1],h+.007),(top[0],top[1],h+.028),.022,.018,7)
# 9. Maze passage portal, original wedge-work dark masonry with metal reinforcement.
a=A('labyrinth-corridor','深色石造迷宮通道模組')
a.note='雙側牆與前後門柱；路面 3.9m 寬、可從前後通行；拼裝至其他模組，並非原作迷宮場景。'
for s in [-1,1]:
    # side masonry custom alternating stone patterns
    for j in range(8):
        for k in range(7):
            a.box(random.choice(dark),(s*2.24,-3+k*.96,j*.46+.23),(.42,.94,.44),bevel=True)
    for y in [-2.95,2.95]:
        a.box('slate',(s*2.22,y,1.8),(.66,.70,3.6),bevel=True)
        a.box('iron',(s*2.22,y,2.95),(.74,.76,.13),bevel=True)
    a.collider((s*2.24,0,1.84),(.45,6.6,3.68))
    # directional inlays (not official pattern) at floor edges
    a.box('fancy',(s*1.83,0,.09),(.05,6.4,.02))
for y in [-2.95,2.95]:
    for i in range(12):a.arch(dark[i%3],0,y,2.0,1.91,2.32,.63,i*pi/12+.012,(i+1)*pi/12-.012)
    a.collider((0,y,4.08),(3.9,.62,.28))
# roof omitted: suitable as open modular section or optional separate ceiling.
for i in range(8):
    for j in range(9):a.box(random.choice(dark),(i*.49-1.715,j*.74-2.96,.045),(.48,.73,.09),bevel=True)
a.collider((0,0,.045),(4.14,6.67,.09),'floor')
# 10. Low roadside dry stone wall module
a=A('dry-stone-wall','乾砌石牆模組')
a.note='4m寬、1.1m高，直線模組可旋轉與重複使用。'
stone_panel(a,(0,0),4,1.1,.43)
for i in range(8):a.box(random.choice(stone),(-1.75+i*.5,0,1.13),(.48,.54,.15),bevel=True)
a.collider((0,0,.6),(4,.50,1.2))
# Build asset collections at origin and export selected GLBs. Blender exports Y-up.
def sel(objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    if objs:bpy.context.view_layer.objects.active=objs[0]
def export(objs,path):
    sel(objs)
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True,export_yup=True,export_apply=True,export_materials='EXPORT',export_texcoords=False,export_normals=True)
def size_bytes(p):return p.stat().st_size
def bounds(objs):
    vs=[v.co for o in objs for v in o.data.vertices]
    lo=[min(v[i] for v in vs) for i in range(3)];hi=[max(v[i] for v in vs) for i in range(3)]
    return [round(hi[i]-lo[i],3) for i in range(3)]
manifest={'kit':'F074 Original Frontier Environment Kit','version':'0.1-art-test','coordinate_system':'GLB is glTF Y-up, metres; Blender source is Z-up; collision JSON includes both axes.','human_reviewed':False,'ai_assisted':True,'runtime_validated':False,'models':[]}
objsets={}
for a in assets:
    objs=a.objs(); objsets[a.id]=objs
    path=out/'models'/(a.id+'.glb');export(objs,path)
    tris=sum(len(p.vertices)-2 for o in objs for p in o.data.polygons)
    dim=bounds(objs)
    rec={'id':a.id,'title_zh':a.title,'file':'models/'+path.name,'bytes':size_bytes(path),'triangles_source':tris,'dimensions_blender_xyz_m':dim,'dimensions_gltf_xyz_m':[dim[0],dim[2],dim[1]],'collider_count':len(a.coll),'colliders':a.coll,'note':a.note}
    if a.coll:
        c=Asset(a.id+'-proxy',''); 
        for box in a.coll:c.box('proxy',box['center_blender_m'],box['size_blender_m'])
        co=c.objs();cp=out/'collision'/(a.id+'-proxy.glb'); export(co,cp)
        rec['collision_file']='collision/'+cp.name
        for o in co:bpy.data.objects.remove(o,do_unlink=True)
    manifest['models'].append(rec)
    print('KIT',a.id,tris,size_bytes(path),dim,len(a.coll),flush=True)
(out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf8')
# Organize source: 10 models at origin in hidden collection; gallery instances link geometry.
scene=bpy.context.scene
library=bpy.data.collections.new('ASSET_LIBRARY (origins at 0,0,0)')
scene.collection.children.link(library)
for a in assets:
    coll=bpy.data.collections.new(a.id);library.children.link(coll)
    for o in objsets[a.id]:
        for old in list(o.users_collection):old.objects.unlink(o)
        coll.objects.link(o)
library.hide_render=True;library.hide_viewport=True
gallery=bpy.data.collections.new('ORIGINAL ART TEST — assembled scene')
scene.collection.children.link(gallery)
def place(id,x,y,z=0,r=0,scale=1):
    for orig in objsets[id]:
        ob=orig.copy();ob.data=orig.data;gallery.objects.link(ob);ob.location=(x,y,z);ob.rotation_euler.z=r;ob.scale=(scale,)*3
def gallery_mesh(aa):
    for o in aa.objs('gallery__'):
        for old in list(o.users_collection):old.objects.unlink(o)
        gallery.objects.link(o)
# Main scene: original asset testing diorama, no recreation of a published game level.
g=Asset('diorama','');g.box('cliff',(0,0,-.6),(32,26,1.0),bevel=True);g.box('grass',(0,0,-.12),(31.8,25.8,.30),bevel=True)
# river cut visually over base; bridge on foreground across river along Y
g.box('water',(1.5,-6.9,.055),(31.6,3.0,.06),bevel=True)
for y in [-8.5,-5.3]:g.box('sand',(1.5,y,.11),(31.6,.38,.16),bevel=True)
# stone paved walkway from bridge through gate / house
for i in range(14):
    y=-4.75+i*.69
    for j in range(5):
        x=1.5+(j-2)*.63
        g.box(random.choice(['paving','stone2','trim']),(x,y,.13+random.uniform(-.008,.008)),(.61,.67,.15),bevel=True)
# path to cottage and statue
for i in range(11):
    x=-5.9+i*.64
    for j in range(3):g.box(random.choice(['paving','stone2','trim']),(x,-1.75+j*.63,.13),(.62,.61,.15),bevel=True)
# stairs to raised passage plinth
g.box('rock3',(9,5.18,.70),(7,6,1.40),bevel=True);g.box('grass',(9,5.18,1.44),(7.1,6,.14))
# path rail stone low wall / scene staging
gallery_mesh(g)
place('stone-cottage',-6.0,1.40,.04)
place('courtyard-gate',.9,5.95,.04)
place('wayfinder-monument',-1.6,1.45,.08)
place('timber-bridge',1.5,-7.0,.02)
place('stone-stair',9.0,-.5,.04)
place('labyrinth-corridor',9.0,5.51,1.53)
place('dry-stone-wall',-10.9,-2.7,.04,pi/2)
place('dry-stone-wall',-10.9,1.35,.04,pi/2)
for x,y,r,s in [(-11.7,6.9,.3,1.0),(-6.7,8.8,1.5,.73),(.6,10.3,-.4,.78),(13.4,10.9,2.8,.65),(-12.5,-3.6,.7,.68)]:
    place('old-wood-tree',x,y,.04,r,s)
for x,y,r,s in [(-10,-6.0,.6,.80),(4.6,-4.0,-.8,.65),(7.5,8.5,1.8,.80),(12.5,1.0,1.0,.7),(-3.3,7.9,.2,.65)]:
    place('mossy-boulders',x,y,.07,r,s)
for i in range(50):
    side=random.choice([-1,1]);x=1.5+side*random.uniform(1.9,4.6);y=random.uniform(-4.9,4.9)
    if -4.1<x<-0.3 and -1.9<y<2.0:continue
    place('blueflower-clump',x,y,.04,random.uniform(0,2*pi),random.uniform(.65,1.05))
for i in range(16):
    place('blueflower-clump',random.uniform(5.3,7.2),random.uniform(-4.2,-1.1),.05,random.random()*2*pi,.9)
# lighting/camera
def camera(name,loc,target,ortho):
    d=bpy.data.cameras.new(name);o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();d.type='ORTHO';d.ortho_scale=ortho;return o
def light(name,typ,loc,energy,color,size=None):
    d=bpy.data.lights.new(name,typ);o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;d.energy=energy;d.color=color
    if typ=='AREA': d.shape='DISK';d.size=size or 6;o.rotation_euler=(Vector((0,0,0))-o.location).to_track_quat('-Z','Y').to_euler()
    return o
sun=light('Warm afternoon key','SUN',(-15,-10,20),2.4,(1.0,.88,.72));sun.rotation_euler=(.46,-.48,-.55);sun.data.angle=.10
light('Cool skylight','AREA',(2,8,17),1300,(.74,.86,1),15)
scene.world.use_nodes=True; bg=scene.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.34,.43,.55,1);bg.inputs[1].default_value=.5
scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=False;scene.cycles.max_bounces=4
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
scene.render.resolution_x=1500;scene.render.resolution_y=1000;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='JPEG';scene.render.image_settings.quality=90
cam=camera('A — full art test',(26,-33,25),(0,0,1.5),40);scene.camera=cam
detail_cam=camera('B — cottage close-up',(4,-12,8),(-5.0,1.1,2.1),15.0)
sel([]);bpy.ops.wm.save_as_mainfile(filepath=str(out/'frontier-kit.blend'))
scene.render.filepath=str(out/'scene-overview.jpg');bpy.ops.render.render(write_still=True)
scene.camera=detail_cam
scene.render.resolution_x=1200;scene.render.resolution_y=900;scene.render.filepath=str(out/'cottage-detail.jpg');bpy.ops.render.render(write_still=True)
print('KIT_COMPLETE',out,flush=True)

"""Lisière lointaine : 64 m x 8 m d'arbres et de buissons sur fond transparent, répétable en largeur."""
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from chemins import *
from commun import *
import time, importlib.util
from mathutils import Matrix
L,H=64.,8.
t0=time.time(); s=scene(2048,256,40,transparent=True,soleil=False); rng=np.random.default_rng(8)
spec=importlib.util.spec_from_file_location('gen',ICI+'arbres.py'); av=sys.argv; sys.argv=['gen.py']; gen=importlib.util.module_from_spec(spec); spec.loader.exec_module(gen); sys.argv=av
bois=matiere('Ecorce',(.06,.05,.04),1.,reflet=0); mod=[]
for v in gen.VARIANTS:
    tv,tf,lv,lf,lc,n=gen.build(v); a=maillage('Tronc',np.array(tv),np.array(tf),bois); b=maillage('Feuilles',np.array(lv),np.array(lf)); mod.append((a.data,b.data)); bpy.data.objects.remove(a); bpy.data.objects.remove(b)
teintes=[matiere(f'F{i}',c,.7,translucide=.22,reflet=.08) for i,c in enumerate(((.060,.125,.028),(.075,.135,.026),(.050,.105,.030),(.085,.140,.036)))]
copies=[]
for a,b in mod:
    l=[]
    for m in teintes: c=b.copy(); c.materials.clear(); c.materials.append(m); l.append(c)
    copies.append((a,l))
def pose(x,y,z,e,k,m,tronc=True):
    r=rng.uniform(0,6.28)
    for d in(-L,0,L):
        if not -8<x+d<L+8: continue
        for me in((copies[k][0],) if tronc else ())+(copies[k][1][m],):
            o=bpy.data.objects.new('A',me); o.matrix_world=Matrix.Translation((x+d,y,z))@Matrix.Rotation(r,4,'Z')@Matrix.Scale(e,4); s.collection.objects.link(o)
x=0.
while x<L-2.5: pose(x,rng.uniform(0,2),0,rng.uniform(.62,.92),rng.integers(4),rng.integers(4)); x+=rng.uniform(3.2,6.6)
x=1.5
while x<L-2: pose(x,rng.uniform(5,8),0,rng.uniform(.72,.98),rng.integers(4),rng.integers(4)); x+=rng.uniform(3.,5.)
x=.0
while x<L-.6: e=rng.uniform(.22,.44); pose(x,rng.uniform(-1.5,-.4),-2.45*e,e,rng.integers(4),rng.integers(4),False); x+=rng.uniform(.7,1.5)
x=.0
while x<L-1: e=rng.uniform(.42,.6); pose(x,rng.uniform(9,11),-2.3*e,e,rng.integers(4),rng.integers(4),False); x+=rng.uniform(1.1,1.9)
sol=maillage('Sol',[(-20,-20,0),(L+20,-20,0),(L+20,30,0),(-20,30,0)],[(0,1,2,3)],matiere('Sol',(.08,.115,.04),1.)); sol.visible_camera=False
lumiere([-.55,-.70,.92]); ortho((L/2,-40,H/2),(L/2,0,H/2),L); rendre(SORTIE+'lisiere.png'); print('lisière',round(time.time()-t0),'s',flush=True)

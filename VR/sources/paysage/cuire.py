"""Lumière du chantier par tracé de chemins (Cycles) : soleil, ciel et rebonds.
python3 cuire.py -- visite 64   →  out/carte-visite.npy (H,L,4), out/sommets-visite.npy (n,3,4) : rouge, vert, bleu, part du soleil."""
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from chemins import *
from commun import *
import geo, batir, vegetal, time, importlib.util, os
from mathutils import Matrix
from mathutils.bvhtree import BVHTree
from scipy.ndimage import grey_closing
a_=sys.argv[sys.argv.index('--')+1:]; asset=a_[0]; spp=int(a_[1]); O=SORTIE; os.makedirs(O,exist_ok=True)
g=geo.prepare(asset); geo.tailles(g['cartes']); assert geo.range_(g['cartes']); X,n=g['X'],g['n']; W,H=geo.LARG,geo.HAUT
s=scene(64,64,spp); s.cycles.max_bounces=5; s.cycles.diffuse_bounces=3; s.cycles.use_adaptive_sampling=False; s.cycles.use_denoising=False
soleil=[o for o in bpy.data.objects if o.type=='LIGHT'][0]; soleil.data.angle=math.radians(.9)
teinte=matiere('Teinte',rugosite=1.,attribut='teinte',reflet=0)
# --- Ce qui porte ombre et renvoie la lumière -----------------------------------------------------
vis=~g['hors']; maillage('Chantier',X[vis].reshape(-1,3),np.arange(vis.sum()*3).reshape(-1,3),teinte,teinte=np.repeat(g['alb'][vis],3,0))
c=np.load(geo.D+'cabine.npz'); maillage('Conteneur',c['X'].reshape(-1,3),np.arange(len(c['X'])*3).reshape(-1,3),teinte,teinte=np.repeat(c['C']*.8,3,0))
for nom,alb in(('rouge',(.23,.115,.08)),('blanche',(.50,.50,.47)),('tuiles',(.055,.055,.06)),('garnitures',None)):
    l=batir.LOTS[nom]; q=l['P']; q=np.delete(q,batir.PLATS,axis=0) if nom=='garnitures' else q; C=np.delete(l['C'],batir.PLATS,axis=0) if nom=='garnitures' else l['C']*alb
    maillage(nom,q.reshape(-1,3),np.arange(len(q)*4).reshape(-1,4),teinte,teinte=np.clip(C.reshape(-1,3),0,1))
v=np.array(batir.VITRE['P']); maillage('Vitres',v.reshape(-1,3),np.arange(len(v)*4).reshape(-1,4),matiere('Verre',(.05,.055,.06),1.,reflet=0))
herbe=matiere('Herbe',(.085,.118,.048),1.,reflet=0); maillage('Pelouse',[(-90,-90,-.24),(90,-90,-.24),(90,90,-.24),(-90,90,-.24)],[(0,1,2,3)],herbe)
Q,_=vegetal.grille(); vert=matiere('Vert',(.05,.10,.03),1.,reflet=0); maillage('Haies',Q.reshape(-1,3),np.arange(len(Q)*4).reshape(-1,4),vert)
# Feuilles vraies sur l'arête des haies du chantier : leur ombre au sol n'a pas un bord de règle.
r=np.random.default_rng(4); P=[]
for ax,p0,p1,a,b,cote,pres in vegetal.HAIES[:3]:
    k=int((b-a)*520); u=r.uniform(a,b,k); w=r.uniform(p0-.03,p1+.03,k); z=1.17+.13*np.abs(r.normal(0,1,k))**1.4*r.uniform(.3,1,k); P.append(np.column_stack([u,w,z] if ax=='x' else [w,u,z]))
P=np.concatenate(P); V,F,T=feuillage(r,P,r.normal(0,1,P.shape)+[0,0,.8],.06,(.07,.14,.03)); maillage('Bord des haies',V,F,teinte,teinte=T)
spec=importlib.util.spec_from_file_location('gen',ICI+'arbres.py'); av=sys.argv; sys.argv=['gen.py']; gen=importlib.util.module_from_spec(spec); spec.loader.exec_module(gen); sys.argv=av
feu=matiere('Feuille',(.06,.13,.025),1.,translucide=.25,reflet=0); bois=matiere('Ecorce',(.04,.034,.028),1.,reflet=0); mod=[]
for va in gen.VARIANTS:
    tv,tf,lv,lf,lc,_=gen.build(va); a=maillage('Tronc',np.array(tv),np.array(tf),bois); b=maillage('Feuilles',np.array(lv),np.array(lf),feu); mod.append((a.data,b.data)); bpy.data.objects.remove(a); bpy.data.objects.remove(b)
for i,(ty,x,y,z,e,ro) in enumerate(g['trees']):
    for me in mod[int(ty)*2+i%2]:
        o=bpy.data.objects.new('A',me); o.matrix_world=Matrix.Translation((x,y,z))@Matrix.Rotation(ro,4,'Z')@Matrix.Scale(e,4); s.collection.objects.link(o)
# --- Surfaces à cuire, invisibles aux rayons --------------------------------------------------------
sol=np.isin(g['num'],[i for i,c in enumerate(g['cartes']) if c['genre'] in('terrain','rue')]); arbre=BVHTree.FromPolygons(X[sol].reshape(-1,3).tolist(),np.arange(sol.sum()*3).reshape(-1,3).tolist(),all_triangles=True)
VC=[];UC=[];FC=[]; nv=0
def ajoute(P,uv,F):
    global nv
    VC.append(np.asarray(P,float)); UC.append(np.asarray(uv,float)); FC.append(np.asarray(F)+nv); nv+=len(P)
def quads(nx,ny): i=np.arange(nx*ny).reshape(ny,nx)[:-1,:-1]; return np.stack([i,i+1,i+nx+1,i+nx],-1).reshape(-1,4)
def tex(c,a,b):
    if c['tourne']: a,b=b,a
    return np.stack([(c['px']+.5+a*c['r'])/W,(c['py']+.5+b*c['r'])/H],-1)
for c in g['cartes']:
    if c['genre'] in('terrain','rue'):
        d=.05; nx,ny=int(round(c['w']/(d*(1 if c['genre']=='terrain' else 2))))+1,int(round(c['h']/d))+1; a=np.linspace(0,c['w'],nx); b=np.linspace(0,c['h'],ny); A,B=np.meshgrid(a,b); x=(A+c['o'][0]).ravel(); y=(B+c['o'][1]).ravel(); z=np.empty(len(x))
        for i,(p,q) in enumerate(zip(np.clip(x,c['o'][0]+.002,c['o'][0]+c['w']-.002),np.clip(y,c['o'][1]+.002,c['o'][1]+c['h']-.002))): h=arbre.ray_cast((p,q,.2),(0,0,-1),1.)[0]; z[i]=h.z if h else -.12 if c['genre']=='terrain' else -.16
        z=grey_closing(z.reshape(ny,nx),size=(3,3)).ravel()   # les joints entre dalles ne creusent pas la carte
        ajoute(np.column_stack([x,y,z+.005]),tex(c,A.ravel(),B.ravel()),quads(nx,ny))
    elif c['genre']=='mur':
        d=.05; nx,ny=int(np.ceil(c['w']/d)),int(np.ceil(c['h']/d)); plein=np.zeros((ny+2,nx+2),bool); t=g['uv'][c['ids']]; lo=np.floor(t.min(1)/d+.02).astype(int); hi=np.ceil(t.max(1)/d-.02).astype(int)
        for (a0,b0),(a1,b1) in zip(lo,hi): plein[max(0,b0):b1+2,max(0,a0):a1+2]=True
        j,i=np.nonzero(plein[1:-1,1:-1]); a=np.stack([i,i+1,i+1,i],-1)*d; b=np.stack([j,j,j+1,j+1],-1)*d; a=np.minimum(a,c['w']).ravel(); b=np.minimum(b,c['h']).ravel(); P=c['o']+a[:,None]*c['u']+b[:,None]*c['v']+c['n']*.004; F=np.arange(len(a)).reshape(-1,4)
        if np.dot(np.cross(c['u'],c['v']),c['n'])<0: F=F[:,::-1]
        ajoute(P,tex(c,a,b),F)
    else:
        m=.6/c['r']; a=np.array([-m,c['w']+m,c['w']+m,-m]); b=np.array([-m,-m,c['h']+m,c['h']+m]); ca=np.clip(a,.003,c['w']-.003); cb=np.clip(b,.002,c['h']-.002)
        P=c['o']+ca[:,None]*c['u']+cb[:,None]*c['v']+c['n']*(.003 if c['genre']=='plan' else .0015); F=np.array([[0,1,2,3]]); F=F[:,::-1] if np.dot(np.cross(c['u'],c['v']),c['n'])<0 else F; ajoute(P,tex(c,a,b),F)
V=np.concatenate(VC); U=np.concatenate(UC); F=np.concatenate(FC)
def cible(o):
    for k in('camera','diffuse','glossy','transmission','volume_scatter','shadow'): setattr(o,'visible_'+k,False)
blanc=matiere('Cartes',(.5,.5,.5),1.,reflet=0); cartes=maillage('Cartes',V,F,blanc,uv=U[F].reshape(-1,2)); cible(cartes)
im=bpy.data.images.new('Cartes',W,H,float_buffer=True); im.colorspace_settings.name='Non-Color'; nt=blanc.node_tree; t=nt.nodes.new('ShaderNodeTexImage'); t.image=im; nt.nodes.active=t
# Petits objets : un éclat de surface d'un millimètre par point de mesure, orienté selon la normale adoucie.
S=g['sommets']; I_,B_,P,M=geo.mesures(X[S],n[S],g['N']); a=np.where(np.abs(M[:,2:3])<.9,np.array([[0,0,1.]]),np.array([[1.,0,0]])); u=np.cross(a,M); u/=np.linalg.norm(u,axis=1,keepdims=True); w=np.cross(M,u); k=np.array([0,2*np.pi/3,4*np.pi/3]); V3=P[:,None]+.0007*(np.cos(k)[None,:,None]*u[:,None]+np.sin(k)[None,:,None]*w[:,None])
gris=matiere('Sommets',(.5,.5,.5),1.,reflet=0); som=maillage('Sommets',V3.reshape(-1,3),np.arange(len(P)*3).reshape(-1,3),gris); cible(som)
assert len(som.data.loops)==len(P)*3
print('scène prête',len(F),'faces de cartes',len(S),'triangles par sommet',len(P),'points',flush=True)
def cuit(o,passes,cib):
    t=time.time(); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; b=s.render.bake; b.margin=2; b.use_clear=True; b.target=cib
    bpy.ops.object.bake(type='DIFFUSE',pass_filter=passes); print(o.name,passes,round(time.time()-t),'s',flush=True)
def lit(im): a=np.empty(im.size[0]*im.size[1]*4,np.float32); im.pixels.foreach_get(a); return a.reshape(im.size[1],im.size[0],4)
def sommets(nom):
    c=som.data.color_attributes.get('lum') or som.data.color_attributes.new('lum','FLOAT_COLOR','CORNER'); som.data.color_attributes.active_color=c; cuit(som,*nom); a=np.empty(len(c.data)*4,np.float32); c.data.foreach_get('color',a); return a.reshape(-1,3,4)[...,:3]
quoi=a_[2:] or ['sommets','cartes']; bg=s.world.node_tree.nodes['Background']; tout={'DIRECT','INDIRECT'}
if 'sommets' in quoi:
    s.cycles.samples=spp; A=sommets((tout,'VERTEX_COLORS')); bg.inputs['Strength'].default_value=0; s.cycles.samples=max(6,spp//5); B=sommets(({'DIRECT'},'VERTEX_COLORS')); bg.inputs['Strength'].default_value=1; np.save(O+f'sommets-{asset}.npy',np.concatenate([A,(B/np.array(DIRECT)).mean(-1,keepdims=True)],-1).mean(1))
if 'cartes' in quoi:
    bg.inputs['Strength'].default_value=0; s.cycles.samples=max(4,spp//3); cuit(cartes,{'DIRECT'},'IMAGE_TEXTURES'); B=lit(im)[...,:3]/np.array(DIRECT); np.save(O+f'soleil-{asset}.npy',B.mean(-1))
    bg.inputs['Strength'].default_value=1; s.cycles.samples=spp; cuit(cartes,tout,'IMAGE_TEXTURES'); A=lit(im); np.save(O+f'carte-{asset}.npy',A)
print('fini',flush=True)

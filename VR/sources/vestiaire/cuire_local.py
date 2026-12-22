"""Lumière du vestiaire par tracé de chemins : néons, jour de la porte, tache de soleil et rebonds.
python3 cuire_local.py -- 128 cartes sommets sondes reflet"""
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from dossiers import *
from commun import *
import geo, batir, vegetal, time, importlib.util, os
import geo_local as L
from mathutils import Matrix
a_=sys.argv[sys.argv.index('--')+1:]; spp=int(a_[0]); quoi=a_[1:]; O=L.D; APPOINT='appoint' in quoi; quoi=[q for q in quoi if q!='appoint']; SUF='-appoint' if APPOINT else ''; ECH=.833; W,H=L.LARG,L.HAUT
NEON=float(os.environ.get('NEON',32.)); TEINTE=np.array([1.,.965,.905])
loc=L.prepare(); assert L.range_(loc['cartes'],ECH)
s=scene(64,64,spp); s.cycles.max_bounces=8; s.cycles.diffuse_bounces=6; s.cycles.use_adaptive_sampling=False; s.cycles.use_denoising=False; s.cycles.sample_clamp_indirect=6
soleil=[o for o in bpy.data.objects if o.type=='LIGHT'][0]; soleil.data.angle=math.radians(.7)
teinte=matiere('Teinte',rugosite=1.,attribut='teinte',reflet=0)
# --- Dehors : le chantier, les maisons, les haies et les arbres, comme pour la carte du chantier ---
g=geo.prepare('visite'); X=g['X']; vis=~g['hors']; maillage('Chantier',X[vis].reshape(-1,3),np.arange(vis.sum()*3).reshape(-1,3),teinte,teinte=np.repeat(g['alb'][vis],3,0))
for nom,alb in(('rouge',(.23,.115,.08)),('blanche',(.50,.50,.47)),('tuiles',(.055,.055,.06)),('garnitures',None)):
    l=batir.LOTS[nom]; q=l['P']; q=np.delete(q,batir.PLATS,axis=0) if nom=='garnitures' else q; C=np.delete(l['C'],batir.PLATS,axis=0) if nom=='garnitures' else l['C']*alb
    maillage(nom,q.reshape(-1,3),np.arange(len(q)*4).reshape(-1,4),teinte,teinte=np.clip(C.reshape(-1,3),0,1))
herbe=matiere('Herbe',(.085,.118,.048),1.,reflet=0); maillage('Pelouse',[(-90,-90,-.24),(90,-90,-.24),(90,90,-.24),(-90,90,-.24)],[(0,1,2,3)],herbe)
Q,_=vegetal.grille(); maillage('Haies',Q.reshape(-1,3),np.arange(len(Q)*4).reshape(-1,4),matiere('Vert',(.05,.10,.03),1.,reflet=0))
spec=importlib.util.spec_from_file_location('gen',PAYSAGE+'arbres.py'); av=sys.argv; sys.argv=['gen.py']; gen=importlib.util.module_from_spec(spec); spec.loader.exec_module(gen); sys.argv=av
feu=matiere('Feuille',(.06,.13,.025),1.,translucide=.25,reflet=0); bois=matiere('Ecorce',(.04,.034,.028),1.,reflet=0); mod=[]
for va in gen.VARIANTS:
    tv,tf,lv,lf,lc,_=gen.build(va); a=maillage('Tronc',np.array(tv),np.array(tf),bois); b=maillage('Feuilles',np.array(lv),np.array(lf),feu); mod.append((a.data,b.data)); bpy.data.objects.remove(a); bpy.data.objects.remove(b)
for i,(ty,x,y,z,e,ro) in enumerate(g['trees']):
    for me in mod[int(ty)*2+i%2]:
        o=bpy.data.objects.new('A',me); o.matrix_world=Matrix.Translation((x,y,z))@Matrix.Rotation(ro,4,'Z')@Matrix.Scale(e,4); s.collection.objects.link(o)
# --- Le vestiaire ----------------------------------------------------------------------------------
P,N,C=L.boites(); neon=np.abs(P.reshape(len(P),-1,3).mean(1)-[-.1,2.445,1.65])@[0,1,1]<.004
def satin(nom,rug,ref):
    m=matiere(nom,rugosite=rug,attribut='teinte',reflet=ref); return m
peint=satin('Peinture',.38,.45) if quoi==['reflet'] else teinte
p=L.monde(P[~neon]).reshape(-1,3); maillage('Local',p,np.arange(len(p)).reshape(-1,3),peint,teinte=np.repeat(C[~neon]*.92,36,0))
em=bpy.data.materials.new('Néon'); em.use_nodes=True; nt=em.node_tree; e=nt.nodes.new('ShaderNodeEmission'); e.inputs['Color'].default_value=(*TEINTE,1); e.inputs['Strength'].default_value=NEON if quoi==['reflet'] else 0; nt.links.new(e.outputs['Emission'],nt.nodes['Material Output'].inputs['Surface'])
p=L.monde(P[neon]).reshape(-1,3); maillage('Diffuseurs',p,np.arange(len(p)).reshape(-1,3),em)
for m in('corps_tenue','corps_gants','corps_bottes','corps_gilet'): p,n,c=L.lire(m); maillage(m,L.monde(p+L.MANNEQUIN),np.arange(len(p)).reshape(-1,3),teinte,teinte=c)
def plaque(w,h,x,y,z,c,ry=0):
    a=np.array([[-w/2,-h/2,0],[w/2,-h/2,0],[w/2,h/2,0],[-w/2,h/2,0]]); q=a@np.array([[math.cos(ry),0,-math.sin(ry)],[0,1,0],[math.sin(ry),0,math.cos(ry)]]) if ry else a; maillage('Plaque',L.monde(q+[x,y,z]),[(0,1,2,3)],matiere('P',c,1.,reflet=0))
plaque(.932,1.235,1.47,1.58,.279,(.86,.86,.9)); plaque(1.962,.174,-.8,2.007,.65,(.05,.08,.10)); plaque(.543,.121,.61,2.08,.111,(.75,.42,.05))
if quoi!=['reflet']:
    for x in(-1.17,.97):
        l=bpy.data.lights.new('Tube','AREA'); l.shape='RECTANGLE'; l.size,l.size_y=.21,1.38; l.color=TEINTE; l.energy=NEON*math.pi*l.size*l.size_y; o=bpy.data.objects.new('Tube',l); o.location=L.monde([x,2.4315,1.65]); s.collection.objects.link(o)
tubes=[o for o in bpy.data.objects if o.type=='LIGHT' and o is not soleil]
bg=s.world.node_tree.nodes['Background']
if APPOINT:
    # Lumière d'appoint, large et douce, côté visiteur : le fond des étagères reste lisible. Calculée seule, ajoutée ensuite.
    for o in [*tubes,soleil]: bpy.data.objects.remove(o)
    tubes=[]; bg.inputs['Strength'].default_value=0; l=bpy.data.lights.new('Appoint','AREA'); l.shape='RECTANGLE'; l.size,l.size_y=3.5,1.7; l.color=(1.,.985,.96); l.energy=math.pi*l.size*l.size_y; o=bpy.data.objects.new('Appoint',l); o.location=L.monde([-.1,1.45,3.20]); o.rotation_euler=(math.pi/2,0,0); s.collection.objects.link(o)
    for x in(-1.17,.97):
        for c in(-1,1):   # la vasque éclaire aussi de côté et vers le haut : le plafond n'est pas noir
            l=bpy.data.lights.new('Flanc','AREA'); l.shape='RECTANGLE'; l.size,l.size_y=1.38,.034; l.color=TEINTE; l.energy=NEON/1.5*math.pi*l.size*l.size_y; o=bpy.data.objects.new('Flanc',l); o.location=L.monde([x+c*.142,2.462,1.65]); o.rotation_euler=(math.pi/2,0,-c*math.pi/2); s.collection.objects.link(o)
def cible(o):
    for k in('camera','diffuse','glossy','transmission','volume_scatter','shadow'): setattr(o,'visible_'+k,False)
def cuit(o,passes,cib):
    t=time.time(); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; b=s.render.bake; b.margin=2; b.use_clear=True; b.target=cib
    bpy.ops.object.bake(type='DIFFUSE',pass_filter=passes); print(o.name,passes,round(time.time()-t),'s',flush=True)
def soleil_seul(on): bg.inputs['Strength'].default_value=0 if on else 1; [setattr(o,'hide_render',on) for o in tubes]
def eclats(P,M):
    """Un éclat de surface d'un demi-millimètre par point de mesure."""
    a=np.where(np.abs(M[:,2:3])<.9,np.array([[0,0,1.]]),np.array([[1.,0,0]])); u=np.cross(a,M); u/=np.linalg.norm(u,axis=1,keepdims=True); w=np.cross(M,u); k=np.array([0,2*np.pi/3,4*np.pi/3]); V=P[:,None]+.0005*(np.cos(k)[None,:,None]*u[:,None]+np.sin(k)[None,:,None]*w[:,None])
    o=maillage('Eclats',V.reshape(-1,3),np.arange(len(P)*3).reshape(-1,3),matiere('E',(.5,.5,.5),1.,reflet=0)); cible(o); assert len(o.data.loops)==len(P)*3; c=o.data.color_attributes.new('lum','FLOAT_COLOR','CORNER'); o.data.color_attributes.active_color=c
    def lit(passes): cuit(o,passes,'VERTEX_COLORS'); a=np.empty(len(c.data)*4,np.float32); c.data.foreach_get('color',a); return a.reshape(-1,3,4)[...,:3].mean(1)
    A=lit({'DIRECT','INDIRECT'})
    if APPOINT: bpy.data.objects.remove(o); return np.concatenate([A,A[:,:1]*0],-1)
    soleil_seul(True); n=s.cycles.samples; s.cycles.samples=max(8,n//8); B=lit({'DIRECT'}); soleil_seul(False); s.cycles.samples=n; bpy.data.objects.remove(o); return np.concatenate([A,(B/np.array(DIRECT)).mean(-1,keepdims=True)],-1)
print('scène prête',flush=True)
if 'cartes' in quoi:
    V=[];U=[]
    for c in loc['cartes']:
        m=.6/min(c['ru'],c['rv']); q=.0015; a=np.array([-m,c['w']+m,c['w']+m,-m]); b=np.array([-m,-m,c['h_']+m,c['h_']+m]); p=np.tile(c['o'],(4,1)); p[:,c['a']]+=np.clip(a,q,c['w']-q); p[:,c['h']]+=np.clip(b,q,c['h_']-q); p+=c['n']*c['marge']
        e1,e2=np.eye(3)[c['a']],np.eye(3)[c['h']]; r=[0,1,2,3] if np.cross(e1,e2)@c['n']>0 else [3,2,1,0]; V.append(L.monde(p[r])); U.append(L.tex(c,a,b)[r])
    V=np.concatenate(V); U=np.concatenate(U); blanc=matiere('Cartes',(.5,.5,.5),1.,reflet=0); o=maillage('Cartes',V,np.arange(len(V)).reshape(-1,4),blanc,uv=U); cible(o)
    im=bpy.data.images.new('Cartes',W,H,float_buffer=True); im.colorspace_settings.name='Non-Color'; nt=blanc.node_tree; t=nt.nodes.new('ShaderNodeTexImage'); t.image=im; nt.nodes.active=t
    def lit(): a=np.empty(W*H*4,np.float32); im.pixels.foreach_get(a); return a.reshape(H,W,4)[...,:3]
    s.cycles.samples=spp; cuit(o,{'DIRECT','INDIRECT'},'IMAGE_TEXTURES'); np.save(O+'carte'+SUF+'.npy',lit())
    if APPOINT: bpy.data.objects.remove(o)
    else: soleil_seul(True); s.cycles.samples=max(16,spp//4); cuit(o,{'DIRECT'},'IMAGE_TEXTURES'); np.save(O+'soleil.npy',(lit()/np.array(DIRECT)).mean(-1)); soleil_seul(False); s.cycles.samples=spp; bpy.data.objects.remove(o)
if 'sommets' in quoi:
    I,B,P_,M=geo.mesures(loc['X'],loc['n'],loc['N']); print(len(P_),'points'); s.cycles.samples=spp*2; np.save(O+'sommets'+SUF+'.npy',eclats(P_,M))
if 'sondes' in quoi:
    G=np.stack(np.meshgrid(*L.AXES,indexing='ij'),-1).reshape(-1,3); D6=np.array([[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1.]]); P_=np.repeat(L.monde(G),6,0); M=np.tile(L.plan(D6),(len(G),1)); s.cycles.samples=spp*4; np.save(O+'sondes'+SUF+'.npy',eclats(P_,M).reshape(*[len(a) for a in L.AXES],6,4))
if quoi==['reflet']:
    c=bpy.data.cameras.new('Tour'); c.type='PANO'; c.panorama_type='EQUIRECTANGULAR'; c.clip_start=.02; o=bpy.data.objects.new('Tour',c); o.location=L.monde([.0,1.25,1.85]); o.rotation_euler=(math.pi/2,0,0); s.collection.objects.link(o); s.camera=o
    s.render.resolution_x,s.render.resolution_y=1024,512; s.cycles.samples=spp; s.cycles.use_denoising=True; s.render.image_settings.file_format='OPEN_EXR'; s.render.image_settings.color_mode='RGB'; s.render.image_settings.color_depth='32'; t=time.time(); rendre(O+'reflet.exr'); print('reflet',round(time.time()-t),'s')
print('fini',flush=True)

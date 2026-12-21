"""Lumière du voisinage : ombres du soleil et du ciel sur les façades, les toits, la pelouse et les haies.
Les 101 arbres sont les modèles 3D dont les images de l'appli sont tirées."""
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from chemins import *
from commun import *
import batir, vegetal, retrait, time, importlib.util
from mathutils import Matrix
spp=int(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else 64; quoi=sys.argv[sys.argv.index('--')+2:] or ['murs','pelouse','haies']
s=scene(64,64,spp); s.cycles.max_bounces=4; s.cycles.diffuse_bounces=2
gris=matiere('Gris',(.34,.33,.31),1.,reflet=0); vert=matiere('Vert',(.07,.13,.035),1.,reflet=0); clair=matiere('Clair',(.5,.5,.48),1.,reflet=0)
# Ce qui reste de la maquette porte ombre et renvoie la lumière.
m=retrait.masque(); T=batir.X[~m]; maillage('Maquette',T.reshape(-1,3),np.arange(len(T)*3).reshape(-1,3),gris)
g=batir.LOTS['garnitures']['P']; g=np.delete(g,batir.PLATS,axis=0); maillage('Garnitures',g.reshape(-1,3),np.arange(len(g)*4).reshape(-1,4),clair)
# Supports : façades pleines, une par carte.
P=[];UV=[]
for k,h in enumerate(batir.H):
    for i,O,r,n,L in batir.murs(h): P.append((k,i,O,r,L,h))
V=[];U=[];F=[]
def poly(pts,uv):
    b=len(V); V.extend(pts); U.append(uv); F.append(tuple(range(b,b+len(pts))))
cid=0; suite=[]
for k,h in enumerate(batir.H):
    for i,O,r,n,L in batir.murs(h): suite.append(('mur',cid,O,r,L,h,i)); cid+=1
    cid+=2
for _,c,O,r,L,h,i in suite:
    w,ht,d=batir.CARTES[c]; assert abs(w-L)<.01,(w,L)
    e=h['he']+.25; q=[(0,0),(L,0),(L,ht),(0,ht)] if i%2==0 else [(0,0),(L,0),(L,e),(L/2,ht),(0,e)]
    poly([(*(O+r*a),b-.25) for a,b in q],batir.uvl((c,q)))
def objet(nom,V,F,U,px,py):
    me=bpy.data.meshes.new(nom); me.from_pydata([tuple(map(float,v)) for v in V],[],F); l=me.uv_layers.new(name='L'); k=0
    for uv in U:
        for a in uv: l.data[k].uv=a; k+=1
    o=bpy.data.objects.new(nom,me); bpy.context.scene.collection.objects.link(o); mat=matiere(nom,(.33,.24,.2),1.,reflet=0); me.materials.append(mat)
    im=bpy.data.images.new(nom,px,py,float_buffer=True); im.colorspace_settings.name='Non-Color'; nt=mat.node_tree; t=nt.nodes.new('ShaderNodeTexImage'); t.image=im; nt.nodes.active=t; return o,im
murs,imurs=objet('Murs',V,F,U,batir.LW,batir.LH)
t=batir.LOTS['tuiles']; ch=[i for i in range(len(batir.ROUGE.P)) if batir.CARTES[batir.ROUGE.K[i][0]][2]==16]; ch2=[i for i in range(len(batir.BLANCHE.P)) if batir.CARTES[batir.BLANCHE.K[i][0]][2]==16]
VV=np.concatenate([t['P'].reshape(-1,3),batir.LOTS['rouge']['P'][ch].reshape(-1,3),batir.LOTS['blanche']['P'][ch2].reshape(-1,3)]); UU=np.concatenate([t['L'],batir.LOTS['rouge']['L'][ch],batir.LOTS['blanche']['L'][ch2]])
toits,itoits=objet('Toits',VV,[tuple(range(4*i,4*i+4)) for i in range(len(UU))],UU.tolist(),batir.LW,batir.LH)
# Pelouse : 90 m x 90 m.
X0,Y0,COTE=-40.,-47.,90.
pel,ipel=objet('Pelouse',[(X0,Y0,-.23),(X0+COTE,Y0,-.23),(X0+COTE,Y0+COTE,-.23),(X0,Y0+COTE,-.23)],[(0,1,2,3)],[[(0,0),(1,0),(1,1),(0,1)]],1024,1024); pel.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.085,.118,.048,1)
Q,_=vegetal.grille(); haie=maillage('Haies',Q.reshape(-1,3),np.arange(len(Q)*4).reshape(-1,4),vert)
# Arbres.
spec=importlib.util.spec_from_file_location('gen',ICI+'arbres.py'); av=sys.argv; sys.argv=['gen.py']; gen=importlib.util.module_from_spec(spec); spec.loader.exec_module(gen); sys.argv=av
feu=matiere('Feuille',(.06,.13,.025),1.,translucide=.25,reflet=0); bois=matiere('Ecorce',(.04,.034,.028),1.,reflet=0); mod=[]
for v in gen.VARIANTS:
    tv,tf,lv,lf,lc,n=gen.build(v); a=maillage('Tronc',np.array(tv),np.array(tf),bois); b=maillage('Feuilles',np.array(lv),np.array(lf),feu); mod.append((a.data,b.data)); bpy.data.objects.remove(a); bpy.data.objects.remove(b)
for i,(ty,x,y,z,e,r) in enumerate(batir.trees):
    k=int(ty)*2+i%2
    for me in mod[k]:
        o=bpy.data.objects.new('A',me); o.matrix_world=Matrix.Translation((x,y,z))@Matrix.Rotation(r,4,'Z')@Matrix.Scale(e,4); s.collection.objects.link(o)
print('scène prête',flush=True)
def cuit(o,cible='IMAGE_TEXTURES'):
    t=time.time(); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    s.render.bake.margin=3; s.render.bake.use_clear=True; s.render.bake.target=cible
    bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'}); print(o.name,round(time.time()-t),'s',flush=True)
def lit(im): a=np.empty(im.size[0]*im.size[1]*4,np.float32); im.pixels.foreach_get(a); return a.reshape(im.size[1],im.size[0],4)
O=SORTIE
if 'murs' in quoi:
    cuit(murs); cuit(toits); a=lit(imurs); b=lit(itoits); np.save(O+'lum-murs.npy',np.where(b[...,:3].sum(-1,keepdims=True)>.002,b,a))
if 'pelouse' in quoi: cuit(pel); np.save(O+'lum-pelouse.npy',lit(ipel))
if 'haies' in quoi:
    c=haie.data.color_attributes.new('lum','FLOAT_COLOR','CORNER'); haie.data.color_attributes.active_color=c; cuit(haie,'VERTEX_COLORS'); a=np.empty(len(c.data)*4,np.float32); c.data.foreach_get('color',a); np.save(O+'lum-haies.npy',a.reshape(-1,4,4))

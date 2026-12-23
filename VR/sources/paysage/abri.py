"""Lumière du mur 3 de la mission « Combien de blocs ? » : la façade d'un abri au fond du jardin, tournée vers les x positifs.
Même scène et mêmes réglages que cuire.py, avec la dalle de l'abri en plus.   python3 abri.py -- 96
Sortie : chantier/abri.dat, 256 points par ligne sur 4 octets (jour / 2,25 en sRVB, part du soleil).
Lignes 0 à 127 : parement de 4 m x 2 m, de gauche à droite et du pied au sommet. 128 et 129 : le sommet, répété.
130 à 133 : noir, pour ce qui a sa propre lumière. Ensuite la dalle, du bord avant vers le fond, sur 128 points de large.
Le script affiche aussi la lumière des six orientations, à reporter dans mur-neuf.js."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from chemins import *
import gzip,numpy as np
a_=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []; spp=int(a_[0]) if a_ else 96
source=open(ICI+'cuire.py').read().split('# --- Surfaces à cuire')[0]; sys.argv=['cuire.py','--','visite',str(spp)]; e={'__file__':ICI+'cuire.py','__name__':'cuire'}; exec(compile(source,'cuire.py','exec'),e)
import bpy,cv2,pyoidn; from exporter_chantier import remonte,DIRECT,PORTEE
s,maillage,matiere=e['s'],e['maillage'],e['matiere']
# Repère du plan : x, y vers le jardin, hauteur.
FACADE,GAUCHE=-1.75,9.80; DALLE=(-4.20,-1.55,9.60,13.60,-.18,0.)       # x min, x max, y min, y max, dessous, dessus
x0,x1,y0,y1,z0,z1=DALLE; P=np.array([(x,y,z) for z in(z0,z1) for y in(y0,y1) for x in(x0,x1)]); F=np.array([(0,1,3,2),(4,6,7,5),(0,4,5,1),(1,5,7,3),(3,7,6,2),(2,6,4,0)]); F=F[:,::-1]
maillage('Dalle abri',P,F,e['teinte'],teinte=np.tile((.40,.385,.36),(8,1)))
L,H,LD=256,128,128; HD=int(round((x1-x0)/(y1-y0)*LD)); W,T=L,H+HD
blanc=matiere('Cartes',(.5,.5,.5),1.,reflet=0); V=[];U=[]
def quad(pts,u0,v0,u1,v1): V.extend(pts); U.extend([(u0/W,v0/T),(u1/W,v0/T),(u1/W,v1/T),(u0/W,v1/T)])
quad([(FACADE+.004,GAUCHE,0),(FACADE+.004,GAUCHE+4,0),(FACADE+.004,GAUCHE+4,2),(FACADE+.004,GAUCHE,2)],0,0,L,H)                 # face vers +x : gauche, droite, haut
quad([(x1,y0,.003),(x1,y1,.003),(x0,y1,.003),(x0,y0,.003)],0,H,LD,H+HD)                                                          # dalle : du bord avant vers le fond
V,U=np.array(V,float),np.array(U); Fq=np.arange(len(V)).reshape(-1,4); n=np.cross(V[Fq[:,1]]-V[Fq[:,0]],V[Fq[:,2]]-V[Fq[:,0]]); print('normales',np.sign(n.round(3)).tolist())
c=maillage('Cartes',V,Fq,blanc,uv=U[Fq].reshape(-1,2)); im=bpy.data.images.new('Cartes',W,T,float_buffer=True); im.colorspace_settings.name='Non-Color'; nt=blanc.node_tree; t=nt.nodes.new('ShaderNodeTexImage'); t.image=im; nt.nodes.active=t
# Six orientations, près du mur puis près des palettes.
ORI=[(0,0,1),(0,0,-1),(1,0,0),(-1,0,0),(0,-1,0),(0,1,0)]; LIEUX=[[(FACADE-.1,y,z) for y in(10.6,11.6,12.6) for z in(.5,1.,1.6)],[(x,9.7+d,z) for x in(1.1,2.5,3.9) for d in(-.6,.6) for z in(.25,.6,.95)]]
Q=[];G=[]
for l,pts in enumerate(LIEUX):
    for o,N in enumerate(ORI):
        N=np.array(N,float); a=np.array([0,0,1.]) if abs(N[2])<.9 else np.array([1.,0,0]); u=np.cross(a,N); u/=np.linalg.norm(u); w=np.cross(N,u)
        for p in pts: Q.append([np.array(p)+.004*(np.cos(k)*u+np.sin(k)*w) for k in(0,2*np.pi/3,4*np.pi/3)]); G.append((l,o))
som=maillage('Sommets',np.array(Q).reshape(-1,3),np.arange(len(Q)*3).reshape(-1,3),matiere('Sommets',(.5,.5,.5),1.,reflet=0))
for o in(c,som):
    for k in('camera','diffuse','glossy','transmission','volume_scatter','shadow'): setattr(o,'visible_'+k,False)
ciel=s.world.node_tree.nodes['Background']; b=s.render.bake; b.margin=2; b.use_clear=True
def cuit(o,passes,cible):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; b.target=cible; bpy.ops.object.bake(type='DIFFUSE',pass_filter=passes)
def lit(): a=np.empty(W*T*4,np.float32); im.pixels.foreach_get(a); return a.reshape(T,W,4)[...,:3].copy()
def sommets(passes):
    k=som.data.color_attributes.get('lum') or som.data.color_attributes.new('lum','FLOAT_COLOR','CORNER'); som.data.color_attributes.active_color=k; cuit(som,passes,'VERTEX_COLORS'); a=np.empty(len(k.data)*4,np.float32); k.data.foreach_get('color',a); return a.reshape(-1,3,4)[...,:3].mean(1)
tout={'DIRECT','INDIRECT'}; s.cycles.samples=spp*4; A6=sommets(tout); s.cycles.samples=spp; cuit(c,tout,'IMAGE_TEXTURES'); A=lit()
ciel.inputs['Strength'].default_value=0; s.cycles.samples=spp; B6=sommets({'DIRECT'})/np.array(DIRECT); cuit(c,{'DIRECT'},'IMAGE_TEXTURES'); S=(lit()/np.array(DIRECT)).mean(-1)
def fini(A,S,lisse=True):
    h=np.maximum(A-S[...,None]*DIRECT,0).astype(np.float32); h=np.ascontiguousarray(pyoidn.denoise(np.ascontiguousarray(h),hdr=True,filter_type='RTLightmap')) if lisse else h
    return remonte(h+S[...,None]*DIRECT,h)
G=np.array(G); noms=['0,1,0','0,-1,0','1,0,0','-1,0,0','0,0,1','0,0,-1']; S6=B6.mean(-1); L6=fini(A6,S6,False)
for l,t in enumerate(('mur','palettes')): print(t,{noms[o]:[*L6[(G==(l,o)).all(1)].mean(0).round(2).tolist(),round(float(S6[(G==(l,o)).all(1)].mean()),3)] for o in range(6)})
M=fini(A[:H],S[:H]); D=fini(A[H:,:LD],S[H:,:LD]); print('mur au soleil',round(float((S[:H]>.3).mean()),3),'dalle au soleil',round(float((S[H:,:LD]>.35).mean()),3),'dalle',D.mean((0,1)).round(2),S[H:,:LD].mean().round(3))
def octets(L,S): j=np.clip(L/PORTEE,0,1); r=np.where(j<=.0031308,12.92*j,1.055*j**(1/2.4)-.055); return np.rint(np.concatenate([r,np.clip(S,0,1)[...,None]],-1)*255).astype('u1')
m=octets(M,S[:H]); d=np.zeros((HD,L,4),'u1'); d[:,:LD]=octets(D,S[H:,:LD]); d[:,LD:]=d[:,LD-1:LD]; out=np.concatenate([m,m[-1:],m[-1:],np.zeros((4,L,4),'u1'),d])
with open(VR+'chantier/abri.dat','wb') as f:
    with gzip.GzipFile(fileobj=f,mode='wb',compresslevel=9,mtime=0,filename='') as g: g.write(out.tobytes())
print(out.shape,os.path.getsize(VR+'chantier/abri.dat')//1024,'ko')
if os.environ.get('VUE'):
    from PIL import Image
    v=np.concatenate([out[::-1,:,:3],np.repeat(out[::-1,:,3:],3,-1)],1); Image.fromarray(v).resize((v.shape[1]*3,v.shape[0]*3),0).save(os.environ['VUE'])

"""Ombres propres des équipements (devant et derrière chaque surface) et ombres de contact sous chaque objet posé.
python3 ao.py -- 96   →  out/ao.npz
python3 ao.py -- 64 casque/chantier/1 …   ne refait que les pièces nommées et garde les autres"""
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from dossiers import *
from commun import *
from exporter_chantier import ajuste
import geo_local as L, geo, time
spp,*SEUL=sys.argv[sys.argv.index('--')+1:]; spp=int(spp); s=scene(16,16,spp,soleil=False); s.cycles.use_adaptive_sampling=False; s.cycles.use_denoising=False; gris=matiere('G',(.5,.5,.5),1.,reflet=0); R=dict(np.load(L.D+'ao.npz')) if SEUL else {}; K=64
def eclats(P,M,portee):
    a=np.where(np.abs(M[:,2:3])<.9,np.array([[0,0,1.]]),np.array([[1.,0,0]])); u=np.cross(a,M); u/=np.linalg.norm(u,axis=1,keepdims=True); w=np.cross(M,u); k=np.array([0,2*np.pi/3,4*np.pi/3]); V=P[:,None]+.0002*(np.cos(k)[None,:,None]*u[:,None]+np.sin(k)[None,:,None]*w[:,None])
    o=maillage('E',V.reshape(-1,3),np.arange(len(P)*3).reshape(-1,3),gris)
    for q in('camera','diffuse','glossy','transmission','volume_scatter','shadow'): setattr(o,'visible_'+q,False)
    c=o.data.color_attributes.new('lum','FLOAT_COLOR','CORNER'); o.data.color_attributes.active_color=c; assert len(o.data.loops)==len(P)*3
    s.world.light_settings.distance=portee; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; s.render.bake.target='VERTEX_COLORS'; bpy.ops.object.bake(type='AO'); a=np.empty(len(c.data)*4,np.float32); c.data.foreach_get('color',a); m=o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(m); return a.reshape(-1,3,4)[...,0].mean(1)
t=time.time()
for cle,inf in L.LOT.items():
    if 'kind' not in inf or SEUL and not cle.startswith(tuple(SEUL)): continue
    p,n,c=L.lire(cle); p=L.plan(p); n=L.plan(n); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9); m=maillage('M',p,np.arange(len(p)).reshape(-1,3),gris)
    # Mesure à l'intérieur des triangles, puis ajustement aux sommets : un bord caché sous une autre pièce n'assombrit pas ce qui se voit.
    X=p.reshape(-1,3,3); N=n.reshape(-1,3,3); g=np.cross(X[:,1]-X[:,0],X[:,2]-X[:,0]); g/=np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-12); plat=np.einsum('ikd,id->ik',N,g)<.5; N=np.where(plat[...,None],g[:,None],N); e=.0040 if inf['kind']=='gilet' else .0014
    I,B,P,M=geo.mesures(X,g,N); Q=np.einsum('nk,nkd->nd',B,X[I]); A=eclats(np.concatenate([P+M*e,2*Q-P-M*e]),np.concatenate([M,-M]),.22); F=[]
    for a in(A[:len(P)],A[len(P):]): v,vis=ajuste(dict(sommets=np.arange(len(X)),X=X,N=N,n=g),np.repeat(np.where(a>.02,a,0)[:,None],4,1)); F.append(np.clip(v[...,0].ravel(),0,1))
    R[cle]=np.stack(F,-1)
    if cle.endswith('false'):      # empreinte sur l'étagère : carré de 64 points débordant de 7 cm
        lo,hi=p.min(0),p.max(0); m_=.07; x0,y0,w,h=lo[0]-m_,lo[1]-m_,hi[0]-lo[0]+2*m_,hi[1]-lo[1]+2*m_; X,Y=np.meshgrid(x0+(np.arange(K)+.5)/K*w,y0+(np.arange(K)+.5)/K*h); G=np.column_stack([X.ravel(),Y.ravel(),np.full(K*K,lo[2]-.0015)]); R['sol|'+cle]=eclats(G,np.tile([0,0,1.],(K*K,1)),.20).reshape(K,K); R['cadre|'+cle]=np.array([x0,y0,w,h])
    d=m.data; bpy.data.objects.remove(m); bpy.data.meshes.remove(d); print(cle,len(p),'sommets,',len(P),'points ; ombre moyenne',R[cle].mean(0).round(2),round(time.time()-t),'s',flush=True)
np.savez_compressed(L.D+'ao.npz',**R)

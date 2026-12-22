"""Lien avec planche.c, et réglages des essences. La bibliothèque compilée reste hors du dépôt (variable PLANCHE)."""
import ctypes as C, numpy as np, os, subprocess
ICI=os.path.dirname(os.path.abspath(__file__))+os.sep; VR=os.path.normpath(ICI+'../..')+os.sep
SO=os.environ.get('PLANCHE','/tmp/planche.so')
if not os.path.exists(SO) or os.path.getmtime(SO)<os.path.getmtime(ICI+'planche.c'): subprocess.check_call(['gcc','-O3','-march=native','-ffast-math','-fopenmp','-shared','-fPIC',ICI+'planche.c','-o',SO,'-lm'])
f=C.c_float
class Planche(C.Structure):
    _fields_=[('graine',C.c_int),('nn',C.c_int),('nc',C.c_int),('ncl',C.c_int)]+[(k,f) for k in('L','W','H','py','pz','sy','sz','onde','cerne','ecart','tardif')]+[(k,f*3) for k in('clair','sombre','noeud')]+[(k,f) for k in('fibre','pores','maille','gris','sale','boue','ciment','scie','pas','arc','peluche','bord','usure','aubier','vernis','tete','zinc')]+[('N',f*6*16),('C',f*6*24),('K',f*3*16)]
lib=C.CDLL(SO); lib.face.argtypes=[C.POINTER(Planche),C.c_int,f,C.c_int,C.c_int,C.POINTER(f),C.POINTER(f)]
EPICEA=dict(clair=(222,188,140),sombre=(166,113,66),noeud=(150,92,50),cerne=.0034,ecart=.75,tardif=.80,fibre=.30,pores=.35,maille=0,aubier=.09)
PIN=dict(clair=(226,186,130),sombre=(172,108,56),noeud=(146,82,40),cerne=.0030,ecart=.8,tardif=.95,fibre=.24,pores=.45,maille=0,aubier=.07)
HETRE=dict(clair=(216,172,126),sombre=(188,138,94),noeud=(140,90,56),cerne=.0036,ecart=.7,tardif=.55,fibre=.30,pores=.55,maille=1,aubier=.5)
def planche(L,W,H,graine,essence,noeuds=(),fentes=(),clous=(),**k):
    r=np.random.default_rng(graine); p=Planche(); p.graine=graine; p.L,p.W,p.H=L,W,H
    d=dict(py=r.uniform(-.3,.3)*W,pz=-r.uniform(.05,.10),sy=r.normal(0,.012),sz=r.normal(0,.016),onde=.006,gris=.3,sale=.3,boue=0,ciment=0,scie=0,pas=.004,arc=0,peluche=.05,bord=.002,usure=.5,vernis=0,tete=.0042,zinc=0); d.update(essence); d.update(k)
    for q,v in d.items(): setattr(p,q,(f*3)(*v) if isinstance(v,(tuple,list)) else v)
    p.nn,p.nc,p.ncl=len(noeuds),len(fentes),len(clous)
    for i,n in enumerate(noeuds): p.N[i]=(f*6)(*n)
    for i,n in enumerate(fentes): p.C[i]=(f*6)(*n)
    for i,n in enumerate(clous): p.K[i]=(f*3)(*n)
    return p
def noeuds(r,L,n,ray=(.004,.013),haut=True,mort=.4):
    """Nœuds répartis en verticilles le long du tronc, tournés surtout vers la face visible."""
    out=[]; xs=np.sort(r.uniform(-.47,.47,max(1,n)))*L
    for x in xs:
        a=np.pi/2+r.normal(0,.55) if haut else r.uniform(0,2*np.pi); out.append((x+r.normal(0,.01),a,r.uniform(*ray),float(r.random()<mort),r.normal(.12,.10),r.uniform(.5,1.)))
    return out[:16]
def face(p,axe,sens,w,h,cadre=None):
    hu,hv=((p.L,p.W),(p.L,p.H),(p.W,p.H),(p.L,p.W))[axe]; c=(f*4)(*(cadre or (-hu/2,hu/2,-hv/2,hv/2))); o=np.empty((h,w,4),np.float32); lib.face(C.byref(p),axe,sens,w,h,c,o.ctypes.data_as(C.POINTER(f))); return o
def eclaire(o,mmu,mmv,soleil=(-.45,-.5,.74),force=1.):
    """Aperçu : couleur et relief sous une lumière rasante. mmu, mmv : taille d'un pixel en millimètres."""
    c=(np.clip(o[...,:3],0,255)/255)**2.2; h=o[...,3]; gx=np.gradient(h,axis=1)/mmu; gy=np.gradient(h,axis=0)/mmv; n=np.stack([-gx*force,-gy*force,np.ones_like(h)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True); s=np.array(soleil)/np.linalg.norm(soleil); d=np.clip(n@s,0,None)/s[2]; e=c*(d[...,None]*.72+.30*np.clip(.55+.45*n[...,2:3],0,1)); return (np.clip(e,0,1)**(1/2.2)*255).astype(np.uint8)

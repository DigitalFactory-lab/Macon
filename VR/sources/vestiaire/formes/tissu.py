"""Outils de couture : passer de la pose de coupe au vêtement drapé, poser poches et galons, trancher les couleurs."""
import bpy, numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from scipy.ndimage import gaussian_filter,maximum_filter,map_coordinates
unit=lambda v:np.asarray(v,float)/(np.linalg.norm(v)+1e-15)
def tri(F):
    T=[]
    for q in F:
        q=list(dict.fromkeys(int(i) for i in q)); T+=[(q[0],q[i],q[i+1]) for i in range(1,len(q)-1)]
    return np.array(T)
def normales(P,T):
    n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); N=np.zeros_like(P); [np.add.at(N,T[:,k],n) for k in range(3)]; return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-15)
class Tissu:
    """P0 : pose de coupe ; P1 : drapé. Un point de l'un se retrouve sur l'autre par le même triangle."""
    def __init__(s,P0,P1,F):
        s.P0,s.P1,s.T=np.asarray(P0),np.asarray(P1),tri(F); s.N=normales(s.P1,s.T); s.N0=normales(s.P0,s.T); s.b0=BVHTree.FromPolygons(s.P0.tolist(),s.T.tolist(),all_triangles=True); s.b1=BVHTree.FromPolygons(s.P1.tolist(),s.T.tolist(),all_triangles=True)
    def refait(s): s.N=normales(s.P1,s.T); s.b1=BVHTree.FromPolygons(s.P1.tolist(),s.T.tolist(),all_triangles=True)
    def bary(s,k,q,P):
        a,b,c=P[s.T[k]]; v0,v1,v2=b-a,c-a,q-a; d00,d01,d11,d20,d21=v0@v0,v0@v1,v1@v1,v2@v0,v2@v1; D=d00*d11-d01*d01+1e-20; v=(d11*d20-d01*d21)/D; w=(d00*d21-d01*d20)/D; r=np.clip([1-v-w,v,w],0,1); return r/r.sum()
    def vers(s,o,d):
        """Du point o dans la direction d (pose de coupe) : le point drapé."""
        q,_,k,_=s.b0.ray_cast(Vector(o),Vector(d)); 
        if q is None: q,_,k,_=s.b0.find_nearest(Vector(np.asarray(o)+.1*np.asarray(d)))
        r=s.bary(k,np.array(q),s.P0); return r@s.P1[s.T[k]]
    def versn(s,o,d):
        """Comme vers, avec la normale fine de l'étoffe."""
        q,_,k,_=s.b0.ray_cast(Vector(o),Vector(d))
        if q is None: q,_,k,_=s.b0.find_nearest(Vector(np.asarray(o)+.1*np.asarray(d)))
        r=s.bary(k,np.array(q),s.P0); return r@s.P1[s.T[k]],unit(r@s.N[s.T[k]])
    def pres(s,q0):
        q,_,k,_=s.b0.find_nearest(Vector(q0)); r=s.bary(k,np.array(q),s.P0); return r@s.P1[s.T[k]]
    def hauteur(s,Q,N,h=.05,sur=()):
        """Hauteur de l'étoffe au-dessus de chaque point Q, le long de N."""
        H=np.full(len(Q),-.004)
        for i,(q,n) in enumerate(zip(Q,N)):
            for b in(s.b1,*[x.arbre() for x in sur]):
                p,_,_,d=b.ray_cast(Vector(q+n*h),Vector(-n),h+.03)
                if p is not None: H[i]=max(H[i],h-d)
        return H
def lisse_grille(Q,sig):
    """Lisse une grille de points sans la rétrécir."""
    n,m=Q.shape[:2]; v,u=np.meshgrid(np.linspace(0,1,n),np.linspace(0,1,m),indexing='ij'); B=(1-v)[...,None]*((1-u)[...,None]*Q[0,0]+u[...,None]*Q[0,-1])+v[...,None]*((1-u)[...,None]*Q[-1,0]+u[...,None]*Q[-1,-1]); R=Q-B; R=np.stack([gaussian_filter(R[...,k],sig,mode='nearest') for k in range(3)],-1); return B+R
def normale_grille(Q):
    a=np.gradient(Q,axis=1); b=np.gradient(Q,axis=0); n=np.cross(a,b); return n/(np.linalg.norm(n,axis=-1,keepdims=True)+1e-15)
def lignes(L,e,n):
    """Lignes de maille sur une longueur L : une piqûre à e du bord, le reste régulier."""
    return np.concatenate([[0],np.linspace(e/L,1-e/L,n),[1]])
def cherche(G,v,u): n,m=G.shape[:2]; return np.stack([map_coordinates(G[...,k],[v*(n-1),u*(m-1)],order=1,mode='nearest') for k in range(G.shape[2])],-1)
class Piece:
    def __init__(s,nom,couleur,part='tenue'): s.nom,s.couleur,s.part=nom,couleur,part; s.V=[];s.F=[];s.C=[]; s.n=0
    def ajoute(s,V,F,c=None,sens=1): V=np.asarray(V).reshape(-1,3); s.V.append(V); s.F+=[tuple(int(i)+s.n for i in (f if sens>0 else f[::-1])) for f in F]; s.C+=[c or s.couleur]*len(F); s.n+=len(V)
    def sort(s): return np.concatenate(s.V),s.F,s.C
    def arbre(s):
        if not hasattr(s,'_b'): V=np.concatenate(s.V); s._b=BVHTree.FromPolygons(V.tolist(),tri(s.F).tolist(),all_triangles=True)
        return s._b
def grille(n,m,ferme=False): return [(i*m+j,i*m+(j+1)%m,(i+1)*m+(j+1)%m,(i+1)*m+j) for i in range(n-1) for j in range(m if ferme else m-1)]
def poche(t,nom,place,L,H,nu,nv,rond=.010,gondole=.0009,ep=.003,bord=.0012,raide=2.,soufflet=.012,couleur='panneau',part='tenue',piqure=.007,haut=None,bas=None,cotes=None,base=.0,rebord=None,coutures=True,sur=()):
    """Pièce rapportée. place(u,v) : départ et direction du rayon dans la pose de coupe, u et v de 0 à 1, v=0 en bas.
    ep : épaisseur au milieu ; bord : au bord cousu ; haut, bas, cotes : épaisseur des bords décousus ; base : hauteur de départ (rabat posé sur une poche)."""
    n,m=max(9,int(H/.011)),max(9,int(L/.011)); vv,uu=np.linspace(0,1,n),np.linspace(0,1,m)
    def arrondi(u,v):
        a,b=min(u,1-u)*L,min(v,1-v)*H
        if a>=rond or b>=rond or not rond: return u,v
        x,y=rond-a,rond-b; k=max(x,y)/(np.hypot(x,y)+1e-9); return (u+(1 if u<.5 else -1)*x*(1-k)/L),(v+(1 if v<.5 else -1)*y*(1-k)/H)
    Q=np.array([[t.vers(*place(u,v)) for u in uu] for v in vv]); S=lisse_grille(Q,raide); N=normale_grille(lisse_grille(S,2.)); C=t.N.mean(0)
    # La normale doit sortir du vêtement.
    k=t.b1.find_nearest(Vector(Q[n//2,m//2]))[2]
    if t.N[t.T[k]].mean(0)@N[n//2,m//2]<0: N=-N; sens=-1
    else: sens=1
    h=t.hauteur(S.reshape(-1,3),N.reshape(-1,3),sur=sur).reshape(n,m); h2=np.maximum(gaussian_filter(maximum_filter(h,3),1.),h); U,Vv=np.meshgrid(uu,vv); d=lambda x,e:np.clip(x/e,0,1)
    def prof(x,e): x=np.clip(x/e,0,1); return np.sqrt(np.clip(1-(1-x)**2,0,1))
    g=np.minimum.reduce([prof(U*L,soufflet) if cotes is None else prof(U*L,soufflet)*0+1,prof((1-U)*L,soufflet) if cotes is None else 1+0*U,prof(Vv*H,soufflet) if bas is None else 1+0*U,prof((1-Vv)*H,soufflet) if haut is None else 1+0*U]); E=base+bord+(ep-bord)*g
    for val,x in((haut,(1-Vv)*H),(bas,Vv*H)):
        if val is not None: E=E+(val-ep)*np.exp(-(x/(.35*H))**2)
    HH=h2+E; G=np.concatenate([S+HH[...,None]*N,S+(h2-.002+base*.6)[...,None]*N],-1); lu,lv=lignes(L,piqure,nu),lignes(H,piqure,nv); b,a=np.meshgrid(lv,lu,indexing='ij'); al=np.array([[arrondi(x,y) for x in lu] for y in lv]); a,b=al[...,0],al[...,1]; P=cherche(G,b,a); dessus,dessous=P[...,:3].copy(),P[...,3:]; Nn=cherche(N,b,a); Nn/=np.linalg.norm(Nn,axis=-1,keepdims=True); rg=np.random.default_rng(abs(hash(nom))%2**31 if False else sum(map(ord,nom))+int(1e4*abs(P[0,0,0]))); g_=gaussian_filter(rg.normal(0,1,(24,24)),2.2); g_/=g_.std(); dedans=np.clip(np.minimum(np.minimum(a,1-a)*L,np.minimum(b,1-b)*H)/.02,0,1); dessus+=(gondole*dedans*map_coordinates(g_,[4+b*H/.022,4+a*L/.022],order=1,mode='nearest'))[...,None]*Nn
    if coutures: dessus[1:-1,1]-=.0013*Nn[1:-1,1]; dessus[1:-1,-2]-=.0013*Nn[1:-1,-2]; dessus[1,1:-1]-=.0013*Nn[1,1:-1]; dessus[-2,1:-1]-=.0013*Nn[-2,1:-1]
    # Rien ne doit percer entre deux points de la maille : on soulève la pièce là où ce qu'elle couvre dépasse.
    r,c=dessus.shape[:2]
    for _ in range(4):
        pousse=np.zeros((r,c)); w=[(x,y) for x in(.04,.27,.5,.73,.96) for y in(.04,.27,.5,.73,.96)]
        A_=np.array([[(1-y)*((1-x)*dessus[i,j]+x*dessus[i,j+1])+y*((1-x)*dessus[i+1,j]+x*dessus[i+1,j+1]) for x,y in w] for i in range(r-1) for j in range(c-1)]); B_=np.repeat(np.array([Nn[i:i+2,j:j+2].reshape(-1,3).mean(0) for i in range(r-1) for j in range(c-1)])[:,None],len(w),1); B_/=np.linalg.norm(B_,axis=-1,keepdims=True); hh=t.hauteur(A_.reshape(-1,3),B_.reshape(-1,3),h=.012,sur=sur).reshape(-1,len(w)).max(1).reshape(r-1,c-1)+.0010
        if hh.max()<=1e-5: break
        for i in range(r-1):
            for j in range(c-1): pousse[i:i+2,j:j+2]=np.maximum(pousse[i:i+2,j:j+2],max(0,hh[i,j]))
        dessus+=pousse[...,None]*Nn
    p=Piece(nom,couleur,part); p.ajoute(dessus,grille(r,c),sens=sens)
    tour=[(0,j) for j in range(c)]+[(i,c-1) for i in range(1,r)]+[(r-1,j) for j in range(c-2,-1,-1)]+[(i,0) for i in range(r-2,0,-1)]; A=np.array([dessus[i,j] for i,j in tour]); B=np.array([dessous[i,j] for i,j in tour]) if rebord is None else np.array([dessus[i,j]-rebord*Nn[i,j] for i,j in tour]); k=len(tour); p.ajoute(np.concatenate([A,B]),[(j,k+j,k+(j+1)%k,(j+1)%k) for j in range(k)],sens=sens); p.surface=(dessus,Nn); p.ferme=haut is None; return p
def ruban(t,nom,ligne,large,ep,couleur,part='tenue',n=None,raide=1.5,plat=False):
    """Galon cousu le long d'une ligne de points drapés (n×3), avec sa normale."""
    P,N=ligne; P=np.stack([gaussian_filter(P[:,k],raide,mode='nearest') for k in range(3)],1) if raide else P; N=np.stack([gaussian_filter(N[:,k],2.,mode='nearest') for k in range(3)],1); N/=np.linalg.norm(N,axis=1,keepdims=True); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); L=np.cross(T,N); L/=np.linalg.norm(L,axis=1,keepdims=True); w=large/2
    h=np.maximum.reduce([t.hauteur(P+L*x,N) for x in(-w,0,w)]); h=np.maximum(gaussian_filter(h,1.,mode='nearest'),h-.001); prof=[(-w-.0004,-.002),(-w,ep*.8),(-w+.0015,ep),(w-.0015,ep),(w,ep*.8),(w+.0004,-.002)]; V=np.array([[q+l*x+nn*(hh+y) for x,y in prof] for q,l,nn,hh in zip(P,L,N,h)]); p=Piece(nom,couleur,part); p.ajoute(V,grille(len(P),len(prof))); return p
def fend(M,f):
    """Coupe les triangles là où f change de signe. M : dict de tableaux par sommet + 'T'."""
    T=M['T']; f=np.where(np.abs(f)<1e-7,1e-7,f); s=f>0; n=len(f); neuf={}; add=[]; out=[]
    def milieu(i,j):
        k=(min(i,j),max(i,j))
        if k not in neuf: neuf[k]=n+len(add); w=f[k[0]]/(f[k[0]]-f[k[1]]); add.append((k[0],k[1],w))
        return neuf[k]
    for t in T:
        z=s[t]; c=z.sum()
        if c in(0,3): out.append(tuple(t)); continue
        i=int(np.flatnonzero(z==(c==1))[0]); a,b,d=t[i],t[(i+1)%3],t[(i+2)%3]; p,q=milieu(a,b),milieu(a,d); out+=[(a,p,q),(p,b,d),(p,d,q)]
    if add and len(add):
        A=np.array([(a,b) for a,b,_ in add]); w=np.array([x for *_,x in add])
        for k in M:
            if k!='T': M[k]=np.concatenate([M[k],M[k][A[:,0]]*(1-w)[:,None]+M[k][A[:,1]]*w[:,None]])
    M['T']=np.array(out); return M

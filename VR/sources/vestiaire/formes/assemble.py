"""Tout le mannequin : corps visible, vêtements allégés et tranchés par couleur, pièces cousues, chaussures. Écrit mannequin.npz (triangles, normales, couleurs, parties)."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np
from tissu import *; import pantalon, blouson
from pose import PIEDS,SEMELLE
import meshoptimizer as mo, ctypes as ct
_f=mo.simplifier.lib.meshopt_simplifyWithAttributes; _pu,_pf,_pb,_z=ct.POINTER(ct.c_uint),ct.POINTER(ct.c_float),ct.POINTER(ct.c_ubyte),ct.c_size_t
_f.argtypes=[_pu,_pu,_z,_pf,_z,_z,_pf,_z,_pf,_z,_pb,_z,ct.c_float,ct.c_uint,_pf]; _f.restype=_z
def affine(P0,P1,F):
    """Une subdivision lisse, la même pour la pose de coupe et pour le drapé."""
    out=[]
    for P in(P0,P1):
        me=bpy.data.meshes.new('s'); me.from_pydata(np.asarray(P).tolist(),[],[list(dict.fromkeys(map(int,q))) for q in F]); o=bpy.data.objects.new('s',me); bpy.context.scene.collection.objects.link(o); m=o.modifiers.new('S','SUBSURF'); m.levels=m.render_levels=1; e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); Q=np.empty(len(e.vertices)*3); e.vertices.foreach_get('co',Q); G=[list(p.vertices) for p in e.polygons]; bpy.data.objects.remove(o); out.append(Q.reshape(-1,3))
    return out[0],out[1],G
def simplifie(P,N,T,zone,n,poids=.35,verrou=None):
    """Allège sans déplacer un seul point : normales et coutures entre couleurs respectées. zone : une valeur par triangle. Rend indices et couple (point, zone)."""
    cle=np.stack([T.ravel(),np.repeat(zone,3)],1); u,inv=np.unique(cle,axis=0,return_inverse=True); I=inv.ravel().astype(np.uint32); X=P[u[:,0]].astype(np.float32); A=np.concatenate([N[u[:,0]],u[:,1:]*1.],1).astype(np.float32); D=np.zeros(len(I),np.uint32); w=np.array([poids]*3+[1.],np.float32); er=np.zeros(1,np.float32)
    k=mo.simplify_with_attributes(D,I,X,np.ascontiguousarray(A),w,target_index_count=int(n)*3,target_error=.05,result_error=er,vertex_lock=None if verrou is None else verrou[u[:,0]].astype(np.uint8)); D=D[:k].reshape(-1,3); print('  allégé',len(T),'->',len(D),'écart',er[0].round(5)); return u[D][...,0],u[D[:,0]][:,1]
def vetement(t,n,champs,couleur_de):
    """Tranche les couleurs sur le maillage fin, puis allège."""
    P0,P1,G=affine(t.P0,t.P1,t.F); T=tri(G); M=dict(P=P1,P0=P0,N=normales(P1,T),T=T)
    for nom in champs(P0): M=fend(M,champs(M['P0'])[nom])
    f=champs(M['P0']); C=[couleur_de(f,i) for i in M['T']]; noms=list(dict.fromkeys(C)); z=np.array([noms.index(c) for c in C]); I,z=simplifie(M['P'],M['N'],M['T'],z,n); N=M['N']/np.linalg.norm(M['N'],axis=1,keepdims=True); return M['P'],M['P0'],N,I,np.array(noms,dtype=object)[z]
def bords(T):
    """Boucles de bord d'une liste de triangles."""
    e={}; 
    for a,b,c in T:
        for p,q in((a,b),(b,c),(c,a)): e[(p,q)]=1
    nx={p:q for (p,q) in e if (q,p) not in e}; vus=set(); L=[]
    for a in list(nx):
        if a in vus: continue
        b=[a]; vus.add(a); c=nx[a]
        while c!=a and c in nx and c not in vus: b.append(c); vus.add(c); c=nx[c]
        L.append(b)
    return L
def ourlets(P,N,I,C,vers,ep=.0028,prof=.012,suit=False):
    """Rentre le bord du tissu : une tranche visible, puis un revers à l'intérieur. vers(b) : direction du revers pour la boucle b, ou None.
    suit : le revers longe l'étoffe au lieu de monter tout droit, là où elle fait des plis."""
    L=[]
    for b in bords(I):
        d=vers(P[b])
        if d is None: continue
        i=next(k for k,t in enumerate(I) if b[0] in t and b[1] in t); A=P[b]; n=N[b]
        if suit:
            t=np.roll(A,-1,0)-np.roll(A,1,0); e=np.cross(n,t); e/=np.linalg.norm(e,axis=1,keepdims=True)+1e-12; e*=1 if (e@d).mean()>0 else -1; e=np.stack([gaussian_filter(e[:,k],1.2,mode='wrap') for k in range(3)],1); d=e/(np.linalg.norm(e,axis=1,keepdims=True)+1e-12)
        R1=A-n*ep; R2=R1+d*prof-n*(ep*.6 if suit else 0); m=len(b); V=np.concatenate([A,R1,R2]); F=[(j,m+j,m+(j+1)%m,(j+1)%m) for j in range(m)]+[(m+j,2*m+j,2*m+(j+1)%m,m+(j+1)%m) for j in range(m)]; X,NN,_=lisse_normales(V,F,50); L.append((C[i],X,NN))
    return L
def masque(P,N,I,pieces):
    """Triangles du vêtement entièrement cachés sous une poche cousue."""
    B=[]
    for p in pieces:
        if not hasattr(p,'surface') or min(p.surface[0].shape[:2])<5: continue
        q=p.surface[0]; a=1; h=1 if p.ferme else 3; q=q[a:q.shape[0]-h,a:-a]; r,c=q.shape[:2]; B.append(BVHTree.FromPolygons(q.reshape(-1,3).tolist(),tri(grille(r,c)).tolist(),all_triangles=True))
    u=np.unique(I); ok=np.zeros(len(P),bool)
    for i in u:
        for b in B:
            if b.ray_cast(Vector(P[i]-N[i]*.004),Vector(N[i]),.030)[0] is not None: ok[i]=True; break
    k=ok[I].all(1); print('  cachés sous les poches',k.sum()); return k
def lire(nom): c=np.load('coupes.npz'); d=np.load(f'drape-{nom}.npz'); t=Tissu(c[nom+'_P'],d['P'],d['F']); t.F=d['F']; return t
def lisse_normales(V,F,angle):
    """Triangles à normales lissées, sauf aux arêtes plus vives que l'angle donné. Rend P,N par coin."""
    T=tri(F).reshape(-1,3).astype(int); X=V[T]; n=np.cross(X[:,1]-X[:,0],X[:,2]-X[:,0]); a=np.linalg.norm(n,axis=1,keepdims=True); u=n/(a+1e-15); _,ref=np.unique(np.round(V/2e-5).astype(np.int64),axis=0,return_inverse=True); ref=ref.ravel(); inc={}
    for i,t in enumerate(T):
        for v in t: inc.setdefault(int(ref[v]),[]).append(i)
    c=np.cos(np.radians(angle)); N=np.empty((len(T),3,3))
    for i,t in enumerate(T):
        for k,v in enumerate(t): j=inc[int(ref[v])]; j=[x for x in j if u[x]@u[i]>=c]; s=n[j].sum(0); N[i,k]=s/(np.linalg.norm(s)+1e-15)
    return X,N,T
def corps():
    """Tête, cou et mains du corps, sans ce que les vêtements cachent."""
    d=np.load('corps.npz'); P=d['P']+[0,SEMELLE,0]; F=d['F']; no=int(d['oeil']); W=d['W']; noms=list(d['noms']); return P,F,no,W,noms
def subdivise(P,F,k=1):
    me=bpy.data.meshes.new('s'); u=np.unique(F); r=np.full(len(P),-1); r[u]=np.arange(len(u)); me.from_pydata(P[u].tolist(),[],[list(dict.fromkeys(map(int,q))) for q in r[F]]); o=bpy.data.objects.new('s',me); bpy.context.scene.collection.objects.link(o)
    if k: m=o.modifiers.new('S','SUBSURF'); m.levels=m.render_levels=k
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); Q=np.empty(len(e.vertices)*3); e.vertices.foreach_get('co',Q); G=[list(p.vertices) for p in e.polygons]; bpy.data.objects.remove(o); return Q.reshape(-1,3),G
def ferme_bouche(Q,G,lacet):
    """Les lèvres du corps libre bâillent d'un ou deux millimètres : on les rapproche jusqu'à se toucher, sans changer le reste du visage."""
    c,s=np.cos(lacet),np.sin(lacet); R=np.array([[c,0,-s],[0,1,0],[s,0,c]]); X=Q@R.T; b=BVHTree.FromPolygons(X.tolist(),tri(G).tolist(),all_triangles=True); nez=X[np.argmax(np.where(np.abs(X[:,1]-np.median(X[:,1]))<.12,X[:,2],-9))]; x0=nez[0]; L=[]
    ys=np.arange(nez[1]-.055,nez[1]-.018,.0002)
    for x in np.arange(-.026,.0261,.001):
        z=np.array([(lambda h:h[0][2] if h[0] is not None else -9.)(b.ray_cast(Vector((x0+x,y,1.)),Vector((0,0,-1)))) for y in ys]); m=np.array([max(z[max(0,i-12):i+1].max(),0)+0 for i in range(len(z))]); m2=np.array([z[i:i+13].max() for i in range(len(z))]); k=np.flatnonzero(z<np.minimum(m,m2)-.0022)
        if len(k): L.append((x,ys[k].mean(),(k[-1]-k[0]+1)*.0001))
    if not L: print('  bouche : lèvres déjà jointes'); return Q
    L=np.array(L); print('  bouche : fente de',L[:,0].min().round(4),'à',L[:,0].max().round(4),'jusqu’à',(2*L[:,2].max()*1000).round(2),'mm'); f=np.polyfit(L[:,0],L[:,1],min(4,len(L)-1)); xx=X[:,0]-x0; mi=np.polyval(f,np.clip(xx,L[:,0].min(),L[:,0].max())); h=np.interp(xx,L[:,0],L[:,2],left=0,right=0)+.00035*(np.abs(xx)<.028)
    dy=X[:,1]-mi; a=np.abs(dy); pres=(X[:,2]>nez[2]-.060)&(a<.016); ny=mi+np.sign(dy)*np.maximum(0,a-h*np.exp(-np.maximum(0,a-h)/.0034)); X[pres,1]=ny[pres]; return X@R
def sans_depasser(X,N,coque,axe,marge=.0012):
    """Retire de la chaussure ce qui traverserait le bas du pantalon : le vêtement le cache de toute façon."""
    ok=np.ones(len(X),bool)
    for i,t in enumerate(X):
        for p in t:
            a=np.array([axe[0],p[1],axe[1]]); d=p-a; l=np.linalg.norm(d)
            if l<1e-6: continue
            q=coque.ray_cast(Vector(a),Vector(d/l),l+marge)[0]
            if q is not None: ok[i]=False; break
    return X[ok],N[ok]
def tout(nb=9000,np_=9000,nt=5200,nm=1500):
    d=np.load('coupes.npz'); L=[]   # (nom, partie, couleur, X, N)
    tp=lire('pantalon'); pp=pantalon.monte(d,tp); tb=lire('veste'); P,F,no,W,noms=corps(); arbre=BVHTree.FromPolygons(P.tolist(),tri(F[:no]).tolist(),all_triangles=True); c=np.load('corps.npz'); J=lambda b:c['JH'][noms.index(b)]+[0,SEMELLE,0]; pb=blouson.monte(d,tb,arbre,J('neck01'),J('head')+[0,0,-.01])
    for p in pp+pb:
        V,G,C=p.sort(); X,N,_=lisse_normales(V,G,48); nt_=[len(q)-2 for q in G]; C=np.repeat(np.array(C,dtype=object),nt_)
        for k in dict.fromkeys(C): L.append((p.nom,p.part,k,X[C==k],N[C==k]))
    # Pantalon : bas des jambes renforcé en noir ; le haut, sous le blouson, disparaît.
    P1,P0,N1,I,C=vetement(tp,np_,lambda q:dict(bas=q[:,1]-.098),lambda f,i:'panneau' if f['bas'][i].mean()<0 else 'toile'); k=masque(P1,N1,I,pp); I,C=I[~k],C[~k]
    for co in('toile','panneau'): L.append(('pantalon','tenue',co,P1[I[C==co]],N1[I[C==co]]))
    for co,X,N in ourlets(P1,N1,I,C,lambda b:np.array([0,1.,0]) if b[:,1].mean()<.2 and len(b)>12 else None,prof=.009,suit=True): L.append(('pantalon','tenue',co,X,N))
    bas=P1[I].mean(1)[:,1]<.22; coque=BVHTree.FromPolygons(P1.tolist(),I[bas].tolist(),all_triangles=True)
    P1,P0,N1,I,C=vetement(tb,nb,lambda q:blouson.couleurs(d,q),blouson.couleur); k=masque(P1,N1,I,pb); ga,ca=I[k],C[k]; I,C=I[~k],C[~k]
    for co in('bleu','marine','cotes'):
        L.append(('blouson','tenue',co,P1[I[C==co]],N1[I[C==co]]))
        if (ca==co).any(): L.append(('dessous','sous-gilet',co,P1[ga[ca==co]],N1[ga[ca==co]]))   # visible seulement quand les poches sont retirées
    pl=[J('wrist.L'),J('wrist.R')]; co_=[J('lowerarm01.L'),J('lowerarm01.R')]
    def vers(b):
        m=b.mean(0)
        if abs(m[0])>.2: q=0 if m[0]>0 else 1; return unit(co_[q]-pl[q])
        return np.array([0,1.,0]) if m[1]<1.15 and len(b)>12 else None
    for co,X,N in ourlets(P1,N1,I,C,vers): L.append(('blouson','tenue',co,X,N))
    # Corps : la tête et le cou, puis les mains jusque sous les poignets.
    wt=W[:,[i for i,b in enumerate(noms) if b in('neck01','neck02','neck03','head') or any(z in b for z in('oculi','orbicularis','levator','oris','risor','tempor','jaw','special','eye','tongue'))]].sum(1); y=P[:,1]
    for nom,part,garde,cible,sub in(('tete','tenue',(wt>.25)&(y>1.49),nt,1),('main-L','gants',(P[:,0]>.2)&(y<.985)&(y>.60),nm,1),('main-R','gants',(P[:,0]<-.2)&(y<.985)&(y>.60),nm,1)):
        q=np.array([f for f in F[:no] if garde[f].all()]); Q,G=subdivise(P,q,sub); Q=ferme_bouche(Q,G,np.radians(-5.95)) if nom=='tete' else Q; T=tri(G); nn=normales(Q,T); B,_=simplifie(Q,nn,T,np.zeros(len(T),int),cible,.25); L.append((nom,part,'peau',Q[B],nn[B]))
    q=F[no:]; Q,G=subdivise(P,q,0); X,N,_=lisse_normales(Q,G,80); L.append(('yeux','tenue','peau',X,N))
    # Baskets de ville : ce qu'on a aux pieds en arrivant. À remplacer par les bottes de sécurité.
    import pickle; D=pickle.load(open('bottes.pkl','rb'))
    for c,sg in(('L',1),('R',-1)):
        x,z,ou=PIEDS[c]; a=np.radians(sg*ou); R=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])
        for co,X,N in D['basket']: X,N=X*[sg,1,1]@R.T+[x,0,z],N*[sg,1,1]@R.T; X,N=(X[:,::-1],N[:,::-1]) if sg<0 else (X,N); av=len(X); X,N=sans_depasser(X,N,coque,(R@[0,0,-.006]+[x,0,z])[[0,2]]); av!=len(X) and print('  ',c,co,av-len(X),'triangles retirés sous le pantalon'); L.append(('chaussure-'+c,'bottes',co,X,N))
        # Chaussette : de la chaussure jusque dans la jambe du pantalon.
        a=np.linspace(0,2*np.pi,18,endpoint=False); H=[(.085,.030,.047,-.004),(.108,.0335,.046,-.004),(.118,.0325,.043,-.005),(.150,.034,.041,-.010),(.190,.036,.042,-.013)]; V=np.array([[w*np.sin(t),h,zc+d_*np.cos(t)] for h,w,d_,zc in H for t in a])*[sg,1,1]@R.T+[x,0,z]; G=grille(len(H),18,True); G=[g[::-1] for g in G] if sg<0 else G; X,N,_=lisse_normales(V,G,60); L.append(('chaussette-'+c,'bottes','chaussette',X,N))
    return L
from teintes import CHAUSSURES as _cb
COUL=dict({k:v for k,v in _cb.items() if k in('basket','basket2','blanc','lacet2','metal','fond','fil2','doublure')},chaussette=(58,62,68),renfort=(62,66,72),peau=(228,226,219),toile=(112,113,112),panneau=(42,45,50),ceinture=(30,27,25),jaune=(226,184,60),bleu=(48,73,102),marine=(27,42,62),cotes=(24,34,48),dents=(120,124,128),orange=(240,120,20),cuir=(48,42,40),semelle=(84,88,92))
if __name__=='__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); L=tout(); n=0; par={}
    for nom,part,co,X,N in L: n+=len(X); par[nom]=par.get(nom,0)+len(X)
    print(par); print(n,'triangles'); np.savez('mannequin.npz',**{f'{i:03d}|{a}|{b}|{c}':np.concatenate([X,N],-1).astype(np.float32) for i,(a,b,c,X,N) in enumerate(L)})

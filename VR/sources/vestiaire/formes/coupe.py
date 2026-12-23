"""Coupe des vêtements : la surface du corps, bras écartés, lissée, élargie puis ramenée à un tissu de mailles régulières."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy, time
from pose import *
from scipy.sparse import coo_matrix
from scipy.spatial import cKDTree
def lisse01(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def region(P,F,garde):
    k=garde(P); f=[tuple(q) for q in F if all(k[i] for i in q)]
    while True:          # bord propre : chaque point du bord n'a que deux arêtes libres
        from collections import Counter
        e=Counter(tuple(sorted((q[i],q[(i+1)%len(q)]))) for q in f for i in range(len(q))); b=Counter(i for a,n in e.items() if n==1 for i in a); mal={i for i,n in b.items() if n!=2}
        if not mal: break
        f=[q for q in f if not mal&set(q)]
    u=np.unique(np.concatenate([np.array(q) for q in f])); r=np.full(len(P),-1); r[u]=np.arange(len(u)); return u,[[int(r[i]) for i in q] for q in f]
def voisins(n,F):
    a=np.array([(q[i],q[(i+1)%len(q)]) for q in F for i in range(len(q))]); i=np.concatenate([a[:,0],a[:,1]]); j=np.concatenate([a[:,1],a[:,0]]); M=coo_matrix((np.ones(len(i)),(i,j)),shape=(n,n)).tocsr(); M.data[:]=1; d=np.asarray(M.sum(1)).ravel(); M=M.multiply(1/d[:,None]).tocsr(); return M
def normales(P,F):
    N=np.zeros_like(P)
    for q in F:
        q=np.array(q); n=np.cross(P[q[2]]-P[q[0]],P[q[-1]]-P[q[1]]); N[q]+=n
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
def lisse_n(N,M,k=6):
    for _ in range(k): N=.4*N+.6*(M@N)
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
def membrane(P,F,M,poids,tours):
    """Tend le tissu par-dessus les creux : un point ne bouge que vers l'extérieur."""
    for t in range(tours):
        if t%8==0: N=lisse_n(normales(P,F),M,3)
        d=((M@P-P)*N).sum(1); P=P+(np.maximum(d,0)*poids*.9)[:,None]*N
    return P
def objet_bl(nom,P,F):
    me=bpy.data.meshes.new(nom); me.from_pydata([tuple(p) for p in P],[],F); o=bpy.data.objects.new(nom,me); bpy.context.scene.collection.objects.link(o); return o
def lire(o):
    me=o.data; P=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',P); return P.reshape(-1,3),[list(p.vertices) for p in me.polygons]
def tranche(o,plans):
    """Coupe droite des ouvertures : on garde le côté où (p-o).n < 0."""
    import bmesh
    bm=bmesh.new(); bm.from_mesh(o.data)
    for p,n in plans: bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=p,plane_no=n,clear_outer=True)
    bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4]); bm.to_mesh(o.data); bm.free()
def propre(o):
    import bmesh
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=2e-4); bmesh.ops.dissolve_degenerate(bm,dist=1e-5,edges=bm.edges[:]); bmesh.ops.triangulate(bm,faces=bm.faces[:])
    for _ in range(6):
        mal=[v for v in bm.verts if not v.link_faces or not v.is_manifold and not v.is_boundary or (v.is_boundary and sum(e.is_boundary for e in v.link_edges)!=2)]; me=[e for e in bm.edges if len(e.link_faces)>2 or not e.link_faces]
        if not mal and not me: break
        print(o.name,'points à retirer',len(mal),len(me)); bmesh.ops.delete(bm,geom=mal,context='VERTS')
    # Une seule pièce : la plus grande.
    vus=set(); lots=[]
    for f in bm.faces:
        if f in vus: continue
        pile=[f]; vus.add(f); lot=[]
        while pile:
            q=pile.pop(); lot.append(q)
            for e in q.edges:
                for g in e.link_faces:
                    if g not in vus: vus.add(g); pile.append(g)
        lots.append(lot)
    lots.sort(key=len); [bmesh.ops.delete(bm,geom=l,context='FACES') for l in lots[:-1]]; bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]); print(o.name,[len(l) for l in lots],'bords',len({e for e in bm.edges if e.is_boundary})); bm.to_mesh(o.data); bm.free()
def carreaux(o,n,graine=0):
    propre(o)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; t=time.time()
    bpy.ops.object.quadriflow_remesh(mode='FACES',target_faces=n,use_mesh_symmetry=False,use_preserve_sharp=False,use_preserve_boundary=True,seed=graine); print(o.name,len(o.data.polygons),'carreaux',round(time.time()-t),'s')
def subdivise(o,k):
    m=o.modifiers.new('S','SUBSURF'); m.levels=m.render_levels=k; m.boundary_smooth='PRESERVE_CORNERS'; bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='S')
def poids_peau(P,C,F,W):
    """Poids de l'os de chaque point du vêtement, pris au point le plus proche du corps."""
    from mathutils.bvhtree import BVHTree
    T=[t for q in F for t in([q[0],q[1],q[2]],[q[0],q[2],q[3]])]; b=BVHTree.FromPolygons(C.tolist(),T,all_triangles=True); out=np.zeros((len(P),W.shape[1])); T=np.array(T)
    for i,p in enumerate(P):
        q,_,k,_=b.find_nearest(p.tolist()); a,e,c=C[T[k]]; q=np.array(q); v0,v1,v2=e-a,c-a,q-a; d00,d01,d11,d20,d21=v0@v0,v0@v1,v1@v1,v2@v0,v2@v1; D=d00*d11-d01*d01+1e-18; v=(d11*d20-d01*d21)/D; w=(d00*d21-d01*d20)/D; w_=np.clip([1-v-w,v,w],0,1); out[i]=(w_/w_.sum())@W[T[k]]
    return out
COU=(np.array([0,1.528,.012]),unit([0,.87,.49])); TAILLE_B=(.995,1.040); TROP_B,TROP_M=.045,.038   # col ; bas du blouson (haut et bas de la ceinture) ; longueur en trop, au corps et aux manches
def veste(sk,C,F,n):
    os_={c:(sk.place('upperarm01.'+c),sk.place('lowerarm01.'+c),sk.place('wrist.'+c)) for c in 'LR'}
    cou=COU        # plan du col, plus bas devant
    def garde(P):
        k=(P[:,1]>.90)&(((P-cou[0])@cou[1])<.03)
        for c,(e,co,w) in os_.items(): a=unit(w-co); s=((P-w)@a); cote=(P[:,0]>0) if c=='L' else (P[:,0]<0); k&=~(cote&(s>.020)&(np.linalg.norm(P-w,axis=1)<.30))
        return k
    u,f=region(C,F['body'],garde); P=C[u].copy(); M=voisins(len(P),f); W=sk.W[u]; bi={b:i for i,b in enumerate(sk.noms)}
    bras=W[:,[bi[b+'.'+c] for b in('upperarm01','upperarm02','lowerarm01','lowerarm02','wrist') for c in 'LR']].sum(1)
    for _ in range(3): P=.5*P+.5*(M@P)
    P=membrane(P,f,M,1-.55*np.exp(-((bras-.5)/.22)**2),260)
    N=lisse_n(normales(P,f),M,8); y=P[:,1]
    # Aisance : large au buste, droite à la taille, plus juste aux épaules et aux poignets.
    e=.021+.012*np.exp(-((y-1.12)/.10)**2)*(1-bras)-.013*lisse01(1.36,1.47,y)
    for c,(ep,co,w) in os_.items():
        a=unit(w-co); s=np.clip(((P-co)@a)/np.linalg.norm(w-co),-1,1.2); k=bras*((P[:,0]>0) if c=='L' else (P[:,0]<0)); e=e*(1-k)+k*(.024-.006*lisse01(.55,1.0,s))
    for _ in range(4): e=.5*e+.5*(M@e)
    P=P+e[:,None]*N; P=.7*P+.3*(M@P)
    # Le bas de la veste tombe droit autour des hanches : contour convexe, sans creux entre les jambes.
    from scipy.spatial import ConvexHull
    y=P[:,1]; t=np.linspace(-np.pi,np.pi,181)[:-1]; R=[]; Y=np.arange(.93,1.20,.03); zc=.004
    for h in Y:
        k=(np.abs(y-h)<.022)&(bras<.05); q=P[k][:,[0,2]]-[0,zc]; q=q[ConvexHull(q).vertices]; e2=np.roll(q,-1,0)-q; dd=np.stack([np.sin(t),np.cos(t)],1); rr=np.full(len(t),0.)
        for a_,b_ in zip(q,e2): den=dd[:,0]*b_[1]-dd[:,1]*b_[0]; tt=(a_[0]*b_[1]-a_[1]*b_[0])/np.where(abs(den)<1e-12,1e-12,den); uu=(a_[0]*dd[:,1]-a_[1]*dd[:,0])/np.where(abs(den)<1e-12,1e-12,den); ok=(tt>0)&(uu>=-1e-6)&(uu<=1+1e-6); rr=np.where(ok,np.maximum(rr,tt),rr)
        R.append(rr)
    R=np.array(R)
    from scipy.ndimage import gaussian_filter
    R=gaussian_filter(R,(.8,4),mode=('nearest','wrap')); k=(bras<.05)&(y<1.19); th=np.arctan2(P[k,0],P[k,2]-zc); i=(th+np.pi)/(2*np.pi)*180; j=np.clip((y[k]-Y[0])/.03,0,len(Y)-1.001); i0=np.floor(i).astype(int)%180; fi=i-np.floor(i); j0=j.astype(int); fj=j-j0; g=lambda a,b:R[a,b%180]; rr=(1-fj)*((1-fi)*g(j0,i0)+fi*g(j0,i0+1))+fj*((1-fi)*g(j0+1,i0)+fi*g(j0+1,i0+1)); w_=lisse01(1.19,1.08,y[k]); r0=np.hypot(P[k,0],P[k,2]-zc); rn=r0+(np.maximum(rr,r0)-r0)*w_; P[k,0]=np.sin(th)*rn; P[k,2]=zc+np.cos(th)*rn
    # Le bas est coupé trop long : la simulation le remonte à sa place et le tissu blouse.
    y=P[:,1]; k=lisse01(1.22,1.05,y)*(bras<.5); P[:,1]=y-k*TROP_B
    for c,(ep,co,w) in os_.items():
        a=unit(w-co); s=((P-co)@a)/np.linalg.norm(w-co); k=bras*((P[:,0]>0) if c=='L' else (P[:,0]<0))*lisse01(.35,.90,s); P=P+(k*TROP_M)[:,None]*a
    o=objet_bl('Veste',P,f); subdivise(o,1)
    pl=[((0,TAILLE_B[0]-TROP_B,0),(0,-1,0)),(tuple(cou[0]),tuple(cou[1]))]
    for c,(ep,co,w) in os_.items(): a=unit(w-co); pl.append((tuple(w-a*.012+a*TROP_M),tuple(a)))
    # Le plan du poignet ne doit couper que sa manche : on coupe chaque manche à part.
    import bmesh
    bm=bmesh.new(); bm.from_mesh(o.data)
    for j,(p,nn) in enumerate(pl):
        if j<2: g=bm.verts[:]+bm.edges[:]+bm.faces[:]; bmesh.ops.bisect_plane(bm,geom=g,plane_co=p,plane_no=nn,clear_outer=True); continue
        w=np.array(p); sg=np.sign(w[0]); vs={v for v in bm.verts if v.co.x*sg>.30}; fs=[q for q in bm.faces if all(v in vs for v in q.verts)]; es={x for q in fs for x in q.edges}; bmesh.ops.bisect_plane(bm,geom=[*{v for q in fs for v in q.verts},*es,*fs],plane_co=p,plane_no=nn,clear_outer=True)
    bmesh.ops.triangulate(bm,faces=[q for q in bm.faces if len(q.verts)>4]); bm.to_mesh(o.data); bm.free(); carreaux(o,n); return o
def gilet(sk,C,F,n):
    """Gilet ample, coupé pour se porter par-dessus le blouson : encolure en V, grandes emmanchures, ourlet droit."""
    ep={c:(sk.place('upperarm01.'+c),sk.place('wrist.'+c)) for c in 'LR'}
    def garde(P):
        k=(P[:,1]>.80)&(((P-COU[0])@COU[1])<.035)
        for c,(e,w) in ep.items(): a=unit(w-e); cote=(P[:,0]>0) if c=='L' else (P[:,0]<0); k&=~(cote&(((P-e)@a)>.075)&(np.abs(P[:,0])>.20))
        return k
    u,f=region(C,F['body'],garde); P=C[u].copy(); M=voisins(len(P),f); W=sk.W[u]; bi={b:i for i,b in enumerate(sk.noms)}; bras=W[:,[bi[b+'.'+c] for b in('upperarm01','upperarm02','lowerarm01') for c in 'LR']].sum(1)
    for _ in range(4): P=.5*P+.5*(M@P)
    P=membrane(P,f,M,1-.4*np.exp(-((bras-.5)/.22)**2),300); N=lisse_n(normales(P,f),M,10); y=P[:,1]; e=.036-.017*lisse01(1.33,1.45,y)
    for _ in range(4): e=.5*e+.5*(M@e)
    P=P+e[:,None]*N; P=.6*P+.4*(M@P)
    from scipy.spatial import ConvexHull; from scipy.ndimage import gaussian_filter
    y=P[:,1]; t=np.linspace(-np.pi,np.pi,181)[:-1]; R=[]; Y=np.arange(.86,1.26,.03); zc=.004; dd=np.stack([np.sin(t),np.cos(t)],1)
    for h in Y:
        k=(np.abs(y-h)<.022)&(bras<.05); q=P[k][:,[0,2]]-[0,zc]; q=q[ConvexHull(q).vertices]; rr=np.zeros(len(t))
        for a_,b_ in zip(q,np.roll(q,-1,0)-q): den=dd[:,0]*b_[1]-dd[:,1]*b_[0]; den=np.where(abs(den)<1e-12,1e-12,den); tt=(a_[0]*b_[1]-a_[1]*b_[0])/den; uu=(a_[0]*dd[:,1]-a_[1]*dd[:,0])/den; rr=np.where((tt>0)&(uu>=-1e-6)&(uu<=1+1e-6),np.maximum(rr,tt),rr)
        R.append(rr)
    R=np.maximum.accumulate(np.array(R)[::-1])[::-1]; R=gaussian_filter(R,(1.,4),mode=('nearest','wrap')); k=(bras<.05)&(y<1.25); th=np.arctan2(P[k,0],P[k,2]-zc); i=(th+np.pi)/(2*np.pi)*180; j=np.clip((y[k]-Y[0])/.03,0,len(Y)-1.001); i0=np.floor(i).astype(int)%180; fi=i-np.floor(i); j0=j.astype(int); fj=j-j0; g=lambda a,b:R[a,b%180]; rr=(1-fj)*((1-fi)*g(j0,i0)+fi*g(j0,i0+1))+fj*((1-fi)*g(j0+1,i0)+fi*g(j0+1,i0+1)); w_=lisse01(1.25,1.12,y[k]); r0=np.hypot(P[k,0],P[k,2]-zc); rn=r0+(np.maximum(rr,r0)-r0)*w_; P[k,0]=np.sin(th)*rn; P[k,2]=zc+np.cos(th)*rn
    o=objet_bl('Gilet',P,f); subdivise(o,1); Q,G=lire(o); from tissu import fend,tri; M_=dict(P=Q,T=tri(G))
    for ch in champs_gilet(Q): M_=fend(M_,champs_gilet(M_['P'])[ch])
    f_=champs_gilet(M_['P']); ok=np.ones(len(M_['T']),bool)
    for ch,v in f_.items(): ok&=v[M_['T']].mean(1)>0
    T=M_['T'][ok]; u=np.unique(T); r_=np.full(len(M_['P']),-1); r_[u]=np.arange(len(u)); bpy.data.objects.remove(o); o=objet_bl('Gilet',M_['P'][u],[tuple(int(x) for x in q) for q in r_[T]]); carreaux(o,n); return o
def champs_gilet(P):
    """Positif dans le gilet : ourlet, encolure devant et derrière, emmanchures."""
    x,y,z=np.abs(P[:,0]),P[:,1],P[:,2]; v=.090*np.clip((y-1.285)/.215,0,1.3)**.80; d=.092*np.sqrt(np.clip((y-1.470)/.04,0,1)); av=lisse01(-.02,.03,z); return dict(ourlet=y-.888,encolure=np.where((y>1.27)&((z>0)|(y>1.455)),x-(av*v+(1-av)*d)-.0005,.05),emmanchure=np.sqrt(((x-.243)/.086)**2+((y-1.350)/.142)**2)-1)
def pantalon(sk,C,F,n):
    J={c:(sk.place('upperleg01.'+c),sk.place('lowerleg01.'+c),sk.place('foot.'+c)) for c in 'LR'}
    garde=lambda P:(P[:,1]<1.075)&(P[:,1]>.095)&(np.abs(P[:,0])<.36)&~((P[:,1]>.80)&(np.abs(P[:,0])>.215))
    u,f=region(C,F['body'],garde); P=C[u].copy(); M=voisins(len(P),f); W=sk.W[u]; bi={b:i for i,b in enumerate(sk.noms)}
    for _ in range(3): P=.5*P+.5*(M@P)
    y=P[:,1]; P=membrane(P,f,M,1-.8*np.exp(-((y-.85)/.035)**2)*np.exp(-(P[:,0]/.05)**2),240); N=lisse_n(normales(P,f),M,8); y=P[:,1]
    e=.017-.012*lisse01(.93,1.0,y); P=P+e[:,None]*N
    # Coupe droite : sous la cuisse, la jambe ne suit plus le mollet.
    for c in 'LR':
        h,k,a=J[c]; s=(P[:,0]>0) if c=='L' else (P[:,0]<0); y=P[:,1]
        ax=np.where((y>k[1])[:,None],k+(h-k)*((y-k[1])/(h[1]-k[1]))[:,None],a+(k-a)*((y-a[1])/(k[1]-a[1]))[:,None]); v=P-ax; v[:,1]=0; r=np.linalg.norm(v,axis=1); rm=np.interp(y,[.0,.07,.30,.52,.70,.80],[.092,.092,.090,.094,.101,.05]); r2=np.where(r<rm,rm-(rm-r)*.12,r); g=np.clip(r2/np.maximum(r,1e-3),1,2.6); m=s&(y<.80); P[m]=(ax+v*g[:,None]+(P-ax)*[0,1,0])[m]
    P=.6*P+.4*(M@P)
    # Fourche plus basse que le corps : un pantalon de travail n'est pas moulant.
    P[:,1]-=.030*np.exp(-(P[:,0]/.075)**2)*np.exp(-((P[:,1]-.845)/.050)**2)
    # Un peu trop long, comme en magasin : le bas casse sur la chaussure.
    y=P[:,1]; P[:,1]=np.where(y<.18,.18-(.18-y)*2.6,y); y=P[:,1]; P[:,1]=np.where(y<.72,.72-(.72-y)*1.045,y)
    o=objet_bl('Pantalon',P,f); subdivise(o,1); tranche(o,[((0,.998,0),(0,1,0)),((0,.030,0),(0,-1,0))]); carreaux(o,n); return o
if __name__=='__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); V,F,u,sk=base(); R0,d0=coupe(sk,V); C=sk.pose(V,R0)-d0; sk.d=d0
    # Chaque vêtement est gardé tel quel tant qu'on ne le recoupe pas : le drapé en dépend. python3 coupe.py veste pantalon gilet
    S=dict(np.load('coupes.npz')) if os.path.exists('coupes.npz') else {}
    for nom,fn,k in(('veste',veste,9000),('pantalon',pantalon,9500),('gilet',gilet,6500)):
        if nom not in sys.argv[1:]: continue
        o=fn(sk,C,F,k); P,f=lire(o); f=[q if len(q)==4 else [*q,q[-1]] for q in f]; S[nom+'_P']=P; S[nom+'_F']=np.array(f); S[nom+'_W']=poids_peau(P,C,F['body'],sk.W); print(nom,P.min(0).round(3),P.max(0).round(3),len(P))
    for c in 'LR':
        for b in('upperleg01','lowerleg01','foot','upperarm01','lowerarm01','wrist'): S[f'J_{b}_{c}']=sk.place(b+'.'+c)
    np.savez('coupes.npz',**S)

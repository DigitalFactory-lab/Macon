"""Drapé des vêtements : le corps passe de la pose de coupe à la pose de vitrine, le tissu suit et se pose. python3 simule.py veste|pantalon [réglage=valeur …]"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy, time
from pose import *
OPT=dict(passage=36,repos=54,qualite=8,masse=.18,tension=26.,compression=22.,cisaille=9.,pliure=1.6,amorti=6.,retrait=-.012,jeu=.0035,friction=9.,propre=.004,air=1.4,cles=18,flexion=0.,ourlet=12.)
_vol=[]
def volumes():
    """Le pantalon tombe sur la botte de sécurité, la plus volumineuse des chaussures que le mannequin peut porter."""
    if not _vol:
        import bottes as B, assemble as A
        P,T=B.fond([B.pied_plein('securite'),B.tige_pleine('securite')],.004,8); N=A.normales(P,T); I,_=A.simplifie(P,N,T,np.zeros(len(T),int),1500,.1); u=np.unique(I); r=np.full(len(P),-1); r[u]=np.arange(len(u)); xh=B.cotes(B.FORMES['securite']['G'])(np.clip(P[:,2],-.08,.22))[3]; k=np.clip((.040-np.abs(P[:,0]-xh))/.012,0,1)*np.clip((P[:,2]-.005)/.02,0,1)*np.clip((P[:,1]-.075)/.015,0,1); _vol.append(((P+N*(.004+.0055*k)[:,None])[u],[tuple(int(x) for x in f) for f in r[I]]))
        q,_=B.contour('securite',.004,40); n=len(q); V=np.concatenate([np.stack([q[:,0],np.full(n,h),q[:,1]],1) for h in(.0,.031)]); _vol.append((V,[(j,n+j,n+(j+1)%n,(j+1)%n) for j in range(n)]))
    return _vol
def pieds(sk,G1,d1):
    """Chaussures dans la pose finale, posées au sol, et leur attache à chaque pied."""
    out=[]
    for c,sg in(('L',1),('R',-1)):
        x,z,ou=PIEDS[c]; a=np.radians(sg*ou); R=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])
        for P,F in volumes():
            q=P*[sg,1,1]; q=q@R.T+[x,0,z]; F=[f[::-1] for f in F] if sg<0 else F; out.append((c,q,F))
        # tige fermée au-dessus par la chaussette : un tube autour de la cheville
    return out
def scene_corps():
    V,F,u,sk=base(); R0,d0=coupe(sk,V); R1,d1=finale(sk,V); return V,F,u,sk,R0,d0,R1,d1
def cles(V,sk,R0,d0,R1,d1,n,flexion=0.):
    """Positions du squelette à chaque étape : G par étape. flexion : le corps plie genoux et coudes en chemin, le tissu en garde les plis."""
    L=[]; Rm=dict(R1)
    for c in 'LR':
        for b,a in(('upperleg01',-26),('lowerleg01',58),('foot',-32),('lowerarm01',-45)): Rm[b+'.'+c]=R1.get(b+'.'+c,np.eye(3))@rot([1,0,0],a*flexion)
    for k in range(n+1):
        t=k/n; dt=t*t*(3-2*t)
        if flexion: R=melange(R0,Rm,min(1,t/.55)) if t<.55 else melange(Rm,R1,(t-.55)/.45); dt=min(1,t/.55)
        else: R=melange(R0,R1,dt)
        sk.pose(V[:1],R); L.append(({b:(A.copy(),q-(d0+(d1-d0)*dt)+[0,SEMELLE,0]) for b,(A,q) in sk.G.items()}))
    return L
def peau(sk,P,W,G): A=np.array([G[b][0] for b in sk.noms]); t=np.array([G[b][1] for b in sk.noms]); return np.einsum('vb,bij,vj->vi',W,A,P)+W@t
def inverse(sk,P,W,G):
    A=np.array([G[b][0] for b in sk.noms]); t=np.array([G[b][1] for b in sk.noms]); M=np.einsum('vb,bij->vij',W,A); return np.linalg.solve(M,(P-W@t)[...,None])[...,0]
Z=lambda P:np.stack([P[:,0],-P[:,2],P[:,1]],1)
Zi=lambda P:np.stack([P[:,0],P[:,2],-P[:,1]],1)
def mobile(nom,F,etapes,f0,f1):
    """Objet animé par clés de forme absolues, de l'image f0 à l'image f1."""
    me=bpy.data.meshes.new(nom); me.from_pydata(Z(etapes[0]).tolist(),[],[list(map(int,dict.fromkeys(q))) for q in F]); o=bpy.data.objects.new(nom,me); bpy.context.scene.collection.objects.link(o)
    for i,P in enumerate(etapes): k=o.shape_key_add(name=str(i),from_mix=False); k.interpolation='KEY_LINEAR'; k.data.foreach_set('co',Z(P).ravel())
    s=me.shape_keys; s.use_relative=False; fr=[k.frame for k in s.key_blocks]
    s.eval_time=fr[0]; s.keyframe_insert('eval_time',frame=f0); s.eval_time=fr[-1]; s.keyframe_insert('eval_time',frame=f1)
    act=s.animation_data.action; fcs=act.fcurves if hasattr(act,'fcurves') else [fc for l in act.layers for st in l.strips for b in st.channelbags for fc in b.fcurves]
    for fc in fcs:
        for kp in fc.keyframe_points: kp.interpolation='LINEAR'
    return o
def corps_solide(V,F,sk,G,extra=None):
    """Le corps à chaque étape, un peu creusé là où bras et torse se touchent, plus les chaussures."""
    E=[peau(sk,V,sk.W,g) for g in G]; quads=F['body']; u=np.unique(np.concatenate([np.array(q) for q in quads])); r=np.full(len(V),-1); r[u]=np.arange(len(u)); Q=[[int(r[i]) for i in q] for q in quads]; E=[e[u] for e in E]; W=sk.W[u]; pied_=V[u][:,1]<.100; Q=[q for q in Q if not all(pied_[i] for i in q)]
    from scipy.spatial import cKDTree
    import coupe as cp
    bi={b:i for i,b in enumerate(sk.noms)}; bras=W[:,[bi[b+'.'+c] for b in('upperarm01','upperarm02','lowerarm01','lowerarm02','wrist') for c in 'LR']].sum(1); M=cp.voisins(len(u),Q); fin=E[-1]; A=np.flatnonzero(bras>.75); T=np.flatnonzero(bras<.25); da=cKDTree(fin[T]).query(fin[A])[0]; dt=cKDTree(fin[A]).query(fin[T])[0]; k=np.zeros(len(u)); k[A]=np.clip((.030-da)/.030,0,1); k[T]=np.clip((.030-dt)/.030,0,1); print('écart bras-torse',da.min().round(4))
    for _ in range(5): k=np.maximum(k,M@k) if _<1 else .5*k+.5*(M@k)
    if extra is not None: k2=extra(W,fin,sk)
    for i,e in enumerate(E):
        N=cp.lisse_n(cp.normales(e,Q),M,2); E[i]=e-(k*.011)[:,None]*N+(0 if extra is None else k2[:,None]*N)
    n=len(u); FF=[list(q) for q in Q]; PP=[list(e) for e in E]
    # Plaques de protection glissées dans les poches de genou : elles tendent la toile et font naître les plis autour.
    for c,sg in(('L',1),('R',-1)):
        A1,t1=G[-1]['lowerleg01.'+c]; A0,s0=G[-1]['upperleg01.'+c]; k=A1@sk.tete('lowerleg01.'+c)+t1; an=np.radians(PIEDS[c][2]*.8); av=np.array([sg*np.sin(an),0,np.cos(an)]); lat=np.cross([0,1,0],av); a_,b_=np.meshgrid(np.linspace(-1,1,13),np.linspace(-1,1,17)); bord=np.clip(1-np.maximum(np.abs(a_),np.abs(b_))**5,0,1); al=np.radians(52)*a_
        for i,gk in enumerate(G):
            cr=min(1,1.25*i/(len(G)-1)); ro=.046+(.012+.019*bord)*cr; q=(k+[0,-.010,0]+(b_*.105)[...,None]*np.array([0,1,0])+(ro*np.sin(al)*1.02)[...,None]*lat+(ro*np.cos(al)+.004)[...,None]*av).reshape(-1,3)
            A_,t_=gk['lowerleg01.'+c]; B_,s2=gk['upperleg01.'+c]; PP[i].extend(.5*((q-t1)@A1@A_.T+t_)+.5*((q-s0)@A0@B_.T+s2))
        f=[(i*13+j,i*13+j+1,(i+1)*13+j+1,(i+1)*13+j) for i in range(16) for j in range(12)]; FF+=[[n+j for j in z] for z in f]; n+=len(q)
    for c,q,f in pieds(sk,G[-1],None):
        A1,t1=G[-1]['foot.'+c]; loc=(q-t1)@A1   # A1^-1 = A1^T
        for i,g in enumerate(G): A_,t_=g['foot.'+c]; h=min(1,i/(.72*(len(G)-1))); h=h*h*(3-2*h); PP[i].extend(loc@A_.T+t_-[0,.24*(1-h),0])
        FF+=[[n+j for j in a] for a in f]; n+=len(q)
    return FF,[np.array(p) for p in PP]
def attaches(sk,P,W,V,F,G):
    """Blouson : le col, la ceinture et les poignets sont cousus serré. Rend la place voulue de ces bandes, dans la pose de coupe, et leur tenue."""
    from coupe import COU,TAILLE_B,TROP_B,TROP_M,unit as un; from scipy.spatial import ConvexHull
    q=P-[0,SEMELLE,0]; B=q.copy(); bi={b:i for i,b in enumerate(sk.noms)}; br=W[:,[bi[b+'.'+c] for b in('upperarm01','upperarm02','lowerarm01','lowerarm02','wrist') for c in 'LR']].sum(1); C=peau(sk,V,sk.W,G)-[0,SEMELLE,0]; u=np.unique(np.concatenate([np.array(f) for f in F['body']])); C=C[u]
    h=-((q-COU[0])@COU[1]); k1=np.clip((.030-h)/.018,0,1)*(np.abs(q[:,0])<.13)
    b0,b1=TAILLE_B[0]-TROP_B,TAILLE_B[1]-TROP_B; y=q[:,1]; torse=np.abs(q[:,0])<.26; k2=np.clip((b1+.004-y)/.008,0,1)*torse; m=k2>0
    # Ceinture : contour convexe de la taille, à 7 mm du corps.
    s=C[(np.abs(C[:,1]-1.015)<.03)&(np.abs(C[:,0])<.24)][:,[0,2]]; s=s[ConvexHull(s).vertices]; c0=s.mean(0); th=np.arctan2(s[:,0]-c0[0],s[:,1]-c0[1]); o=np.argsort(th); rr=np.hypot(*(s-c0).T)[o]; th=th[o]; t=np.arctan2(q[m,0]-c0[0],q[m,2]-c0[1]); R=np.interp(t,th,rr,period=2*np.pi)+.009; B[m,0]=c0[0]+np.sin(t)*R; B[m,2]=c0[1]+np.cos(t)*R; B[m,1]=y[m]+TROP_B
    k=np.maximum(k1,k2)
    for c in 'LR':
        ce,w=[G[b+'.'+c][0]@sk.tete(b+'.'+c)+G[b+'.'+c][1]-[0,SEMELLE,0] for b in('lowerarm01','wrist')]; a=un(w-ce); fin=w-a*.012+a*TROP_M; s=(q-fin)@a; cote=(q[:,0]>0) if c=='L' else (q[:,0]<0); k3=np.clip((s+.040)/.008,0,1)*cote*~torse; m=k3>0
        # Poignet : anneau à peine plus large que l'avant-bras, un peu aplati comme lui.
        z=C[(np.abs((C-(w-a*.030))@a)<.018)&(((C[:,0]>0) if c=='L' else (C[:,0]<0)))]; z=z[np.linalg.norm(z-w,axis=1)<.12]; e1=un(np.cross(a,[0,1,0])); e2=np.cross(a,e1); Q2=np.stack([(z-w)@e1,(z-w)@e2],1); cc=(Q2.max(0)+Q2.min(0))/2; H=Q2[ConvexHull(Q2).vertices]-cc; th=np.arctan2(H[:,0],H[:,1]); o=np.argsort(th); rr=np.hypot(*H.T)[o]; th=th[o]; d=q[m]-w; d=d-np.outer(d@a,a); x1,x2=d@e1-cc[0],d@e2-cc[1]; t=np.arctan2(x1,x2); R=np.interp(t,th,rr,period=2*np.pi)+.0065; s3=(q[m]-w)@a-TROP_M; B[m]=w+np.outer(s3,a)+np.outer(cc[0]+np.sin(t)*R,e1)+np.outer(cc[1]+np.cos(t)*R,e2); k=np.maximum(k,k3)
    return B+[0,SEMELLE,0],k
def simule(nom,o_):
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.fps=30; V,F,u,sk,R0,d0,R1,d1=scene_corps(); G=cles(V,sk,R0,d0,R1,d1,int(o_['cles']),o_['flexion']); d=np.load('coupes.npz'); P,Fv,W=d[nom+'_P']+[0,SEMELLE,0],d[nom+'_F'],d[nom+'_W']
    hanches=None
    if nom=='veste':
        def hanches(W,fin,sk): y=fin[:,1]-SEMELLE; bi={b:i for i,b in enumerate(sk.noms)}; bras=W[:,[bi[b+'.'+c] for b in('upperarm01','upperarm02','lowerarm01','lowerarm02','wrist') for c in 'LR']].sum(1); return .004*(1-np.clip((y-1.0)/.04,0,1))*(bras<.1)*(y>.55)
    if nom=='gilet':       # le corps gonflé de l'épaisseur du blouson
        def hanches(W,fin,sk): y=fin[:,1]-SEMELLE; return .019*np.clip((y-.80)/.05,0,1)*np.clip((1.50-y)/.04,0,1)
    FF,PP=corps_solide(V,F,sk,G,hanches); f0,f1=1,int(o_['passage']); fin=f1+int(o_['repos']); s.frame_start,s.frame_end=f0,fin
    c=mobile('Corps',FF,PP,f0+2,f1); m=c.modifiers.new('Collision','COLLISION'); c.collision.thickness_outer=o_['jeu']; c.collision.thickness_inner=.02; c.collision.damping=.6; c.collision.cloth_friction=o_['friction']; c.collision.use_culling=True
    sol=bpy.data.meshes.new('Sol'); sol.from_pydata([(-2,-2,0),(2,-2,0),(2,2,0),(-2,2,0)],[],[(0,1,2,3)]); so=bpy.data.objects.new('Sol',sol); s.collection.objects.link(so); so.modifiers.new('Collision','COLLISION'); so.collision.thickness_outer=.002
    # Le tissu naît dans la pose de coupe ; seuls le col ou la ceinture suivent le corps.
    B=P.copy(); tenu=None
    if nom=='veste': B,tenu=attaches(sk,P,W,V,F,G[0])
    D_=P.copy()
    L=inverse(sk,D_,W,G[0]); LB=inverse(sk,B if nom=='veste' else D_,W,G[0]); rem=[min(1,1.6*i/(len(G)-1)) for i in range(len(G))]; rem=[q*q*(3-2*q) for q in rem]; t=mobile(nom,Fv,[peau(sk,L+(LB-L)*q,W,g) for g,q in zip(G,rem)],f0+2,f1); vg=t.vertex_groups.new(name='tenu'); y=P[:,1]-SEMELLE
    if nom=='veste': k=tenu
    elif nom=='gilet': k=0*y
    else: k=np.clip((y-.945)/.03,0,1)
    for i in np.flatnonzero(k>0): vg.add([int(i)],float(k[i]),'REPLACE')
    m=t.modifiers.new('Tissu','CLOTH'); c=m.settings; c.quality=int(o_['qualite']); c.mass=o_['masse']; c.air_damping=o_['air']; c.bending_model='ANGULAR'; c.tension_stiffness=o_['tension']; c.compression_stiffness=o_['compression']; c.shear_stiffness=o_['cisaille']; c.bending_stiffness=o_['pliure']; c.tension_damping=c.compression_damping=o_['amorti']; c.shear_damping=o_['amorti']; c.bending_damping=.6; c.vertex_group_mass='tenu'
    raide=t.vertex_groups.new(name='raide'); kr=np.clip((.075-y)/.02,0,1) if nom=='pantalon' else tenu*.6 if nom=='veste' else np.clip((.92-y)/.02,0,1)
    for i in np.flatnonzero(kr>0): raide.add([int(i)],float(kr[i]),'REPLACE')
    c.vertex_group_bending='raide'; c.bending_stiffness_max=o_['ourlet']; c.pin_stiffness=1.; c.shrink_min=o_['retrait']
    q=m.collision_settings; q.use_collision=True; q.collision_quality=4; q.distance_min=o_['jeu']; q.use_self_collision=o_['propre']>0; q.self_distance_min=max(o_['propre'],.001); q.self_friction=6; q.damping=.9
    m.point_cache.frame_start,m.point_cache.frame_end=f0,fin; T=time.time(); av=None
    for f in range(f0,fin+1):
        s.frame_set(f)
        if f%10==0 or f==fin:
            e=t.evaluated_get(bpy.context.evaluated_depsgraph_get()); X=np.empty(len(P)*3); e.data.vertices.foreach_get('co',X); X=Zi(X.reshape(-1,3)); print(nom,'image',f,round(time.time()-T),'s','bornes',X.min(0).round(3),X.max(0).round(3),'' if av is None else 'mouvement %.1f mm'%(1000*np.linalg.norm(X-av,axis=1).max()),flush=True); av=X
    return X,Fv,PP[-1],FF
def pose_dessus(nom,o_):
    """Le vêtement posé par-dessus la tenue réelle : ce qui traverse est repoussé en douceur, sans marquer la toile."""
    from tissu import Tissu,normales as nm; import coupe as cp
    d=np.load(f'drape-{nom}.npz'); P,Fv=d['P'],d['F']; m_=np.load('mannequin.npz'); cv=np.load('coupes.npz'); dv=np.load('drape-veste.npz'); q0=cv['veste_P']; fv=dv['F']; torse=(np.abs(q0[:,0])-.172+.23*(q0[:,1]-1.36)<.004)[fv].all(1); fv=fv[torse]; tv=np.concatenate([fv[:,[0,1,2]],fv[:,[0,2,3]]]); tv=tv[(tv[:,0]!=tv[:,1])&(tv[:,1]!=tv[:,2])&(tv[:,0]!=tv[:,2])]
    X=np.concatenate([dv['P'][tv]]+[m_[k][...,:3] for k in m_.files if k.split('|')[2]=='tenue' and k.split('|')[1] not in('blouson','tete','yeux','marteau','metre-pliant')]).reshape(-1,3); u,inv=np.unique(np.round(X/1e-5).astype(np.int64),axis=0,return_inverse=True); T=inv.ravel().reshape(-1,3); T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]; Q=u*1e-5; t_=Tissu(Q,Q,T); T2=np.concatenate([Fv[:,[0,1,2]],Fv[:,[0,2,3]]]); T2=T2[(T2[:,2]!=T2[:,1])&(T2[:,0]!=T2[:,2])]; M=cp.voisins(len(P),Fv.tolist())
    for tour in range(10):
        N=cp.lisse_n(nm(P,T2),M,4); h=t_.hauteur(P,N,h=.030)+.0060; k=np.clip(h,0,.030); n=int((h>1e-4).sum())
        if tour==0 or n==0: print('tour',tour,'points à repousser',n,'au plus',k.max().round(4))
        if n==0: break
        g=k.copy()
        for _ in range(14): g=np.maximum(k,.94*(M@g))
        for _ in range(3): g=np.maximum(k,.5*g+.5*(M@g))
        P=P+N*(g*.8)[:,None]
    h=t_.hauteur(P,nm(P,T2),h=.030); print(nom,'posé',P.min(0).round(3),P.max(0).round(3),'points qui percent',int((h>-.0008).sum())); return P,Fv,d['C'],d['FC']
if __name__=='__main__':
    nom=sys.argv[1]; o=dict(OPT); sortie=nom
    for a in sys.argv[2:]:
        k,v=a.split('=')
        if k=='sortie': sortie=v
        else: o[k]=float(v)
    if o.pop('dessus',0): X,Fv,C,FF=pose_dessus(nom,o); np.savez(f'drape-{nom}2.npz',P=X,F=Fv,C=C,FC=FF); sys.exit()
    X,Fv,C,FF=simule(nom,o); np.savez(f'drape-{sortie}.npz',P=X,F=Fv,C=C,FC=np.array([[*q,q[-1]] if len(q)==3 else q for q in FF]))

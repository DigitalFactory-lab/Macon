"""Haies et touffes : grille bosselée texturée, bandes de cime, rameaux et herbes en cartes découpées."""
import numpy as np
SUN=np.array([.78,.62,.92]); SUN=SUN/np.linalg.norm(SUN)
rg=np.random.default_rng(5)
# axe, position avant/arrière, début, fin, côté du chantier (signe de la normale vue), proche
HAIES=[('x',14.,14.76,-10.,20.,-1,True),('y',-5.3,-4.52,-5.32,14.,1,True),('y',16.44,17.18,-5.32,14.,-1,True),('x',-28.,-27.24,-15.,15.,1,False),('x',22.,22.76,-15.,15.,-1,False),('y',-13.76,-13.,-5.69,17.56,1,False)]
BAS,HAUT=-.25,1.2
def bosses(u,v,g):
    return .022*np.sin(1.9*u+g)*np.sin(2.3*v+2*g)+.016*np.sin(4.3*u+3*g+1.3*v)+.010*np.sin(9.1*u+5*g)*np.sin(6*v+g)
def grille():
    """Retourne P(q,4,3), UV(q,4,2), occlusion(q,4)."""
    Q=[];U=[];A=[]
    for g,(ax,p0,p1,a,b,cote,pres) in enumerate(HAIES):
        n=int(np.ceil((b-a)/(.35 if pres else .75))); s=np.linspace(a,b,n+1); ep=p1-p0
        # profil : (position dans l'épaisseur, hauteur, normale, abscisse curviligne)
        pr=[(0,BAS,-1),(0,.10,-1),(0,.48,-1),(0,.86,-1),(.0,1.10,-1),(.07/ep,1.19,0),(.5,1.215,0),(1-.07/ep,1.19,0),(1.,1.10,1),(1.,.86,1),(1.,.48,1),(1.,.10,1),(1.,BAS,1)]
        P=np.zeros((len(pr),n+1,3)); 
        for i,(f,z,no) in enumerate(pr):
            w=z if no else 1.2+f; d=bosses(s,w+ (0 if no<=0 else 7),g+1.)*(1. if z>-.2 else .2)
            t=np.broadcast_to(p0+f*ep+(no*(d+.012) if no else 0),s.shape); h=np.broadcast_to(z+(d*.9 if not no else 0),s.shape)
            P[i]=np.column_stack([s,t,h]) if ax=='x' else np.column_stack([t,s,h])
        dec=rg.uniform(0,1)
        for i in range(len(pr)-1):
            haut_=pr[i][2]==0 and pr[i+1][2]==0   # l'arête arrondie suit la texture de sa face
            face=pr[i][2] or pr[i+1][2]; nor=np.array([0,face,0]) if ax=='x' else np.array([face,0,0]); eclaire=haut_ or nor@SUN>0
            def v(k):
                f,z,no=pr[k]
                # Faces : la hauteur de la haie occupe la bande ; dessus : bande du milieu.
                if not haut_: r=(z-BAS)/1.45 if no else 1.
                else: r=.55+ (f*ep)*.55 if i<6 else .55+(1-f)*ep*.55
                return (.5 if eclaire else 0)+.5*(.03+.94*np.clip(r,0,1))
            for j in range(n):
                q=[P[i,j],P[i,j+1],P[i+1,j+1],P[i+1,j]]
                uv=[(s[j]/2.8+dec+(.37 if haut_ else 0)+ (.5 if face>0 else 0),v(i)),(s[j+1]/2.8+dec+(.37 if haut_ else 0)+(.5 if face>0 else 0),v(i)),(s[j+1]/2.8+dec+(.37 if haut_ else 0)+(.5 if face>0 else 0),v(i+1)),(s[j]/2.8+dec+(.37 if haut_ else 0)+(.5 if face>0 else 0),v(i+1))]
                # sens direct vu de l'extérieur
                flip=(ax=='y')
                if flip: q=q[::-1]; uv=uv[::-1]
                Q.append(q);U.append(uv)
        # bouts
        for e,sg in((0,-1),(n,1)):
            nor=np.array([sg,0,0]) if ax=='x' else np.array([0,sg,0]); ec=nor@SUN>0; R=P[:,e]
            for i in range(6):
                k=len(pr)-1-i; q=[R[i],R[k],R[k-1],R[i+1]]; f=lambda p:((p[1]-p0 if ax=='x' else p[0]-p0)/2.8+.2,(.5 if ec else 0)+.5*(.03+.94*np.clip((p[2]-BAS)/1.45,0,1)))
                uv=[f(p) for p in q]
                if (sg>0)!=(ax=='x'): q=q[::-1];uv=uv[::-1]
                Q.append(q);U.append(uv)
    return np.array(Q,np.float32),np.array(U,np.float32)
# --- Cartes découpées. Atlas 2048 x 1024 : cime au soleil, cime à contre-jour, rameaux (4+4), touffes (4).
def cartes(herbes):
    Q=[];U=[];K=[]   # K : point du sol ou de la haie qui donne la lumière
    # Lignes 0 et 2 rangées tête en bas : aucun bord plein ne touche un bord vide, donc pas de filet parasite de loin.
    def ligne(r): return (1-r/4-.002,1-(r+1)/4+.004) if r in(0,2) else (1-(r+1)/4+.002,1-r/4-.004)
    for g,(ax,p0,p1,a,b,cote,pres) in enumerate(HAIES):
        ep=p1-p0; vu=np.array([0,cote,0]) if ax=='x' else np.array([cote,0,0]); dos=vu@SUN<0; v0,v1=ligne(1 if dos else 0)
        rangs=[-.02,.17,.36,.55,ep+.02] if pres else [-.01,.38,ep+.01]
        for r in rangs:
            bord=-1 if r==rangs[0] else 1 if r==rangs[-1] else 0; t=(p0+r); lean=(-.05 if r<.05 else .05 if r>ep-.05 else rg.uniform(-.03,.03)); n=max(1,round((b-a)/1.4)); s=np.linspace(a,b,n+1); d=rg.uniform(0,1); hb=1.075 if bord else 1.10
            # Les rangs du bord suivent les bosses de la haie, un centimètre devant elle.
            dt=lambda s_: 0. if not bord else (p0 if bord<0 else p1)+bord*(bosses(s_,1.10+(7 if bord>0 else 0),g+1.)+.012+.012)-t
            for i in range(n):
                f=lambda s_,z,l:np.array([s_,t+dt(s_)+l,z]) if ax=='x' else np.array([t+dt(s_)+l,s_,z])
                Q.append([f(s[i],hb,0),f(s[i+1],hb,0),f(s[i+1],hb+.35,lean*2.2),f(s[i],hb+.35,lean*2.2)]); U.append([(s[i]/2.8+d,v0),(s[i+1]/2.8+d,v0),(s[i+1]/2.8+d,v1),(s[i]/2.8+d,v1)]); K.append([(1,*f(s[i],1.24,0)),(1,*f(s[i+1],1.24,0))]*1+[(1,*f(s[i+1],1.24,0)),(1,*f(s[i],1.24,0))])
        if not pres: continue
        v0,v1=ligne(2); nb=int((b-a)*3.4)
        for i in range(nb):
            s=rg.uniform(a+.1,b-.1); z=rg.uniform(.0,1.12)**.9; front=p0 if cote<0 else p1; h=rg.uniform(.20,.29); c=rg.integers(4)+(0 if not dos else 4)
            o=np.array([s,front-cote*.05,z]) if ax=='x' else np.array([front-cote*.05,s,z]); along=np.array([1.,0,0]) if ax=='x' else np.array([0,1.,0]); up=vu*rg.uniform(.35,.75)+np.array([0,0,1.])*rg.uniform(.5,1.)+along*rg.normal(0,.35); up/=np.linalg.norm(up)
            si=np.cross(up,vu*rg.uniform(-.4,1.)+along*rg.uniform(-1,1)); si/=np.linalg.norm(si)
            Q.append([o-si*h/2,o+si*h/2,o+si*h/2+up*h,o-si*h/2+up*h]); m=.004; U.append([(c/8+m,v0),((c+1)/8-m,v0),((c+1)/8-m,v1),(c/8+m,v1)]); K.append([(1,*(o+vu*.08))]*4)
    v0,v1=ligne(3)
    for x,y,z,h in herbes:
        a=rg.uniform(0,np.pi); 
        for k in range(2):
            t=np.array([np.cos(a+k*1.45),np.sin(a+k*1.45),0]); w=h*2.; c=rg.integers(4); o=np.array([x,y,z]); inc=np.array([rg.normal(0,.12),rg.normal(0,.12),1.])*h
            Q.append([o-t*w/2,o+t*w/2,o+t*w/2+inc,o-t*w/2+inc]); m=.003; e=(c/4+m,(c+1)/4-m); e=e if rg.uniform()<.5 else e[::-1]; U.append([(e[0],v0),(e[1],v0),(e[1],v1),(e[0],v1)]); K.append([(0,x,y,z)]*4)
    return np.array(Q,np.float32),np.array(U,np.float32),np.array(K,np.float32)
def lieux(H,X,C,nom,trees):
    """Où pousse l'herbe haute : pieds de murs, bords de trottoir, pieds de haies et d'arbres, et un semis près de la rue."""
    L=[]; add=lambda x,y,z,h:L.append((x,y,z,h)); S=-.232
    for x in np.arange(-31.5,31.5,.30): add(x+rg.normal(0,.08),-14.99+rg.normal(0,.03),S,rg.uniform(.13,.21))               # trottoir sud (13 cm plus haut)
    for x in np.arange(-31.5,31.5,.8): add(x+rg.normal(0,.2),-5.42+rg.normal(0,.05),S,rg.uniform(.12,.2)) if not(-5.6<x<17.4) else None
    for h in H:
        for i in range(4):
            A=h['p'][i];B=h['p'][(i+1)%4];n=np.linalg.norm(B-A);r=(B-A)/n;o=np.array([r[1],-r[0]]); vis=np.dot(o,np.array([5.,0.])-(A+B)/2)>0
            for s in np.arange(.1,n,.32 if vis and A[1]<-10 else .7):
                q=A+r*(s+rg.normal(0,.06))+o*rg.uniform(.02,.07); add(*q,S,rg.uniform(.07,.17))
    # muret de jardin, côté pelouse et côté trottoir
    for x0,x1 in((-16.,-13.),(-12.,-5.),(1.,4.3),(6.02,13.),(17.5,21.),(22.5,29.)):
        for x in np.arange(x0,x1,.28): add(x,-15.56-rg.uniform(0,.05),S,rg.uniform(.08,.17))
    for ax,p0,p1,a,b,c,pres in __import__('vegetal').HAIES:
        for s in np.arange(a,b,.34 if pres else .8):
            for q in(p0-.05,p1+.05):
                x,y=(s+rg.normal(0,.08),q+rg.normal(0,.03)) if ax=='x' else (q+rg.normal(0,.03),s+rg.normal(0,.08)); site=-5.<x<16.5 and -5.6<y<14.1
                add(x,y,S if not site else -.135,rg.uniform(.07,.16))
    # Herbes folles du chantier : les brins isolés de la maquette, regroupés en touffes aux mêmes endroits.
    v=(nom=='mat')&np.isin(C,[0x203909,0x192d09,0x0d1707,0x132108,0x2a4a0a,0x30570b,0x3a680c]); T=X[v]; P=T.mean(1); p=np.ptp(T,axis=1)
    b=(P[:,0]>-4.5)&(P[:,0]<16.45)&(P[:,1]>-5.3)&(P[:,1]<14.)&(T[:,:,2].min(1)<.15)&(p[:,2]<.3)&(np.hypot(p[:,0],p[:,1])<.09)&(p[:,2]>.05)
    cle=np.floor(P[b,:2]/.34).astype(int); _,inv,nb=np.unique(cle,axis=0,return_inverse=True,return_counts=True); inv=inv.ravel()
    for i in np.flatnonzero(nb>1):
        q=T[b][inv==i]; c=q.mean((0,1)); add(c[0],c[1],q[:,:,2].min()-.012,np.clip(.55*np.ptp(q[:,:,2],axis=1).mean()+.012*nb[i],.06,.17))
    for t in trees:
        for k in range(5): a=rg.uniform(0,6.28); add(t[1]+.22*np.cos(a)*t[4],t[2]+.22*np.sin(a)*t[4],S,rg.uniform(.08,.18))
    return L

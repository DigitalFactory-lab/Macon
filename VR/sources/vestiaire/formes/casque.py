"""Casque de chantier : calotte moulée à nervures, visière, coiffe à molette. Deux exemplaires sont fêlés, à l'arrière seulement : il faut tourner le casque pour le voir. La fêlure part du bord, monte de quatre centimètres entre deux nervures et blanchit un peu la matière.
Repère : y en haut, z devant, bord de la calotte vers y=-.03 comme l'ancien modèle."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,numpy as np
from tissu import *; from assemble import normales,simplifie,bords,lisse_normales
from gilet import Lot,distance_signee
from bottes import tube,courbe
L01=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
AX,AZ,H0,Y0=.1105,.1345,.1265,-.0365      # demi-axes au bord, hauteur, niveau du bord
EP=.0030
def coque(X,Z,ecart=0.):
    """Point de la surface pour une place à plat : (X,Z) dans le disque unité puis la visière au-delà de 1."""
    s=np.hypot(X,Z)+1e-9; sn,co=X/s,Z/s; a,b=AX+ecart,AZ+ecart; q=np.minimum(s,1.); an=q*np.pi/2; r=np.sin(an)**.94; h=np.cos(an)**.80; x=a*r*sn; z=b*r*co; y=Y0+(H0+ecart)*h
    # Trois nervures longitudinales, fondues dans la calotte.
    nv=np.zeros_like(x)
    for xn,w,hh,zl in((0,.0175,.0088,.112),(-.0405,.0105,.0064,.100),(.0405,.0105,.0064,.100)): t=np.abs(x-xn)/w; nv=np.maximum(nv,hh*(1-L01(.55,1.25,t))*(1-L01(zl-.030,zl+.002,np.abs(z+.004))))
    nx,ny,nz=x/a**2,(y-Y0)/H0**2,z/b**2; n=np.sqrt(nx*nx+ny*ny+nz*nz)+1e-9; x,y,z=x+nv*nx/n,y+nv*ny/n,z+nv*nz/n
    # Visière : longue devant, simple rebord sur les côtés et derrière.
    e=np.maximum(s-1,0); av=np.clip(co,0,1); L=.0115+.0040*np.clip(-co,0,1)**2+.034*av**1.9; k=np.clip(e/.36,0,1); d=L*k; tomb=.0030*k+.0125*av**2*k**1.4-.0022*np.abs(sn)*k; x=x+sn*d; z=z+co*d; y=y-tomb
    # Raccord doux au pied de la calotte, puis bord roulé.
    y=y+.0040*np.exp(-((s-1)/.055)**2); y=y-.0022*L01(.90,1.0,k); return np.stack([x,y,z],-1)
def feuille(pas=.0165,smax=1.36,fin=None):
    """Grille à plat. fin=(x0,x1,z0,z1,pas) la resserre autour de la fêlure, plus fine qu'un millimètre."""
    def axe(a=None,b=None):
        g=np.linspace(-smax,smax,int(2*smax/pas)+1)
        if a is None: return g
        m=np.linspace(a,b,int((b-a)/fin[4])+1); return np.concatenate([g[g<a-pas*.4],m,g[g>b+pas*.4]])
    gx,gz=(axe(*fin[:2]),axe(*fin[2:4])) if fin else (axe(),axe()); X,Z=np.meshgrid(gx,gz); U=np.stack([X.ravel(),Z.ravel()],1); F=[]
    for q in grille(len(gz),len(gx)): F+=[(q[0],q[2],q[1]),(q[0],q[3],q[2])]
    M=dict(U=U,T=np.array(F)); M=fend(M,smax-np.hypot(*M['U'].T)*1.0002); k=np.hypot(*M['U'].T)[M['T']].mean(1)<smax; M['T']=M['T'][k]; return M
def place(t,s_,sens): a=np.radians(t); return np.array([s_*np.sin(a)*sens,-s_*np.cos(a)])      # angle depuis l'arrière, en degrés, et distance au sommet
def fente(sens):
    """Tracé de la fêlure à plat, du bord arrière vers le haut : (points, demi-largeur au départ, à la fin)."""
    r=np.random.default_rng(23 if sens>0 else 31)
    def casse(P,n,amp):
        P=np.array(P,float)
        for _ in range(n):
            Q=[P[0]]
            for a,b in zip(P[:-1],P[1:]): L=np.linalg.norm(b-a); t=np.array([-(b-a)[1],(b-a)[0]])/(L+1e-9); Q+=[a+(b-a)*r.uniform(.4,.6)+t*r.normal(0,amp*L),b]
            P=np.array(Q)
        return P
    V=[(12.6,1.37),(11.6,1.24),(12.9,1.13),(11.9,1.03),(12.7,.985),(11.3,.945),(12.3,.905),(11.5,.868),(12.4,.835),(12.0,.805)] if sens>0 else [(13.2,1.37),(14.1,1.25),(12.8,1.14),(13.4,1.04),(12.1,.99),(12.9,.95),(11.9,.91),(12.8,.872),(12.2,.84),(12.7,.815)]
    p=casse([place(t,s_,sens) for t,s_ in V],2,.13); i=len(p)*7//10; q=p[i]; b=casse([q,q+[-.020*sens,.012],q+[-.034*sens,.030]],2,.12); return [(p,.0078,.0011),(b,.0019,.0009)]
def champ_fente(U,F_):
    """Demi-largeur restante : positif dans le vide. Et distance à la fente."""
    f=np.full(len(U),-1e9); d=np.full(len(U),1e9)
    for P,w0,w1 in F_:
        L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; 
        for a,b,la,lb in zip(P[:-1],P[1:],L[:-1],L[1:]): e=b-a; t=np.clip(((U-a)@e)/(e@e+1e-15),0,1); dd=np.linalg.norm(U-a-t[:,None]*e,axis=1); w=w0+(w1-w0)*((la+(lb-la)*t)/L[-1])**.8; f=np.maximum(f,w-dd); d=np.minimum(d,dd-w)
    return f,d
def calotte(lot,sens=0,n=4600):
    M=feuille() if not sens else feuille(.0105,fin=(*sorted((.14*sens,.40*sens)),-1.36,-.76,.0022)); vent=[(sg*.60,z,.020,.080) for sg in(-1,1) for z in(-.16,.12)]      # fentes d'aération
    def aer(U): 
        f=np.full(len(U),-1e9)
        for x,z,w,l in vent: q=np.maximum(np.abs(U[:,1]-z)-l+w,0); f=np.maximum(f,w-np.hypot(U[:,0]-x-.10*np.sign(x)*(-(U[:,1]-z)*0),q))
        return f
    for c_ in(.93,1.0,1.07): M=fend(M,np.hypot(*M['U'].T)-c_)
    M=fend(M,aer(M['U'])); zone=lambda M_:aer(M_['U'])[M_['T']].mean(1)>0
    if sens:
        F_=fente(sens); ch=lambda U:champ_fente(U,F_)[0]; prox=lambda U:champ_fente(U,F_)[1]
        M=fend(M,ch(M['U'])); M['T']=M['T'][ch(M['U'])[M['T']].mean(1)<0]
        onde=lambda U:np.sin(131*U[:,0]+97*U[:,1])*np.sin(61*U[:,1]-149*U[:,0]+2)+.5*np.sin(283*U[:,1]+1)   # un halo irrégulier
        for s_,a_ in((.0021,.0011),(.0062,.0034)): M=fend(M,prox(M['U'])+a_*onde(M['U'])-s_)
    U=M['U']; P=coque(U[:,0],U[:,1]); T=M['T']; N=normales(P,T); 
    if (N*P).sum(1).mean()<0: T=T[:,::-1]; N=-N
    M['T']=T; zs=np.where(zone(M),1,0); noms=['coque','aeration']
    if sens:
        pr=np.clip(prox(U),0,None); p_=F_[0][0]; o_=np.argsort(p_[:,1]); cote=(U[:,0]-np.interp(U[:,1],p_[o_,1],p_[o_,0]))*sens>0; lev=.0008*np.exp(-pr/.030)*np.where(cote,1.,-.30); P=P+N*lev[:,None]; o1,o2=[(prox(U)+a_*onde(U)-s_)[T].mean(1)<0 for s_,a_ in((.0021,.0011),(.0062,.0034))]; zs=np.where(zs==1,1,np.where(o1,2,np.where(o2,3,0))); noms+=['blanchi','pali']
    I,z=simplifie(P,N,T,zs,n,.32); rel=dict(aeration=-.0024)
    for k,c in enumerate(noms):
        q=I[z==k]; e=rel.get(c,0); Q=P+N*e; lot.ajoute(c,Q[q],N[q])
        if e:
            for b in bords(q): m=len(b); lot.forme('bordure',np.concatenate([P[b],Q[b]]),[(j,m+j,m+(j+1)%m,(j+1)%m) for j in range(m)],50)
    # Intérieur : la même surface en retrait, sous la visière aussi. Le bord et la fente montrent l'épaisseur.
    keep=I[z!=1]; Pi=coque(U[:,0],U[:,1],-EP*.9); Pi=np.where((np.hypot(*U.T)>1.0)[:,None],P-N*EP*.85,np.minimum(1,1)*Pi+(P-N*EP)*0); lot.ajoute('interieur',Pi[I][:,::-1],-N[I][:,::-1])
    for b in bords(I):
        m=len(b)
        if m<3: continue
        fe=sens and np.mean(np.abs(ch(U[b]))<8e-4)>.5; lot.forme('tranche' if fe else 'coque',np.concatenate([P[b],Pi[b]]),[(j,m+j,m+(j+1)%m,(j+1)%m) for j in range(m)],55)
def equipe(lot):
    """Coiffe textile, bandeau, molette, logements d'accessoires et bandes réfléchissantes."""
    a=np.linspace(0,2*np.pi,45)[:-1]
    def anneau(prof,c,angle=60): V=np.array([[[w*np.sin(t),y,d*np.cos(t)] for t in a] for y,w,d in prof]); lot.forme(c,V.reshape(-1,3),grille(len(prof),len(a),True),angle)
    anneau([(-.060,.0925,.1075),(-.058,.0940,.1090),(-.034,.0950,.1105),(-.031,.0935,.1090),(-.034,.0920,.1075),(-.058,.0910,.1060)],'bandeau'); V=np.array([[[.0905*np.sin(t),y,.1055*np.cos(t)] for t in np.linspace(-1.25,1.25,20)] for y in(-.061,-.052,-.040,-.031)]); lot.forme('eponge',V.reshape(-1,3),grille(4,20),70)
    for sg in(-1,1):
        for zz in(.052,-.052):
            C=courbe([(sg*.0925,-.040,zz),(sg*.0890,-.010,zz*.98),(sg*.0720,.030,zz*.72),(sg*.0400,.056,zz*.36),(0,.064,0)],12); T=np.gradient(C,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); l=np.cross(T,np.stack([C[:,0]*0+sg,C[:,0]*0,C[:,0]*0],1)); l=np.cross(T,np.cross(l,T)); l/=np.linalg.norm(l,axis=1,keepdims=True)+1e-9; n=np.cross(l,T); n*=np.sign((n*C).sum(1))[:,None]; V=np.concatenate([C-l*.0095+n*.0010,C+l*.0095+n*.0010,C-l*.0095-n*.0010,C+l*.0095-n*.0010]); m=len(C); lot.forme('sangle',V,[(i,i+1,m+i+1,m+i) for i in range(m-1)]+[(2*m+i,3*m+i,3*m+i+1,2*m+i+1) for i in range(m-1)],60); lot.forme('bandeau',*boite((sg*.0905,-.038,zz),(.0032,.010,.012),0),35)
        # Logement moulé avec son obturateur, et bande réfléchissante sur l'arrière du flanc.
        lot.forme('coque',*boite((sg*.1155,-.0205,-.004),(.0048,.0140,.0270),sg*3),35); lot.forme('bandeau',*boite((sg*.1183,-.0205,-.004),(.0030,.0085,.0200),sg*3),35)
        G=[]; 
        for v in np.linspace(0,1,3):
            for t in np.linspace(1.95,2.80,12): s_=.90-.075*v; p=coque(np.array([s_*np.sin(t*sg)]),np.array([s_*np.cos(t*sg)]))[0]; p2=coque(np.array([s_*np.sin(t*sg)]),np.array([s_*np.cos(t*sg)]),.0012)[0]; G.append(p2)
        q=grille(3,12); lot.forme('bande',np.array(G),q if sg>0 else [f[::-1] for f in q],70)
    # Molette de serrage.
    b=np.linspace(0,2*np.pi,25)[:-1]; pr=[(.0,.0165),(.004,.0175),(.011,.0170),(.013,.0140),(.0132,.0001)]; V=np.array([[[ (r*(1+.045*(i%2)*(1 if 0<k<3 else 0)))*np.sin(t),-.052+(r*(1+.045*(i%2)*(1 if 0<k<3 else 0)))*np.cos(t),-.1165-h] for i,t in enumerate(b)] for k,(h,r) in enumerate(pr)]); lot.forme('molette',V.reshape(-1,3),grille(len(pr),24,True),35); lot.forme('bandeau',*boite((0,-.052,-.1125),(.034,.0125,.0055),0),35)
def boite(c,d,deg,b=.0012):
    d=np.array(d); a=np.radians(deg); R=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]); V=[]; F=[]
    for ax in range(3):
        for s in(-1,1):
            u,v=[i for i in range(3) if i!=ax]; k=len(V)
            for x,y in((-1,-1),(1,-1),(1,1),(-1,1)): p=np.zeros(3); p[ax]=s*d[ax]; p[u]=x*(d[u]-b); p[v]=y*(d[v]-b); V.append(p)
            q=(k,k+1,k+2,k+3); n=np.cross(V[k+1]-V[k],V[k+2]-V[k])[ax]*s; F.append(q if n>0 else q[::-1])
    V=np.array(V)
    from scipy.spatial import ConvexHull
    h=ConvexHull(V); F=[]
    for t,e in zip(h.simplices,h.equations): n=np.cross(V[t[1]]-V[t[0]],V[t[2]]-V[t[0]]); F.append(tuple(t) if n@e[:3]>0 else tuple(t[::-1]))
    return V@R.T+np.array(c),F
def casque(sens=0): lot=Lot(); calotte(lot,sens,3600 if not sens else 8200); equipe(lot); return lot.L
if __name__=='__main__':
    import pickle; bpy.ops.wm.read_factory_settings(use_empty=True); D={'chantier':casque(),'chantier/1':casque(1),'chantier/-1':casque(-1)}; pickle.dump(D,open('casque.pkl','wb')); [print(k,sum(len(x[1]) for x in l),'triangles') for k,l in D.items()]
    from visu import *; from teintes import CASQUE; s=scene(620,560,24); MM={k:mat(k,c,.30 if k in('coque','blanchi','pali') else .7,.45) for k,c in CASQUE.items()}
    for i,(n,l) in enumerate(D.items()):
        for c,X,N in l: o=maille(n,(X+[i*3,0,0]).reshape(-1,3),np.arange(len(X)*3).reshape(-1,3),MM[c]); o.data.normals_split_custom_set([(x,-z,y) for x,y,z in N.reshape(-1,3)])
    planche(s,'casques.png',[((3+.30,.24,.52),(3+.0,.02,.0),24),((3-.26,.20,-.54),(3,.02,0),23),((3+.10,.10,-.33),(3+.026,-.005,-.12),15),((6-.10,.10,-.33),(6-.026,-.005,-.12),15)],620,560)

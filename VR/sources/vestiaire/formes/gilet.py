"""Gilet haute visibilité et gilet multipoches, posés sur le blouson. Deux exemplaires portent une vraie déchirure en travers d'une bande."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,numpy as np
from tissu import *; import assemble as A, blouson
from assemble import affine,normales,simplifie,bords,lisse_normales
L01=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
B1,B2,LB=(1.000,1.128),.050,.0013      # bas des deux bandes, hauteur, épaisseur
def lire(): c=np.load('coupes.npz'); d=np.load('drape-gilet2.npz'); t=Tissu(c['gilet_P'],adoucit_bords(d['P'],tri(d['F'])),d['F']); t.F=d['F']; return t
def devant(x,y): return np.array([x,y,.0]),np.array([0,0,1.])
def arriere(x,y): return np.array([x,y,.0]),np.array([0,0,-1.])
class Lot:
    def __init__(s): s.L=[]
    def ajoute(s,c,X,N): s.L.append((c,X,N))
    def forme(s,c,V,F,angle=48): X,N,_=lisse_normales(np.asarray(V),F,angle); s.L.append((c,X,N))
    def piece(s,p):
        V,F,C=p.sort(); X,N,_=lisse_normales(V,F,48); k=np.repeat(np.array(C,dtype=object),[len(q)-2 for q in F]); [s.L.append((c,X[k==c],N[k==c])) for c in dict.fromkeys(k)]
def champs_hv(P):
    x,y=np.abs(P[:,0]),P[:,1]; b=[LB_(y,z) for z in B1]; return dict(b1=b[0],b2=b[1],v=np.minimum(np.minimum(x-.088,.140-x),y-(B1[1]+B2)))
def LB_(y,z): return np.minimum(y-z,z+B2-y)
def adoucit_bords(P,T,sig=.012,portee=.034):
    """Un biais cousu tend le bord : encolure et emmanchures deviennent des courbes régulières, l'étoffe voisine suit."""
    from scipy.spatial import cKDTree; D=np.zeros_like(P); W=np.zeros(len(P))
    for b in bords(T):
        C=P[b]; e=np.linalg.norm(np.roll(C,-1,0)-C,axis=1); L=np.r_[0,np.cumsum(e)]; tot=L[-1]; m=int(tot/.002); u=np.arange(m)*tot/m; q=np.stack([np.interp(u,L,np.r_[C[:,k],C[0,k]]) for k in range(3)],1); f=np.stack([gaussian_filter(q[:,k],sig/(tot/m),mode='wrap') for k in range(3)],1); k_=1-np.exp(-0)  # courbe lissée
        d=np.stack([np.interp(L[:-1],np.r_[u,tot],np.r_[(f-q)[:,k],(f-q)[0,k]]) for k in range(3)],1); a,j=cKDTree(C).query(P); w=1-L01(0,portee,a); g=w>W; D[g]=(d[j]*w[:,None])[g]; W=np.maximum(W,w); print('  bord',len(b),'points',round(tot,3),'m, déplacé au plus de',round(1000*np.linalg.norm(d,axis=1).max(),1),'mm')
    return P+D
def regulier(C,N,pas=.008):
    """Reprend une boucle de bord à intervalles réguliers."""
    L=np.r_[0,np.cumsum(np.linalg.norm(np.roll(C,-1,0)-C,axis=1))]; m=max(12,int(round(L[-1]/pas))); u=np.arange(m)*L[-1]/m; f=lambda A:np.stack([np.interp(u,L,np.r_[A[:,k],A[0,k]]) for k in range(3)],1); C,N=f(C),f(N); N=np.stack([gaussian_filter(N[:,k],1.5,mode='wrap') for k in range(3)],1); return C,N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
def bord_cousu(lot,t,P,N,I,couleur,large=.0125,ep=.0036,garde=None):
    """Biais marine à cheval sur tous les bords libres."""
    for b in bords(I):
        if len(b)<8 or(garde and not garde(b)): continue
        C,Nn=regulier(P[b],N[b]); m=len(C); C=np.stack([gaussian_filter(C[:,k],.8,mode='wrap') for k in range(3)],1); T=np.roll(C,-1,0)-np.roll(C,1,0); T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-12; dd=np.cross(Nn,T); dd/=np.linalg.norm(dd,axis=1,keepdims=True)+1e-12   # vers l'intérieur du tissu
        s=[(large,ep),(large*.5,ep*1.08),(.0006,ep*1.05),(-.0026,.0),(.0006,-ep*.7),(large*.8,-ep*.6)]; V=[]
        for a,e in s: q=C+dd*a; h=t.hauteur(q,Nn,h=.016) if a>.002 else np.zeros(m); h=np.where(np.abs(h)<.012,h,0); h=gaussian_filter(h,1.,mode='wrap'); h=np.maximum(h,t.hauteur(q,Nn,h=.016)) if a>.002 and e>0 else h; V.append(q+Nn*(np.clip(h,-.008,.010)+e)[:,None])
        V=np.array(V).transpose(1,0,2); lot.forme(couleur,V.reshape(-1,3),[f[::-1] for f in [(i*6+j,i*6+j+1,((i+1)%m)*6+j+1,((i+1)%m)*6+j) for i in range(m) for j in range(5)]],70)
def base_tissu(t,champs,couleur_de,n,reliefs,lot,trou=None):
    P0,P1,G=affine(t.P0,t.P1,t.F); T=tri(G); M=dict(P=P1,P0=P0,N=normales(P1,T),T=T)
    if champs:
        for nom in champs(P0): M=fend(M,champs(M['P0'])[nom])
    if trou is not None:       # place faite pour la pièce déchirée
        for k in range(4): M=fend(M,trou(M['P0'])[k])
        f=trou(M['P0']); d=np.min(f,0)[M['T']].mean(1)>0; M['T']=M['T'][~d]
    z=np.zeros(len(M['T']),int); noms=['tissu']
    if champs: f=champs(M['P0']); C=[couleur_de(f,i) for i in M['T']]; noms=list(dict.fromkeys(C)); z=np.array([noms.index(c) for c in C])
    I,z=simplifie(M['P'],M['N'],M['T'],z,n); N=M['N']/np.linalg.norm(M['N'],axis=1,keepdims=True); P=M['P']
    for k,c in enumerate(noms):
        q=I[z==k]; e=reliefs.get(c,0); Q=P+N*e; lot.ajoute(c,Q[q],N[q])
        if e:
            for b in bords(q):
                a,d=Q[b],P[b]-N[b]*.0003; m=len(b); lot.forme(c,np.concatenate([a,d]),[(j,m+j,m+(j+1)%m,(j+1)%m) for j in range(m)],50)
    return P,M['P0'],N,I
def fermeture(lot,t,haut=1.292):
    ys=np.linspace(.884,haut,40); Z=np.array([t.vers(*devant(0,y)) for y in ys]); N=np.array([t.N[t.T[t.b1.find_nearest(Vector(p))[2]]].mean(0) for p in Z]); lot.piece(ruban(t,'zip',(Z,N),.026,.0046,'biais',raide=1.2)); lot.piece(ruban(t,'dents',(Z,N),.0062,.0064,'dents',raide=1.2)); i=37; c=Z[i]+unit(N[i])*.0072; up=unit(Z[i+1]-Z[i-1]); n=unit(N[i]); lat=np.cross(up,n)
    for (c_,a,b,h) in((c-n*.002,.0052,.0085,.0050),(c-up*.020+n*.001,.0032,.0140,.0022)):
        q=[c_+lat*x*a+up*y*b+n*z for z,k in((0,1),(h*.7,1),(h,.75)) for x,y in((-k,-k),(k,-k),(k,k),(-k,k))]; lot.forme('metal',np.array(q),[(i_*4+j,i_*4+(j+1)%4,(i_+1)*4+(j+1)%4,(i_+1)*4+j) for i_ in range(2) for j in range(4)]+[(8,9,10,11)],30)
def rect(xc,y0,y1,w,coins=0,face=devant):
    def place(u,v):
        x=xc+(u-.5)*w; y=y0+v*(y1-y0); q=min(u,1-u)*w; k=(1-v)*(y1-y0)
        if coins and q+k<coins: e=(coins-q-k)*.5; y+=e; x+=(1 if u<.5 else -1)*e
        return face(x,y)
    return place
ZONE=(.074,.158,1.080,1.186)     # place de la déchirure, dans la pose de coupe
def accroc():
    """Accroc en équerre : une fente en travers de la bande, puis une déchirure le long du fil. Contour irrégulier."""
    r=np.random.default_rng(11)
    def casse(P,n,amp):
        P=np.array(P,float)
        for _ in range(n):
            Q=[P[0]]
            for a,b in zip(P[:-1],P[1:]): L=np.linalg.norm(b-a); t=np.array([-(b-a)[1],(b-a)[0]])/(L+1e-9); Q+=[a+(b-a)*r.uniform(.38,.62)+t*r.normal(0,amp*L),b]
            P=np.array(Q)
        return P
    A_=casse([(.1130,1.1800),(.1065,1.160),(.1075,1.138),(.1000,1.117),(.0990,1.097)],2,.12); B_=casse([(.0990,1.097),(.121,1.0945),(.1450,1.1015)],2,.11); return A_,B_
def distance_signee(P,poly):
    """Positive à l'intérieur du polygone."""
    a=poly; b=np.roll(poly,-1,0); d=np.full(len(P),1e9); ins=np.zeros(len(P),bool)
    for p,q in zip(a,b):
        e=q-p; w=P-p; t=np.clip((w@e)/(e@e+1e-15),0,1); d=np.minimum(d,np.linalg.norm(w-t[:,None]*e,axis=1)); c=((p[1]>P[:,1])!=(q[1]>P[:,1])); 
        with np.errstate(divide='ignore',invalid='ignore'): ins^=c&(P[:,0]<(q[0]-p[0])*(P[:,1]-p[1])/(q[1]-p[1]+1e-18)+p[0])
    return np.where(ins,d,-d)
def dechirure(lot,t,face,sens):
    x0,x1,y0,y1=ZONE; pas=.0016; m=.003; xs=np.arange(x0-m,x1+m+pas/2,pas); ys=np.arange(y0-m,y1+m+pas/2,pas); X2=np.array([[x,y] for y in ys for x in xs]); QN=[t.versn(*face(x,y)) for x,y in X2]; Q=np.array([q for q,_ in QN]).reshape(len(ys),len(xs),3); N=np.array([n for _,n in QN]).reshape(Q.shape); F=[(a,b,c) for q in grille(len(ys),len(xs)) for a,b,c in((q[0],q[1],q[2]),(q[0],q[2],q[3]))]; F=F if sens>0 else [f[::-1] for f in F]; M=dict(P=Q.reshape(-1,3),N=N.reshape(-1,3),U=X2,T=np.array(F)); A_,B_=accroc(); poly=np.concatenate([A_,B_[1:]]); f=lambda U:distance_signee(U,poly); bas,haut=B1[1],B1[1]+B2; M=fend(M,LB_(M['U'][:,1],bas)); M=fend(M,f(M['U'])); g=f(M['U']); M=fend(M,g+.0017) if False else M
    U=M['U']; T=M['T']; dans=g[T].mean(1)>0; a0,b1=A_[0],B_[-1]; e=(b1-a0)/np.linalg.norm(b1-a0); nn=np.array([-e[1],e[0]]); k=A_[-1]; nn=nn if (k-a0)@nn>0 else -nn; D=(k-a0)@nn; d=np.clip((U-a0)@nn,0,None)
    # Le lambeau se retrousse autour de la ligne qui tient encore ; les lèvres se soulèvent un peu.
    ang=lambda s:np.radians(150)*(np.clip(s/D,0,1.1)**1.05); S=np.linspace(0,1.15*D,60); ds=S[1]; C=np.r_[0,np.cumsum(np.cos(ang(S[:-1])))*ds]; Sn=np.r_[0,np.cumsum(np.sin(ang(S[:-1])))*ds]; dx=np.interp(d,S,C)-d; dn=np.interp(d,S,Sn)
    Gx=np.gradient(Q,xs,axis=1).reshape(-1,3); Gy=np.gradient(Q,ys,axis=0).reshape(-1,3); from scipy.spatial import cKDTree; j=cKDTree(X2).query(U)[1]; dirn=Gx[j]*nn[0]+Gy[j]*nn[1]; P=M['P']; Nn=M['N']/np.linalg.norm(M['N'],axis=1,keepdims=True); Pf=P+dirn*dx[:,None]+Nn*(dn+.0002)[:,None]
    bordure=np.minimum(np.minimum(U[:,0]-(x0-m),(x1+m)-U[:,0]),np.minimum(U[:,1]-(y0-m),(y1+m)-U[:,1])); lev=.0060*np.exp(-np.clip(-g,0,None)/.0085)*np.clip(d/(.3*D),0,1)*L01(0,.012,bordure); Pb=P+Nn*(lev+.0002-.0006*(1-L01(.0,.0028,bordure)))[:,None]; bande=LB_(U[:,1],bas)[T].mean(1)>0; use=(np.abs(g)<.0016)[T].any(1)&(np.abs(g[T]).max(1)<.0034)&(d[T].mean(1)>.0025)
    nplat=Nn; zone=bande.astype(int)*2+use.astype(int); noms_=('tissu','effiloche','bande','trame')
    for ok,PP,n_,dessous in((~dans,Pb,1300,False),(dans,Pf,650,True)):
        nm=normales(PP,T[ok]); w=np.clip(np.linalg.norm(PP-P,axis=1)/.0012,0,1)[:,None] if ok is not dans else 1.; nm=nplat*(1-w)+nm*w; nm/=np.linalg.norm(nm,axis=1,keepdims=True)+1e-12; I,z=simplifie(PP,nm,T[ok],zone[ok],n_,.30)
        for k_,co in enumerate(noms_):
            q=I[z==k_]
            if not len(q): continue
            lot.ajoute(co,(PP+nm*(LB if k_>1 else 0))[q],nm[q])
            if dessous: lot.ajoute(noms_[k_%2],(PP-nm*.0009)[q][:,::-1],-nm[q][:,::-1])
    # Fils tirés sur les deux bords.
    r=np.random.default_rng(5); nmf=normales(Pf,T[dans]); nmb=normales(Pb,T[~dans]); tr=cKDTree(U)
    for chemin in(A_,B_):
        L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(chemin,axis=0),axis=1))]
        for s in np.arange(.002,L[-1]-.001,.0017):
            for cote,(PP,nm_) in enumerate(((Pf,nmf),(Pb,nmb))):
                if r.random()<.18: continue
                p=np.array([np.interp(s,L,chemin[:,c]) for c in(0,1)]); i=tr.query(p)[1]; q=p+(1 if cote else -1)*0; c0=PP[i]; n0=nm_[i] if np.linalg.norm(nm_[i])>.5 else Nn[i]; w=chemin[min(np.searchsorted(L,s),len(chemin)-1)]-chemin[max(np.searchsorted(L,s)-1,0)]; w/=np.linalg.norm(w)+1e-9; v=np.array([-w[1],w[0]]); pv=np.array([p+v*.002]); vers=1 if f(pv)[0]>0 else -1; v=v*(vers if cote else -vers)      # vers le vide
                gj=j[i]; t3=Gx[gj]*v[0]+Gy[gj]*v[1]; l3=Gx[gj]*w[0]+Gy[gj]*w[1]
                if not cote: t3=t3*np.cos(ang(d[i]))*(1)+n0*0
                t3=unit(t3); l3=unit(l3); lg=np.clip(r.lognormal(-5.35,.55),.0022,.0125); dd=unit(t3+l3*r.normal(0,.45)+n0*r.normal(.12,.22)); m1=c0+dd*lg*.5+n0*.0006; m2=c0+dd*lg+np.array([0,-1,0])*lg*.35+l3*r.normal(0,.0008); la=.00032+.00016*r.random(); en=LB_(np.array([p[1]]),bas)[0]>0; V=np.array([c0-l3*la,c0+l3*la,m1-l3*la,m1+l3*la,m2-l3*la*.4,m2+l3*la*.4]); lot.forme('trame' if en and r.random()<.6 else 'fil',V,[(0,1,3,2),(2,3,5,4)],180)
def fin_lot(lot): return lot.L
def hv(defaut=0):
    lot=Lot(); t=lire(); P0,P1,G=affine(t.P0,t.P1,t.F); t2=Tissu(P0,P1,G); t2.F=G; x0,x1,y0,y1=ZONE; c=0 if not defaut else 1
    trou=None if not defaut else (lambda q:[np.where(q[:,2]*defaut>0,v,-1.) for v in(q[:,0]-x0,x1-q[:,0],q[:,1]-y0,y1-q[:,1])]); coul=lambda f,i:'bande' if max(f['b1'][i].mean(),f['b2'][i].mean(),f['v'][i].mean())>0 else 'tissu'; P,P0_,N,I=base_tissu(t,champs_hv,coul,5200,dict(bande=LB),lot,trou)
    if defaut:       # les bords de la fenêtre découpée ne prennent pas de biais
        bord_cousu(lot,t2,P,N,I,'biais',garde=lambda b:not np.all((P0_[b][:,0]>x0-.004)&(P0_[b][:,0]<x1+.004)&(P0_[b][:,1]>y0-.004)&(P0_[b][:,1]<y1+.004)))
        dechirure(lot,t2,devant if defaut>0 else arriere,1 if defaut>0 else -1)
    else: bord_cousu(lot,t2,P,N,I,'biais')
    fermeture(lot,t2); po=poche(t2,'poche',rect(.063,1.190,1.268,.084,.010),.084,.078,5,5,ep=.0062,bord=.0034,raide=2.4,soufflet=.010,couleur='biais',piqure=.006); lot.piece(po); lot.piece(poche(t2,'rabat',rect(.063,1.244,1.276,.089,.008),.089,.032,5,2,ep=.0030,bord=.0020,raide=2.4,soufflet=.007,couleur='biais2',piqure=.005,rebord=.0030,rond=.005,gondole=.0004,sur=[po])); lot.piece(blouson.pression(po,.5,4))
    ca=poche(t2,'cadre',rect(-.058,1.200,1.250,.076),.076,.050,3,3,ep=.0042,bord=.0030,raide=2.4,soufflet=.006,couleur='biais',piqure=.005,rond=.006,gondole=0); lot.piece(ca); lot.piece(poche(t2,'fenetre',rect(-.058,1.206,1.244,.064),.064,.038,2,2,ep=.0009,bord=.0007,raide=2.,soufflet=.004,couleur='fenetre',piqure=.004,rebord=.0010,rond=.004,gondole=0,coutures=False,sur=[ca])); return lot.L
def multipoches():
    lot=Lot(); t=lire(); P0,P1,G=affine(t.P0,t.P1,t.F); t2=Tissu(P0,P1,G); t2.F=G; P,P0_,N,I=base_tissu(t,lambda q:dict(tout=q[:,1]*0+1),lambda f,i:'toile',3800,{},lot); bord_cousu(lot,t2,P,N,I,'biais'); fermeture(lot,t2)
    for sg in(1,-1):
        g=poche(t2,'grande',rect(sg*.093,.912,1.058,.142,.018),.142,.146,6,6,ep=.0125,bord=.0024,raide=3.,soufflet=.012,couleur='toile2',piqure=.008); lot.piece(g); lot.piece(poche(t2,'rabat',rect(sg*.093,1.020,1.072,.150,.014),.150,.052,6,2,ep=.0032,bord=.0022,raide=3.,soufflet=.010,couleur='biais',piqure=.006,rebord=.0032,rond=.006,gondole=.0005,sur=[g])); lot.piece(blouson.pression(g,.5,5))
        h=poche(t2,'haute',rect(sg*.092,1.132,1.232,.106,.014),.106,.100,5,5,ep=.0090,bord=.0022,raide=2.6,soufflet=.010,couleur='toile2',piqure=.007); lot.piece(h); lot.piece(poche(t2,'rabat',rect(sg*.092,1.204,1.246,.112,.012),.112,.042,5,2,ep=.0030,bord=.0020,raide=2.6,soufflet=.008,couleur='biais',piqure=.006,rebord=.0030,rond=.005,gondole=.0005,sur=[h]))
    s=poche(t2,'stylo',rect(.092,1.140,1.226,.030),.030,.086,2,4,ep=.0024,bord=.0016,raide=2.,soufflet=.005,couleur='biais',piqure=.004,rebord=.002,rond=.004,gondole=0,sur=[h]) if False else None; return lot.L
if __name__=='__main__':
    import pickle; bpy.ops.wm.read_factory_settings(use_empty=True); D={'hauteVisibilite':hv(0),'hauteVisibilite/1':hv(1),'hauteVisibilite/-1':hv(-1),'multipoches':multipoches()}; pickle.dump(D,open('gilet.pkl','wb')); [print(k,sum(len(x[1]) for x in l),'triangles') for k,l in D.items()]
    from visu import *; from teintes import GILET; s=scene(620,640,20); MM={k:mat(k,c,.8,.2) for k,c in GILET.items()}
    for i,(n,l) in enumerate(D.items()):
        for c,X,N in l: o=maille(n,(X+[i*3,0,0]).reshape(-1,3),np.arange(len(X)*3).reshape(-1,3),MM[c]); o.data.normals_split_custom_set([(x,-z,y) for x,y,z in N.reshape(-1,3)])
    planche(s,'gilets.png',[((0+.5,1.35,2.2),(0,1.22,0),19),((3+.45,1.25,1.1),(3+.10,1.165,.08),13),((6+.65,1.25,-1.0),(6+.10,1.165,-.10),13),((9+.5,1.35,2.2),(9,1.22,0),19)],620,640)

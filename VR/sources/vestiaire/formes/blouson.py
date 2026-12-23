"""Le blouson de travail : col montant, fermeture à glissière, poches de poitrine à rabat, empiècements marine, poignets et ceinture côtelés."""
import numpy as np
from tissu import *
from coupe import COU,TAILLE_B,TROP_B,TROP_M
def couleurs(d,P0):
    """Champs qui changent de signe sur les coutures. Rend les lignes à trancher et la couleur d'un point."""
    x,y=np.abs(P0[:,0]),P0[:,1]; s=np.full(len(P0),-1.); fin=np.zeros(len(P0))
    for c in 'LR':
        J,w,co=d[f'J_upperarm01_{c}'],d[f'J_wrist_{c}'],d[f'J_lowerarm01_{c}']; a=unit(w-J); k=(P0[:,0]>0) if c=='L' else (P0[:,0]<=0); s[k]=((P0-J)@a)[k]; b=unit(w-co); fin[k]=((P0-(w-b*.012+b*TROP_M))@b)[k]
    f=dict(emmanchure=x-.172+.23*(y-1.36),carrure=y-1.392,manche=s-.150,poignet=fin+.042,taille=(TAILLE_B[1]-TROP_B)-y); return f
def couleur(f,i):
    if f['taille'][i].mean()>0 and f['emmanchure'][i].mean()<0: return 'cotes'
    if f['emmanchure'][i].mean()>0: return 'cotes' if f['poignet'][i].mean()>0 else 'marine' if f['manche'][i].mean()<0 else 'bleu'
    return 'marine' if f['carrure'][i].mean()>0 else 'bleu'
def bord(t,F,choix):
    """Boucle de bord ordonnée du vêtement."""
    from collections import Counter
    e=Counter(); s_={}
    for q in t.T:
        for a,b in((q[0],q[1]),(q[1],q[2]),(q[2],q[0])): e[(min(a,b),max(a,b))]+=1; s_[(min(a,b),max(a,b))]=(a,b)
    nx={s_[k][0]:s_[k][1] for k,n in e.items() if n==1}; vus=set(); L=[]
    for a in nx:
        if a in vus: continue
        b=[a]; vus.add(a); c=nx[a]
        while c!=a and c in nx and c not in vus: b.append(c); vus.add(c); c=nx[c]
        L.append(b)
    return max(L,key=lambda b:choix(t.P0[b]))
def col(t,corps,axe0,axe1,n=44,haut=.043):
    """Col montant doublé, ouvert devant. Il part de l'encolure et vient près du cou."""
    b=bord(t,None,lambda P:P[:,1].mean()); E=t.P1[b]; ax=unit(axe1-axe0); c0=E.mean(0); u=unit(np.array([0,0,1.])-ax*ax[2]); l=np.cross(ax,u); an=lambda P:np.arctan2((P-c0)@l,(P-c0)@u); o=np.argsort(an(E)); th=an(E)[o]; E=E[o]
    prend=lambda a:np.stack([np.interp(a,th,E[:,k],period=2*np.pi) for k in range(3)],-1); A=lambda j0:np.linspace(j0,2*np.pi-j0,n)
    def cou(a,h):
        """Surface du cou dans la direction a, à la hauteur h au-dessus de l'encolure."""
        out=[]
        for x in a:
            p=c0+ax*h; dd=u*np.cos(x)+l*np.sin(x); q,_,_,ds=corps.ray_cast(Vector(p),Vector(dd),.15); ds=ds if q is not None else .06; out.append(min(ds,.078))
        return np.array(out)
    bas=prend(A(.05)); base_h=((bas-c0)@ax); f=A(.05); dh=lambda a,h:u*np.cos(a)[:,None]+l*np.sin(a)[:,None]; H=lambda k:base_h+haut*k*(1-.10*np.cos(f))    # un peu plus bas devant
    def anneau_(k,j,ec):
        from scipy.ndimage import median_filter
        a=A(j); h=H(k); rr=np.array([cou([x],q)[0] for x,q in zip(a,h)]); rr=gaussian_filter(np.maximum(median_filter(rr,7,mode='nearest'),.052),2.2,mode='nearest'); return np.array([c0+ax*q+(u*np.cos(x)+l*np.sin(x))*(z+ec) for x,q,z in zip(a,h,rr)])
    lis=lambda P:np.stack([gaussian_filter(P[:,k],1.6,mode='nearest') for k in range(3)],1)
    O=dh(f,0); T=lis(anneau_(1,.115,.0125)); Mi=.5*bas+.5*lis(anneau_(.5,.075,.013))+O*.002; q3=.25*bas+.75*T+O*.0022; R=[bas-ax*.006+O*.0008,bas+O*.0022+ax*.002,Mi+O*.001,.5*(Mi+T)+O*.0024,T+O*.0012-ax*.001,T-O*.0012+ax*.0012,T-O*.0042-ax*.0012,lis(anneau_(.62,.115,.0070)),lis(anneau_(.25,.115,.0055))]
    R=np.array(R); p=Piece('col','marine'); r=len(R); G=grille(r,n); V=R.reshape(-1,3); p.ajoute(V,G)
    for j in(0,n-1):         # tranches du col, de chaque côté de la fermeture
        p.ajoute(np.array([R[i,j] for i in(1,2,3,4,5,6,7)]),[(0,1,5,6),(1,2,4,5),(2,3,4)] if j==0 else [(6,5,1,0),(5,4,2,1),(4,3,2)])
    return p
def pression(piece,u,rang=None,part='tenue'):
    """Bouton-pression posé sur une pièce."""
    s_,Nn=piece.surface; n,m=s_.shape[:2]; x=u*(m-1); j=int(x); w=x-j; i=n//2 if rang is None else rang; q0=s_[i,j]*(1-w)+s_[i,min(j+1,m-1)]*w if n%2 or rang is not None else (.5*(s_[i-1]+s_[i]))[j]*(1-w)+(.5*(s_[i-1]+s_[i]))[min(j+1,m-1)]*w; no=Nn[i,j]; c=q0+no*.0004; q=Piece('pression','metal',part); a_=np.linspace(0,2*np.pi,9)[:-1]; e1=unit(s_[i,-1]-s_[i,0]); e2=np.cross(no,e1); R=lambda r,h:[c+r*(e1*np.cos(x)+e2*np.sin(x))+no*h for x in a_]; q.ajoute(np.array(R(.0054,0)+R(.0042,.0019)),[(i,(i+1)%8,8+(i+1)%8,8+i) for i in range(8)]+[tuple(range(8,16))]); return q
def monte(d,t,corps,axe0,axe1):
    L=[]; ys=np.linspace(1.020,1.484,40); Z=np.array([t.vers((0,y,.0),(0,0,1.)) for y in ys]); N=np.array([t.N[t.T[t.b1.find_nearest(Vector(p))[2]]].mean(0) for p in Z]); L.append(ruban(t,'fermeture',(Z,N),.024,.0022,'marine',raide=1.2)); P=Z+N*.0; L.append(ruban(t,'dents',(Z,N),.0065,.0042,'dents',raide=1.2))
    # Curseur et tirette.
    i=36; c=Z[i]+unit(N[i])*.006; up=unit(Z[i+1]-Z[i-1]); n=unit(N[i]); lat=np.cross(up,n); p=Piece('curseur','metal')
    def bloc(c,a,b,h): 
        q=[c+lat*x*a+up*y*b+n*z for z,k in((0,1),(h*.7,1),(h,.75)) for x,y in((-k,-k),(k,-k),(k,k),(-k,k))]; p.ajoute(np.array(q),[(i*4+j,i*4+(j+1)%4,(i+1)*4+(j+1)%4,(i+1)*4+j) for i in range(2) for j in range(4)]+[(8,9,10,11)])
    bloc(c-n*.002,.0052,.0085,.0050); bloc(c-up*.022+n*.001,.0034,.0150,.0022); L.append(p)
    pa=poche(t,'patte',lambda u,v:(np.array([.002+(u-.5)*.058,TAILLE_B[0]-TROP_B+.006+v*.032,.0]),np.array([0,0,1.])),.058,.032,3,2,ep=.0028,bord=.0020,raide=1.5,soufflet=.005,couleur='marine',piqure=.005,rebord=.0035,rond=.006,gondole=0); L.append(pa); L.append(pression(pa,.78))
    for sg in(1,-1):
        def cadre(xc,y0,y1,w,coins=0): 
            def place(u,v):
                x=xc+(u-.5)*w; y=y0+v*(y1-y0); q=min(u,1-u)*w; k=(1-v)*(y1-y0)
                if coins and q+k<coins: e=(coins-q-k)*.5; y+=e; x+=(1 if u<.5 else -1)*e
                return np.array([x,y,.0]),np.array([0,0,1.])
            return place
        L.append(poche(t,'poitrine',cadre(sg*.094,1.250,1.362,.112,.018),.112,.112,5,5,ep=.0050,bord=.0020,raide=2.6,soufflet=.010,couleur='bleu',part='gilet',piqure=.007)); po=L[-1]
        L.append(poche(t,'poitrine-rabat',cadre(sg*.094,1.330,1.374,.118,.012),.118,.044,6,2,ep=.0028,bord=.0018,raide=2.6,soufflet=.008,couleur='marine',part='gilet',piqure=.006,rebord=.0032,rond=.005,gondole=.0005,sur=[po]))
        L.append(pression(L[-1],.5,1,'gilet'))
        if sg==1: L.append(poche(t,'etiquette',lambda u,v:(np.array([.094+.036+(u-.5)*.013,1.300+v*.034,.0]),np.array([0,0,1.])),.013,.030,1,1,ep=.0012,bord=.0011,raide=1.,soufflet=.004,couleur='orange',part='gilet',piqure=.0015,rebord=.0020,rond=0,gondole=0,coutures=False,sur=[po]))
    L.append(col(t,corps,axe0,axe1)); return L

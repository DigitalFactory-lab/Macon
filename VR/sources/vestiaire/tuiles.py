"""Seize matières du vestiaire, en tuiles répétables de 512 px : relief (H) et teinte (A). Aucune griffe ni déchirure :
sur un équipement, la moindre marque passerait pour un défaut.   python3 -I tuiles.py [vue]"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from dossiers import *
import numpy as np, cv2, sys, os
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree
n=512; T=SORTIE; os.makedirs(T,exist_ok=True); rng=np.random.default_rng(11)
y,x=(np.mgrid[0:n,0:n]+.5)/n
flou=lambda a,s:gaussian_filter(a,s,mode='wrap')
norme=lambda a:(a-a.mean())/a.std()
unit=lambda a:(a-a.min())/(a.max()-a.min())
liss=lambda a,b,v:np.clip((v-a)/(b-a),0,1)**2*(3-2*np.clip((v-a)/(b-a),0,1))
def bruit(court,long_,pente=1.,ex=1.,ey=1.):
    """Longueurs d'onde en fraction de tuile ; ex, ey allongent le motif dans ce sens."""
    f=np.fft.fftfreq(n,1/n); fx,fy=np.meshgrid(f*ex,f*ey); k=np.hypot(fx,fy); a=np.zeros_like(k); m=(k>1/long_)&(k<1/court); a[m]=k[m]**-pente; return norme(np.fft.ifft2(np.fft.fft2(rng.normal(size=(n,n)))*a).real)
def cellules(k,irr=1.):
    """Distances aux deux germes les plus proches, en unités de l'espacement moyen."""
    c=int(np.sqrt(k)); g=(np.stack(np.meshgrid(np.arange(c),np.arange(c)),-1).reshape(-1,2)+.5+rng.uniform(-.5,.5,(c*c,2))*irr)/c; G=np.concatenate([g+[a,b] for a in(-1,0,1) for b in(-1,0,1)]); d,i=cKDTree(G).query(np.stack([x.ravel(),y.ravel()],-1),k=2); return d[:,0].reshape(n,n)*c,d[:,1].reshape(n,n)*c,(i[:,0]%len(g)).reshape(n,n)
def traits(k,lon,ep,ang=None,courbe=.3,lo=0,hi=1.):
    """Fibres courbes qui se replient aux bords de la tuile."""
    im=np.zeros((n,n),np.float32)
    for _ in range(k):
        a=rng.uniform(0,np.pi) if ang is None else rng.normal(*ang); p=rng.uniform(0,n,2); L=lon*rng.uniform(.5,1.4); t=np.linspace(-.5,.5,9); c=rng.normal(0,courbe); q=p+np.stack([np.cos(a)*t-np.sin(a)*c*t*t,np.sin(a)*t+np.cos(a)*c*t*t],-1)*L; v=rng.uniform(lo,hi)
        for dx in(-n,0,n):
            for dy in(-n,0,n):
                r=q+[dx,dy]
                if (r.max(0)<-4).any() or (r.min(0)>n+4).any(): continue
                b=np.zeros((n,n),np.float32) if k<400 else im; cv2.polylines(b,[np.rint(r*16).astype(np.int32).reshape(-1,1,2)],False,float(v),ep,cv2.LINE_AA,4)
                if b is not im: im=np.maximum(im,b)
    return im
R={}
def tole():
    h=bruit(.009,.026,.3)+.35*bruit(.03,.09,.6); return h,1+.010*bruit(.004,.02,.2)+.016*bruit(.08,.6,1.)
def panneau():
    u=(x*8)%1; s=np.exp(-((np.minimum(u,1-u))/.030)**2); r=.5+.5*np.cos(2*np.pi*u); h=-7.*s+.5*r+.16*bruit(.006,.02,.3); return h,(1-.085*s)*(1+.008*bruit(.004,.02,.2)+.010*bruit(.1,.7,1.))
def sol():
    P=np.array([(i/4+(j%2)/8,j/4) for i in range(4) for j in range(4)])+[1/16,1/8]; d=np.full((n,n),9.)
    for px,py in P: a=np.abs(x-px%1); b=np.abs(y-py%1); d=np.minimum(d,np.hypot(np.minimum(a,1-a),np.minimum(b,1-b)))
    r=.080; h=liss(r+.013,r-.012,d); g=bruit(.004,.012,.2); pied=np.exp(-((d-r-.016)/.012)**2); a=1-.17*pied+.035*h+.022*g+.022*bruit(.05,.4,1.); t=traits(60,46,1,(.4,.9),.2,.3,1.)*liss(.5,.9,h); return h+.018*g*(.4+h),a+.05*flou(t,.7)
def bois():
    # Trois lames de hêtre lamellé, chacune avec son fil. L'image couvre 1 m de long et 25 cm de large.
    k=np.floor(y*3).astype(int); v=(y*3)%1; h=np.zeros((n,n)); a=np.ones((n,n))
    for i in range(3):
        w=.55*bruit(.20,1.,1.2,2.2,1.)+.16*bruit(.05,.4,1.,4.,1.); f=[6.5,9.,5.2][i]; q=(v-.5+[.25,-.35,.1][i])*f*(1+[.5,-.3,.8][i]*(v-.5))+w*[1.3,.9,1.7][i]; p=q%1; cerne=p**3*(1-liss(.93,1.,p)); fil=bruit(.003,.02,.2,16.,1.); fil2=bruit(.01,.06,.4,14.,1.)
        t=[1.,.93,1.05][i]*(1-.20*cerne+.030*fil+.045*fil2); m=k==i; a[m]=t[m]; h[m]=(.5*fil+.25*fil2-.8*cerne)[m]
    mail=np.zeros((n,n),np.float32)   # petites maillures brunes du hêtre
    for _ in range(1500): px,py=rng.uniform(0,n,2); l=rng.uniform(1.,3.2); cv2.line(mail,(int(px*16),int(py*16)),(int((px+l)*16),int((py+rng.normal(0,.2))*16)),float(rng.uniform(.4,1)),1,cv2.LINE_AA,4)
    j=np.minimum(v,1-v)*n/3; joint=np.exp(-(j/.8)**2); return h-.5*mail-3*joint,a*(1-.13*mail)*(1-.32*joint)
def perfo():
    u,v=(x*4)%1-.5,(y*4)%1-.5; d=np.hypot(u,v); t=liss(.155,.185,d); bord=np.exp(-((d-.20)/.03)**2); return 6*t+.10*bruit(.006,.02,.3),(.10+.90*t)*(1+.05*bord)*(1+.008*bruit(.004,.02,.2))
def bardage():
    c=bruit(.004,.03,.3,1.,14.); c2=bruit(.03,.25,.8,1.,5.); return .5*bruit(.007,.020,.2)+.4*c,1+.030*c+.055*c2+.045*bruit(.06,.6,1.)
def fils(k): return .10*bruit(.0025,.010,.0)+.05*bruit(.03,.3,1.)
def serge():
    m=54; u,v=x*m,y*m; i,j=np.floor(u),np.floor(v); a,b=u-i-.5,v-j-.5; dessus=(i+j)%3!=0; long_=np.where((i+j)%3==1,.5-b,.5+b)   # chaîne visible sur deux duites
    cha=np.sqrt(np.clip(1-(2.05*a)**2,0,1))*(.55+.45*np.sin(np.pi*np.clip(long_*.5+.25,0,1))); tra=np.sqrt(np.clip(1-(2.05*b)**2,0,1))*(.75*np.cos(a*2.2)); h=np.where(dessus,cha,tra*.72); r=bruit(.018,.12,.5,1.,8.); tors=.5+.5*np.sin(2*np.pi*(v*1.0+u*2.)); h=flou(h,.7)+.05*tors*h+.03*r; return h,(.74+.26*unit(h))*(1+.030*r+.030*bruit(.02,.4,1.))*np.where(dessus,1.,1.06)
def maille():
    m=36; u,v=x*m,y*48; a=u-np.floor(u)-.5; v=v+1.1*np.abs(a); b=v-np.floor(v)-.5; col=np.sqrt(np.clip(1-(1.9*(np.abs(a)-.24)/.5)**2*1.0,0,1)); h=col*(.55+.45*np.cos(2*np.pi*b)); h=flou(h,.8); return h+.02*bruit(.003,.01,0),(.84+.16*unit(h))*(1+.014*bruit(.02,.4,1.))
def reflechissant():
    d1,d2,i=cellules(4600,.75); h=np.clip(1-(d1/.62)**2,0,1); s=rng.uniform(0,1,4700)[i]; return h*.8+.1*bruit(.02,.2,.5),.94+.10*h*(s-.35)+.012*bruit(.05,.5,1.)
def cuir():
    w=.010; xx=x+w*bruit(.06,.3,.8)*.35; d1,d2,i=cellules(2100,.95); g1,g2,_=cellules(9000,.9); pl=liss(.02,.34,d2-d1); pf=liss(.0,.40,g2-g1); h=.70*pl*(1-.35*d1**2)+.22*pf+.16*bruit(.05,.3,.8); h=flou(h,.8); return h,(.86+.14*unit(flou(pl,1)))*(1+.055*bruit(.12,.8,1.2)+.020*bruit(.01,.05,.4))
def caoutchouc(): h=bruit(.010,.032,.3); return h+.4*bruit(.02,.08,.6),1+.012*norme(h)+.018*bruit(.1,.7,1.)
def plastique(): h=bruit(.018,.055,.7); return h,1+.004*bruit(.01,.06,.4)+.006*bruit(.1,.7,1.)
def metal(): l=bruit(.003,.03,.2,18.,1.); return l,1+.045*l+.03*bruit(.05,.5,1.)
def sangle():
    u,v=x*14,y*22; a=u-np.floor(u)-.5; dec=(np.floor(u)%2)*.5; b=(v+dec)-np.floor(v+dec)-.5; h=np.sqrt(np.clip(1-(1.95*b)**2,0,1))*np.sqrt(np.clip(1-(1.9*a)**2,0,1)); h=flou(h,1.); return h+.03*bruit(.004,.02,.2,1.,3.),(.72+.28*unit(h))*(1+.02*bruit(.02,.3,.8))
def feutre():
    t=traits(5200,120,1,None,.5,.25,1.); h=flou(t,.6)+.9*flou(t,2.5); d1,_,_=cellules(1200,.0); h=norme(h)+.5*bruit(.02,.09,.8); return h,1+.022*norme(flou(t,.7))+.012*bruit(.05,.4,1.)
def plis():
    # Drapé souple d'un tissu porté : crêtes douces, plutôt verticales.
    a=bruit(.11,.42,1.5,1.,2.6); b=bruit(.14,.6,1.4,1.,1.6); xi=(x+.045*b)*n; yi=y*n; a=map_coordinates(a,[yi,xi],order=1,mode='grid-wrap'); h=1-np.sqrt(a*a+.10); h=flou(h,7)+.18*flou(b,8); return h,np.ones((n,n))
NOMS=['tole','panneau','sol','bois','perfo','bardage','serge','maille','reflechissant','cuir','caoutchouc','plastique','metal','sangle','feutre','plis']
def fabrique():
    H=[];A=[]
    for k in NOMS:
        h,a=globals()[k](); lo,hi=np.percentile(h,[.05,99.95]); h=np.clip((h-lo)/(hi-lo),0,1); H.append(h); A.append(a); g=np.gradient(np.pad(h,1,mode='wrap')); pente=np.hypot(g[0],g[1])[1:-1,1:-1]; print(k.ljust(14),'pente 95 %',np.percentile(pente,95).round(4),'teinte',a.mean().round(3),a.min().round(2),a.max().round(2))
    np.savez_compressed(T+'tuiles.npz',H=np.array(H,'f4'),A=np.array(A,'f4'))
if __name__=='__main__':
    fabrique()
    d=np.load(T+'tuiles.npz'); vue=[]; tein=dict(tole=(.17,.25,.31),panneau=(.66,.69,.66),sol=(.22,.24,.26),bois=(.49,.22,.082),perfo=(.036,.11,.11),bardage=(.03,.09,.15),serge=(.03,.067,.133),maille=(.79,.85,.02),reflechissant=(.66,.76,.77),cuir=(.55,.23,.04),caoutchouc=(.06,.09,.09),plastique=(1.,.29,.004),metal=(.45,.5,.55),sangle=(.03,.04,.05),feutre=(.95,.95,.9),plis=(.1,.2,.35))
    for k,h,a in zip(NOMS,d['H'],d['A']):
        f=2.2 if k not in('plis',) else 14; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*f; gx=(np.roll(h,-1,1)-np.roll(h,1,1))*f; N=np.stack([-gx,-gy,np.ones_like(h)],-1); N/=np.linalg.norm(N,axis=-1,keepdims=True); L=np.array([-.45,-.6,.66]); dif=np.clip(N@L,0,1)*1.1+.25; Hh=L+[0,0,1]; Hh/=np.linalg.norm(Hh); spec=np.clip(N@Hh,0,1)**40*.18
        c=np.clip(a[...,None]*np.array(tein[k])*dif[...,None]+spec[...,None]*(k not in('serge','maille','feutre','plis')),0,1)**(1/2.2); vue.append((c[:,:,::-1]*255).astype(np.uint8))
    im=np.vstack([np.hstack(vue[i:i+4]) for i in range(0,16,4)]); cv2.imwrite(SORTIE+'tuiles.jpg',im,[1,88])

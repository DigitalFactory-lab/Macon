"""Huit pousses de charme sur fond transparent, au soleil puis à l'ombre, pour casser le bord des haies."""
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from chemins import *
from commun import *
import time
def pousse(rng,cx):
    P=[];N=[];tige=[]
    base=np.array([cx,0.,.0]); pas=.021; n=rng.integers(9,14); d=unit([rng.normal(0,.22),rng.normal(0,.1),1.]); p=base.copy()
    for i in range(n):
        d=unit(d+[rng.normal(0,.08),rng.normal(0,.05),.02]); q=p+d*pas; tige.append((p,q)); p=q
        if i<1: continue
        cote=1 if i%2 else -1
        P.append(p+np.array([cote*.004,0,0])); N.append([-cote*rng.uniform(.0,.5),rng.uniform(.55,1.1),rng.uniform(.2,.9)])
    # petites pousses latérales
    for k in range(rng.integers(1,3)):
        i=rng.integers(2,n-3); q=tige[i][1]; e=unit([rng.choice([-1,1])*rng.uniform(.6,1.1),rng.uniform(-.2,.5),rng.uniform(.4,1.)])
        for j in range(rng.integers(3,6)):
            r=q+e*pas; tige.append((q,r)); q=r; c=1 if j%2 else -1; P.append(q); N.append([c*.4,rng.uniform(.5,1),rng.uniform(.3,.9)])
    return np.array(P),np.array(N),tige
def scene_rameaux(soleil,spp,cote):
    s=scene(4*cote,2*cote,spp,transparent=True,soleil=False); rng=np.random.default_rng(12)
    mat=matiere('Feuille',rugosite=.42,attribut='teinte',translucide=.24,reflet=.35); brun=matiere('Bois',(.05,.045,.02),.9); C=.30
    for r in range(2):
        for c in range(4):
            P,N,tige=pousse(rng,0.); dec=np.array([(c+.5)*C,0,(1-r)*C+.012])
            v,f,nerv=feuille(); k=len(P); cote_=np.where(np.arange(k)%2,1,-1); N=unit(N)
            d=unit(np.column_stack([cote_*rng.uniform(.5,1.1,k),rng.normal(0,.25,k),rng.uniform(.1,.9,k)])); d=unit(d-N*(d*N).sum(1,keepdims=True)); t=np.cross(d,N); L=rng.uniform(.042,.066,k)
            V=P[:,None]+(t[:,None]*v[None,:,:1]+d[:,None]*v[None,:,1:2]+N[:,None]*v[None,:,2:3])*L[:,None,None]
            F=f[None]+np.arange(k)[:,None,None]*len(v); col=np.array((.105,.20,.033))*np.exp(rng.normal(0,.22,(k,1)))*np.exp(rng.normal(0,.08,(k,3))); T=col[:,None]*nerv[None,:,None]
            maillage('Feuilles',V.reshape(-1,3)+dec,F.reshape(-1,4),mat,teinte=T.reshape(-1,3),lisse=True)
            Vb=[];Fb=[]
            for a,b in tige:
                x=np.array([.0014,0,0]);y=np.array([0,.0014,0]);q=len(Vb)
                for e in(a,b): Vb+=[e+x,e+y,e-x,e-y]
                Fb+=[(q+i,q+(i+1)%4,q+4+(i+1)%4,q+4+i) for i in range(4)]
            maillage('Tige',np.array(Vb)+dec,Fb,brun)
    if soleil: lumiere([-SUN[1],SUN[0],SUN[2]])
    ortho((2*C,3,C),(2*C,0,C),4*C); return s
if __name__=='__main__':
    for nom,sol in(('soleil',True),('ombre',False)):
        t=time.time(); scene_rameaux(sol,128,256); rendre(SORTIE+f'rameaux-{nom}.png'); print('rameaux',nom,round(time.time()-t),'s',flush=True)

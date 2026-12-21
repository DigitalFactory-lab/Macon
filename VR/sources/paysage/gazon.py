"""Pelouse tondue : une dalle répétable de 1,50 m vue de dessus, et des touffes de bordure vues de côté."""
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from chemins import *
from commun import *
import time
L=1.5
def brins(rng,P,long_,larg,couche,couleur,bout,var=.22,segs=4):
    """Brins courbes : P base (n,3), couche = inclinaison finale moyenne."""
    n=len(P); a=rng.uniform(0,2*np.pi,n); dirh=np.column_stack([np.cos(a),np.sin(a),np.zeros(n)]); cote=np.column_stack([-np.sin(a),np.cos(a),np.zeros(n)])
    l=long_*rng.uniform(.55,1.3,n); w=larg*rng.uniform(.7,1.3,n); inc0=np.abs(rng.normal(.25,.2,n)); inc1=inc0+np.abs(rng.normal(couche,.35,n))
    V=np.zeros((n,2*(segs+1),3)); p=P.astype(float).copy(); T=np.zeros((n,2*(segs+1),3))
    c0=np.array(couleur)*np.exp(rng.normal(0,var,(n,1)))*np.exp(rng.normal(0,.08,(n,3))); c1=np.where(rng.uniform(size=(n,1))<.35,np.array(bout),c0*1.12)
    for i in range(segs+1):
        t=i/segs; e=w*(1-t**2.2)*.5+.0001; V[:,2*i]=p-cote*e[:,None]; V[:,2*i+1]=p+cote*e[:,None]; T[:,2*i]=T[:,2*i+1]=c0*(1-t**3)+c1*t**3
        ang=inc0+(inc1-inc0)*t; p=p+(dirh*np.sin(ang)[:,None]+np.array([0,0,1])*np.cos(ang)[:,None])*(l/segs)[:,None]
    f=np.array([(2*i,2*i+1,2*i+3,2*i+2) for i in range(segs)]); F=f[None]+np.arange(n)[:,None,None]*2*(segs+1)
    return V.reshape(-1,3),F.reshape(-1,4),T.reshape(-1,3)
def periodique(rng,n,**k):
    P=np.column_stack([rng.uniform(0,L,n),rng.uniform(0,L,n),np.zeros(n)]); return P
def dalle(spp,px):
    s=scene(px,px,spp); rng=np.random.default_rng(8)
    mat=matiere('Herbe',rugosite=.5,attribut='teinte',translucide=.3,reflet=.22)
    def pose(P,*a,**k):
        V,F,T=brins(rng,P,*a,**k); nb=2*5
        base=np.repeat(P,nb,axis=0)
        for dx in(-1,0,1):
            for dy in(-1,0,1):
                q=P+[dx*L,dy*L,0]; m=((q[:,:2]>-.12)&(q[:,:2]<L+.12)).all(1)
                if not m.any(): continue
                mv=np.repeat(m,nb); idx=np.cumsum(mv)-1; mf=np.repeat(m,4); maillage('Brins',(V+[dx*L,dy*L,0])[mv],idx[F[mf]],mat,teinte=T[mv])
    # densité variable et périodique
    def dens(P): 
        u=2*np.pi*P/L; return .5+.25*np.sin(u[:,0]*2+1.3*np.sin(u[:,1]))+.25*np.sin(u[:,1]*3+u[:,0])
    P=periodique(rng,52000); P=P[rng.uniform(size=len(P))<.55+.45*dens(P)]; pose(P,.052,.0036,.75,(.078,.155,.030),(.19,.185,.075))
    P=periodique(rng,16000); pose(P,.036,.0032,1.1,(.125,.19,.045),(.23,.205,.10),.25)
    P=periodique(rng,5000); pose(P,.040,.0030,1.35,(.20,.165,.075),(.24,.20,.11),.2)      # paille
    P=periodique(rng,1500); pose(P,.062,.0062,.9,(.060,.150,.035),(.075,.17,.04),.15)      # herbe plus large
    sol=matiere('Terre',(.040,.030,.018),1.); maillage('Terre',[(-1,-1,0),(L+1,-1,0),(L+1,L+1,0),(-1,L+1,0)],[(0,1,2,3)],sol)
    ortho((L/2,L/2,4),(L/2,L/2,0),L,haut=(0,1,0)); return s
def touffes(spp,cote):
    s=scene(4*cote,cote//2,spp,transparent=True,soleil=False); rng=np.random.default_rng(21); C=.40; H=.20
    mat=matiere('Herbe',rugosite=.5,attribut='teinte',translucide=.35,reflet=.2)
    for k in range(4):
        n=[150,210,120,260][k]; P=np.column_stack([np.clip(rng.normal(.5,.17,n),.12,.88)*C+k*C,rng.normal(0,.03,n),np.full(n,-.004)])
        V,F,T=brins(rng,P,[.10,.085,.125,.07][k],.0042,[.6,.75,.55,.9][k],(.085,.165,.032),(.20,.19,.08),.24,5); V[:,0]=np.clip(V[:,0],k*C+.004,(k+1)*C-.004); maillage('Touffe',V,F,mat,teinte=T)
    lumiere([-.35,.62,.70]); ortho((2*C,3,H/2),(2*C,0,H/2),4*C); return s
if __name__=='__main__':
    quoi=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['dalle','touffes','1024','64']
    px=int(quoi[-2]); spp=int(quoi[-1])
    if 'dalle' in quoi: t=time.time(); dalle(spp,px); rendre(SORTIE+'gazon.png'); print('dalle',round(time.time()-t),'s',flush=True)
    if 'touffes' in quoi: t=time.time(); touffes(128,512); rendre(SORTIE+'touffes.png'); print('touffes',round(time.time()-t),'s',flush=True)

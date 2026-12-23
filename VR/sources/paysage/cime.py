"""Cime de haie : bande de 2,80 m x 0,35 m sur fond transparent, répétable en largeur.
Une version éclairée de face, une version à contre-jour (feuilles translucides)."""
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from chemins import *
from commun import *
import time
L,H=2.8,.35
def cime(dos,spp,w,h):
    s=scene(w,h,spp,transparent=True,soleil=False); rng=np.random.default_rng(31)
    mat=matiere('Feuille',rugosite=.65 if dos else .42,attribut='teinte',translucide=.42 if dos else .26,reflet=.05 if dos else .35); brun=matiere('Bois',(.05,.045,.02),.9)
    # Masse dense, bord irrégulier.
    n=3900; x=rng.uniform(0,L,n); bord=.135+.022*np.sin(2*np.pi*(x/L*3+.2))+.016*np.sin(2*np.pi*(x/L*8+.6))+.010*np.sin(2*np.pi*(x/L*19))
    # Le bas est irrégulier lui aussi : une coupe droite se verrait comme une rainure tout le long de la haie.
    bas=.064+.017*np.sin(2*np.pi*(x/L*2+.1))+.013*np.sin(2*np.pi*(x/L*7+.45))+.008*np.sin(2*np.pi*(x/L*17+.3))
    z=bas+(bord*1.06-.01-bas)*rng.uniform(0,1,n)**.8; y=rng.normal(0,.05,n)
    P=[np.column_stack([x,y,z])]; N=[np.column_stack([rng.normal(0,.6,n),rng.normal(.55,.5,n),rng.normal(.65,.4,n)])]
    # Pousses de l'année qui dépassent.
    tiges=[]
    for i in range(58):
        cx=rng.uniform(0,L); p=np.array([cx,rng.normal(0,.05),.09]); d=unit([rng.normal(0,.35),rng.normal(0,.25),1.]); haut=rng.uniform(.05,.19)*(1 if rng.uniform()<.75 else 1.35)
        k=max(3,int(haut/.017)); pp=[];nn=[]
        for j in range(k):
            d=unit(d+[rng.normal(0,.09),rng.normal(0,.06),.03]); q=p+d*.018; tiges.append((p,q)); p=q; c=1 if j%2 else -1
            pp.append(p+[c*.004,0,0]); nn.append([-c*rng.uniform(.1,.7),rng.uniform(.2,1.),rng.uniform(.2,.9)])
        P.append(np.array(pp)); N.append(np.array(nn))
    P=np.concatenate(P); N=np.concatenate(N)
    V,F,T=feuillage(rng,P,N,.052,(.098,.19,.032),.26)
    for k in(-1,0,1): maillage('Feuilles',V+[k*L,0,0],F,mat,teinte=T,lisse=True)
    Vb=[];Fb=[]
    for a,b in tiges:
        X=np.array([.0013,0,0]);Y=np.array([0,.0013,0]);q=len(Vb)
        for e in(a,b): Vb+=[e+X,e+Y,e-X,e-Y]
        Fb+=[(q+i,q+(i+1)%4,q+4+(i+1)%4,q+4+i) for i in range(4)]
    for k in(-1,0,1): maillage('Tige',np.array(Vb)+[k*L,0,0],Fb,brun)
    # Le dessous de la haie : masse sombre invisible à la caméra, qui retient la lumière du ciel.
    o=maillage('Masse',[(-L,-.3,-.02),(2*L,-.3,-.02),(2*L,.3,-.02),(-L,.3,-.02)],[(0,1,2,3)],matiere('Masse',(.03,.05,.015),1.)); o.visible_camera=False
    lumiere([-SUN[1],-SUN[0] if dos else SUN[0],SUN[2]])
    ortho((L/2,3,H/2),(L/2,0,H/2),L); return s
if __name__=='__main__':
    for nom,dos in(('soleil',False),('contrejour',True)):
        t=time.time(); cime(dos,96,2048,256); rendre(SORTIE+f'cime-{nom}.png'); print('cime',nom,round(time.time()-t),'s',flush=True)

"""Haie de charme taillée, rendue de face : une bande au soleil, une bande à l'ombre.
La bande fait 2,80 m x 1,40 m et se répète en largeur."""
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from chemins import *
from commun import *
import time
L,H=2.8,1.4
def nuage(rng,n,prof,lo,hi):
    x=rng.uniform(0,L,n); z=rng.uniform(-.1,H+.1,n)
    # Relief doux, périodique : la taille n'est jamais parfaitement plane.
    r=.022*np.sin(2*np.pi*(x/L*2+.3))*np.sin(4.2*z+1)+.018*np.sin(2*np.pi*(x/L*5+.1)+3*z)
    y=r-prof*rng.beta(1.1,2.2,n)*1.0
    return np.column_stack([x,y,z])
def construire(rng):
    # y vers le spectateur. Les feuilles de surface regardent dehors et vers le haut.
    lots=[]
    P=nuage(rng,15000,.16,0,1); N=np.column_stack([rng.normal(0,.55,len(P)),np.abs(rng.normal(.8,.4,len(P))),rng.normal(.55,.45,len(P))])
    profond=np.clip(-P[:,1]/.16,0,1)[:,None]
    lots.append((P,N,.060,(.070,.150,.026)))
    P=nuage(rng,5200,.10,0,1); P[:,1]+=.015; N=np.column_stack([rng.normal(0,.5,len(P)),np.abs(rng.normal(.7,.4,len(P))),rng.normal(.8,.4,len(P))])
    lots.append((P,N,.050,(.115,.215,.034)))   # jeunes pousses, plus claires
    P=nuage(rng,110,.05,0,1); P[:,1]+=.03; N=np.column_stack([rng.normal(0,.6,len(P)),np.abs(rng.normal(.7,.4,len(P))),rng.normal(.4,.5,len(P))])
    lots.append((P,N,.050,(.17,.17,.045)))      # quelques feuilles jaunies
    return lots
def scene_haie(soleil,spp,w,h):
    s=scene(w,h,spp,soleil=False)
    rng=np.random.default_rng(4)
    mat=matiere('Feuille',rugosite=.42,attribut='teinte',translucide=.22,reflet=.35)
    brun=matiere('Bois',(.035,.026,.018),.9)
    for P,N,t,c in construire(rng):
        V,F,T=feuillage(rng,P,N,t,c)
        for k in(-1,0,1): maillage('Feuilles',V+[k*L,0,0],F,mat,teinte=T,lisse=True)
    # Rameaux et fond sombre.
    Vb=[];Fb=[]
    for i in range(420):
        a=np.array([rng.uniform(-L*.1,L*1.1),-rng.uniform(.10,.30),rng.uniform(-.1,H)]); d=unit([rng.normal(0,.5),rng.uniform(.0,.5),1.])*rng.uniform(.2,.5); r=rng.uniform(.002,.006)
        x=unit(np.cross(d,[0,1,.1]))*r; y=unit(np.cross(d,x))*r; b=len(Vb)
        for e in(a,a+d): Vb+= [e+x,e+y,e-x,e-y]
        Fb+=[(b+k,b+(k+1)%4,b+4+(k+1)%4,b+4+k) for k in range(4)]
    maillage('Rameaux',Vb,Fb,brun)
    maillage('Fond',[(-L,-.42,-1),(2*L,-.42,-1),(2*L,-.42,H+1),(-L,-.42,H+1)],[(0,1,2,3)],matiere('Fond',(.012,.02,.008),1.))
    if soleil:
        # Face est de la haie ouest : normale +x du plan, soleil vers +x, +y, haut.
        # Repère de la bande : y = normale, x = -y du plan (vu de face, la droite est au nord... inversé), z = haut.
        lumiere([-SUN[1],SUN[0],SUN[2]])
    ortho((L/2,3,H/2),(L/2,0,H/2),L)
    return s
if __name__=='__main__':
    a=sys.argv[sys.argv.index('--')+1:]; ech=float(a[0]) if a else 1.; spp=int(a[1]) if len(a)>1 else 96
    for nom,sol in(('soleil',True),('ombre',False)):
        t=time.time(); scene_haie(sol,spp,int(2048*ech),int(1024*ech)); rendre(SORTIE+f'haie-{nom}.png'); print(nom,round(time.time()-t),'s',flush=True)

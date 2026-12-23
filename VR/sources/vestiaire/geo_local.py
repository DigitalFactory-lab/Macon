"""Vestiaire : boîtes du local, mannequin et repères. Tout est rendu dans le repère du plan (x, y nord, z haut), en mètres."""
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from dossiers import *
import numpy as np, json
D=SORTIE; ORI=np.array([-1.60,-.045,1.55]); MANNEQUIN=np.array([.61,.092,.443]); LARG,HAUT=2048,1024
LOT=json.load(open(D+'lot.json'))
CORPS=[m for m in LOT if m.startswith('corps_')]      # tenue, puis les parties qui s'effacent sous un équipement
def lie(nom):
    """Point partagé de chaque coin, ou None."""
    f=D+nom.replace('/','_')+'.idx'; return np.fromfile(f,'<u4') if __import__('os').path.exists(f) else None
def par_point(nom,a):
    """Valeur par coin ramenée aux points partagés : moyenne des coins."""
    i=lie(nom)
    if i is None: return a
    n=LOT[nom]['points']; k=np.maximum(np.bincount(i,minlength=n),1); return np.stack([np.bincount(i,a[:,c],minlength=n)/k for c in range(a.shape[1])],-1)
def lire(nom): a=np.fromfile(D+nom.replace('/','_')+'.f32','<f4').reshape(3,-1,3).astype(float); return a[0],a[1],a[2]
def plan(p): return np.asarray(p)[...,[0,2,1]]*[1,-1,1]
def monde(p): return plan(np.asarray(p)+ORI)          # repère local du vestiaire → plan
def boites():
    """Faces des boîtes, dans l'ordre de construction : (boîte, face, 6 sommets, 3), repère local three."""
    p,n,c=lire('local'); k=len(p)//36; return p.reshape(k,6,6,3),n.reshape(k,6,6,3)[:,:,0],c.reshape(k,36,3)[:,0]
def faces():
    P,N,C=boites(); k=len(P); F=[]
    for b in range(k):
        for f in range(6):
            q=P[b,f]; n=np.rint(N[b,f]); ax=int(np.abs(n).argmax()); lo,hi=q.min(0),q.max(0); a,h=[i for i in range(3) if i!=ax]
            if ax==0: a,h=2,1      # abscisse horizontale, ordonnée verticale
            if ax==1: a,h=0,2
            F.append(dict(b=b,f=f,n=n,ax=ax,lo=lo,hi=hi,a=a,h=h,w=hi[a]-lo[a],t=hi[h]-lo[h],c=(lo+hi)/2,teinte=C[b],panneau=LOT['local']['panels'][b]))
    return F
def dedans(p): return (abs(p[0])<1.985)&(-.02<p[1]<2.56)&(.045<p[2]<3.255)
SURF=[('sol',1,0.0,1),('plafond',1,2.545,-1),('fond',2,.0575,1),('avant',2,3.2425,-1),('gauche',0,-1.97,1),('droite',0,1.971,-1)]
def prepare():
    F=faces(); X=np.concatenate([boites()[0].reshape(-1,3,3)]); import bpy; from mathutils.bvhtree import BVHTree
    arbre=BVHTree.FromPolygons(X.reshape(-1,3).tolist(),np.arange(len(X)*3).reshape(-1,3).tolist(),all_triangles=True); cartes=[]; ex=np.eye(3)
    def cachee(f):
        k=0; portee=.005 if f['panneau']==1 else .012   # bois : les côtés des lattes du banc se voient entre deux lattes
        for s,t in((.5,.5),(.12,.2),(.88,.8),(.2,.85),(.8,.15)):
            p=f['c'].copy(); p[f['a']]=f['lo'][f['a']]+f['w']*s; p[f['h']]=f['lo'][f['h']]+f['t']*t; p+=f['n']*.0006; k+=arbre.ray_cast(p.tolist(),f['n'].tolist(),portee)[3] is not None
        return k>=5
    for f in F: f['carte']=-1; f['cachee']=cachee(f)
    # Six grandes surfaces, chacune d'un seul tenant même si elle est faite de plusieurs lames.
    for nom,ax,v,s in SURF:
        g=[f for f in F if f['ax']==ax and f['n'][ax]*s>0 and abs(f['c'][ax]-v)<.0012 and f['w']*f['t']>.3]; lo=np.min([f['lo'] for f in g],0); hi=np.max([f['hi'] for f in g],0); a,h=g[0]['a'],g[0]['h']
        cartes.append(dict(nom=nom,genre='rect',a=a,h=h,ax=ax,n=g[0]['n'],o=lo,w=hi[a]-lo[a],h_=hi[h]-lo[h],rate={'sol':200,'plafond':64}.get(nom,84),marge=.0025,trous=[(f['lo'],f['hi']) for f in g]))
        for f in g: f['carte']=len(cartes)-1
    for f in F:
        if f['carte']>=0 or f['cachee']: continue
        inte=dedans(f['c']+f['n']*.01); L,l=max(f['w'],f['t']),min(f['w'],f['t'])
        if L<.15 or l<.009: continue
        cartes.append(dict(nom='',genre='rect',a=f['a'],h=f['h'],ax=f['ax'],n=f['n'],o=f['lo'].copy(),w=f['w'],h_=f['t'],rate=(150 if l>.2 else 110) if inte else 14,marge=.0012)); f['carte']=len(cartes)-1
    # Ce qui reste porte sa lumière aux sommets, comme le mannequin.
    P,N,C=boites(); petits=[(f['b'],f['f']) for f in F if f['carte']<0 and not f['cachee']]
    T=[P[b,f].reshape(2,3,3) for b,f in petits]; M=[np.repeat(N[b,f][None],6,0).reshape(2,3,3) for b,f in petits]; X=np.concatenate(T); Nn=np.concatenate(M); nb=len(X); alb=np.concatenate([np.repeat(C[b][None],2,0) for b,f in petits])
    for m in CORPS: p,n,c=lire(m); X=np.concatenate([X,(p+MANNEQUIN).reshape(-1,3,3)]); Nn=np.concatenate([Nn,n.reshape(-1,3,3)]); alb=np.concatenate([alb,c.reshape(-1,3,3).mean(1)])
    X=monde(X); Nn=plan(Nn); Nn/=np.maximum(np.linalg.norm(Nn,axis=-1,keepdims=True),1e-9); g=np.cross(X[:,1]-X[:,0],X[:,2]-X[:,0]); aire=np.linalg.norm(g,axis=1)/2; g/=np.maximum(2*aire,1e-12)[:,None]
    g*=np.sign(np.einsum('ij,ij->i',g,Nn.mean(1))+1e-9)[:,None]
    # Au bord d'une manche ou d'une poche, la normale lissée bascule vers la tranche : on y mesure la lumière de face.
    Nn=np.where((np.einsum('ikd,id->ik',Nn,g)<.6)[...,None],g[:,None],Nn)
    return dict(F=F,cartes=cartes,petits=petits,X=X,N=Nn,n=g,aire=aire,alb=alb,nb=nb)
def range_(cartes,ech=1.):
    M=2
    for c in cartes:
        r=c['rate']*ech; w,h=max(2,int(np.ceil(c['w']*r))+1),max(2,int(np.ceil(c['h_']*r))+1); c['ru'],c['rv']=(w-1)/c['w'],(h-1)/c['h_']; c['tourne']=h>w; c['pw'],c['ph']=(h,w) if h>w else (w,h)
    ciel=np.zeros(LARG,int); fin=0
    for i in sorted(range(len(cartes)),key=lambda i:(-cartes[i]['ph'],-cartes[i]['pw'])):
        c=cartes[i]; w,h=c['pw']+2*M,c['ph']+2*M; p=np.lib.stride_tricks.sliding_window_view(ciel,w).max(1); x=int(np.argmin(p)); y=int(p[x])
        if y+h>HAUT: return None
        ciel[x:x+w]=y+h; c['px'],c['py']=x+M,y+M; fin=max(fin,y+h)
    return fin
def tex(c,a,b):
    """Mètres dans la carte → coordonnées de texture (origine en bas, comme Blender)."""
    u,v=a*c['ru'],b*c['rv']
    if c['tourne']: u,v=v,u
    return np.stack([(c['px']+.5+u)/LARG,(c['py']+.5+v)/HAUT],-1)
# Sondes : lumière reçue dans six directions, pour les équipements que l'on déplace.
AXES=[np.array(a) for a in([-1.80,-1.35,-.80,-.25,.20,.61,1.05,1.46,1.85],[.10,.33,.72,1.02,1.38,1.70,2.00,2.32],[.13,.342,.60,.95,1.45,2.05,2.60,3.10])]
if __name__=='__main__':
    g=prepare(); print('faces',len(g['F']),'cachées',sum(f['cachee'] for f in g['F']),'cartes',len(g['cartes']),'petites',len(g['petits']),'triangles par sommet',len(g['X']))
    e=1.
    while range_(g['cartes'],e) is None: e*=.97
    print('échelle',round(e,3),'hauteur',range_(g['cartes'],e)); a={}
    for c in g['cartes']: a[c['nom'] or str(c['rate'])]=a.get(c['nom'] or str(c['rate']),0)+c['pw']*c['ph']
    print(a)

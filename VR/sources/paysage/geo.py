"""Prépare le chantier pour le calcul de lumière : cartes des grandes faces, lumière par sommet pour le reste.
Repère du plan : x, y, z en mètres."""
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from chemins import *
import numpy as np, json
from PIL import Image
from modele import *
import retrait
LARG,HAUT=4096,2048
D=ICI
def normales(X):
    n=np.cross(X[:,1]-X[:,0],X[:,2]-X[:,0]); a=np.linalg.norm(n,axis=1); return n/np.maximum(a,1e-12)[:,None],a/2
def lisse(X,n,aire,cos=.77):
    """Normales de coin adoucies sur les objets ronds : moyenne des faces voisines à moins de 40 degrés."""
    P=np.round(X.reshape(-1,3)*2000).astype(np.int64); cle=(P[:,0]+70000)*400000**2+(P[:,1]+70000)*400000+P[:,2]+70000
    o=np.argsort(cle,kind='stable'); k=cle[o]; b=np.flatnonzero(np.r_[True,k[1:]!=k[:-1],True]); f=o//3; R=np.repeat(n,3,axis=0).copy()
    taille=np.diff(b); S=np.zeros((len(o),3)); 
    for t in np.unique(taille):
        if t==1: S[b[:-1][taille==t]]=n[f[b[:-1][taille==t]]]; continue
        d=b[:-1][taille==t]; idx=d[:,None]+np.arange(t); F=f[idx]                    # groupes de t coins
        for s in range(0,len(d),20000):
            G=F[s:s+20000]; N=n[G]; A=np.minimum(aire[G],.01)[...,None]; w=(np.einsum('gik,gjk->gij',N,N)>cos); S[idx[s:s+20000]]=np.einsum('gij,gjk->gik',w.astype('f'),N*A)
    R[o]=S; l=np.linalg.norm(R,axis=1,keepdims=True); R=np.where(l>1e-12,R/np.maximum(l,1e-12),np.repeat(n,3,axis=0)); return R.reshape(-1,3,3)
def prepare(asset='visite'):
    X,C,nom,trees,brut=charge(asset); n,aire=normales(X); hors=retrait.masque(asset); T=len(X)
    ctr=X.mean(1); lo=X.min(1); hi=X.max(1); libre=~hors&(aire>1e-9); cartes=[]; uv=np.zeros((T,3,2)); num=np.full(T,-1)
    def carte(sel,u,v,o,w,h,rate,genre,nn,**k):
        ids=np.flatnonzero(sel&libre)
        if not len(ids): return
        cartes.append(dict(ids=ids,u=np.array(u,float),v=np.array(v,float),o=np.array(o,float),w=w,h=h,rate=rate,genre=genre,n=np.array(nn,float),**k)); num[ids]=len(cartes)-1; libre[ids]=False
        d=X[ids]-np.array(o,float); uv[ids]=np.stack([d@np.array(u,float),d@np.array(v,float)],-1)
    ex,ey,ez=np.eye(3)
    dans=lambda a,b,c,d,j=.004:(lo[:,0]>=a-j)&(hi[:,0]<=b+j)&(lo[:,1]>=c-j)&(hi[:,1]<=d+j)
    # Dalle, terre (avec l'accès de livraison et les empreintes), rue et trottoirs.
    carte((nom=='dalle')&(n[:,2]>.9)&(np.abs(X[:,:,2]).max(1)<.012)&dans(0,11,0,9),ex,ey,(0,0,0),11,9,RATES['dalle'],'plan',ez,z=.0)
    carte((np.abs(n[:,2])>.70)&(hi[:,2]<-.035)&dans(-5,16.5,-6,14.05)&((nom=='sol')|((n[:,2]>.7)&(ctr[:,1]>-5.5))|((nom=='mat')&(ctr[:,1]>9))),ex,ey,(-5,-6,0),21.5,20.05,RATES['terre'],'terrain',ez)
    carte((n[:,2]>.7)&(hi[:,2]<-.04)&(lo[:,2]>-.27)&dans(-32,32,-15.0,-5.45)&(nom!='sol'),ex,ey,(-32,-15.0,0),64,9.6,RATES['rue'],'rue',ez)
    # Parements des murs : blocs et joints d'une même face partagent leur carte.
    mur=np.isin(nom,['bloc','joint'])
    for ax,faces in((1,[(.16,-1),(.35,1),(8.65,-1),(8.84,1),(4.6,-1),(4.7,1),(6.1,-1),(6.25,1)]),(0,[(.16,-1),(.35,1),(3.55,-1),(3.7,1),(6.45,-1),(6.6,1),(10.65,-1),(10.84,1)])):
        for prof,s in faces:
            a,b=(0,11) if ax==1 else (0,9)
            if prof in(4.6,4.7): a,b=3.55,6.6
            if prof in(6.1,6.25): b=3.7
            if prof in(6.45,6.6): b=4.7
            k=1-ax; e=ex if ax==1 else ey; nn=(ey if ax==1 else ex)*s; o=np.zeros(3); o[ax]=prof; o[k]=a
            carte(mur&(n[:,ax]*s>.87)&(np.abs(X[:,:,ax]-prof).max(1)<.0095)&(lo[:,k]>=a-.004)&(hi[:,k]<=b+.004)&(lo[:,2]>=-.01)&(hi[:,2]<2.25),e,ez,o,b-a,2.22,RATES['mur'],'mur',nn)
    # Rectangles isolés de plus de 45 cm : planches, bastaings, poteaux, panneaux, chants de dalle.
    import bpy; from mathutils.bvhtree import BVHTree
    arbre=BVHTree.FromPolygons(X[~hors].reshape(-1,3).tolist(),np.arange((~hors).sum()*3).reshape(-1,3).tolist(),all_triangles=True)
    def cache_(a,b,c,nn):
        """Vrai si la face est collée à une autre ou enterrée : personne ne la voit."""
        if nn[2]<-.7 and a[2]<0: return True
        k=0
        for s_,t_ in((.5,.5),(.15,.2),(.85,.8),(.2,.85),(.8,.15)): k+=arbre.ray_cast((a+(c-a)*s_+(b-a)*t_+nn*.0008).tolist(),nn.tolist(),.03)[3] is not None
        return k>=4
    t=np.flatnonzero(libre[:-1]&libre[1:]&(nom[:-1]==nom[1:])&(np.einsum('ij,ij->i',n[:-1],n[1:])>.9995)); pris=np.zeros(T,bool); nb=0
    for i in t:
        if pris[i] or pris[i+1]: continue
        P=np.vstack([X[i],X[i+1]]); q,inv=np.unique(np.round(P,4),axis=0,return_inverse=True)
        if len(q)!=4: continue
        a=q[0]; d=np.linalg.norm(q-a,axis=1); o=np.argsort(d); b,c,e=q[o[1]],q[o[2]],q[o[3]]
        if np.abs((b-a)@(c-a))>.002*d[o[1]]*d[o[2]]+1e-9 or np.linalg.norm(b+c-a-e)>.002: continue
        w,h=d[o[2]],d[o[1]]
        if w<.45 or h<.028: continue
        if cache_(a,b,c,n[i]): pris[i]=pris[i+1]=True; continue
        pris[i]=pris[i+1]=True; m=(a+e)/2; loin=max(abs(m[0]-5.5)-11,abs(m[1]-4)-10,0); rate=RATES['objet'] if loin<.8 else 18 if loin<14 else 8
        if w*h>.02 and m[2]>2.6: rate=min(rate,14)
        sel=np.zeros(T,bool); sel[[i,i+1]]=True; carte(sel,(c-a)/w,(b-a)/h,a,w,h,rate,'rect',n[i]); nb+=1
    # Le reste : lumière par sommet.
    s=np.flatnonzero(libre); N=lisse(X[s],n[s],aire[s])
    moyenne={m:(np.asarray(Image.open(R+'mats/'+m+'.webp').convert('RGB').resize((64,64),Image.BOX),float)/255)**2.2 for m in('bloc','joint','dalle','peinture','bois','metal','sol')}
    alb=np.stack([C>>16&255,C>>8&255,C&255],-1)/255.
    for m,v in moyenne.items(): alb[nom==m]*=v.mean((0,1))
    return dict(X=X,C=C,nom=nom,trees=trees,n=n,aire=aire,hors=hors,cartes=cartes,uv=uv,num=num,sommets=s,N=N,alb=alb,rects=nb)
def mesures(X,n,N):
    """Points de mesure de la lumière sur chaque triangle : indice, coordonnées barycentriques, position, normale."""
    ext=np.ptp(X,axis=1).max(1); t=1/3; B1=np.array([[t,t,t]]); B3=np.array([[.64,.18,.18],[.18,.64,.18],[.18,.18,.64]])
    B9=[]
    for i in range(3):
        for j in range(3-i):
            k=2-i-j; B9.append(((i+t)/3,(j+t)/3,(k+t)/3))
            if k>0: B9.append(((i+2*t)/3,(j+2*t)/3,(k-1+2*t)/3))
    B9=np.array(B9); I=[];B=[]
    for sel,b in((ext<.055,B1),((ext>=.055)&(ext<.17),B3),(ext>=.17,B9)): i=np.flatnonzero(sel); I.append(np.repeat(i,len(b))); B.append(np.tile(b,(len(i),1)))
    I=np.concatenate(I); B=np.concatenate(B); P=np.einsum('nk,nkd->nd',B,X[I])+n[I]*np.minimum(.0022,.03*ext[I]+.0005)[:,None]; M=np.einsum('nk,nkd->nd',B,N[I]); M/=np.maximum(np.linalg.norm(M,axis=1,keepdims=True),1e-9); return I,B,P,M
RATES=dict(dalle=108,terre=58,rue=27,mur=90,objet=52)
def range_(cartes):
    """Rangement des cartes en lignes de toits (skyline), marge de 3 pixels."""
    M=3; ciel=np.zeros(LARG,int); ordre=sorted(range(len(cartes)),key=lambda i:-min(cartes[i]['ph'],9999)); fin=0
    for i in ordre:
        c=cartes[i]; w,h=c['pw']+2*M,c['ph']+2*M
        p=np.lib.stride_tricks.sliding_window_view(ciel,w).max(1); x=int(np.argmin(p)); y=int(p[x])
        if y+h>HAUT: return None
        ciel[x:x+w]=y+h; c['px'],c['py']=x+M,y+M; fin=max(fin,y+h)
    return fin
def tailles(cartes,ech=1.):
    for c in cartes:
        r=c['rate']*ech; c['r']=r; w,h=c['w']*r,c['h']*r
        if c['genre']=='rect' and h>w: pass
        c['pw'],c['ph']=max(2,int(np.ceil(w))+1),max(2,int(np.ceil(h))+1)
        c['tourne']=False
        if c['genre']=='rect' and c['pw']<c['ph']: c['tourne']=True
        if c['genre']=='rect' and c['ph']>c['pw']: c['pw'],c['ph']=c['ph'],c['pw']
if __name__=='__main__':
    import time; t=time.time(); g=prepare(sys.argv[1] if len(sys.argv)>1 else 'visite'); print('préparé',round(time.time()-t),'s ; cartes',len(g['cartes']),'dont rectangles',g['rects'],'; triangles par sommet',len(g['sommets']))
    from collections import Counter
    print(Counter(c['genre'] for c in g['cartes'])); print('par sommet',Counter(g['nom'][g['sommets']])); print('dans les cartes',Counter(g['nom'][g['num']>=0]))
    tailles(g['cartes']); a={k:sum(c['pw']*c['ph'] for c in g['cartes'] if c['genre']==k) for k in('plan','terrain','rue','mur','rect')}; print(a,sum(a.values())/LARG/HAUT); print('hauteur',range_(g['cartes']))
    s=g['sommets']; e=np.ptp(g['X'][s],axis=1).max(1); print('par sommet, plus de 45 cm',(e>.45).sum(),Counter(zip(g['nom'][s][e>.45],[hex(c) for c in g['C'][s][e>.45]])).most_common(14))

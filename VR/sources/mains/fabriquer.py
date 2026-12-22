"""Fabrique mains.dat à partir de la main d'homme de MakeHuman (CC0) : pose de repos solide, prise, avant-bras et montre.
Lancer fabriquer.py, ombres.py (Blender en Python), relief.py, puis de nouveau fabriquer.py.
Chaque sommet suit une courbe du second degré entre main ouverte, à demi fermée et fermée : aucun squelette à calculer dans le casque."""
import sys, os, json, gzip, collections, numpy as np; ICI=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,ICI)
from pose import *
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
SORTIE=os.environ.get('SORTIE',os.path.join(ICI,'..','..','mains',''))
FORME={**HOMME,'armslegs/l-hand-fingers-diameter-incr':1.7,'armslegs/l-hand-fingers-length-decr':.25,'armslegs/l-lowerarm-scale-horiz-incr':.7,'armslegs/l-lowerarm-scale-depth-incr':.6,'armslegs/l-lowerarm-muscle-incr':.6}; ECHELLE=.97
# Degrés : [jointure, milieu, bout] puis écart de côté (− vers le pouce). Repos prêt à saisir, puis prise.
REPOS={2:((18,24,13),-6),3:((22,28,15),-2),4:((26,30,15),3),5:((28,29,14),8)}
PRISE={2:((62,78,42),-1),3:((68,84,46),-3),4:((72,84,46),-5),5:((74,80,44),-8)}
POUCE_REPOS=(0,0,0,12,10); POUCE_PRISE=(26,0,14,34,44)     # opposition, écart, base, milieu, bout
POIGNET=(18,3)          # extension du poignet : l'avant-bras vient de l'extérieur, comme coudes écartés
OUVERTURE=(11,.030)     # les deux mains s'écartent : degrés vers l'extérieur, puis mètres
FORCE=(.16,.14)         # grossissement du poignet, puis de l'avant-bras
EPAISSEUR=.10; POUCE_FORT=.10
exec(os.environ.get('ESSAI',''))
VT=[];FV=[];FT=[];g_=''
for l in open(MH+'3dobjs/base.obj',encoding='utf-8'):
    if l.startswith('vt '): VT.append([float(x) for x in l.split()[1:3]])
    elif l.startswith('g '): g_=l.split()[1]
    elif l.startswith('f ') and g_=='body': q=[x.split('/') for x in l.split()[1:]]; FV.append([int(x[0])-1 for x in q]); FT.append([int(x[1])-1 for x in q])
VT=np.array(VT)
V,_,W,ix,T,Q=main(FORME); R=repere(T['wrist'],T['finger2-1'],T['finger3-1'],T['finger5-1']); o=T['wrist'].copy(); f=lambda p:(p-o)@R*ECHELLE
P=f(V); T={k:f(v) for k,v in T.items()}; Q={k:f(v) for k,v in Q.items()}; nb=W.shape[1]
# Poignet et avant-bras plus forts que le modèle, en douceur à partir du talon de la main.
def gros(y): l=lambda a,b:(lambda t:t*t*(3-2*t))(np.clip((y-a)/(b-a),0,1)); return 1+FORCE[0]*l(-.022,.022)+FORCE[1]*l(.022,.11)
br=W[:,[ix['lowerarm01'],ix['lowerarm02'],ix['wrist'],*[ix[f'metacarpal{k}'] for k in range(1,5)]]].sum(1)>.5; mil=lambda y:np.interp(y,[-.03,0,.03,.06,.09,.12],MIL.T[0]),lambda y:np.interp(y,[-.03,0,.03,.06,.09,.12],MIL.T[1])
MIL=np.array([[(lambda q:[(q[:,0].min()+q[:,0].max())/2,(q[:,2].min()+q[:,2].max())/2])(P[br&(np.abs(P[:,1]-y)<.012)])][0] for y in(-.03,0,.03,.06,.09,.12)])
k=gros(P[br][:,1]); cx,cz=mil[0](P[br][:,1]),mil[1](P[br][:,1]); P[br,0]=cx+(P[br,0]-cx)*k; P[br,2]=cz+(P[br,2]-cz)*k
# Paume plus épaisse et pouce plus fort.
pa=W[:,[ix[b] for b in('wrist','metacarpal1','metacarpal2','metacarpal3','metacarpal4','finger1-1')]].sum(1); ep=pa*(P[:,1]<0)*np.clip(-P[:,1]/.03,0,1); cp=np.interp(P[:,1],[-.115,-.06,0],[.004,.010,.006]); P[:,0]+=(P[:,0]-cp)*EPAISSEUR*ep
for i,(a_,b_) in enumerate(((T['finger1-1'],T['finger1-2']),(T['finger1-2'],T['finger1-3']),(T['finger1-3'],Q['finger1-3']))):
    d_=unit(b_-a_); r_=P-a_; r_=r_-(r_@d_)[:,None]*d_; P+=r_*(W[:,ix[f'finger1-{i+1}']]*(POUCE_FORT if i else POUCE_FORT*.3))[:,None]
# Garder la main et une douzaine de centimètres d'avant-bras.
COUPE=.140; ok=(W[:,list(ix.values())].sum(1)>.5)&(P[:,1]<COUPE)
tri=[(v,t) for v,t in zip(FV,FT) if all(ok[v])]; F=np.array([[v[0],v[a],v[a+1]] for v,t in tri for a in range(1,len(v)-1)]); FU=np.array([[t[0],t[a],t[a+1]] for v,t in tri for a in range(1,len(t)-1)])
e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); lab=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(len(P),len(P))),directed=False)[1]; m=lab[F[:,0]]==collections.Counter(lab[F[:,0]]).most_common(1)[0][0]; F,FU=F[m],FU[m]
def serre(F,*A): u=np.unique(F); num=np.full(F.max()+1,-1); num[u]=np.arange(len(u)); return (num[F],*[a[u] for a in A])
F,P,W=serre(F,P,W); FU,UV=serre(FU,VT)
def G(R_,p): M=np.eye(4); M[:3,:3]=R_; M[:3,3]=p-R_@p; return M
BASE={}
for d in range(2,6):
    p=[T[f'finger{d}-{k}'] for k in(1,2,3)]+[Q[f'finger{d}-3']]; s=[unit(p[k+1]-p[k]) for k in range(3)]; ph=np.radians({2:-6,3:0,4:7,5:14}[d]); pal=np.array([np.cos(ph),0,-np.sin(ph)]); droit=unit(s[0]*[0,1,1]); a=unit(np.cross(droit,pal)); ang=lambda u:np.degrees(np.arctan2(u@pal,u@droit)); BASE[d]=dict(p=p,a=a,n=pal,fl=(ang(s[0]),ang(s[1])-ang(s[0]),ang(s[2])-ang(s[1])))
p1=[T[f'finger1-{k}'] for k in(1,2,3)]+[Q['finger1-3']]; s1=[unit(p1[k+1]-p1[k]) for k in range(3)]; ax=unit(unit(np.cross(s1[0],s1[1]))+unit(np.cross(s1[1],s1[2])))
BRAS=rot([0,0,1],POIGNET[0])@rot([1,0,0],POIGNET[1])
def pose(ti,tr,tt):
    M=np.repeat(np.eye(4)[None],nb,0)
    for d in range(2,6):
        t=ti if d==2 else tr; (r,er),(q,eq)=REPOS[d],PRISE[d]; B=BASE[d]; an=[r[k]+(q[k]-r[k])*t-B['fl'][k] for k in range(3)]; ec=er+(eq-er)*t; A=np.eye(4)
        for k in range(3): A=A@G(rot(B['a'],an[k])@(rot(B['n'],ec) if k==0 else np.eye(3)),B['p'][k]); M[ix[f'finger{d}-{k+1}']]=A
    c=[POUCE_REPOS[k]+(POUCE_PRISE[k]-POUCE_REPOS[k])*tt for k in range(5)]
    A=G(rot([0,-1,0],-c[0])@rot([1,0,0],c[1])@rot(ax,c[2]),p1[0]); M[ix['finger1-1']]=A; A=A@G(rot(ax,c[3]),p1[1]); M[ix['finger1-2']]=A; A=A@G(rot(ax,c[4]),p1[2]); M[ix['finger1-3']]=A
    for b in('lowerarm01','lowerarm02'): M[ix[b]]=G(BRAS,T['wrist'])
    return M
def normales(P,F): g=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); n=np.zeros_like(P); [np.add.at(n,F[:,k],g) for k in range(3)]; return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def aretes(F): return np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1)
def boucle(F,n):
    """Une passe de subdivision de Loop : matrice creuse et nouveaux triangles."""
    u,i,c=np.unique(aretes(F),axis=0,return_inverse=True,return_counts=True); i=i.ravel(); m=len(F); k=len(u); op=np.concatenate([F[:,2],F[:,0],F[:,1]]); bord=c==1
    A=coo_matrix((np.where(bord[i],0,1/8),(i,op)),(k,n)).tocsr()+coo_matrix((np.repeat(np.where(bord,.5,3/8),2),(np.repeat(np.arange(k),2),u.ravel())),(k,n)).tocsr()
    val=np.bincount(u.ravel(),minlength=n); surb=np.zeros(n,bool); surb[u[bord].ravel()]=True; be=np.where(val>3,3/(8*np.maximum(val,1)),3/16); x,y=np.concatenate([u,u[:,::-1]]).T; bb=np.concatenate([bord,bord]); v=np.where(bb,1/8,np.where(surb[x],0,be[x]))
    B=coo_matrix((v,(x,y)),(n,n)).tocsr()+coo_matrix((np.where(surb,.75,1-val*be),(np.arange(n),np.arange(n))),(n,n)).tocsr()
    from scipy.sparse import vstack; return vstack([B,A]).tocsr(),decoupe(F,i,n)
def decoupe(F,i,n): m=len(F); a,b,c=F.T; ab,bc,ca=n+i[:m],n+i[m:2*m],n+i[2*m:]; return np.concatenate([np.stack(q,1) for q in((a,ab,ca),(ab,b,bc),(ca,bc,c),(ab,bc,ca))])
S,F2=boucle(F,len(P)); uu,iu=np.unique(aretes(FU),axis=0,return_inverse=True); UV2=np.concatenate([UV,UV[uu].mean(1)]); FU2=decoupe(FU,iu.ravel(),len(UV))
def peau(M): H=np.concatenate([P,np.ones((len(P),1))],1); return S@np.einsum('vk,kab,vb->va',W,M,H,optimize=True)[:,:3]
P2,W2=S@P,S@W
# Repère de la poignée : centre du creux de la main, puis main ouverte vers l'extérieur autour de ce point.
ref=json.load(open(ICI+'/reference.json')); taille=np.linalg.norm(T['wrist']-T['finger3-1'])/np.linalg.norm(np.array(ref['W'])-ref['M3']); O=T['finger3-1']-(np.array(ref['M3'])@np.array(ref['R']))*taille; OUV=rot([0,0,1],-OUVERTURE[0]); place=lambda p:(p-O)@OUV.T+[-OUVERTURE[1],0,0]
if __name__=='__main__':
    K=[place(peau(pose(t,t,t))) for t in(0,.5,1)]
    # Bracelet : contour de l'avant-bras à 3,2 cm du poignet, dans un repère couché le long du bras.
    axe=OUV@BRAS@np.array([0,1,0]); dos=OUV@BRAS@np.array([-1,0,0]); lat=np.cross(-dos,axe); c0=place(T['wrist'])+axe*.032
    def coupe(dy):
        seg=[]; o_=c0+axe*dy
        for t in K[0][F2[(np.abs((K[0][F2]-o_)@axe)<.02).any(1)]]:
            s=(t-o_)@axe
            for k in range(3):
                if (s[k]<0)!=(s[(k+1)%3]<0): seg.append(t[k]+(t[(k+1)%3]-t[k])*s[k]/(s[k]-s[(k+1)%3]))
        seg=np.array(seg); return np.stack([(seg-o_)@-dos,(seg-o_)@lat],1)
    q=coupe(0); mil=(q.max(0)+q.min(0))/2; tour=np.zeros(24)
    for dy in(-.0105,-.005,0,.005,.0105):   # le plus large sur toute la largeur du bracelet
        r=coupe(dy)-mil; th=np.arctan2(r[:,1],r[:,0]); od=np.argsort(th); tour=np.maximum(tour,np.interp(np.arange(24)*np.pi/12,np.concatenate([th[od]-2*np.pi,th[od],th[od]+2*np.pi]),np.tile(np.hypot(*r[od].T),3)))
    c0=c0-dos*mil[0]+lat*mil[1]; q=q-mil
    montre=dict(centre=c0.round(5).tolist(),bras=axe.round(5).tolist(),paume=(-dos).round(5).tolist(),tour=(tour*1000).round(1).tolist()); print('poignet : largeur',np.ptp(q[:,1]).round(3),'épaisseur',np.ptp(q[:,0]).round(3))
    Nn=[normales(k,F2) for k in K]; b=2*(K[2]-2*K[1]+K[0]); a=K[2]-K[0]-b; nb_=2*(Nn[2]-2*Nn[1]+Nn[0]); na=Nn[2]-Nn[0]-nb_
    dyn=lambda d:sum(W2[:,ix[f'finger{d}-{k}']] for k in(1,2,3)); g=np.stack([dyn(2),dyn(3)+dyn(4)+dyn(5),dyn(1)],1); g/=np.maximum(g.sum(1,keepdims=True),1e-6)
    tip=lambda t:place((pose(t,t,t)[ix['finger2-3']]@np.append(Q['finger2-3'],1))[:3])
    ar,c_=np.unique(aretes(F2),axis=0,return_counts=True); bout=P2[np.unique(ar[c_==1])][:,1].min(); bras=np.clip((P2[:,1]-.004)/(bout-.004),0,1); print('avant-bras visible jusque',bout.round(3))     # 0 à la main, 1 au bord : il s'efface
    # Relief : le carré de texture de la main ; l'avant-bras tombe sur un point uni.
    main_uv=(UV2[:,0]>.575)&(UV2[:,0]<.77)&(UV2[:,1]<.205); cadre=np.array([UV2[main_uv].min(0),UV2[main_uv].max(0)]); cadre=np.array([cadre[0]-.004,cadre[1]+.004]); uv=(UV2-cadre[0])/(cadre[1]-cadre[0]).max(); uv[~main_uv]=[.004,.996]
    paires,inv=np.unique(np.stack([F2.ravel(),FU2.ravel()],1),axis=0,return_inverse=True); ip,iu=paires.T; Fd=inv.reshape(-1,3); uv=uv[iu]
    np.savez(ICI+'/main.npz',P=K[0],Pm=K[1],P1=K[2],F=F2,N=Nn[0],base=P2,ip=ip,uv=uv,Fd=Fd,ligne=main_uv[iu],**{'J'+k:v for k,v in T.items()},**{'Q'+k:v for k,v in Q.items()}); occ=np.load(ICI+'/occ.npy') if os.path.exists(ICI+'/occ.npy') and len(np.load(ICI+'/occ.npy'))==len(P2) else np.ones((len(P2),3))
    tete=dict(n=len(ip),t=len(Fd),index=[tip(t).round(4).tolist() for t in(0,.5,1)],montre=montre)
    e=max(np.abs(a).max(),np.abs(b).max(),np.abs(K[0]).max()); q=lambda x:np.rint(x/e*32767).astype('<i2'); m=max(np.abs(na).max(),np.abs(nb_).max(),1); u=lambda x:np.rint(np.clip(x/m,-1,1)*127).astype('i1'); octets=lambda x:np.ascontiguousarray(x).reshape(len(x),-1).view('u1').reshape(len(x),-1).T.copy().tobytes()
    tete.update(echelle=float(e),normale=float(m)); s=json.dumps(tete,separators=(',',':')).encode(); s+=b' '*(-len(s)%4); os.makedirs(SORTIE,exist_ok=True)
    with gzip.GzipFile(SORTIE+'mains.dat','wb',compresslevel=9,mtime=0) as z: z.write(np.uint32(len(s)).tobytes()+s+octets(q(np.concatenate([K[0],a,b],1))[ip])+octets(u(np.concatenate([Nn[0],na,nb_],1))[ip])+octets(np.rint(np.concatenate([g,bras[:,None]],1)*255).astype('u1')[ip])+octets(np.rint(np.clip(occ,0,1)*255).astype('u1')[ip])+octets(np.rint(np.clip(uv,0,1)*65535).astype('<u2'))+octets(Fd.astype('<u2')))
    print({k:v for k,v in tete.items()},os.path.getsize(SORTIE+'mains.dat')//1024,'ko'); print('étendue',K[0].min(0),K[0].max(0))

"""Fabrique VR/mains/mains.dat : une main gauche (la droite en est le miroir), affinée, avec sa fermeture.
Lancer fabriquer.py, puis ombres.py (Blender en Python), puis de nouveau fabriquer.py.
Chaque sommet suit une courbe du second degré entre main ouverte, à demi fermée et fermée : aucun squelette à calculer dans le casque."""
import sys, json, gzip, os; ICI=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,ICI)
from poser import *
from scipy.sparse import coo_matrix
SORTIE=os.path.join(ICI,'..','..','mains','')
# Degrés de flexion : phalange proximale, intermédiaire, distale. Repos d'une main détendue, puis prise.
REPOS={'index-finger':(14,18,10),'middle-finger':(22,26,14),'ring-finger':(27,30,16),'pinky-finger':(29,30,16)}
PRISE={'index-finger':(50,58,34),'middle-finger':(56,64,38),'ring-finger':(60,66,38),'pinky-finger':(62,64,36)}
POUCE_REPOS=dict(meta=(22,-6,0),prox=14,dist=14); POUCE_PRISE=dict(meta=(28,-22,-8),prox=26,dist=34)
h=charge(); noms=h['noms']; ix={n:i for i,n in enumerate(noms)}; J=h['J']
def chaine(d): return [ix['wrist'],ix[d+'-metacarpal'],*[ix[d+'-'+p] for p in PH],ix[d+'-tip']]
def pose(ti,tr,tt):
    G=J.copy()
    for d in DOIGTS:
        t=ti if d=='index-finger' else tr; c=chaine(d); a=[REPOS[d][k]+(PRISE[d][k]-REPOS[d][k])*t for k in range(3)]
        for k in range(2,6):
            L=np.linalg.inv(J[c[k-1]])@J[c[k]]
            if k<5: L=L@Rx(-a[k-2])
            G[c[k]]=G[c[k-1]]@L
    c=[ix['wrist'],ix['thumb-metacarpal'],ix['thumb-phalanx-proximal'],ix['thumb-phalanx-distal'],ix['thumb-tip']]; m=[POUCE_REPOS['meta'][k]+(POUCE_PRISE['meta'][k]-POUCE_REPOS['meta'][k])*tt for k in range(3)]; f=[POUCE_REPOS[k]+(POUCE_PRISE[k]-POUCE_REPOS[k])*tt for k in('prox','dist')]
    for k in range(1,5):
        L=np.linalg.inv(J[c[k-1]])@J[c[k]]
        if k==1: L=L@Rx(-m[0])@Ry(m[1])@Rz(m[2])
        elif k<4: L=L@Rx(-f[k-2])
        G[c[k]]=G[c[k-1]]@L
    return G
# Sommets fusionnés (les coutures de texture ne servent pas ici).
_,un,inv=np.unique(np.round(h['P']*1e5).astype(int),axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); P=h['P'][un]; F=inv[h['F']]; F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,2]!=F[:,0])]
W=np.zeros((len(P),25)); np.add.at(W,(np.repeat(np.arange(len(P)),4),h['j'][un].ravel()),h['w'][un].ravel()); W/=W.sum(1,keepdims=True)
def peau(G): T=np.array([G[k]@h['I'][k] for k in range(25)]); Q=np.concatenate([P,np.ones((len(P),1))],1); return np.einsum('vk,kab,vb->va',W,T,Q)[:,:3]
def bords(F):
    e=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); u,c=np.unique(e,axis=0,return_counts=True); return u[c==1]
# Le poignet du modèle est bouché : on coupe net, puis on prolonge l'avant-bras.
F=F[(P[F][:,:,1]<.061).all(1)]; garde=np.unique(F); num=np.full(len(P),-1); num[garde]=np.arange(len(garde)); P,W,F=P[garde],W[garde],num[F]
B=bords(F); print('sommets',len(P),'triangles',len(F),'arêtes de bord',len(B))
# Avant-bras : trois anneaux ajoutés au bord du poignet, pour porter la montre et s'effacer en douceur.
suiv={}; orient={tuple(e):1 for e in np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]).tolist()}
for a,b in B.tolist():
    if (a,b) in orient: suiv[a]=b
    else: suiv[b]=a
boucles=[]; reste=set(suiv)
while reste:
    a=reste.pop(); l=[a]; x=suiv[a]
    while x!=a and x in reste: reste.discard(x); l.append(x); x=suiv[x]
    boucles.append(l)
print('boucles de bord',[ (len(l),P[l].mean(0).round(3).tolist()) for l in boucles])
l=max(boucles,key=len); nF=[]; prev=l; cen=P[l].mean(0); base=P[l].copy()
for k,(dy,sx,sz) in enumerate(((.026,1.02,1.02),(.060,1.06,1.08),(.104,1.14,1.18))):
    q=base.copy(); q[:,0]=cen[0]+(q[:,0]-cen[0])*sx; q[:,2]=cen[2]+(q[:,2]-cen[2])*sz; q[:,1]=(base[:,1]*(.6-.3*k)+base[:,1].max()*(.4+.3*k) if k<2 else base[:,1].max())+dy; n0=len(P); P=np.concatenate([P,q]); w=np.zeros((len(q),25)); w[:,ix['wrist']]=1; W=np.concatenate([W,w]); cur=list(range(n0,n0+len(l)))
    for i in range(len(l)): a,b=prev[i],prev[(i+1)%len(l)]; c,d=cur[i],cur[(i+1)%len(l)]; nF+=[(b,a,c),(b,c,d)]
    prev=cur
F=np.concatenate([F,np.array(nF)])
def normales(P,F): g=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); n=np.zeros_like(P); [np.add.at(n,F[:,k],g) for k in range(3)]; return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def boucle(F,n):
    """Une passe de subdivision de Loop : matrice creuse et nouveaux triangles."""
    e=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); u,i,c=np.unique(e,axis=0,return_inverse=True,return_counts=True); i=i.ravel(); m=len(F); op=np.concatenate([F[:,2],F[:,0],F[:,1]]); r=[];co=[];v=[]
    bord=c==1; s=np.zeros(len(u)); 
    for k in range(3*m):
        if not bord[i[k]]: r.append(n+i[k]); co.append(op[k]); v.append(1/8)
    for k in range(len(u)):
        p=.5 if bord[k] else 3/8; r+= [n+k,n+k]; co+=u[k].tolist(); v+=[p,p]
    val=np.bincount(u.ravel(),minlength=n); surb=np.zeros(n,bool); surb[u[bord].ravel()]=True; be=np.where(val>3,3/(8*np.maximum(val,1)),3/16)
    for a,b in u[~bord].tolist():
        for x,y in((a,b),(b,a)):
            if not surb[x]: r.append(x); co.append(y); v.append(be[x])
    for a,b in u[bord].tolist():
        for x,y in((a,b),(b,a)): r.append(x); co.append(y); v.append(1/8)
    for x in range(n): r.append(x); co.append(x); v.append(.75 if surb[x] else 1-val[x]*be[x])
    S=coo_matrix((v,(r,co)),(n+len(u),n)).tocsr(); a,b,c_=F.T; ab,bc,ca=n+i[:m],n+i[m:2*m],n+i[2*m:]; return S,np.concatenate([np.stack(q,1) for q in((a,ab,ca),(ab,b,bc),(ca,bc,c_),(ab,bc,ca))])
S,F2=boucle(F,len(P)); f=lambda *t:S@peau(pose(*t)); K=[f(t,t,t) for t in(0,.5,1)]
for t in(.25,.75): e=np.linalg.norm(K[0]+(K[2]-K[0]-2*(K[2]-2*K[1]+K[0]))*t+2*(K[2]-2*K[1]+K[0])*t*t-f(t,t,t),axis=1); print('écart de la courbe à',t,(e.max()*1000).round(2),'mm')
W2=S@W; dyn=lambda d:sum(W2[:,ix[d+'-'+p]] for p in(*PH,'tip')); gi=dyn('index-finger'); gr=sum(dyn(d) for d in DOIGTS[1:]); gt=sum(W2[:,ix['thumb-'+p]] for p in('metacarpal','phalanx-proximal','phalanx-distal','tip')); g=np.stack([gi,gr,gt],1); g/=np.maximum(g.sum(1,keepdims=True),1e-6)
Nn=[normales(q,F2) for q in K]; b=2*(K[2]-2*K[1]+K[0]); a=K[2]-K[0]-b; nb=2*(Nn[2]-2*Nn[1]+Nn[0]); na=Nn[2]-Nn[0]-nb
print('après affinage : sommets',len(K[0]),'triangles',len(F2),'étendue',K[0].min(0).round(3),K[0].max(0).round(3))
def pt(j,d=0): return [[round(float(v),4) for v in pose(t,t,t)[ix[j]][:3,3]] for t in(0,.5,1)]
rep=dict(poignet=pt('wrist')[0],index=pt('index-finger-tip'),paume=[round(float(v),4) for v in J[ix['middle-finger-metacarpal']][:3,3]])
if __name__=='__main__':
    np.savez(os.path.join(ICI,'main.npz'),P=K[0],P1=K[2],Pm=K[1],F=F2,N=Nn[0]); os.makedirs(SORTIE,exist_ok=True)
    occ=np.load(os.path.join(ICI,'occ.npy')) if os.path.exists(os.path.join(ICI,'occ.npy')) else np.ones((len(K[0]),3)); assert len(occ)==len(K[0])
    e=max(np.abs(a).max(),np.abs(b).max(),np.abs(K[0]).max()); q=lambda x:np.rint(x/e*32767).astype('<i2'); m=max(np.abs(na).max(),np.abs(nb).max(),1); u=lambda x:np.rint(np.clip(x/m,-1,1)*127).astype('i1'); octets=lambda x:np.asarray(x).reshape(len(x),-1).view('u1').reshape(len(x),-1).T.copy().tobytes()
    tete=dict(n=len(K[0]),t=len(F2),echelle=float(e),normale=float(m),**rep); s=json.dumps(tete,separators=(',',':')).encode(); s+=b' '*(-len(s)%4)
    with gzip.GzipFile(SORTIE+'mains.dat','wb',compresslevel=9,mtime=0) as z: z.write(np.uint32(len(s)).tobytes()+s+octets(q(np.concatenate([K[0],a,b],1)))+octets(u(np.concatenate([Nn[0],na,nb],1)))+octets(np.rint(g*255).astype('u1'))+octets(np.rint(np.clip(occ,0,1)*255).astype('u1'))+octets(F2.astype('<u2')))
    print(tete,os.path.getsize(SORTIE+'mains.dat')//1024,'ko')

"""Lumière du mur monté pendant la mission « Combien de blocs ? » : parement côté jardin, 4 m x 2 m.
Le soleil est masqué par les murs déjà en place. Le ciel est estimé : plus sombre au pied et contre le mur de gauche.
Sortie : chantier/mur-neuf.dat, 256 x 134 points sur 4 octets (jour / 2,25 en sRVB, part du soleil).
Lignes 0 à 127 : du pied au sommet. 128 et 129 : le sommet, répété. 130 à 133 : noir, pour ce qui a sa propre lumière."""
import gzip,json,numpy as np,os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from chemins import VR
brut=open(VR+'visite.dat','rb').read(); d=np.frombuffer(gzip.decompress(brut) if brut[:2]==b'\x1f\x8b' else brut,'u1').reshape(-1,22); P=d[:,:18].copy().view('<i2').reshape(-1,3,3)/1000.
X=np.stack([P[...,0],P[...,2],-P[...,1]],-1); gr=json.load(open(VR+'visite.json'))['groups']; nom=np.concatenate([np.full(n,i) for i,(_,n) in enumerate(gr)]); noms=[g for g,_ in gr]
ANGLE,AVANT=10.63,-4.75; S=np.array([.5753,.6786,-.4573]); DIRECT=np.array([1.62,1.43,1.22]); CIEL=np.array([.40,.41,.44]); L,H=256,128
m=np.isin(nom,[noms.index('bloc'),noms.index('joint')])&(X[...,0].max(1)>6.6)&(X[...,0].min(1)<12.5)&(X[...,2].min(1)<-4.8)&(X[...,2].min(1)>-9); T=X[m]; A,E1,E2=T[:,0],T[:,1]-T[:,0],T[:,2]-T[:,0]; print('triangles voisins',len(T))
def visible(O,s):
    p=np.cross(s,E2); det=(E1*p).sum(1); ok=abs(det)>1e-12; v=np.ones(len(O),bool); a,e1,e2,p,dt=A[ok],E1[ok],E2[ok],p[ok],det[ok]
    for i in range(0,len(O),512):
        t=O[i:i+512,None]-a[None]; u=(t*p).sum(-1)/dt; q=np.cross(t,e1[None]); w=(q*s).sum(-1)/dt; k=(q*e2).sum(-1)/dt; v[i:i+512]=~((u>=0)&(w>=0)&(u+w<=1)&(k>.01)).any(1)
    return v
r=np.random.default_rng(1); vis=np.zeros((H,L)); N=12
for k in range(N):
    y,x=np.mgrid[0:H,0:L]; u=(x+r.uniform(0,1,x.shape))/L*4; h=(y+r.uniform(0,1,y.shape))/H*2; O=np.stack([ANGLE-u,h,np.full_like(u,AVANT-.004)],-1).reshape(-1,3)
    b=np.cross(S,[0,1,0]); b/=np.linalg.norm(b); c=np.cross(S,b); a,rr=r.uniform(0,2*np.pi),np.sqrt(r.uniform())*np.radians(.9); s=S+rr*(np.cos(a)*b+np.sin(a)*c); vis+=visible(O,s/np.linalg.norm(s)).reshape(H,L)/N
print('au soleil',vis.mean().round(3))
y,x=np.mgrid[0:H,0:L]; u=(x+.5)/L*4; h=(y+.5)/H*2; s=vis*-S[2]; ao=(1-.42*np.exp(-h/.16))*(1-.35*np.exp(-u/.35))*(.80+.20*vis)
j=np.clip((CIEL*ao[...,None]+DIRECT*s[...,None])/2.25,0,1); srgb=np.where(j<=.0031308,12.92*j,1.055*j**(1/2.4)-.055)
C=np.concatenate([srgb,np.clip(s,0,1)[...,None]],-1); C=np.concatenate([C,C[-1:],C[-1:],np.zeros((4,L,4))]); out=np.rint(C*255).astype('u1')
with open(VR+'chantier/mur-neuf.dat','wb') as f:
    with gzip.GzipFile(fileobj=f,mode='wb',compresslevel=9,mtime=0,filename='') as g: g.write(out.tobytes())
print(out.shape,os.path.getsize(VR+'chantier/mur-neuf.dat')//1024,'ko'); 
if __name__=='__main__' and os.environ.get('VUE'): from PIL import Image; Image.fromarray(out[::-1,:,:3]).resize((1024,536),0).save(os.environ['VUE'])

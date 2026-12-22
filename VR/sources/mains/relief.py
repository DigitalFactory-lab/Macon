"""Relief dessiné sur la main : jointures, tendons, veines, plis, ongles. Rouge : hauteur, vert : creux, bleu : ongles."""
import sys, os, numpy as np; ICI=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,ICI); sys.path.insert(1,'/usr/lib/python3/dist-packages')
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter
d=np.load(ICI+'/main.npz'); N_=int(os.environ.get('TAILLE','1024')); SORTIE=os.environ.get('SORTIE',os.path.join(ICI,'..','..','mains','')); rng=np.random.default_rng(12); mm=.001
unit=lambda v:v/np.linalg.norm(v); lisse=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
B=d['base'][d['ip']]; F=d['Fd']; uv=d['uv']; g=np.zeros_like(d['base']); f2=d['F']; n=np.cross(d['base'][f2[:,1]]-d['base'][f2[:,0]],d['base'][f2[:,2]]-d['base'][f2[:,0]]); [np.add.at(g,f2[:,k],n) for k in range(3)]; Nb=(g/np.linalg.norm(g,axis=1,keepdims=True))[d['ip']]
# Position et normale de la peau sous chaque point de l'image.
pos=np.zeros((N_,N_,3)); nor=np.zeros((N_,N_,3)); plein=np.zeros((N_,N_),bool); xy=np.stack([uv[:,0],1-uv[:,1]],1)*N_-.5
for t in F[d['ligne'][F].all(1)]:
    a,b,c=xy[t]; x0,y0=np.maximum(np.floor(np.min([a,b,c],0)).astype(int)-1,0); x1,y1=np.minimum(np.ceil(np.max([a,b,c],0)).astype(int)+2,N_); det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    if abs(det)<1e-9: continue
    X,Y=np.meshgrid(np.arange(x0,x1),np.arange(y0,y1)); w1=((X-a[0])*(c[1]-a[1])-(Y-a[1])*(c[0]-a[0]))/det; w2=((b[0]-a[0])*(Y-a[1])-(b[1]-a[1])*(X-a[0]))/det; w0=1-w1-w2; m=(w0>-.02)&(w1>-.02)&(w2>-.02)
    if m.any(): w=np.stack([w0[m],w1[m],w2[m]],1); pos[Y[m],X[m]]=w@B[t]; nor[Y[m],X[m]]=w@Nb[t]; plein[Y[m],X[m]]=True
p=pos[plein]; q=nor[plein]; q/=np.linalg.norm(q,axis=1,keepdims=True); H=np.zeros(len(p)); C=np.zeros(len(p)); O=np.zeros(len(p)); J=lambda k:d['J'+k]; print('points',len(p))
def dist(p,a,b): t=np.clip(((p-a)@(b-a))/((b-a)@(b-a)),0,1); return np.linalg.norm(p-a-t[:,None]*(b-a),axis=1)
os_={(k,i):(J(f'finger{k}-{i}'),J(f'finger{k}-{i+1}') if i<3 else d[f'Qfinger{k}-3']) for k in range(1,6) for i in(1,2,3)}; cles=list(os_); D=np.stack([dist(p,*os_[c]) for c in cles],1); doigt=np.array([c[0] for c in cles])[D.argmin(1)]; pres=D.min(1)
s1=[unit(os_[1,i][1]-os_[1,i][0]) for i in(1,2,3)]; ax=unit(unit(np.cross(s1[0],s1[1]))+unit(np.cross(s1[1],s1[2])))
def pli(u,v,u0,larg,prof,courbe,ep):
    global H,C
    k=np.exp(-((u-u0*mm-courbe*v*v/mm)/(ep*mm))**2)*np.exp(-(np.abs(v)/(larg*mm))**4); return k*prof
for k in range(1,6):
    m=(doigt==k)&((pres<.02) if k>1 else (pres<.024)); s=[unit(b-a) for a,b in(os_[k,1],os_[k,2],os_[k,3])]
    if k==1: pal=[unit(np.cross(ax,x)) for x in s]
    else: ph=np.radians({2:-6,3:0,4:7,5:14}[k]); w=np.array([np.cos(ph),0,-np.sin(ph)]); pal=[unit(w-x*(w@x)) for x in s]
    def local(i,j): o=os_[k,i][0]; ax_=unit(s[i-1]+s[max(i-2,0)]) if j else s[i-1]; pa=unit(pal[i-1]-ax_*(pal[i-1]@ax_)); la=np.cross(ax_,pa); r=p-o; return r@ax_,r@la,lisse(.05,.55,-(q@pa)),lisse(.05,.5,q@pa)
    petit={1:1.25,2:1.,3:1.05,4:1.,5:.82}[k]
    # Jointure du milieu puis du bout : bourrelet et plis en travers sur le dos, plis nets côté paume.
    for i,(bosse,plis,prof) in {2:(.8,(-4.4,-2.1,.2,2.6,4.6),.27),3:(.30,(-1.6,.6),.2)}.items():
        if k==1 and i==2: plis=(-3,-1,1.2,3.2); bosse=.9
        u,v,md,mp=local(i,True); H+=m*md*bosse*np.exp(-(u/(5.5*mm))**2-(v/(6.5*petit*mm))**2)
        for u0 in plis: a=pli(u,v,u0+rng.normal(0,.28),5.4*petit*rng.uniform(.55,1.05),prof*rng.uniform(.7,1.1),np.sign(u0+.01)*.010*rng.uniform(.4,1.5),.62)*m*md; H-=a; C+=a*1.4
        for u0 in((-1.3,1.2) if i==2 else(.2,)): a=pli(u,v,u0,8*petit,.38,.004,.66)*m*mp; H-=a; C+=a*1.6
    if k>1:
        u,v,md,mp=local(1,False)
        for u0 in(21,23.6): a=pli(u,v,u0,9*petit,.32,.004,.66)*m*mp; H-=a; C+=a*1.6
    # Ongle : plaque bombée, sillon autour, bord libre plus clair.
    u,v,md,mp=local(3,False); L=np.linalg.norm(os_[k,3][1]-os_[k,3][0]); hw,hl,rec={1:(7.6,7.8,9.6),2:(5.7,6.6,8.),3:(6.,6.9,8.2),4:(5.7,6.6,8.),5:(4.6,5.6,7.)}[k]; uc=L-rec*mm; e=((np.abs(v)/(hw*mm))**3.2+(np.abs(u-uc)/(hl*mm))**3.2)**(1/3.2); dos=lisse(.25,.6,-(q@pal[2]))
    O=np.maximum(O,m*dos*lisse(1.03,.95,e)); a=m*dos*np.exp(-((e-1.07)/.055)**2)*np.where(u<uc+hl*.55*mm,1,.35); H+=m*dos*lisse(1.05,.9,e)*.22-a*.42; C+=a*.62
# Dos de la main : jointures, tendons, veines, repérés dans le plan (bras, auriculaire).
yz=p[:,1:]; dorsal=lisse(.15,.65,-q[:,0]); paume=lisse(.25,.7,q[:,0]); jt={k:J(f'finger{k}-1') for k in(2,3,4,5)}
def courbe(pts,n=60):
    P=np.array(pts,float)*mm; P=np.concatenate([2*P[:1]-P[1:2],P,2*P[-1:]-P[-2:-1]]); o=[]
    for i in range(1,len(P)-2):
        t=np.linspace(0,1,n)[:,None]; a,b,c,e=P[i-1:i+3]; o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-e)*t*t+(3*b-a-3*c+e)*t**3))
    return np.concatenate(o)
def ligne(pts): c=courbe(pts); r=np.linalg.norm(yz[:,None]-c[None,::3],axis=2); i=r.argmin(1); return r.min(1),i/(len(c[::3])-1)
for k,j in jt.items():
    r=np.linalg.norm(yz-j[1:],axis=1); H+=dorsal*{2:1.3,3:1.6,4:1.3,5:1.1}[k]*np.exp(-(r/(8*mm))**2)
    r,t=ligne([[-14,2+j[2]/mm*.22],[-45,2+j[2]/mm*.5],[j[1]/mm*.8,j[2]/mm*.86],[j[1]/mm,j[2]/mm]]); H+=dorsal*{2:.75,3:.95,4:.85,5:.7}[k]*np.exp(-(r/(2.6*mm))**2)*(.25+.75*lisse(.1,.6,t))*(1-.6*lisse(.85,1,t))
    for u0 in(-2.6,.4,3.1): u=yz[:,0]-j[1]-(u0+rng.normal(0,.35))*mm; v=yz[:,1]-j[2]+rng.normal(0,1.2)*mm; a=dorsal*.13*np.exp(-((u-.009*v*v/mm*np.sign(u0))/(.7*mm))**2)*np.exp(-(np.abs(v)/(rng.uniform(4,6.5)*mm))**4); H-=a; C+=a*1.2
for pts,h in(([[-106,33],[-88,30],[-70,33],[-48,25],[-26,24],[-4,18],[14,17]],1.),([[-112,-15],[-92,-12],[-74,-14],[-56,-3],[-38,6],[-24,20]],.95),([[-109,11],[-92,14],[-78,22],[-64,31]],.8),([[-74,-14],[-58,-24],[-36,-27],[-14,-24],[10,-17]],.9),([[-56,-3],[-50,10],[-46,24]],.6)):
    r,t=ligne(pts); H+=dorsal*h*.85*np.exp(-(r/(1.55*mm))**2)*lisse(0,.12,t+.02)
# Grandes lignes de la paume.
for pts,h in(([[-92,-36],[-84,-16],[-68,-3],[-46,3],[-20,1]],.55),([[-92,-36],[-83,-10],[-72,16],[-60,36]],.5),([[-109,-14],[-98,0],[-92,20],[-92,46]],.5)): r,t=ligne(pts); a=paume*h*.8*np.exp(-(r/(.95*mm))**2)*lisse(0,.08,t+.01)*(1-lisse(.9,1,t)*.7); H-=a; C+=a*1.1
bruit=gaussian_filter(rng.normal(size=(N_,N_)),1.6*N_/1024); bruit/=bruit.std(); 
im=np.zeros((N_,N_,3)); im[...,0]=0; h=np.zeros((N_,N_)); h[plein]=H+bruit[plein]*.045*(1-O); c=np.zeros((N_,N_)); c[plein]=np.clip(C,0,1); og=np.zeros((N_,N_)); og[plein]=O
i=distance_transform_edt(~plein,return_distances=False,return_indices=True); h,c,og=(x[i[0],i[1]] for x in(h,c,og)); bas,haut=-1.1,2.9; print('hauteurs',H.min().round(2),H.max().round(2),'mm'); im=np.stack([(h-bas)/(haut-bas),c,og],2); im=np.clip(im,0,1)
r=Image.fromarray(np.rint(im*255).astype('u1')).resize((512,512),Image.LANCZOS) if N_!=512 else Image.fromarray(np.rint(im*255).astype('u1'))
a=np.array(r); a[:6,:6]=[round(-bas/(haut-bas)*255),0,0]; r=Image.fromarray(a); r.save(ICI+'/relief.png'); r.save(SORTIE+'relief.webp',quality=88,method=6); print('relief',r.size,os.path.getsize(SORTIE+'relief.webp')//1024,'ko')

"""Assemble les textures et la géométrie du voisinage pour l'appli."""
import cv2, sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from chemins import *
import numpy as np, json, gzip, os
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, label
import batir, vegetal, retrait
O=SORTIE; R=VR; D=R+'voisins/'; os.makedirs(D,exist_ok=True)
SKY=np.array([.48,.555,.665]); DIRECT=np.array([1.62,1.43,1.22]); PORTEE=2.25
ouvre=lambda n,m='RGB':Image.open(O+n+'.png').convert(m)
def sauve(im,n,q=84,**k): im.save(D+n+'.webp',quality=q,method=6,**k); print(n,im.size,os.path.getsize(D+n+'.webp')//1024,'ko')
def etale(im):
    """Couleur prolongée sous les bords transparents, pour éviter un liseré."""
    a=np.asarray(im).copy(); p=a[...,3]>170
    if p.any(): i=distance_transform_edt(~p,return_distances=False,return_indices=True); a[...,:3]=np.where(p[...,None],a[...,:3],a[...,:3][i[0],i[1]])
    return a
def textures():
    for n in('soleil','ombre'): sauve(ouvre('haie-'+n).resize((2048,1024)),'haie-'+n,80)
    # Lisière : les trous qui ne touchent pas le ciel sont comblés, sinon l'horizon clair y scintille.
    l=np.asarray(ouvre('lisiere','RGBA')); c=etale(Image.fromarray(l)); vide=l[...,3]<235; r=60; plein=np.concatenate([~vide[:,-r:],~vide,~vide[:,:r]],1).astype('u1'); plein=np.pad(plein,((r,r),(0,0)),mode='constant'); plein[-r:]=1; vide&=cv2.morphologyEx(plein,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(57,57)))[r:-r,r:-r]==0; e,_=label(np.concatenate([vide,vide,vide],1)); ciel=np.unique(e[0]); trou=(l[...,3]<235)&~(vide&np.isin(e,ciel[ciel>0])[:,2048:4096]); c[...,:3]=np.where(trou[...,None],(c[...,:3]*.62).astype('u1'),c[...,:3]); c[...,3]=np.where(trou,255,c[...,3]); sauve(Image.fromarray(c,'RGBA'),'lisiere',78,exact=True)
    A=np.zeros((1024,2048,4),np.uint8); A[0:256]=etale(ouvre('cime-soleil','RGBA')); A[256:512]=etale(ouvre('cime-contrejour','RGBA'))
    for l,n in enumerate(('soleil','ombre')):
        r=etale(ouvre('rameaux-'+n,'RGBA')); 
        for k,(i,j) in enumerate(((0,1),(1,0),(1,2),(1,3))): A[512:768,(4*l+k)*256:(4*l+k+1)*256]=r[i*256:(i+1)*256,j*256:(j+1)*256]
    A[768:1024]=etale(ouvre('touffes','RGBA')); A[0:256]=A[0:256][::-1].copy(); A[512:768]=A[512:768][::-1].copy(); sauve(Image.fromarray(A,'RGBA'),'feuilles',80,exact=True)
    # Gazon : les plaques jaunes de la tuile se répéteraient à l'oeil. On garde les brins, on retire les taches.
    z=(np.asarray(ouvre('gazon')).astype(np.float32)/255)**2.2; px=len(z)/1.5; doux=lambda s:gaussian_filter(z,(s*px,s*px,0),mode='wrap'); local=doux(.022); m=z.mean((0,1)); z=z/local**.8*m**.8; sauve(Image.fromarray(np.rint(np.clip(z,0,1)**(1/2.2)*255).astype('u1')),'gazon',78); sauve(ouvre('brique-rouge'),'brique-rouge',82); sauve(ouvre('brique-blanche'),'brique-blanche',80); sauve(ouvre('tuiles').resize((1024,1024),Image.LANCZOS),'tuiles',80)
    g=np.full((1024,1024,3),255,np.uint8)
    for y,n in((0,'rouge'),(90,'blanche')): g[y:y+85]=np.asarray(ouvre('rouleau-'+n).resize((1024,85),Image.LANCZOS))
    # Pierre bleue : fond uni finement ciselé, quelques éclats clairs. La teinte vient des sommets.
    r=np.random.default_rng(3); b=gaussian_filter(r.normal(0,1,(256,516)),(5,16),mode='wrap')*9+gaussian_filter(r.normal(0,1,(256,516)),.8,mode='wrap')*.8+gaussian_filter((r.uniform(size=(256,516))>.997)*1.,1.)*9
    g[180:436,0:516]=np.clip(214+b*20,120,255)[...,None].astype('u1'); sauve(Image.fromarray(g),'garnitures',88)
    p=Image.new('RGB',(1024,512)); q=Image.new('RGBA',(1024,512))
    for k in range(8): p.paste(ouvre(f'piece{k}').resize((256,256)),((k%4)*256,(k//4)*256)); q.paste(Image.fromarray(etale(ouvre(f'habillage{k}','RGBA')),'RGBA'),((k%4)*256,(k//4)*256))
    sauve(p,'pieces',84); sauve(q,'habillages',84,exact=True)
def lumieres():
    a=np.load(O+'lum-murs.npy')[...,:3]; a=gaussian_filter(a,(.6,.6,0)); vide=a.sum(-1)<.004
    i=distance_transform_edt(vide,return_distances=False,return_indices=True); a=np.where(vide[...,None],a[i[0],i[1]],a)
    a=releve(a); sauve(Image.fromarray(np.rint(np.clip(a[::-1]/PORTEE,0,1)*255).astype('u1')),'lumiere-murs',90)
    p=np.load(O+'lum-pelouse.npy')[...,:3]; p=gaussian_filter(p,(.7,.7,0)); p=releve(p)*nuances(len(p)); sauve(Image.fromarray(np.rint(np.clip(p[::-1]/PORTEE,0,1)*255).astype('u1')),'lumiere-sol',90); return a,p
def releve(a): return a+SKY*.20*np.clip(a.mean(-1,keepdims=True)/.35,0,1)   # même niveau d'ombre que les murs du chantier
def nuances(n):
    """Grandes variations de la pelouse, de 40 cm à 4 m : herbe plus sèche ou plus grasse, sans motif répété."""
    r=np.random.default_rng(12); g=lambda s:(lambda a:(a-a.mean())/a.std())(gaussian_filter(r.normal(0,1,(n,n)),s*n/90)); v=.55*g(.22)+.5*g(.7)+.55*g(2.2); w=.6*g(.9)+.6*g(3.)
    seche=np.clip(g(.45)+.9*g(1.6)-1.25,0,1.6)   # quelques zones plus sèches, aux bords fondus
    return np.stack([1+.135*v+.085*w+.20*seche,1+.125*v+.020*w+.055*seche,1+.090*v-.035*w+.04*seche],-1)
def lire(im,u,v): h,w=im.shape[:2]; x=np.clip(np.asarray(u)*w-.5,0,w-1.001); y=np.clip(np.asarray(v)*h-.5,0,h-1.001); i=x.astype(int);j=y.astype(int);f=(x-i)[...,None];g=(y-j)[...,None]; return (im[j,i]*(1-f)+im[j,i+1]*f)*(1-g)+(im[j+1,i]*(1-f)+im[j+1,i+1]*f)*g
def paquet(murs,sol):
    blocs=[];meta={'quads':{},'retrait':{}}
    def ecrit(a): blocs.append(np.ascontiguousarray(a).tobytes()); 
    def pos(P): return np.rint(P[...,[0,2,1]]*[1,1,-1]*500).astype('<i2')
    for n in('rouge','blanche','tuiles','garnitures'):
        l=batir.LOTS[n]; e=float(np.ceil(max(1,l['UV'].max()))); meta['quads'][n]=[len(l['P']),e]
        ecrit(pos(l['P'])); ecrit(np.rint(np.clip(l['UV']/e,0,1)*65535).astype('<u2')); ecrit(np.rint(np.clip(l['L'],0,1)*65535).astype('<u2'))
        ecrit(np.rint(np.clip(np.concatenate([l['C'],np.ones((*l['C'].shape[:2],1))],-1)/1.5,0,1)*255).astype('u1'))
    v=batir.VITRE; n=len(v['P']); L=np.array(v['L']); jour=lire(murs,L[...,0],L[...,1]).mean(1); meta['quads']['vitres']=[n,1]
    ecrit(pos(np.array(v['P']))); ecrit(np.rint(np.array(v['loc'])*1000).astype('<i2')); N=np.array(v['n']); ecrit(np.rint(np.repeat(np.column_stack([N[:,0],-N[:,1]])[:,None],4,1)*32767).astype('<i2'))
    G=np.array([(g[0],g[1],(g[2]+1)/2*255,g[3]/2*255) for g in v['g']]); W=np.array([(o[0]*100,o[1]*100,o[5]) for o in v['ouv']]); J=np.clip(jour/PORTEE,0,1)*255
    ecrit(np.repeat(np.rint(G)[:,None],4,1).astype('u1')); ecrit(np.repeat(np.rint(np.column_stack([W[:,:2],W[:,2],J.mean(1)]))[:,None],4,1).astype('u1'))
    # Haies : la texture contient déjà l'éclairage plein. Le sommet n'apporte que les ombres portées et l'occlusion.
    Q,U=vegetal.grille(); h=releve(np.load(O+'lum-haies.npy')[...,:3]); nor=np.cross(Q[:,1]-Q[:,0],Q[:,3]-Q[:,0]); nor/=np.maximum(np.linalg.norm(nor,axis=1,keepdims=True),1e-9); sol_=np.maximum(0,nor@vegetal.SUN)
    ecl=U[:,:,1].mean(1)>.5; plein=np.where(ecl[:,None],SKY*.86+DIRECT*np.maximum(sol_,.45)[:,None],SKY*.86); f=np.clip(h/plein[:,None],.0,1.25)
    cle=np.round(Q.reshape(-1,3),2); _,inv=np.unique(cle,axis=0,return_inverse=True); inv=inv.ravel(); s=np.zeros((inv.max()+1,3)); c=np.zeros(inv.max()+1); np.add.at(s,inv,f.reshape(-1,3)); np.add.at(c,inv,1); f=(s/c[:,None])[inv].reshape(f.shape); bas=np.clip((Q[...,2]+.25)/.5,0,1)[...,None]; f=np.clip(f*(.55+.45*bas),.12,1.25)
    f=np.nan_to_num(f,nan=.3)
    for nom,sel in(('haies-soleil',ecl),('haies-ombre',~ecl)):
        u=U[sel].copy(); u[...,1]=u[...,1]*2-(1 if nom=='haies-soleil' else 0); meta['quads'][nom]=[int(sel.sum()),1]; ecrit(pos(Q[sel])); ecrit(np.rint(u*2048).astype('<i2')); ecrit(np.rint(np.concatenate([f[sel],np.ones((int(sel.sum()),4,1))],-1)/1.5*255).clip(0,255).astype('u1'))
    herbes=vegetal.lieux(batir.H,batir.X,batir.C,batir.nom,batir.trees); Q2,U2,K=vegetal.cartes(herbes)
    pts=Q.reshape(-1,3); fl=f.reshape(-1,3); from_=__import__('scipy.spatial',fromlist=['cKDTree']).cKDTree(pts); _,i=from_.query(K[...,1:].reshape(-1,3)); fh=fl[i].reshape(*K.shape[:2],3)
    ls=lire(sol,(K[...,1]-(-40))/90,(K[...,2]-(-47))/90)/np.array([1.62,1.56,1.52]); x,y=K[...,1],K[...,2]; site=(x>-4.6)&(x<16.5)&(y>-5.4)&(y<14.06)
    # Sur le chantier, seules les haies nord et est font de l'ombre au sol le long des bords.
    d=np.minimum((16.44-x)/.783,(14.-y)/.622); ls=np.where(site[...,None],np.interp(d,[1.36,1.52],[.36,.95])[...,None],np.maximum(ls,.16)); c=np.where((K[...,0]>0)[...,None],fh,ls); c=np.clip(c,.1,1.3)
    meta['quads']['feuilles']=[len(Q2),1]; ecrit(pos(Q2)); ecrit(np.rint(U2*2048).clip(-32768,32767).astype('<i2')); ecrit(np.rint(np.concatenate([c,np.ones((*c.shape[:2],1))],-1)/1.5*255).clip(0,255).astype('u1'))
    for a in('visite','releve'):
        m=retrait.masque(a); d=np.flatnonzero(np.diff(np.r_[0,m.astype(int),0])).reshape(-1,2); meta['retrait'][a]=[[int(x),int(y-x)] for x,y in d]
    data=b''.join(blocs)
    with gzip.GzipFile(D+'voisinage.dat','wb',compresslevel=9,mtime=0) as f_: f_.write(data)
    json.dump(meta,open(D+'voisinage.json','w'),separators=(',',':')); print(meta['quads'],'brut',len(data)//1024,'ko, compressé',os.path.getsize(D+'voisinage.dat')//1024,'ko')
if __name__=='__main__':
    q=sys.argv[1:] or ['textures','lumieres']
    if 'textures' in q: textures()
    paquet(*lumieres())

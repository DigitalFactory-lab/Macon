"""Débruite et assemble la lumière du chantier pour l'appli : chantier/lumiere-*.webp et .dat."""
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from chemins import *
import numpy as np, gzip, os, json, cv2, pyoidn
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter
import geo
O=SORTIE; D=VR+'chantier/'; os.makedirs(D,exist_ok=True); PORTEE=2.25
SKY=np.array([.48,.555,.665]); DIRECT=np.array([1.62,1.43,1.22])
def comble(a,vide):
    i=distance_transform_edt(vide,return_distances=False,return_indices=True); return a[i[0],i[1]]
def carte(asset,g):
    A=np.load(O+f'carte-{asset}.npy')[...,:3]; S=np.load(O+f'soleil-{asset}.npy'); H,W=S.shape; dedans=np.zeros((H,W),bool)
    for c in g['cartes']: dedans[max(0,c['py']-3):c['py']+c['ph']+3,max(0,c['px']-3):c['px']+c['pw']+3]=True
    vide=A.sum(-1)<.006; A=comble(A,vide); S=comble(S,vide); degage(g,A,S)
    # Le ciel et les rebonds sont lissés par le débruiteur ; le bord des ombres du soleil garde sa netteté.
    ciel=np.maximum(A-S[...,None]*DIRECT,.0).astype(np.float32); ciel=np.ascontiguousarray(pyoidn.denoise(ciel,hdr=True,filter_type='RTLightmap')); S=cv2.bilateralFilter(S.astype(np.float32),5,.12,1.1)
    L=ciel+S[...,None]*DIRECT; L=remonte(L,ciel); L,S=salissures(g,L,S); L[~dedans]=0; S=np.where(dedans,S,0)
    return L,S
def degage(g,A,S):
    """Dessus d'une planche posée par terre : il partage sa place dans la carte avec la terre qu'il cache, d'où des taches
    sombres au bord libre. Le bord reprend la lumière mesurée un peu plus loin sur la même planche."""
    k=np.flatnonzero((g['nom']=='bois')&(g['num']>=0)&(g['n'][:,2]>.9)); k=[t for t in k if g['cartes'][g['num'][t]]['genre']=='terrain']
    for t in k[::2]:
        c=g['cartes'][g['num'][t]]; q=np.unique(np.round(np.concatenate([g['uv'][t],g['uv'][t+1]])*c['r'],2),axis=0)+[c['px'],c['py']]; d=np.linalg.norm(q-q[0],axis=1); o=np.argsort(d); a,b,e=q[0],q[o[1]],q[o[2]]; l,w=d[o[2]],d[o[1]]
        if l<3*w: continue
        ul,uw=(e-a)/l,(b-a)/w; x0,y0=np.floor(q.min(0)-3).astype(int); x1,y1=np.ceil(q.max(0)+4).astype(int); X,Y=np.meshgrid(np.arange(x0,x1),np.arange(y0,y1)); P=np.stack([X,Y],-1)-a; s,v=P@ul,P@uw
        def lu(M,s_,v_): z=a+s_[...,None]*ul+v_[...,None]*uw; return cv2.remap(M.astype(np.float32),z[...,0].astype(np.float32),z[...,1].astype(np.float32),cv2.INTER_LINEAR)
        m=np.linspace(.1,.9,40)*l; bas,haut=[lu(S,m[None],np.full((1,40),f*w)).mean() for f in(.36,.64)]
        if haut>bas: v=w-v; sens=lambda f:w-f
        else: sens=lambda f:f
        ici=(v>-1.6)&(v<.30*w)&(s>-1)&(s<l+1); s_=np.clip(s,1,l-1); f=sens(np.full(s.shape,.37*w))
        for M in(A,S): n=lu(M,s_,f); M[y0:y1,x0:x1][ici]=n[ici]
        print('planche dégagée',g['X'][t].mean(0).round(2),int(ici.sum()),'points')
def salissures(g,L,S):
    """Vie du chantier, rangée dans la carte de lumière : terre humide, poussière de ciment, passages, taches. Rien ne se répète."""
    r=np.random.default_rng(77)
    def bruit(h,w,px,s):
        s=s*px; f=max(1,int(s/3)); a=gaussian_filter(r.normal(0,1,(h//f+8,w//f+8)),s/f,mode='nearest'); a=(a-a.mean())/a.std(); return cv2.resize(a.astype(np.float32),((w//f+8)*f,(h//f+8)*f),interpolation=cv2.INTER_CUBIC)[:h,:w]
    for c in g['cartes']:
        if c['genre']=='rect': continue
        x0,y0,w,h,px=c['px'],c['py'],c['pw'],c['ph'],c['r']; X,Y=np.meshgrid(np.arange(w)/px,np.arange(h)/px); B=lambda s:bruit(h,w,px,s); M=np.ones((h,w,3))
        tache=lambda cx,cy,ra,am:np.clip(1.25-np.hypot(X-cx,Y-cy)/ra+am*fin,0,1)
        def sentier(pts,larg):
            im=np.zeros((h,w),np.float32); q=np.array(pts,float); t=np.linspace(0,1,60); n=len(q)-1; from math import comb
            C=sum(comb(n,i)*(1-t)[:,None]**(n-i)*t[:,None]**i*q[i] for i in range(n+1)); cv2.polylines(im,[np.rint(C*px*16).astype(np.int32).reshape(-1,1,2)],False,1.,max(1,int(larg*px)),cv2.LINE_AA,4); return im
        if c['genre']=='terrain':
            X+=c['o'][0]; Y+=c['o'][1]; fin=.35*B(.16)+.25*B(.05); m=1+.070*B(.30)+.085*B(1.0)+.030*B(.08); hum=np.maximum(tache(8.3,10.9,1.15,.9),.8*tache(7.3,9.6,.7,.9)); hum=np.maximum(hum,.55*np.clip(B(.8)-1.25,0,1)); pou=tache(5.8,10.5,1.0,.8)*(1-hum)
            M*=m[...,None]; M*=1-hum[...,None]*np.array([.30,.27,.24]); M*=1+pou[...,None]*np.array([.10,.16,.26]); bord=np.clip(1-np.minimum(np.minimum(16.44-X,14-Y),X+4.5)/.9,0,1)*np.clip(.6+.4*fin,0,1); M*=1-.16*bord[...,None]
        elif c['genre']=='plan':
            fin=.35*B(.12)+.25*B(.04); M*=(1+.040*B(.45)+.050*B(1.5)+.016*B(.07))[...,None]; eau=np.clip(B(.55)-1.15,0,.35)/.35; M*=1-.085*eau[...,None]
            roue=np.maximum(sentier([(7.55,9.2),(7.4,8.2),(6.3,8.3),(5.35,7.6)],.05),sentier([(7.62,9.2),(7.6,7.2),(8.9,6.4),(9.6,4.6)],.05)); roue=gaussian_filter(roue,1.2)*np.clip(.55+.45*np.sin((X+Y)*2*np.pi/.035),.25,1)*np.clip(.75+.5*fin,0,1); M*=1-roue[...,None]*np.array([.16,.19,.23])
            for cx,cy,ra,k in((7.6,8.6,.7,130),(9.2,4.6,.8,90),(4.2,7.9,.9,90),(9.9,7.8,.8,80),(2.2,1.0,1.0,60),(6.0,3.9,.9,60)): # gouttes de mortier
                p=np.column_stack([r.normal(cx,ra*.6,k),r.normal(cy,ra*.6,k)]); im=np.zeros((h,w),np.float32)
                for (a,b),q in zip(p,.003+.011*r.uniform(0,1,k)**2.2): cv2.ellipse(im,(int(a*px*16),int(b*px*16)),(int(q*px*16),int(q*px*r.uniform(.6,1)*16)),r.uniform(0,180),0,360,1.,-1,cv2.LINE_AA,4)
                M*=1+im[...,None]*np.array([-.13,-.13,-.12])*(1 if k%20 else -.7)
        elif c['genre']=='rue':
            X+=c['o'][0]; Y+=c['o'][1]; route=(Y>-13.25)&(Y<-7.25); fin=.3*B(.25)+.3*B(.1); M*=(1+.040*B(.7)+.055*B(2.6))[...,None]; m=np.ones((h,w))
            for yc in(-11.75,-8.75): m+=.035*(np.exp(-((Y-yc-.75)/.22)**2)+np.exp(-((Y-yc+.75)/.22)**2))-.07*np.exp(-((Y-yc)/.28)**2)*np.clip(.6+.5*fin,0,1)
            for a,b,e,f_ in((-9.2,-6.1,-12.7,-11.3),(14.2,19.6,-9.5,-8.1),(24.1,25.6,-12.2,-10.9)): d=np.minimum(np.minimum(X-a,b-X),np.minimum(Y-e,f_-Y)); m-=.13*np.clip(d*px+.5,0,1)+.16*np.exp(-(d/.03)**2)
            m-=.12*np.clip(1-np.minimum(Y+13.25,-7.25-Y)/.30,0,1)*np.clip(.7+.5*fin,0,1); M*=np.where(route,m,1)[...,None]
            boue=np.zeros((h,w),np.float32)
            for dx in(0,1.75): boue=np.maximum(boue,sentier([(7.0+dx+32,9.6),(7.0+dx+32,6.4),(9.0+dx*.6+32,4.9-dx*.5),(16.+32,4.6-dx*.62)],.26))
            boue=gaussian_filter(boue,2.2)*np.clip(1.15-(X-7.5)/7.5,0,1)*np.clip(.55+.75*fin,0,1); M*=1+boue[...,None]*np.array([.55,.22,-.10])
        elif c['genre']=='mur':
            fin=.3*B(.12)+.2*B(.04); m=1+.030*B(.22)+.045*B(.8); m*=1-.13*np.exp(-Y/.10)*np.clip(.7+.6*fin,0,1.2); M*=m[...,None]*(1+.018*B(1.2)[...,None]*np.array([1,.2,-1.]))
        e=(slice(y0,y0+h),slice(x0,x0+w)); L[e]*=M; S[e]*=M.mean(-1)
    return L,S
def remonte(L,ciel): return L+SKY*.10*np.clip(ciel.mean(-1,keepdims=True)/.25,0,1)
def ajuste(g,mes):
    """Lumière aux sommets qui restitue au mieux les points mesurés. Un point enfermé dans la matière ne compte pas."""
    from scipy.sparse import coo_matrix, diags; from scipy.sparse.linalg import cg
    S=g['sommets']; X=g['X'][S]; N=g['N']; I,B,P,M=geo.mesures(X,g['n'][S],N); k=len(S); assert len(I)==len(mes)
    cle=np.column_stack([np.round(X.reshape(-1,3)*2000),np.round(N.reshape(-1,3)*6)]).astype(int); _,v=np.unique(cle,axis=0,return_inverse=True); v=v.reshape(k,3); nv=v.max()+1
    ok=mes[:,:3].sum(1)>.004; nb=np.bincount(I[ok],minlength=k); moy=np.stack([np.bincount(I[ok],mes[ok,c],minlength=k) for c in range(4)],-1)/np.maximum(nb,1)[:,None]
    r=np.repeat(np.arange(ok.sum()),3); A=coo_matrix((B[ok].ravel(),(r,v[I[ok]].ravel())),(ok.sum(),nv)).tocsr(); vis=nb>0; lam=.06; c=v[vis].ravel(); D=np.bincount(c,minlength=nv)*lam; F=A.T@A+diags(D+1e-6)
    sol=np.zeros((nv,4)); pre=diags(1/F.diagonal())
    for j in range(4): b=A.T@mes[ok,j]+lam*np.bincount(c,np.repeat(moy[vis,j],3),minlength=nv); sol[:,j],info=cg(F,b,x0=pre@b,rtol=1e-5,maxiter=400,M=pre)
    haut=np.zeros((nv,4)); np.maximum.at(haut,v[I[ok]].ravel(),np.repeat(mes[ok],3,0)); sol=np.clip(sol,0,haut*1.12+1e-6); print('sommets distincts',nv,'triangles enfermés',int((~vis).sum())); return sol[v],vis
def oct_(n):
    n=n/np.maximum(np.abs(n).sum(-1,keepdims=True),1e-9); x,y=n[...,0],n[...,1]; s=lambda v:np.where(v>=0,1.,-1.); a=np.where(n[...,2]<0,(1-np.abs(y))*s(x),x); b=np.where(n[...,2]<0,(1-np.abs(x))*s(y),y); return np.stack([a,b],-1)
def main(asset):
    g=geo.prepare(asset); geo.tailles(g['cartes']); geo.range_(g['cartes']); W,H=geo.LARG,geo.HAUT; L,S=carte(asset,g)
    im=np.zeros((H,W,4),np.uint8); im[...,:3]=np.rint(np.clip(L[::-1]/PORTEE,0,1)**(1/2.2)*255); im[...,3]=np.rint(np.clip(S[::-1],0,1)*255); im[im[...,3]<3,3]=0
    # Un canal alpha nul efface la couleur dans certains décodeurs : on garde 1 au minimum.
    dedans=im[...,:3].any(-1); im[dedans&(im[...,3]==0),3]=1
    Image.fromarray(im,'RGBA').save(D+f'lumiere-{asset}.webp',quality=86,alpha_quality=80,method=5,exact=True)
    X=g['X']; T=len(X); genre=np.where(g['num']>=0,1,2); genre[g['hors']]=0; genre[g['aire']<=1e-9]=0
    uv=np.zeros((T,3,2)); px=np.array([(c['px'],c['py'],c['r'],c['tourne']) for c in g['cartes']]); m=genre==1; k=px[g['num'][m]]; a=g['uv'][m]; a=np.where((k[:,3]>0)[:,None,None],a[...,::-1],a); uv[m]=(a*k[:,2][:,None,None]+k[:,None,:2]+.5)/[W,H]
    lum,vis=ajuste(g,np.load(O+f'sommets-{asset}.npy'))
    # Faces noyées dans la maçonnerie. Celles qui affleurent dans le creux d'un joint prennent, sur ce bord, une part de
    # la lumière du parement voisin. Les autres ne se voient jamais : inutile de les dessiner.
    from scipy.spatial import cKDTree
    s_i=g['sommets']; mc=np.flatnonzero(m&(np.abs(g['n'][:,2])<.5)); uvc=uv[mc].reshape(-1,2); px_=np.clip((uvc*[W,H]).astype(int),0,[W-1,H-1]); lc=np.concatenate([L[px_[:,1],px_[:,0]],S[px_[:,1],px_[:,0]][:,None]],-1)
    vus=np.flatnonzero(vis); P=np.concatenate([X[mc].reshape(-1,3),X[s_i[vus]].reshape(-1,3)]); V_=np.concatenate([lc,lum[vus].reshape(-1,4)]); noye=np.flatnonzero(~vis); d,j=cKDTree(P).query(X[s_i[noye]].reshape(-1,3),distance_upper_bound=.012); pres=np.isfinite(d); val=np.zeros((len(d),4)); val[pres]=V_[j[pres]]*[.50,.50,.50,.30]; lum[noye]=val.reshape(-1,3,4); borde=pres.reshape(-1,3).any(1); print('noyées',len(noye),'dont visibles par un bord',int(borde.sum()))
    if asset=='visite': genre[s_i[noye[~borde]]]=0
    c_,s_=lum[...,:3],lum[...,3]; ciel=np.maximum(c_-s_[...,None]*DIRECT,0); L2=remonte(c_,ciel); v=np.concatenate([np.clip(L2/PORTEE,0,1)**.5,np.clip(s_,0,1)[...,None]],-1)
    s=g['sommets']; ordre=np.full(T,-1); ordre[s]=np.arange(len(s)); w=np.flatnonzero(genre==2); v=v[ordre[w]]; N=oct_(g['N'][ordre[w]][...,[0,2,1]]*[1,1,-1])
    plan=lambda a:a.reshape(len(a),-1).T.copy()   # octets rangés par canal : le fichier se compresse mieux
    U=np.rint(np.clip(uv[m],0,1)*65535).astype('<u2').view('u1').reshape(m.sum(),12)
    blocs=[np.uint32(T).tobytes(),genre.astype('u1').tobytes(),plan(U).tobytes(),plan(np.rint(v*255).astype('u1')).tobytes(),plan(np.rint(N*127).astype('i1').view('u1')).tobytes()]
    with gzip.GzipFile(D+f'lumiere-{asset}.dat','wb',compresslevel=9,mtime=0) as f: f.write(b''.join(blocs))
    print(asset,'cartes',int(m.sum()),'sommets',len(w),{f:os.path.getsize(D+f)//1024 for f in os.listdir(D)})
if __name__=='__main__': main(sys.argv[1] if len(sys.argv)>1 else 'visite')

"""Terre de chantier et blocs de béton : vraies reliefs vus de face, éclairés d'un côté par le soleil, de l'autre par le ciel.
Chaque image est divisée par la lumière reçue à plat : l'appli les mélange selon la carte des ombres.
python3 sols.py -- terre|bloc pixels échantillons"""
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from chemins import *
from commun import *
import time, pyoidn
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
O=SORTIE
def bruit(rng,n,L,court,long_,pente=1.):
    """Bruit répétable, longueurs d'onde entre court et long_ (m), écart type 1."""
    f=np.fft.fftfreq(n,L/n); k=np.hypot(*np.meshgrid(f,f)); a=np.zeros_like(k); m=(k>1/long_)&(k<1/court); a[m]=k[m]**-pente
    z=np.fft.ifft2(np.fft.fft2(rng.normal(size=(n,n)))*a).real; return (z-z.mean())/z.std()
def nappe(Z,Tt,L,mat,bord=.05):
    """Maillage d'un relief répétable, débordant de la tuile pour que les ombres se raccordent."""
    n=len(Z); b=int(n*bord); i=np.arange(-b,n+b+1); X,Y=np.meshgrid(i*L/n,i*L/n); J=i%n; z=Z[np.ix_(J,J)]; c=Tt[np.ix_(J,J)]; m=len(i); q=np.arange(m*m).reshape(m,m)[:-1,:-1]
    return maillage('Nappe',np.column_stack([X.ravel(),Y.ravel(),z.ravel()]),np.stack([q,q+1,q+m+1,q+m],-1).reshape(-1,4),mat,teinte=c.reshape(-1,3),lisse=True)
def galets(rng,P,taille,teinte,mat,L,enfoui=.35,plat=(.45,.8),bosse=.16,subd=2,vif=False):
    """Pierres irrégulières posées en P (n,3), fusionnées en un seul maillage, doublées aux bords de la tuile."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subd,radius=1.); o=bpy.context.active_object; v0=np.array([v.co[:] for v in o.data.vertices]); f0=np.array([p.vertices[:] for p in o.data.polygons]); bpy.data.objects.remove(o)
    n=len(P); k=8; var=[]
    for _ in range(k): g=rng.normal(size=(5,3)); g/=np.linalg.norm(g,axis=1,keepdims=True); d=np.ones(len(v0)); 
    for _ in range(k):
        g=rng.normal(size=(7,3)); g/=np.linalg.norm(g,axis=1,keepdims=True); h=rng.uniform(.55,.95,7); s=v0@g.T; r=np.min(np.where(s>.05,h/np.maximum(s,.05),9.),axis=1); var.append(v0*np.minimum(r,1.)[:,None]*(1+rng.normal(0,bosse*.25,(len(v0),1))))   # facettes taillées puis adoucies
    var=np.array(var); q=rng.integers(k,size=n); e=np.column_stack([rng.uniform(.75,1.25,n),rng.uniform(.65,1.1,n),rng.uniform(*plat,n)])*taille[:,None]
    a=rng.uniform(0,2*np.pi,n); t1=rng.normal(0,.25,n); t2=rng.normal(0,.25,n); V=var[q]*e[:,None]*.5
    def rot(V,a,i,j): c,s=np.cos(a)[:,None],np.sin(a)[:,None]; W=V.copy(); W[...,i]=V[...,i]*c-V[...,j]*s; W[...,j]=V[...,i]*s+V[...,j]*c; return W
    V=rot(rot(rot(V,t1,1,2),t2,0,2),a,0,1); V=V+P[:,None]+np.array([0,0,1.])*(e[:,2]*(.5-enfoui))[:,None,None]
    VV=[];TT=[]; m=.04
    for dx in(-1,0,1):
        for dy in(-1,0,1):
            w=P[:,:2]+[dx*L,dy*L]; s=((w>-m*L)&(w<L*(1+m))).all(1)
            if s.any(): VV.append(V[s]+[dx*L,dy*L,0]); TT.append(teinte[s])
    V=np.concatenate(VV); T=np.concatenate(TT); F=f0[None]+np.arange(len(V))[:,None,None]*len(v0); maillage('Pierres',V.reshape(-1,3),F.reshape(-1,3),mat,teinte=np.repeat(T,len(v0),0),lisse=subd>1 and not vif)
def lire(Z,x,y,L): n=len(Z); return map_coordinates(Z,[y/L*n%n,x/L*n%n],order=1,mode='grid-wrap')
def terre():
    L=2.4; n=1400; rng=np.random.default_rng(17); mat=matiere('Terre',rugosite=1.,attribut='teinte',reflet=.08)
    Z=.0065*bruit(rng,n,L,.16,1.2,1.3)+.0034*bruit(rng,n,L,.03,.16,1.2)
    # Plaques lissées par les bottes et les roues, entre des zones restées meubles.
    meuble=1/(1+np.exp(-2.6*(bruit(rng,n,L,.22,1.0,1.2)+.35*bruit(rng,n,L,.05,.2,1.)-.1))); r_=.22+.78*meuble
    # Mottes écrasées : bosses à fond plat, séparées par des creux, là où la terre a été tassée.
    m=bruit(rng,n,L,.018,.07,1.); Z+=(.0034*np.tanh(1.4*m)+.0014*bruit(rng,n,L,.007,.02,.8))*r_
    # Argile sèche : fentes de retrait dans les plaques lissées.
    from scipy.spatial import cKDTree
    k=int((L/.062)**2); g=rng.uniform(0,L,(k,2)); G=np.concatenate([g+[a,b] for a in(-L,0,L) for b in(-L,0,L)]); dv=.010*np.stack([bruit(rng,n,L,.02,.09,1.),bruit(rng,n,L,.02,.09,1.)],-1); i_=np.arange(n)*L/n; qx,qy=np.meshgrid(i_,i_); d2,_=cKDTree(G).query(np.stack([qx+dv[...,0],qy+dv[...,1]],-1).reshape(-1,2),k=2); fente=np.exp(-((d2[:,1]-d2[:,0]).reshape(n,n)/.0021)**2)*np.clip(1.25-meuble*2.6+.5*bruit(rng,n,L,.06,.3,1.),0,1); Z-=.0042*fente
    # Empreintes de semelles, effacées par le passage.
    x,y=np.meshgrid(np.arange(n)*L/n,np.arange(n)*L/n)
    for _ in range(9):
        cx,cy,a=rng.uniform(0,L),rng.uniform(0,L),rng.uniform(0,2*np.pi); dx=(x-cx+L/2)%L-L/2; dy=(y-cy+L/2)%L-L/2; u=dx*np.cos(a)+dy*np.sin(a); v=-dx*np.sin(a)+dy*np.cos(a); larg=.046+.012*np.cos((u+.02)*13); d=np.maximum(np.abs(u)/.145,np.abs(v)/larg); w=1/(1+np.exp(np.minimum((d-1)*22,60))); cr=.5+.5*np.sign(np.sin(u*2*np.pi/.026)); talon=np.where((u<-.045)&(u>-.075),0,1); Z+=-w*talon*(.0050+.0030*cr)*rng.uniform(.45,.9)+.0016*np.exp(-((d-1.12)/.12)**2)
    hum=bruit(rng,n,L,.25,2.4,1.5); fin=bruit(rng,n,L,.006,.05,.6); cr=np.clip((Z-gaussian_filter(Z,18,mode='wrap'))/.004,-1.5,1.5)
    sec=np.clip(.50+.055*hum+.075*fin+.10*cr-.10*(meuble-.5)-.45*fente,0,1)[...,None]; c=np.array([.112,.066,.036])*(1-sec)+np.array([.300,.196,.112])*sec; c*=np.exp(.07*bruit(rng,n,L,.004,.012,.2))[...,None]; nappe(Z,c,L,mat)
    def sur(k): p=rng.uniform(0,L,(k,2)); return np.column_stack([p,lire(Z,p[:,0],p[:,1],L)])
    def pal(k,cols,var=.16): c=np.array(cols)[rng.integers(len(cols),size=k)]; return c*np.exp(rng.normal(0,var,(k,1)))*np.exp(rng.normal(0,.05,(k,3)))
    ter=[(.205,.130,.074),(.165,.100,.056),(.255,.168,.098)]; pie=[(.27,.25,.215),(.20,.188,.172),(.33,.305,.262),(.24,.18,.125),(.145,.14,.136),(.28,.22,.15)]
    k=30000; galets(rng,sur(k),rng.uniform(.0022,.0055,k),pal(k,ter),mat,L,.30,(.6,.95),.2,1)
    k=5200; galets(rng,sur(k),.0055+.013*rng.uniform(0,1,k)**2.2,pal(k,ter),mat,L,.38,(.5,.8),.22,2)
    k=6500; galets(rng,sur(k),rng.uniform(.0028,.0075,k),pal(k,pie),mat,L,.42,(.5,.8),.15,1)
    k=1500; galets(rng,sur(k),.008+.014*rng.uniform(0,1,k)**2,pal(k,pie),mat,L,.50,(.42,.7),.15,2)
    k=120; galets(rng,sur(k),.020+.024*rng.uniform(0,1,k)**1.8,pal(k,pie),mat,L,.58,(.4,.62),.14,3)
    k=70; galets(rng,sur(k),rng.uniform(.006,.016,k),pal(k,[(.30,.105,.06),(.35,.14,.08)]),mat,L,.45,(.35,.6),.2,2)   # éclats de brique
    return L
def gravier():
    """Empierrement de l'accès : concassé calcaire serré dans ses fines, roulé."""
    L=1.2; n=1100; rng=np.random.default_rng(29); mat=matiere('Pierre',rugosite=1.,attribut='teinte',reflet=.12)
    Z=.0035*bruit(rng,n,L,.05,.6,1.2)+.0011*bruit(rng,n,L,.006,.03,.7); c=np.array([.30,.275,.235])*np.exp(.10*bruit(rng,n,L,.08,1.2,1.2)+.10*bruit(rng,n,L,.004,.012,.2))[...,None]; nappe(Z,c,L,mat)
    def sur(k): p=rng.uniform(0,L,(k,2)); return np.column_stack([p,lire(Z,p[:,0],p[:,1],L)])
    cal=[(.32,.31,.29),(.27,.265,.25),(.37,.355,.33),(.215,.212,.207),(.245,.25,.255),(.30,.28,.245)]
    pal=lambda k,v=.14:np.array(cal)[rng.integers(6,size=k)]*np.exp(rng.normal(0,v,(k,1)))*np.exp(rng.normal(0,.010,(k,3)))
    for k,a,b,e,sd in((24000,.0018,.0050,.35,1),(7500,.005,.011,.40,2),(4200,.011,.021,.46,2),(1100,.020,.034,.55,2)): galets(rng,sur(k),a+(b-a)*rng.uniform(0,1,k)**1.3,pal(k),mat,L,e,(.45,.8),.10,sd,True)
    return L
def bloc():
    L=1.025; n=1500; rng=np.random.default_rng(5); mat=matiere('Beton',rugosite=1.,attribut='teinte',reflet=.10)
    Z=np.full((n,n),-.0016)+.00035*bruit(rng,n,L,.004,.02,.6); T=np.full((n,n,3),.215); px=n/L
    # Granulats serrés de 1,5 à 7 mm, pris dans le ciment et arasés par le moule ; il manque un grain de temps en temps.
    for r0,r1,k in((.0030,.0042,5200),(.0019,.0030,26000),(.0010,.0019,90000)):
        for r in np.linspace(r0,r1,6):
            m=k//6; R=int(np.ceil(r*px))+1; d=np.arange(-R,R+1); dx,dy=np.meshgrid(d,d); cx=rng.uniform(0,n,m); cy=rng.uniform(0,n,m); ix=np.floor(cx).astype(int); iy=np.floor(cy).astype(int); ex=rng.uniform(.75,1.2,m); an=rng.uniform(0,np.pi,m); zc=np.minimum(rng.normal(-r*.82,.00042,m),-r*.55); ton=np.exp(rng.normal(0,.13,m))
            for s in range(0,m,4000):
                e=slice(s,s+4000); ux=dx[None]+ix[e,None,None]-cx[e,None,None]; uy=dy[None]+iy[e,None,None]-cy[e,None,None]; c,si=np.cos(an[e])[:,None,None],np.sin(an[e])[:,None,None]; u=(ux*c+uy*si)*ex[e,None,None]; v=(-ux*si+uy*c)/ex[e,None,None]
                h=zc[e,None,None]+np.sqrt(np.maximum(r*r-(u*u+v*v)/px**2,0)); ok=(u*u+v*v)/px**2<r*r; I=(iy[e,None,None]+dy[None])%n; J=(ix[e,None,None]+dx[None])%n; flat=(I*n+J)[ok]; hv=h[ok]; tv=np.broadcast_to(ton[e,None,None],h.shape)[ok]; o=np.argsort(hv,kind='stable'); flat,hv,tv=flat[o],hv[o],tv[o]; zz=Z.ravel(); tt=T.reshape(-1,3); mieux=hv>zz[flat]; zz[flat[mieux]]=hv[mieux]; tt[flat[mieux]]=.225*tv[mieux][:,None]
    # Bulles et grains arrachés : trous irréguliers de 3 à 9 mm.
    trou=np.zeros((n,n)); bord=bruit(rng,n,L,.002,.008,.4)
    for r,x0,y0,p0 in zip(.0013+.0034*rng.uniform(0,1,1500)**2.6,rng.uniform(0,n,1500),rng.uniform(0,n,1500),rng.uniform(.5,1.,1500)):
        R=int(r*px*1.7)+2; j=np.arange(int(y0)-R,int(y0)+R+1); i=np.arange(int(x0)-R,int(x0)+R+1); dd=np.hypot((i[None]-x0),(j[:,None]-y0))/px/r; J=np.ix_(j%n,i%n); trou[J]=np.maximum(trou[J],np.clip(1.15-dd-.16*bord[J],0,.75)*r*1.7*p0)
    Z=np.minimum(gaussian_filter(Z,.8,mode='wrap'),.00025+.0002*bruit(rng,n,L,.01,.06,1.)); g=bruit(rng,n,L,.05,.8,1.2); creux=np.clip((Z+.0016)/.0016,0,1)
    T=gaussian_filter(T,(.8,.8,0),mode='wrap')*(1+.075*g+.05*bruit(rng,n,L,.012,.05,.7))[...,None]*(.80+.20*creux)[...,None]*np.array([1.03,1.0,.955]); nappe(Z-trou,T*(1-.30*np.clip(trou/.002,0,1))[...,None],L,mat); return L
def rend(L,px,spp,soleil):
    s=bpy.context.scene; s.render.resolution_x=s.render.resolution_y=px; s.cycles.samples=spp; s.cycles.use_denoising=False; s.cycles.use_adaptive_sampling=False; s.render.image_settings.file_format='OPEN_EXR'; s.render.image_settings.color_depth='32'
    s.world.node_tree.nodes['Background'].inputs['Strength'].default_value=0 if soleil else 1
    for o in bpy.data.objects:
        if o.type=='LIGHT': o.hide_render=not soleil
    f=O+f'tmp-{int(soleil)}.exr'; rendre(f); im=bpy.data.images.load(f); im.colorspace_settings.name='Non-Color'; a=np.empty(px*px*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(px,px,4)[::-1,:,:3].copy(); bpy.data.images.remove(im); return pyoidn.denoise(np.ascontiguousarray(a),hdr=True)
if __name__=='__main__':
    a=sys.argv[sys.argv.index('--')+1:]; nom,px,spp=a[0],int(a[1]),int(a[2]); t=time.time(); s=scene(px,px,spp); s.cycles.max_bounces=4; L={'terre':terre,'bloc':bloc,'gravier':gravier}[nom](); print('géométrie',round(time.time()-t),'s',flush=True)
    lamp=[o for o in bpy.data.objects if o.type=='LIGHT'][0]; lamp.data.angle=math.radians(1.)
    if nom=='bloc': # Façade au soleil : il vient de la droite et du haut, à 45 degrés environ.
        from mathutils import Vector
        d=unit([.70,.92,.58]); lamp.rotation_quaternion=Vector(d).to_track_quat('Z','Y'); nl=d[2]
    else: nl=SUN[2]
    ortho((L/2,L/2,2),(L/2,L/2,0),L,haut=(0,1,0))
    A=rend(L,px,spp,True)/(np.array(DIRECT)*nl); B=rend(L,px,spp,False)/np.array(SKY); np.savez_compressed(O+f'{nom}.npz',soleil=A.astype('f2'),ombre=B.astype('f2')); print(nom,'moyennes',A.mean((0,1)).round(3),B.mean((0,1)).round(3),round(time.time()-t),'s',flush=True)
    v=lambda x:Image.fromarray((np.clip(x*2.2,0,1)**(1/2.2)*255).astype('u1')); v(A).save(O+nom+'-soleil.png'); v(B).save(O+nom+'-ombre.png')

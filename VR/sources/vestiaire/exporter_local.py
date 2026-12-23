"""Assemble les fichiers du vestiaire : VR/local/lumiere.webp, lumiere.dat, reflet.webp, contacts.webp, matieres.webp.
python3 exporter_local.py [lumiere] [reflet] [contacts] [matieres]"""
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from dossiers import *
import numpy as np, gzip, json, os, cv2
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter
import geo_local as L
O=L.D; D=VR+'local'+os.sep; os.makedirs(D,exist_ok=True); PORTEE=2.25; DIRECT=np.array([1.62,1.43,1.22]); quoi=sys.argv[1:] or ['lumiere','reflet','contacts','matieres']; ECH=.833
K=float(os.environ.get('APPOINT',1.25))   # force de la lumière d'appoint, calculée à part
def total(nom):
    a=np.load(O+nom+'.npy'); f=O+nom+'-appoint.npy'
    if os.path.exists(f): b=np.load(f); a[...,:3]+=K*b[...,:3]
    else: print('sans appoint :',nom)
    return a
def comble(a,vide): i=distance_transform_edt(vide,return_distances=False,return_indices=True); return a[i[0],i[1]]
if 'lumiere' in quoi:
    import pyoidn; from exporter_chantier import ajuste
    g=L.prepare(); assert L.range_(g['cartes'],ECH); A=total('carte'); S=np.load(O+'soleil.npy'); H,W=S.shape; dedans=np.zeros((H,W),bool); C=np.zeros((H,W,3)); Z=np.zeros((H,W))
    ciel=np.maximum(A-S[...,None]*DIRECT,0)
    # Chaque face est débruitée à part : rien ne bave d'une face à sa voisine dans la carte.
    for c in g['cartes']:
        x0,y0,w,h=c['px'],c['py'],c['pw'],c['ph']; q=ciel[y0:y0+h,x0:x0+w].astype(np.float32); s=S[y0:y0+h,x0:x0+w].astype(np.float32); vide=q.sum(-1)<.0015
        if vide.all(): c['noir']=True; continue
        q=comble(q,vide) if vide.any() else q; m=12 if min(w,h)>12 else 0
        if min(w,h)>12: p=np.pad(q,((m,m),(m,m),(0,0)),mode='edge'); q=pyoidn.denoise(np.ascontiguousarray(p),hdr=True,filter_type='RTLightmap')[m:-m,m:-m]; s=cv2.bilateralFilter(np.ascontiguousarray(s),5,.12,1.1)
        else:                     # bandes étroites : moyenne en travers, lissage en long
            q=np.repeat(q.mean(0,keepdims=True),h,0) if h<=6 else gaussian_filter(q,(1.2,0,0)); q=gaussian_filter(q,(0,2.5,0),mode='nearest')
        C[y0-2:y0+h+2,x0-2:x0+w+2]=np.pad(q,((2,2),(2,2),(0,0)),mode='edge'); Z[y0-2:y0+h+2,x0-2:x0+w+2]=np.pad(s,2,mode='edge'); dedans[y0-2:y0+h+2,x0-2:x0+w+2]=True
    M=np.ones((H,W,3))
    # Vie du lieu : terre ramenée par la porte, passages vers le banc et les casiers, plinthes un peu ternies.
    r=np.random.default_rng(5)
    def bruit(h,w,px,s): s=s*px; f=max(1,int(s/3)); a=gaussian_filter(r.normal(0,1,(h//f+8,w//f+8)),s/f,mode='nearest'); a=(a-a.mean())/a.std(); return cv2.resize(a.astype(np.float32),((w//f+8)*f,(h//f+8)*f),interpolation=cv2.INTER_CUBIC)[:h,:w]
    for c in g['cartes'][:6]:
        x0,y0,w,h=c['px'],c['py'],c['pw'],c['ph']; px=c['ru']; t=c['tourne']; gw,gh=(h,w) if t else (w,h); X,Y=np.meshgrid(np.arange(gw)/px+c['o'][c['a']],np.arange(gh)/px+c['o'][c['h']]); m=np.ones((gh,gw,3)); B=lambda s:bruit(gh,gw,px,s)
        if c['nom']=='sol':
            fin=.5*B(.05)+.35*B(.14); d=np.minimum(np.hypot((X-1.95)/1.25,(Y-1.68)/.75),np.hypot((X-1.0)/1.3,(Y-1.75)/.55)+.35); terre=np.clip(1.05-d+.34*fin,0,1)**1.3
            pas=np.zeros((gh,gw),np.float32)
            def semelle(cx,cy,a,f):
                for (u,v,ra,rb) in((.045,0,.052,.040),(-.085,0,.036,.031),(-.02,.003,.05,.024)): cv2.ellipse(pas,(int((cx+u*np.cos(a)-v*np.sin(a)-c['o'][0])*px*16),int((cy+u*np.sin(a)+v*np.cos(a)-c['o'][2])*px*16)),(int(ra*px*16),int(rb*px*16)),np.degrees(a),0,360,f,-1,cv2.LINE_AA,4)
            for i,(cx,cy,a) in enumerate([(1.62,1.52,3.2),(1.30,1.70,3.1),(.98,1.56,3.2),(.62,1.78,3.0),(.30,1.66,3.05),(-.05,1.88,2.9),(1.45,2.05,2.6),(1.12,2.32,2.4),(.80,2.34,2.7)]): semelle(cx,cy,a+r.normal(0,.12),.62*(1-i*.055))
            pas=gaussian_filter(pas,1.6)*np.clip(.62+.55*B(.02)+.25*B(.05),0,1); boue=np.clip(terre*.72+pas*.40,0,.85); m*=1+boue[...,None]*np.array([.16,-.10,-.38]); m*=(1+.035*B(.35)+.045*B(1.1))[...,None]; coin=np.minimum(np.minimum(X+1.97,1.97-X),np.minimum(Y-.05,3.24-Y)); m*=(1-.12*np.exp(-coin/.05)*np.clip(.8+.5*fin,0,1.3))[...,None]
        elif c['nom']=='plafond': m*=(1+.012*B(.5))[...,None]
        else:
            fin=.5*B(.08)+.3*B(.25); m*=(1+.012*B(.5)-.09*np.exp(-np.maximum(Y-.1,0)/.16)*np.clip(.7+.6*fin,0,1.4))[...,None]*(1+.010*B(.7)[...,None]*np.array([1,.2,-1.]))
        M[y0:y0+h,x0:x0+w]=m.transpose(1,0,2) if t else m
    F=(C+Z[...,None]*DIRECT)*M; im=np.zeros((H,W,4),np.uint8); im[...,:3]=np.rint(np.clip(F[::-1]/PORTEE,0,1)**(1/2.2)*255); im[...,3]=np.maximum(np.rint(np.clip(Z[::-1],0,1)*255),1); im[~dedans[::-1]]=[0,0,0,1]
    Image.fromarray(im,'RGBA').save(D+'lumiere.webp',quality=88,alpha_quality=80,method=6,exact=True)
    # --- Sommets -------------------------------------------------------------------------------------
    mes=total('sommets'); nb=g['nb']
    # Points du mannequin glissés sous une poche, un revers ou la ceinture : leur noir ne doit pas déteindre sur le tissu voisin.
    import geo, bpy; from mathutils.bvhtree import BVHTree
    I,_,P,N_=geo.mesures(g['X'],g['n'],g['N']); X=g['X'][nb:]; arbre=BVHTree.FromPolygons(X.reshape(-1,3).tolist(),np.arange(len(X)*3).reshape(-1,3).tolist(),all_triangles=True); k=np.flatnonzero(I>=nb); cache=0
    for i in k:
        n=N_[i]; t=np.cross(n,[.3,.5,.81]); t/=np.linalg.norm(t)+1e-9; b=np.cross(n,t); q=0
        for d in(n,n+.7*t,n-.7*t,n+.7*b,n-.7*b): d=d/np.linalg.norm(d); q+=arbre.ray_cast((P[i]+n*.0004).tolist(),d.tolist(),.030)[3] is not None
        if q>=3: mes[i]=0; cache+=1
    print('points du mannequin recouverts',cache,'sur',len(k))
    lum,vis=ajuste(dict(sommets=np.arange(len(g['X'])),X=g['X'],N=g['N'],n=g['n']),mes)
    from scipy.spatial import cKDTree
    def voisine(lo,hi):       # facettes enfermées dans la matière : la lumière du point visible le plus proche, assombrie
        v=vis[lo:hi]; P=g['X'][lo:hi]; k=np.flatnonzero(~v)
        if len(k) and v.any(): d,j=cKDTree(P[v].reshape(-1,3)).query(P[k].reshape(-1,3)); lum[lo:hi][k]=(lum[lo:hi][v].reshape(-1,4)[j]*.94).reshape(-1,3,4)
    voisine(nb,len(g['X'])); code=lambda a:np.rint(np.clip(np.clip(a,0,None)/PORTEE,0,1)**.5*255).astype(np.uint8); plan=lambda a:a.reshape(len(a),-1).T.copy()
    genre=np.zeros(len(g['F']),np.uint8); U=[]; V=[]; petit={bf:i for i,bf in enumerate(g['petits'])}; B=L.boites()[0]; morts=0
    for i,f in enumerate(g['F']):
        if f['cachee']: continue
        if f['carte']>=0:
            c=g['cartes'][f['carte']]
            if c.get('noir'): morts+=1; continue
            q=B[f['b'],f['f']]; genre[i]=1; U.append(np.rint(np.clip(L.tex(c,q[:,c['a']]-c['o'][c['a']],q[:,c['h']]-c['o'][c['h']]),0,1)*65535).astype('<u2'))
        else:
            k=2*petit[(f['b'],f['f'])]; v=lum[k:k+2].reshape(6,4)
            if not vis[k:k+2].any(): morts+=1; continue
            genre[i]=2; V.append(np.concatenate([code(v[:,:3]),np.rint(np.clip(v[:,3:],0,1)*255).astype(np.uint8)],-1))
    U=np.array(U); V=np.array(V); somme=lambda p:float(np.abs(p).sum().round(2)); tete=dict(boites=len(B),somme=somme(B),cartes=len(U),petites=len(V),corps={},axes=[[round(float(v),3) for v in a] for a in L.AXES],tenue={},contacts={}); blocs=[genre.tobytes(),plan(U.view('u1').reshape(len(U),-1)).tobytes(),plan(V).tobytes()]; k=nb
    for m in L.CORPS: t=L.LOT[m]['n']//3; tete['corps'][m[6:]]=[L.LOT[m]['points'],round(L.LOT[m]['somme'],2)]; blocs.append(plan(code(L.par_point(m,lum[k:k+t,:,:3].reshape(-1,3)))).tobytes()); k+=t
    assert k==len(g['X'])
    q=total('sondes')[...,:3]; nul=(q.sum((-1,-2))<.02); i=distance_transform_edt(nul,return_distances=False,return_indices=True); q=q[i[0],i[1],i[2]]; blocs.append(code(q).tobytes()); print('sondes enfermées',int(nul.sum()),'faces jamais éclairées',morts)
    if os.path.exists(O+'ao.npz'):
        a=np.load(O+'ao.npz')
        for cle in L.LOT:
            if cle in a.files: tete['tenue'][cle]=[L.LOT[cle]['points'],round(L.LOT[cle]['somme'],2)]; o=(np.rint(np.clip(L.par_point(cle,a[cle]),0,1)*31)*8.226).astype(np.uint8); blocs+=[o[:,0].tobytes(),o[:,1].tobytes()]
        sols=[c[4:] for c in a.files if c.startswith('sol|')]
        for n,c in enumerate(sols): x,y,w,h=a['cadre|'+c]; tete['contacts'][c]=[n,*[round(float(v),4) for v in(x,-(y+h),w,h)]]
    t=json.dumps(tete,separators=(',',':')).encode(); t+=b' '*(-len(t)%4)
    with gzip.GzipFile(D+'lumiere.dat','wb',compresslevel=9,mtime=0) as f: f.write(np.uint32(len(t)).tobytes()+t+b''.join(blocs))
if 'reflet' in quoi:
    import bpy   # lecture de l'image à grande dynamique
    i=bpy.data.images.load(O+'reflet.exr'); w,h=i.size; a=np.empty(w*h*4,np.float32); i.pixels.foreach_get(a); a=a.reshape(h,w,4)[::-1,:,:3]; a=np.nan_to_num(a); N=256; s,t=np.meshgrid((np.arange(N)+.5)/N*2-1,(np.arange(N)+.5)/N*2-1); u=np.ones_like(s); R=[]
    for d in((u,-t,-s),(-u,-t,s),(s,u,t),(s,-u,-t),(s,-t,u),(-s,-t,-u)):
        d=np.stack(d,-1); d/=np.linalg.norm(d,axis=-1,keepdims=True)
        # Caméra panoramique de Blender : le centre de l'image regarde le nord du plan (−z dans l'appli), l'est à droite.
        lon=np.arctan2(d[...,0],-d[...,2]); lat=np.arcsin(np.clip(d[...,1],-1,1)); R.append(cv2.remap(a,((lon/np.pi*.5+.5)*w-.5).astype(np.float32),((.5-lat/np.pi)*h-.5).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE))
    R=np.hstack(R); np.save(O+'cube.npy',R); Image.fromarray(np.rint(np.clip(R/8,0,1)**(1/2.2)*255).astype(np.uint8)).save(D+'reflet.webp',quality=90,method=6)
if 'contacts' in quoi:
    a=np.load(O+'ao.npz'); sols=[c for c in a.files if c.startswith('sol|')]; im=np.zeros((((len(sols)-1)//8+1)*64,512),np.uint8)
    for n,c in enumerate(sols):
        s=1-a[c][::-1]; f=np.clip(np.minimum(np.minimum(np.arange(64)[None],63-np.arange(64)[None]),np.minimum(np.arange(64)[:,None],63-np.arange(64)[:,None]))/7,0,1); s=gaussian_filter(s,.6)*f; im[n//8*64:n//8*64+64,n%8*64:n%8*64+64]=np.rint(np.clip(s,0,1)*255)
    Image.fromarray(im).convert('RGB').save(D+'contacts.webp',quality=82,method=6); print('contacts',len(sols),im.shape)
if 'matieres' in quoi:
    d=np.load(SORTIE+'tuiles.npz'); im=np.zeros((4096,2048),np.uint8)
    for k in range(16): y,x=k//4*512,k%4*512; im[y:y+512,x:x+512]=np.rint(d['H'][k]*255); im[2048+y:2560+y,x:x+512]=np.rint(np.clip(d['A'][k]/1.5,0,1)*255)
    Image.fromarray(im).convert('RGB').save(D+'matieres.webp',quality=64,method=6)
print({f:os.path.getsize(D+f)//1024 for f in sorted(os.listdir(D))},'ko')

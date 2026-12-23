"""Retouches directes de la maquette (visite.dat et releve.dat), sans recalcul de la lumière.
1. Brouette : le bout du tube orange affleurait celui de la poignée noire, et les deux se disputaient l'écran. Il recule de 12 mm.
2. Terre : les deux nappes se rejoignent en z = -9 avec une marche de quelques millimètres, visible comme une rigole côté jardin.
   La nappe du jardin rejoint maintenant l'autre, sur 35 cm."""
import gzip,json,os,sys,numpy as np
VR=os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'))+os.sep
def lire(asset):
    brut=open(VR+asset+'.dat','rb').read(); serre=brut[:2]==b'\x1f\x8b'; d=np.frombuffer(gzip.decompress(brut) if serre else brut,'u1').copy()
    return d.reshape(-1,22),serre,json.load(open(VR+asset+'.json'))['groups']
def ecrire(asset,d,serre):
    b=d.tobytes()
    with open(VR+asset+'.dat','wb') as f:
        if serre:
            with gzip.GzipFile(fileobj=f,mode='wb',compresslevel=9,mtime=0,filename='') as g: g.write(b)
        else: f.write(b)
def bord(P,m):
    """Hauteurs (mm) le long de z = -9, pour les triangles choisis."""
    v=P[m].reshape(-1,3); v=v[abs(v[:,1]-9000)<=1]; x,i=np.unique(v[:,0],return_inverse=True); return x,np.bincount(i.ravel(),v[:,2])/np.bincount(i.ravel())
for asset in('visite','releve'):
    d,serre,gr=lire(asset); P=d[:,:18].copy().view('<i2').reshape(-1,3,3).astype(float)   # x, -z, hauteur, en millimètres
    debut=dict(zip([g for g,_ in gr],np.cumsum([0]+[n for _,n in gr])[:-1])); taille=dict(gr)
    # Brouette
    s=slice(debut['peinture'],debut['peinture']+taille['peinture']); Q=P[s]; axe=np.array([.93,0.,.367]); n=0
    for y in(6970,7550):
        k=(Q[...,0]>6205)&(abs(Q[...,1]-y)<35)&(Q[...,2]>585)&(Q[...,2]<655)
        if k.any() and Q[k][:,0].max()>6222: Q[k]-=12*axe; n+=k.sum()   # une seule fois, même si le script est relancé
    # Terre
    s2=slice(debut['sol'],debut['sol']+taille['sol']); S=P[s2]; cy=S[...,1].mean(1); xn,hn=bord(S,cy<9000); xs,hs=bord(S,cy>9000)
    avant=np.abs(np.interp(xs,xn,hn)-hs).max(); k=(S[...,1]>=8999)&(S[...,1]<9350)&(cy>9000)[:,None]; t=1-np.clip((S[...,1]-9000)/350,0,1); w=t*t*(3-2*t)
    ecart=np.interp(S[...,0],xn,hn)-np.interp(S[...,0],xs,hs); S[...,2]=np.where(k,S[...,2]+w*ecart,S[...,2])
    x2,h2=bord(S,cy>9000); print(asset,'poignées',n,'sommets · marche du sol',round(float(avant),1),'mm ->',round(float(np.abs(np.interp(x2,xn,hn)-np.rint(h2)).max()),1),'mm')
    d[:,:18]=np.rint(P).astype('<i2').reshape(-1,9).view('u1').reshape(-1,18); ecrire(asset,d,serre)

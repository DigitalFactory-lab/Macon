"""Met les tuiles de sols.py aux bonnes teintes. Une seule image par matière : la couleur au soleil dans les canaux
rouge, vert et bleu, la clarté à l'ombre dans l'alpha. L'appli les mélange avec une seule lecture de texture."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from chemins import *
import numpy as np, os
from PIL import Image
O=SORTIE; D=VR+'chantier/'
E=.58   # part du ciel par rapport au soleil dans l'image « au soleil », la même que dans chantier.js
LUM=np.array([.2126,.7152,.0722])
for nom,cible,px,q in(('bloc',(.318,.333,.345),1024,82),('terre',(.262,.166,.095),1536,78),('gravier',(.31,.295,.265),1024,80)):
    if not os.path.exists(O+nom+'.npz'): continue
    d=np.load(O+nom+'.npz'); A,B=d['soleil'].astype('f4'),d['ombre'].astype('f4'); k=np.array(cible)/B.mean((0,1)); B=B*k; A=A*k*(B.mean((0,1))/(A*k).mean((0,1))); S=(A+E*B)/(1+E)
    def redim(a):
        if a.shape[0]==px: return a
        return np.stack([np.asarray(Image.fromarray(a[...,c].astype('f4'),'F').resize((px,px),Image.LANCZOS)) for c in range(a.shape[2])],-1)
    S,B=redim(S),redim(B); a=np.sqrt(np.clip((B@LUM)/.7,0,1)); im=np.concatenate([np.clip(S,0,1)**(1/2.2),a[...,None]],-1); Image.fromarray(np.rint(im*255).astype('u1'),'RGBA').save(D+nom+'.webp',quality=q,alpha_quality=62,method=6,exact=True)
    for f in(nom+'-soleil.webp',nom+'-ombre.webp'):
        if os.path.exists(D+f): os.remove(D+f)
    print(nom,(px,px),os.path.getsize(D+nom+'.webp')//1024,'ko','alpha',a.min().round(2),a.max().round(2))

"""Assemble les 3 vues d'un arbre dans une image et étale la couleur sous les bords transparents."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from chemins import *
from PIL import Image
import numpy as np
from scipy.ndimage import distance_transform_edt
W,H=640,800
for v in range(4):
    vues=[]
    for k in range(3):
        a=np.asarray(Image.open(f'out/arbre{v}_{k}.png').convert('RGBA')).copy()
        plein=a[...,3]>200
        # Un peu plus de contraste entre les feuilles au soleil et le creux du houppier.
        c=a[...,:3].astype(float); m=c[plein].mean(0)
        c=m*(np.maximum(c,1)/m)**1.32
        lum=(c@[.2126,.7152,.0722])[...,None]
        # Reflets blancs des feuilles : adoucis et ramenés vers le vert.
        doux=np.where(lum>70,70+55*np.tanh((lum-70)/55),lum)
        c=(doux+(c-lum)*1.12)*[.97,.92,.82]
        a[...,:3]=np.clip(c,0,255)
        i=distance_transform_edt(~plein,return_distances=False,return_indices=True)
        a[...,:3]=np.where(plein[...,None],a[...,:3],a[...,:3][i[0],i[1]])
        vues.append(a)
    im=Image.fromarray(np.concatenate(vues,1),'RGBA')
    im.save(VR+f'feuillage{v}.webp',quality=82,method=6,exact=True)

"""Contour au plus près de chaque vue d'arbre : python3 -I silhouettes.py, depuis VR/sources/paysage.
Un plan d'arbre est vide aux deux tiers. Le dessiner en entier faisait calculer au casque des pixels jetés aussitôt.
Écrit VR/silhouettes.js : pour quatre images et trois vues, des paliers [y, gauche, droite] entre 0 et 1."""
from pathlib import Path
import json
import numpy as np
from PIL import Image
from scipy.optimize import linprog
VR=Path(__file__).resolve().parents[2]
MARGE=7      # pixels gardés autour des feuilles, pour les images réduites au loin
PALIERS=11   # hauteurs du contour
def bords(plein):
    h,w=plein.shape; lignes=np.where(plein.any(1))[0]; haut,bas=max(0,lignes[0]-MARGE),min(h,lignes[-1]+1+MARGE)
    g=np.full(h,w,float); d=np.zeros(h)
    for y in lignes: x=np.where(plein[y])[0]; g[y],d[y]=x[0]-MARGE,x[-1]+1+MARGE
    # La marge vaut aussi vers le haut et le bas.
    G=np.array([g[max(0,y-MARGE):y+MARGE+1].min() for y in range(h)]); D=np.array([d[max(0,y-MARGE):y+MARGE+1].max() for y in range(h)])
    return haut,bas,np.clip(G,0,w),np.clip(D,0,w)
def contour(haut,bas,G,D,ys):
    """Segments les plus serrés qui laissent toutes les lignes à l'intérieur."""
    n=len(ys); A=[];b1=[];b2=[]
    for y in range(haut,bas):
        for f in(y,y+1):
            j=min(n-2,max(0,int(np.searchsorted(ys,f,side='right'))-1)); t=(f-ys[j])/(ys[j+1]-ys[j]); r=np.zeros(n); r[j]=1-t; r[j+1]=t
            A.append(r); b1.append(G[y]); b2.append(-D[y])
    A=np.array(A); poids=np.zeros(n); e=np.diff(ys); poids[:-1]+=e/2; poids[1:]+=e/2
    g=linprog(-poids,A_ub=A,b_ub=b1,bounds=[(0,None)]*n,method='highs').x
    d=linprog(poids,A_ub=-A,b_ub=b2,bounds=[(0,len(D)*10)]*n,method='highs').x
    return g,d,float((poids*(d-g)).sum())
out=[]
for i in range(4):
    a=np.asarray(Image.open(VR/f'feuillage{i}.webp').convert('RGBA'))[...,3]; h,w=a.shape; w//=3; vues=[]
    for k in range(3):
        haut,bas,G,D=bords(a[:,w*k:w*(k+1)]>5); ys=np.linspace(haut,bas,PALIERS); g,d,aire=contour(haut,bas,G,D,ys)
        # Déplacer les paliers un par un tant que le contour se resserre.
        pas=(bas-haut)/PALIERS/2
        while pas>2:
            mieux=False
            for j in range(1,PALIERS-1):
                for s in(-pas,pas):
                    essai=ys.copy(); essai[j]+=s
                    if essai[j]<=essai[j-1]+6 or essai[j]>=essai[j+1]-6: continue
                    r=contour(haut,bas,G,D,essai)
                    if r[2]<aire-1: ys=essai; g,d,aire=r; mieux=True
            if not mieux: pas/=2
        d=np.minimum(d,w); vues.append([[round(float(v),3) for v in(1-y/h,x0/w,x1/w)] for y,x0,x1 in zip(ys,g,d)]); print(i,k,'surface gardée',round(aire/(h*w),3),'feuilles',round(float((a[:,w*k:w*(k+1)]>5).mean()),3))
    out.append(vues)
js='// Écrit par sources/paysage/silhouettes.py. Contour des trois vues de chaque arbre : paliers [hauteur, gauche, droite].\nexport const silhouettes='+json.dumps(out,separators=(',',':'))+'\n'
(VR/'silhouettes.js').write_text(js,encoding='utf-8'); print(len(js),'octets')

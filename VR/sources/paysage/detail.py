"""Grain fin du béton lissé (dalle, trottoirs) : tuile de 90 cm, valeur moyenne 1, enregistrée à demi-valeur."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from chemins import *
import numpy as np, os, cv2
from PIL import Image
from scipy.ndimage import gaussian_filter
rng=np.random.default_rng(3); n=1024; L=.9
def bruit(court,long_,pente=.6):
    f=np.fft.fftfreq(n,L/n); k=np.hypot(*np.meshgrid(f,f)); a=np.zeros_like(k); m=(k>1/long_)&(k<1/court); a[m]=k[m]**-pente; z=np.fft.ifft2(np.fft.fft2(rng.normal(size=(n,n)))*a).real; return (z-z.mean())/z.std()
d=1+.050*bruit(.0018,.006)+.030*bruit(.006,.03)+.026*bruit(.03,.30,1.)
def points(k,r0,r1,v):
    """Grains clairs ou petits trous, dessinés avec repli aux bords."""
    im=np.zeros((n,n),np.float32)
    for x,y,r in zip(rng.uniform(0,n,k),rng.uniform(0,n,k),r0+(r1-r0)*rng.uniform(0,1,k)**2.5):
        for dx in(-n,0,n):
            for dy in(-n,0,n):
                if -9<x+dx<n+9 and -9<y+dy<n+9: cv2.circle(im,(int((x+dx)*16),int((y+dy)*16)),int(r*16),1.,-1,cv2.LINE_AA,4)
    return im*v
d+=points(2600,.5,1.5,.10)-points(1500,.6,1.9,.17)-points(150,1.6,4.2,.24)
# Passes de talochage : arcs très pâles.
y,x=np.mgrid[0:n,0:n]*L/n; arcs=np.zeros((n,n))
for _ in range(26):
    cx,cy,r=rng.uniform(-.2,1.1),rng.uniform(-.2,1.1),rng.uniform(.18,.42); 
    for dx in(-L,0,L):
        for dy in(-L,0,L): q=np.hypot(x-cx+dx,y-cy+dy); arcs+=np.exp(-((q-r)/.0016)**2)*rng.uniform(-.03,.045)
d=d*(1+np.clip(arcs,-.05,.06)); d/=d.mean(); im=Image.fromarray(np.rint(np.clip(d*.5,0,1)**(1/2.2)*255).astype('u1')).convert('RGB'); f=VR+'chantier/grain.webp'; im.save(f,quality=80,method=6); print(im.size,os.path.getsize(f)//1024,'ko',d.min(),d.max())

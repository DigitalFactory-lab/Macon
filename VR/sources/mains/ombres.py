"""Ombre propre de la main (creux des doigts, paume), pour la main ouverte, à demi fermée et fermée.   python3 ombres.py"""
import numpy as np, time, bpy, os
from mathutils.bvhtree import BVHTree
ICI=os.path.dirname(os.path.abspath(__file__)); d=np.load(os.path.join(ICI,'main.npz')); F=d['F']; r=np.random.default_rng(3); n=96; k=np.arange(n)+.5; ph=np.pi*(1+5**.5)*k; z=np.sqrt(1-k/n); s=np.sqrt(k/n); D=np.stack([s*np.cos(ph),s*np.sin(ph),z],1); t=time.time(); O=[]
def normales(P): g=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); m=np.zeros_like(P); [np.add.at(m,F[:,i],g) for i in range(3)]; return m/np.maximum(np.linalg.norm(m,axis=1,keepdims=True),1e-12)
for q in('P','Pm','P1'):
    P=d[q]; N=normales(P); b=BVHTree.FromPolygons(P.tolist(),F.tolist(),all_triangles=True); o=np.zeros(len(P))
    for i in range(len(P)):
        m=N[i]; u=np.cross(m,[0,0,1.] if abs(m[2])<.9 else [1.,0,0]); u/=np.linalg.norm(u); v=np.cross(m,u); E=D[:,:1]*u+D[:,1:2]*v+D[:,2:]*m; p=(P[i]+m*.0012).tolist(); o[i]=np.mean([(1. if (h:=b.ray_cast(p,e,.07)[3]) is None else min(1.,h/.07)**1.5) for e in E.tolist()])
    e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); 
    for _ in range(2): a=np.zeros(len(P)); c=np.zeros(len(P)); np.add.at(a,e[:,0],o[e[:,1]]); np.add.at(a,e[:,1],o[e[:,0]]); np.add.at(c,e[:,0],1); np.add.at(c,e[:,1],1); o=.5*o+.5*a/c
    O.append(o); print(q,o.min().round(2),o.mean().round(2),round(time.time()-t),'s')
np.save(os.path.join(ICI,'occ.npy'),np.stack(O,1))

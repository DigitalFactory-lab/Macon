"""Lit un GLB : maillage, poids, articulations et pose de repos."""
import json, struct, numpy as np
T={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}; K={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def glb(p):
    b=open(p,'rb').read(); n=struct.unpack_from('<I',b,12)[0]; j=json.loads(b[20:20+n]); return j,b[20+n+8:]
def acc(j,bin_,i):
    a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; k=K[a['type']]; t=np.dtype(T[a['componentType']]); o=v.get('byteOffset',0)+a.get('byteOffset',0); s=v.get('byteStride') or t.itemsize*k
    x=np.ndarray((a['count'],k),t,bin_,o,(s,t.itemsize)).copy()
    return x.astype(float)/np.iinfo(t).max if a.get('normalized') else x
def mat(n):
    if 'matrix' in n: return np.array(n['matrix'],float).reshape(4,4).T
    t=np.array(n.get('translation',[0,0,0]),float); x,y,z,w=n.get('rotation',[0,0,0,1]); s=np.array(n.get('scale',[1,1,1]),float); R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]); M=np.eye(4); M[:3,:3]=R*s; M[:3,3]=t; return M

"""Pose la main d'homme dans le repère WebXR de la poignée (gauche) : doigts vers −Y, dos vers −X, pouce vers −Z."""
import sys, os, numpy as np; ICI=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,ICI)
from corps import *
np.set_printoptions(precision=3,suppress=True)
def unit(v): return v/np.linalg.norm(v)
def rot(axe,deg):
    a=np.radians(deg); x,y,z=unit(axe); K=np.array([[0,-z,y],[z,0,-x],[-y,x,0]]); return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
def repere(W,M2,M3,M5): y=unit(W-M3); z=M5-M2; z=unit(z-y*(z@y)); return np.stack([np.cross(y,z),y,z],1)
def main(reglages,echelle=1.):
    V,F=corps(reglages); j,J,w=squelette(V); os_=[b for b in w if b.endswith('.L') and any(x in b for x in('finger','wrist','metac','lowerarm'))]; ix={b[:-2]:i for i,b in enumerate(os_)}
    Wt=np.zeros((len(V),len(os_)+1))
    for b,l in w.items():
        l=np.array(l); k=ix.get(b[:-2],len(os_)) if b.endswith('.L') else len(os_); np.add.at(Wt,(l[:,0].astype(int),k),l[:,1])
    Wt/=np.maximum(Wt.sum(1,keepdims=True),1e-9); T={b:J[b+'.L____head'] for b in ix}; Q={b:J[b+'.L____tail'] for b in ix}
    return V,F,Wt,ix,T,Q
if __name__=='__main__':
    V,F,W,ix,T,Q=main(HOMME); R=repere(T['wrist'],T['finger2-1'],T['finger3-1'],T['finger5-1']); print('repère (colonnes paume, bras, auriculaire)\n',R,np.linalg.det(R))
    f=lambda p:(p-T['wrist'])@R
    for d in range(1,6):
        P=[T[f'finger{d}-1'],T[f'finger{d}-2'],T[f'finger{d}-3'],Q[f'finger{d}-3']]; P=np.array([f(p) for p in P]); s=[unit(P[k+1]-P[k]) for k in range(3)]; n=[np.cross(s[k],s[k+1]) for k in(0,1)]
        print('doigt',d,'base',P[0]*1000,'directions',*[x for x in s],'flexions',[round(float(np.degrees(np.arccos(np.clip(s[k]@s[k+1],-1,1)))),1) for k in(0,1)],'axe',*[unit(x) for x in n])
    print('avant-bras',f(T['lowerarm02'])*1000,f(T['lowerarm01'])*1000)

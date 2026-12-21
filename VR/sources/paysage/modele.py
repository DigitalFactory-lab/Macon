"""Lecture de visite.dat : triangles, couleurs et groupes, pour les outils hors ligne."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from chemins import *
import json, gzip, numpy as np
R=VR
def charge(asset='visite'):
    d=json.load(open(R+asset+'.json')); raw=open(R+asset+'.dat','rb').read()
    if raw[:2]==b'\x1f\x8b': raw=gzip.decompress(raw)
    a=np.frombuffer(raw,np.uint8).reshape(-1,22)
    X=a[:,:18].copy().view('<i2').reshape(-1,3,3)/1000
    c=np.rint(a[:,18:21].astype(float)**2/255).astype(int); C=c[:,0]*65536+c[:,1]*256+c[:,2]
    nom=np.repeat([g[0] for g in d['groups']],[g[1] for g in d['groups']])
    return X,C,nom,np.array(d['trees']),a
def morceaux(T,tol=3):
    parent=list(range(len(T)))
    def f(i):
        while parent[i]!=i: parent[i]=parent[parent[i]]; i=parent[i]
        return i
    seen={}
    for i,t in enumerate(T):
        for v in t:
            k=tuple(np.round(v,tol)+0.)
            if k in seen: parent[f(i)]=f(seen[k])
            else: seen[k]=i
    g={}
    for i in range(len(T)): g.setdefault(f(i),[]).append(i)
    return list(g.values())

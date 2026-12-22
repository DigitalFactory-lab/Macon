"""Main de référence WebXR (licence MIT, Amazon 2019) : pose de repos naturelle, fermeture de l'index, des autres doigts et du pouce."""
import sys, os; ICI=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,ICI)
from lire import *
# npm pack @webxr-input-profiles/assets@1.0.20, puis copier ici dist/profiles/generic-hand/left.glb
SRC=os.path.join(ICI,'left.glb')
DOIGTS=['index-finger','middle-finger','ring-finger','pinky-finger']; PH=['phalanx-proximal','phalanx-intermediate','phalanx-distal']
def charge():
    j,b=glb(SRC); N=j['nodes']; parent={c:i for i,n in enumerate(N) for c in n.get('children',[])}
    def monde(i): M=mat(N[i]); return monde(parent[i])@M if i in parent else M
    k=j['skins'][0]; noms=[N[i]['name'] for i in k['joints']]; J=np.array([monde(i) for i in k['joints']]); I=acc(j,b,k['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
    p=j['meshes'][0]['primitives'][0]; A={q:acc(j,b,v) for q,v in p['attributes'].items()}; F=acc(j,b,p['indices']).reshape(-1,3).astype(int); m=[i for i,n in enumerate(N) if 'mesh' in n][0]
    return dict(noms=noms,J=J,I=I,P=A['POSITION'],N=A['NORMAL'],j=A['JOINTS_0'].astype(int),w=A['WEIGHTS_0']/A['WEIGHTS_0'].sum(1,keepdims=True),F=F,M=monde(m))
def Rx(a): c,s=np.cos(np.radians(a)),np.sin(np.radians(a)); M=np.eye(4); M[1:3,1:3]=[[c,-s],[s,c]]; return M
def Ry(a): c,s=np.cos(np.radians(a)),np.sin(np.radians(a)); M=np.eye(4); M[0,0],M[0,2],M[2,0],M[2,2]=c,s,-s,c; return M
def Rz(a): c,s=np.cos(np.radians(a)),np.sin(np.radians(a)); M=np.eye(4); M[0:2,0:2]=[[c,-s],[s,c]]; return M
if __name__=='__main__':
    h=charge(); D=dict(zip(h['noms'],h['J'])); np.set_printoptions(precision=3,suppress=True)
    B=np.array([np.linalg.inv(i) for i in h['I']]); print('pose des nœuds = pose de liaison ?',np.abs(B-h['J']).max().round(4)); print('sommets',h['P'].min(0),h['P'].max(0),'matrice du maillage',h['M'].round(3).tolist())
    for n in('wrist','thumb-metacarpal','thumb-phalanx-proximal','thumb-tip','index-finger-metacarpal','index-finger-phalanx-proximal','index-finger-tip','middle-finger-tip','pinky-finger-tip'): b=B[h['noms'].index(n)]; print(n.ljust(30),'pos',b[:3,3],'-z',-b[:3,2],'y',b[:3,1])

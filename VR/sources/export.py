"""Paquets de triangles en mm par matériau et liste des arbres pour Three.js."""
import bpy, json, os, numpy as np, gzip
from collections import defaultdict
scene=bpy.context.scene
dest='VR/'+globals().get('asset_name','visite')
batches=defaultdict(list)
trees=[]
def attr(items,att,n,dtype):
    a=np.zeros(len(items)*n,dtype)
    items.foreach_get(att,a)
    return a.reshape(-1,n)
for o in scene.objects:
    if o.type!='MESH':continue
    if o.name.startswith('Couronne végétale'):
        trees.append([int(o.data.name[-1]),*[round(f,3) for f in o.location],round(o.scale.x,3),round(o.rotation_euler.z,2)])
        continue
    if o.name.startswith(('Tronc','Pelouse','Fond boisé','Éclaboussures','Granulats')):continue
    g=o.data;g.calc_loop_triangles()
    matid=attr(g.polygons,'material_index',1,'i').ravel()
    poly=attr(g.loop_triangles,'polygon_index',1,'i').ravel()
    M=np.array(o.matrix_world)
    xyz=attr(g.vertices,'co',3,'f')@M[:3,:3].T+M[:3,3]
    P=xyz[attr(g.loop_triangles,'vertices',3,'i')]
    keep=np.ones(len(P),bool)
    if o.name.startswith('Haie'):keep=(poly%9==0)|(poly<6)
    if o.name.startswith('Herbes'):keep=(poly%3==0)
    if o.name.startswith(('Chutes','Cailloux')):keep=(poly//7%3==0)
    if o.name.startswith('Lot'):keep=abs(P[:,:,0].mean(axis=1))<29
    xyz=np.rint(P*1000)
    keep &= np.abs(xyz).max(axis=(1,2))<32760
    for i,m in enumerate(g.materials):
        tri=xyz[keep & (matid[poly]==i)]
        if not len(tri):continue
        typ=m.get('pattern','') or ('metallic' if m.name in ['Boulonnerie','Acier peint anthracite','Fonte grise'] else 'mat')
        if typ=='joint' and o.name.startswith('Lot'):typ='mat'
        if typ=='sol' and o.name.startswith('Traces'):typ='mat'
        rgb=np.clip(np.array(m.diffuse_color[:3]),0,1)
        if o.name.startswith('Lot') and m.get('pattern','')=='joint':rgb*=.49
        if o.name.startswith('Traces'):rgb*=.21
        rgb=np.rint(255*rgb**.5)
        arr=np.empty((len(tri),22),'u1')
        arr[:,:18]=tri.astype('<i2').view('u1').reshape(-1,18)
        arr[:,18:21]=rgb;arr[:,21]=round(40*m.get('size_m',1))
        batches[typ].append(arr.tobytes())
groups=[]
with gzip.GzipFile(dest+'.dat','wb',compresslevel=5,mtime=0) as f:
    for typ,arrs in batches.items():
        data=b''.join(arrs);groups.append([typ,len(data)//22]);f.write(data)
assert all(0<=tr[0]<=1 for tr in trees)
with open(dest+'.json','w') as f:
    json.dump(dict(groups=groups,trees=trees),f,separators=(',',':'))
print('Web',groups,len(trees))

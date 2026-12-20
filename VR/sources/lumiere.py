"""Lumière du chantier, à calculer hors ligne depuis la racine du dépôt.

python VR/sources/lumiere.py
DF_SCENE=visite python VR/sources/lumiere.py
Python avec NumPy, SciPy et Pillow. Blender fournit le lancer de rayons.
Les ombres restent fixées au bâti. Le mètre et le cadran sont éclairés à part.
"""
import os
import sys
import json
import gzip
import tempfile
import subprocess
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor

import numpy as np

ROOT = Path('VR')
SOURCE = os.environ.get('DF_SCENE', 'releve')
OUTPUT = {'visite': 'eclairage-visite', 'releve': 'lumiere'}[SOURCE]
SIZE = 2048
# Repère Blender, en mètres. Teinte du soleil et de la lumière diffuse en linéaire.
SUN = np.array([.78, .62, .92])
SUN /= np.linalg.norm(SUN)
SKY = np.array([.48, .555, .665])
DIRECT = np.array([1.62, 1.43, 1.22])
RANGE = 2.25

def triangles():
    data = gzip.decompress((ROOT/(SOURCE+'.dat')).read_bytes())
    dtype = [('pts', '<i2', (3,3)), ('tint', 'u1', 3), ('scale', 'u1')]
    return np.frombuffer(data, dtype=dtype)['pts'].astype('f') * .001

def sample_rays(folder, number, workers):
    from mathutils.bvhtree import BVHTree
    from math import cos, sin, sqrt
    # Les triangles sont ceux de la variante utilisée pour les mesures.
    pts = triangles()
    tree = BVHTree.FromPolygons(pts.reshape(-1,3).tolist(),
        np.arange(pts.size//3).reshape(-1,3).tolist(), all_triangles=True)
    cast = tree.ray_cast
    queries = np.load(folder/'queries.npy', mmap_mode='r')
    indices = np.array_split(np.arange(len(queries)), workers)[number]
    values = np.empty((len(indices),2), dtype='f')
    directions = {}
    def hemisphere(ax, sign, count):
        # Hémisphère pondéré par le cosinus.
        for i in range(count):
            r = sqrt((i+.5)/count)
            a = i*2.39996323
            d = [0,0,0]
            d[ax] = sign*sqrt(1-r*r)
            d[(ax+1)%3] = cos(a)*r
            d[(ax+2)%3] = sin(a)*r
            yield tuple(d)
    sun = tuple(SUN)
    for k, (x,y,z,axis) in enumerate(queries[indices].tolist()):
        # Le terrain est légèrement ondulé. Retrouver la terre sous chaque texel.
        if axis == 4:
            hit = cast((x,y,-.041),(0,0,-1),.3)[0]
            z = (hit.z if hit else -.125) + .006
            axis = 3
        point = (x,y,z)
        if axis not in directions:
            ax, sign = int(abs(axis))-1, 1 if axis>0 else -1
            count = 24
            directions[axis] = tuple(hemisphere(ax,sign,count))
        vectors = directions[axis]
        occlusion = 0.
        for direction in vectors:
            dist = cast(point,direction,1.85)[3]
            if dist is not None:
                occlusion += 1/(1+2.6*dist)
        values[k,0] = 1 - occlusion/len(vectors)
        values[k,1] = float(cast(point,sun,20.)[0] is None)
    np.save(folder/('sample-%s.npy'%number),values)

def bake():
    from scipy.ndimage import gaussian_filter
    from PIL import Image
    p = triangles()
    center = p.mean(axis=1)
    n = np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0])
    n /= np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1.e-8)
    groups = json.loads((ROOT/(SOURCE+'.json')).read_text())['groups']
    mat = np.repeat(*zip(*groups))
    wall = np.isin(mat,['bloc','joint'])
    charts = []
    mapped = np.zeros(len(p),bool)
    def plane(ax,sign,depth,x0,x1,y0,y1,mask,rate=72,terrain=False):
        a,b = [k for k in range(3) if k!=ax]
        valid = mask & ~mapped & (n[:,ax]*sign>.87)
        if not terrain:
            valid &= (abs(p[:,:,ax]-depth).max(axis=1)<.009)
        for k,lo,hi in ((a,x0,x1),(b,y0,y1)):
            valid &= (p[:,:,k].min(axis=1)>=lo-.002) & (p[:,:,k].max(axis=1)<=hi+.002)
        if valid.any():
            charts.append((round((x1-x0)*rate)+1,round((y1-y0)*rate)+1,
                           ax,a,b,sign,depth,x0,y0,rate,np.flatnonzero(valid),terrain))
            mapped[valid] = True
    # Le plateau, les sols extérieurs et les faces principales des murs.
    plane(2,1,0,0,11,0,9,mat=='dalle',91)
    plane(2,1,-.12,-5,16,-6,9,mat=='sol',47,True)
    # Les empreintes affleurent la terre et doivent recevoir le même éclairage,
    # y compris sur les triangles dessinés dans le sens opposé.
    tracks = (mat=='mat') & (center[:,2]<-.04) & (center[:,1]>9) & (center[:,1]<13.9) \
             & (center[:,0]>9) & (center[:,0]<11) & (np.abs(n[:,2])>.87)
    n[tracks,2] = np.abs(n[tracks,2])
    plane(2,1,-.12,-5,16,9,14,(mat=='sol')|tracks,48,True)
    for axis,faces in [
        (1,[(.16,-1),(.35,1),(8.65,-1),(8.84,1),(4.6,-1),(4.7,1),(6.1,-1),(6.25,1)]),
        (0,[(.16,-1),(.35,1),(3.55,-1),(3.7,1),(6.45,-1),(6.6,1),(10.65,-1),(10.84,1)])
    ]:
        for depth,sign in faces:
            lo,hi = 0,11 if axis==1 else 9
            if depth in (4.6,4.7): lo,hi=3.55,6.6
            if depth in (6.1,6.25): hi=3.7
            if depth in (6.45,6.6): hi=4.7
            rate=90 if axis==1 and depth in (.16,8.84) else 62
            plane(axis,sign,depth,lo,hi,0,2.2,wall,rate)
    # Placer les bandes sur une texture commune, avec une marge de filtrage.
    uv = np.zeros((len(p),3,2),dtype='<u2')
    records = []
    samples = []
    skyline = np.zeros(SIZE,dtype=int)
    skyline[:24]=24
    for w,h,ax,a,b,sign,depth,x0,y0,rate,ids,terrain in sorted(charts, key=lambda c:-c[1]):
        gap=4
        profile = np.lib.stride_tricks.sliding_window_view(skyline,w+2*gap).max(axis=1)
        ox = int(np.argmin(profile))
        oy = int(profile[ox])
        assert oy+h+2*gap<=SIZE,(w,h,ox,oy)
        skyline[ox:ox+w+2*gap] = oy+h+2*gap
        ox+=gap
        oy+=gap
        for chan,k,origin,start in ((0,a,x0,ox),(1,b,y0,oy)):
            uv[ids,:,chan]=np.rint(((p[ids,:,k]-origin)*rate+start+.5)*65535/SIZE)
        grid = np.empty((h,w,4),dtype='f')
        grid[:,:,a] = x0+np.arange(w)[None,:]/rate
        grid[:,:,b] = y0+np.arange(h)[:,None]/rate
        grid[:,:,ax] = depth+sign*(.003 if ax==2 else .006)
        grid[:,:,3] = 4 if terrain else sign*(ax+1)
        samples.append(grid.reshape(-1,4))
        records.append((ox,oy,w,h,sign*(ax+1),gap))
    # Les petits objets reçoivent une lumière moyenne par triangle.
    ids = np.flatnonzero(~mapped)
    normal = n[ids]
    dominant = abs(normal).argmax(axis=1)
    side = (dominant+1)*np.sign(normal[np.arange(len(ids)),dominant])
    samples.append(np.column_stack([center[ids]+normal*.0025,side]).astype('f'))
    uv[ids,:,:] = round(10.5*65535/SIZE)
    queries=np.concatenate(samples)
    print(len(queries),'points',len(records),'surfaces',skyline.max(),'px',flush=True)
    with tempfile.TemporaryDirectory() as temp:
        folder = Path(temp)
        np.save(folder/'queries.npy',queries)
        workers = min(6,os.cpu_count() or 1)
        def run(i):
            subprocess.run(['blender','-b','--factory-startup','-t','1','-noaudio',
                '--python-exit-code','1','-P',__file__,'--',temp,str(i),str(workers)],check=True)
            return np.load(folder/('sample-%s.npy'%i))
        with ThreadPoolExecutor(max_workers=workers) as pool:
            result = np.concatenate(list(pool.map(run,range(workers))))
    def lighting(ao,sun,up,dot):
        diffuse = (.26+.74*ao**1.55)*(.86+.38*up)
        return diffuse[...,None]*SKY + (sun*np.maximum(0,dot))[...,None]*DIRECT
    atlas = np.ones((SIZE,SIZE,3),dtype='f')
    offset = 0
    for x,y,w,h,axis,gap in records:
        raw = result[offset:offset+w*h].reshape(h,w,2)
        offset += w*h
        ambient = gaussian_filter(raw[:,:,0],1.22)
        direct = gaussian_filter(raw[:,:,1],.86)
        dot = SUN[abs(axis)-1]*np.sign(axis)
        rgb = lighting(ambient,direct,float(axis==3),dot)
        atlas[y-gap:y+h+gap,x-gap:x+w+gap] = np.pad(rgb,((gap,gap),(gap,gap),(0,0)),mode='edge')
    tint = np.full((len(p),3),255,'u1')
    ambient,direct = result[offset:].T
    # Une seule intensité par face pour les façades lointaines et les grandes
    # pièces hors atlas. Éviter une coupure entre deux triangles d'un même pan.
    extent = np.ptp(p[ids],axis=1).max(axis=1)
    exterior = (center[ids,2]>2.5) | (np.abs(center[ids,:2]-[5.5,4.5]).max(axis=1)>9.7)
    flat = (extent>1.3) | exterior
    direct[flat] = .86
    ambient[flat] = .94
    rgb = lighting(ambient,direct,normal[:,2],normal@SUN)
    tint[ids] = np.clip(np.rint(rgb*255/RANGE),0,255)
    atlas[:24,:24] = RANGE
    Image.fromarray(np.clip(np.rint(atlas*255/RANGE),0,255).astype('u1')).save(ROOT/(OUTPUT+'.webp'),quality=94,method=5)
    data = np.column_stack((uv.view('u1').reshape(len(p),12),tint))
    with gzip.GzipFile(ROOT/(OUTPUT+'.dat'),'wb',compresslevel=7,mtime=0) as f:
        f.write(data.tobytes())
    print('Éclairage des',len(p),'triangles enregistré')

if __name__ == '__main__':
    if '--' in sys.argv:
        sample_rays(Path(sys.argv[-3]),int(sys.argv[-2]),int(sys.argv[-1]))
    else:
        bake()

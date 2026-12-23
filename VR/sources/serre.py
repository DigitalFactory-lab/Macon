"""Compresse au mieux les fichiers de données donnés (zopfli), sans changer leur contenu."""
import sys,gzip,zopfli.gzip as z,os
for p in sys.argv[1:]:
    b=open(p,'rb').read(); r=gzip.decompress(b) if b[:2]==b'\x1f\x8b' else b; c=z.compress(r,numiterations=5,blocksplittingmax=0); assert gzip.decompress(c)==r
    if len(c)<len(b): open(p,'wb').write(c)
    print(os.path.basename(p),len(b),'->',min(len(c),len(b)))

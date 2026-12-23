"""python3 -I secours.py : refait VR/inspection.webp, les vues de secours des équipements quand WebGL manque (34 modèles, 4 vues chacun)."""
import json,subprocess,os,sys,tempfile
from PIL import Image
ICI=os.path.dirname(os.path.abspath(__file__)); SORTIE=os.path.join(ICI,'..','..','inspection.webp')
R={0:('casque','chantier'),3:('gilet','hauteVisibilite'),9:('lunettes','projections'),12:('gants','alcalis'),15:('masque','rp17'),18:('oreilles','coquilles'),21:('gants','robustes'),25:('lunettes','impacts'),28:('masque','rp28')}   # intact, défaut 1, défaut -1
S={6:('bottes','securite'),7:('bottes','travail'),8:('masque','confort'),24:('casque','casquette'),31:('gilet','multipoches'),32:('bottes','pluie'),33:('oreilles','arceau')}      # l'ordre des lignes est celui de « atlas », dans fiches-epi.js
L={r+i:(*v,d) for r,v in R.items() for i,d in((0,0),(1,1),(2,-1))}; L.update({r:(*v,0) for r,v in S.items()}); assert sorted(L)==list(range(34))
with tempfile.TemporaryDirectory() as D:
    V=[[f'{r:02d}_{c}',f"tuile('{k}','{m}',{d},{c})"] for r,(k,m,d) in sorted(L.items()) for c in range(4)]; json.dump(V,open(D+'/v.json','w')); subprocess.run([sys.executable,'-I',ICI+'/vues.py',D,D+'/v.json'],check=True)
    A=Image.new('RGBA',(1024,7412),(0,0,0,0))
    for nom,_ in V: r,c=map(int,nom.split('_')); A.paste(Image.open(f'{D}/{nom}.png').convert('RGBa').resize((256,218),Image.LANCZOS).convert('RGBA'),(c*256,r*218))
A.save(SORTIE,quality=90,alpha_quality=95,method=6); print(os.path.getsize(SORTIE)//1024,'ko')

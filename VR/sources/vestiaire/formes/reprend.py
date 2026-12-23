"""Remet dans le dossier courant les patrons et les drapés déjà calculés (drapes.npz), pour retoucher une pièce sans tout simuler de nouveau."""
import os,numpy as np
d=np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'drapes.npz')); n=lambda a:a.astype(np.int64 if a.dtype.kind=='i' else np.float64)
np.savez('coupes.npz',**{k[6:]:n(d[k]) for k in d.files if k.startswith('coupe_')})
for v in('pantalon','veste','gilet2'): np.savez(f'drape-{v}.npz',P=n(d[f'drape_{v}_P']),F=n(d[f'drape_{v}_F']))
print('coupes.npz et trois drapés remis en place')

"""Recalculer les deux cartes après un export de géométrie.
Depuis la racine du dépôt : python VR/sources/navigation.py
Dépendances : numpy, scipy et Pillow. Repère Blender en millimètres.
"""
import gzip
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt

ROOT = Path(__file__).resolve().parents[1]
# Un échantillon tous les 2 cm. Voir aussi navigation.js.
X0, Y0, STEP = -4000, -14680, 20
SIZE = (950, 1407)


def generate(name):
    raw = gzip.decompress((ROOT / (name + '.dat')).read_bytes())
    vertices = np.frombuffer(raw, '<i2').reshape(-1, 11)[:, :9].reshape(-1, 3, 3).astype(np.int32)
    lo, hi = vertices.min(axis=1), vertices.max(axis=1)
    xy = ((vertices[:, :, :2] - [X0, Y0]) // STEP).reshape(-1, 6)

    # Projeter les maçonneries, clôtures et équipements. Les gravillons et
    # joints affleurants ne constituent pas des obstacles à la marche.
    mask = Image.new('L', SIZE, 1)
    pen = ImageDraw.Draw(mask)
    # Les brins d'herbe du pourtour sont des triangles fins qui peuvent
    # dépasser le terrain. Ils ne doivent pas bloquer le départ au jardin.
    border = (lo[:, 1] > 12950) | (lo[:, 0] > 14500) | (hi[:, 0] < -3500)
    grass = border & (lo[:, 2] < -115) & (hi[:, 2] < 155) & ((hi-lo)[:, :2].max(axis=1) < 80)
    obstacle = (hi[:, 2] > 25) & (lo[:, 2] < 2100) & ~grass
    for triangle in xy[obstacle].tolist():
        pen.polygon(triangle, fill=0, outline=0)
    pen.rectangle((0, 0, SIZE[0]-1, SIZE[1]-1), outline=0)
    # Distance libre en cm, arrondie vers le bas. Laisser une marge pour
    # la discrétisation des arêtes obliques et des pieds de barrières.
    distance = distance_transform_edt(np.asarray(mask))
    clearance = np.clip(distance * STEP / 10 - 2, 0, 32).astype('u1')

    # Le terrain est à -115 mm. Les chaussées, trottoirs, accès et dalle
    # sont des surfaces horizontales distinctes dans l'export.
    ground = Image.new('L', SIZE, 115)
    pen = ImageDraw.Draw(ground)
    for z in (-165, -144, -92, -90, -74, 0):
        for triangle in xy[(hi[:, 2] == z) & (lo[:, 2] == z)].tolist():
            pen.polygon(triangle, fill=-z)
    payload = clearance.tobytes() + ground.tobytes()
    (ROOT / ('nav-' + name + '.dat')).write_bytes(gzip.compress(payload, mtime=0))


if __name__ == '__main__':
    for model in ('visite', 'releve'):
        generate(model)

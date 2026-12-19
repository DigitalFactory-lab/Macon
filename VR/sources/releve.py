"""Créer la variante d'exercice du chantier à partir de Declic-Chantier-V7.blend.

Les écarts sont construits dans les murs. Le lecteur Web mesure ensuite les
arêtes des blocs exportés. Les modifications restent en mémoire dans Blender.
"""
import bpy
import os
import runpy

scene = bpy.context.scene
objects = scene.objects

# Libérer la ligne de visée depuis le jardin en déplaçant l'outillage.
mixer = ('Cuve •', 'Couronne et fixations', 'Éclaboussures', 'Bâti, pieds',
         'Roues et pneus', 'Volant de basculement', 'Capot moteur', 'Moteur •',
         'Équerres du carter', 'Câble enroulé')
for obj in objects:
    if obj.name.startswith(mixer):
        obj.location.x -= 3.58
for vertex in objects['Seaux, anse et truelle'].data.vertices:
    vertex.co.x += -3.58 if vertex.co.x < 8 else 1.85
objects['Niveau de 180 cm'].location.x -= 0.53

# Préserver la largeur de la baie, mais décaler les deux tableaux de 4 cm.
# L'ajustement porte sur les blocs de rive et leur lit de mortier.
def move_end(x, edge, shift):
    distance = abs(x - edge)
    weight = max(0.0, min(1.0, (0.17 - distance) / 0.13))
    return x + shift * weight

for name in ('03 Jardin', 'Reprises de joints'):
    for v in objects[name].data.vertices:
        x = v.co.x
        v.co.x = move_end(x, 7.20 if x < 8.7 else 10.20, -0.04)

# Au garage, trois rangs rentrent de 3 cm dans l'ouverture.
front = objects['02 Rue'].data
upper = {index for face in front.polygons if face.center.z > 0.8001
         for index in face.vertices}
for index in upper:
    v = front.vertices[index]
    v.co.x = move_end(v.co.x, 3.10, -0.03)

bpy.context.view_layer.update()
runpy.run_path(os.path.join(os.path.dirname(__file__), 'export.py'),
               init_globals={'asset_name': 'releve'})

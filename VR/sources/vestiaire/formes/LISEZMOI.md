# Mannequin, chaussures et équipements façonnés dans Blender

Ces scripts fabriquent `VR/local/modeles.dat`. Le corps vient de MakeHuman (modèle de base et cibles sous licence CC0) ; les vêtements, les chaussures et les équipements sont dessinés ici.

Outils : Python 3.11+, `pip install bpy numpy scipy meshoptimizer`. Pour le corps seulement : le dossier `makehuman/data` du dépôt MakeHuman, indiqué par la variable `MH`.

Travailler dans un dossier vide, hors du dépôt : les fichiers intermédiaires s'y écrivent.

## Retoucher sans tout refaire

    MH=…/makehuman/data/ python3 …/formes/pose.py        # corps.npz, coupe.npz
    python3 …/formes/reprend.py                          # patrons et drapés déjà calculés
    python3 …/formes/modeles_bottes.py                   # bottes.pkl (bottes, chaussures, baskets)
    python3 …/formes/assemble.py                         # mannequin.npz
    python3 …/formes/gilet.py                            # gilet.pkl (dont les deux gilets déchirés)
    python3 …/formes/gants.py                            # gants.pkl (dont les paumes percées)
    python3 …/formes/casque.py                           # casque.pkl (dont les coques fendues)
    python3 …/formes/exporte.py                          # VR/local/modeles.dat
    python3 -I VR/sources/serre.py VR/local/modeles.dat  # compression finale

Ensuite, refaire la lumière (voir `../`) : `extraire.mjs`, `ao.py -- 64`, `cuire_local.py -- 128 sommets`, `cuire_local.py -- 128 appoint sommets`, `exporter_local.py lumiere contacts`. Sans cela, la pièce modifiée perd ses ombres et le test `local.test.mjs` échoue. Quand seul un équipement change, `ao.py -- 64 casque/chantier/` suffit : la lumière du local et du mannequin ne dépend pas des équipements.

## Tailler un vêtement de nouveau

`coupe.py <vêtement>` découpe le patron sur le corps, `simule.py` le laisse tomber. Le découpage ne redonne jamais tout à fait le même maillage : un vêtement recoupé doit être drapé de nouveau.

    simule.py veste pliure=.9 flexion=.6 passage=50 cles=26
    simule.py pantalon pliure=1.0 repos=56 passage=84 cles=42 flexion=1 ourlet=22
    simule.py gilet pliure=1.2 repos=30 passage=44 cles=22 puis simule.py gilet dessus=1

## Repères

Mètres ; x vers la gauche du mannequin, y vers le haut, z devant. Une pièce dont le nom finit par `/porte` est déjà à sa place sur le mannequin ; `/1`, `/-1` et `/percee` portent le défaut.

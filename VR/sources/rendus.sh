#!/bin/bash
set -eu
mkdir -p work
for name in "${@:-}"; do
  echo "Rendu $name"
  blender -b Declic-Chantier-V7.blend -t 8 --python-exit-code 1 -P VR/sources/rendu.py -- "$name" >"work/$name.log" 2>&1
  python VR/sources/oidn.py "work/$name.exr"
  blender -b -t 6 --python-exit-code 1 -P VR/sources/couleurs.py -- "work/$name.exr"
  case "$name" in
    jardin|rue|seuil) ext=jpg ;;
    *) ext=webp ;;
  esac
  convert "work/$name.png" -quality 91 "VR/$name.$ext"
  echo "Créé VR/$name.$ext"
done

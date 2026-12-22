"""Dossiers communs aux scripts du vestiaire. Les calculs intermédiaires vont dans out/, qui n'est pas versionné."""
import os, sys
ICI=os.path.dirname(os.path.abspath(__file__))+os.sep
VR=os.path.normpath(os.path.join(ICI,'..','..'))+os.sep
PAYSAGE=VR+'sources'+os.sep+'paysage'+os.sep   # chantier, maisons et arbres vus par la porte
SORTIE=ICI+'out'+os.sep
os.makedirs(SORTIE,exist_ok=True)
if PAYSAGE not in sys.path: sys.path.append(PAYSAGE)

"""Dossiers communs aux scripts du paysage. Les calculs intermédiaires vont dans out/, qui n'est pas versionné."""
import os
ICI=os.path.dirname(os.path.abspath(__file__))+os.sep
VR=os.path.normpath(os.path.join(ICI,'..','..'))+os.sep
SORTIE=ICI+'out'+os.sep
os.makedirs(SORTIE,exist_ok=True)

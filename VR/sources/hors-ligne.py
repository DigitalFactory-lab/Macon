"""python3 -I VR/sources/hors-ligne.py : dresse VR/hors-ligne.json, la liste des fichiers que garde un appareil préparé pour travailler sans Internet.
À relancer après chaque changement, juste avant de publier. Avec --verifie : dit seulement si la liste est à jour."""
import hashlib,json,re,subprocess,sys,datetime
from pathlib import Path
V=Path(__file__).resolve().parent.parent; LISTE=V/'hors-ligne.json'
motif=re.compile(r"""(?:from\s*|import\s*\(?\s*|new URL\(\s*)['"]\./([\w-]+\.js)""")
def modules():
    """Les modules que les pages chargent vraiment ; les anciens restent sur le site sans être copiés."""
    vus=set(); file=[m for p in V.glob('*.html') for m in re.findall(r'<script[^>]*src="\.?/?([\w-]+\.js)',p.read_text(encoding='utf-8'))]
    while file:
        f=file.pop()
        if f in vus or not (V/f).exists(): continue
        vus.add(f); file+=motif.findall((V/f).read_text(encoding='utf-8'))
    return vus
def fichiers():
    m=modules(); suivis=subprocess.run(['git','ls-files','-co','--exclude-standard','.'],cwd=V,capture_output=True,text=True,check=True).stdout.split('\n'); out=[]
    for f in sorted(x.strip('"') for x in suivis if x):
        p=V/f; tete=f.split('/')[0]
        if not p.is_file() or tete in('sources','tests') or p.suffix in('.md','.txt') or f in('sw.js','hors-ligne.json') or (p.suffix=='.js' and '/' not in f and f not in m): continue
        b=p.read_bytes(); out.append([f,len(b),hashlib.sha256(b).hexdigest()[:12]])
    return out
F=fichiers(); version=hashlib.sha256(json.dumps(F).encode()).hexdigest()[:12]; ancien=json.loads(LISTE.read_text(encoding='utf-8')) if LISTE.exists() else {}
if '--verifie' in sys.argv: ok=ancien.get('version')==version; print('liste à jour' if ok else 'liste à refaire : python3 -I VR/sources/hors-ligne.py'); sys.exit(not ok)
if ancien.get('version')!=version: LISTE.write_text('{"version":"%s","date":"%s","fichiers":[\n%s\n]}\n'%(version,datetime.date.today().isoformat(),',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in F)),encoding='utf-8')
print(len(F),'fichiers',round(sum(x[1] for x in F)/1e6,1),'Mo',version)

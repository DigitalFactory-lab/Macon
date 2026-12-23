"""python3 -I vues.py dossier vues.json : photographie le vestiaire et les équipements sans casque.
vues.json : liste de [nom, expression]. Expressions utiles, définies dans vues.html :
  porter([['casque','chantier'],…]) habille le mannequin ; vue(x,y,z, X,Y,Z, angle, largeur, hauteur, finesse) photographie la pièce ;
  objet('gilet','hauteVisibilite',1, rotation, bascule, largeur, hauteur, finesse, grossissement) photographie un équipement ; tuile(…) sert à secours.py.
Outils : pip install playwright, et Chrome (variable CHROME si besoin)."""
import asyncio,http.server,threading,os,sys,json,base64
from playwright.async_api import async_playwright
OUT=os.path.abspath(sys.argv[1]); VUES=json.load(open(sys.argv[2])); os.makedirs(OUT,exist_ok=True); os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..'))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def end_headers(self): self.send_header('Cache-Control','no-store'); super().end_headers()
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q); port=srv.server_address[1]; threading.Thread(target=srv.serve_forever,daemon=True).start()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); pg=await b.new_page(viewport={'width':1300,'height':800})
        pg.on('pageerror',lambda e:print('ERREUR',str(e)[:600])); await pg.goto(f'http://127.0.0.1:{port}/VR/sources/vestiaire/vues.html?qualite=haute',timeout=120000); await pg.wait_for_function('window.pret===true',timeout=120000)
        for nom,expr in VUES:
            u=await pg.evaluate(expr)
            if isinstance(u,str) and u.startswith('data:'): open(os.path.join(OUT,nom+'.png'),'wb').write(base64.b64decode(u.split(',')[1]))
            else: print(nom,str(u)[:1500])
        await b.close()
asyncio.run(main())

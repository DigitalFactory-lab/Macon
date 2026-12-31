// Mission 03, « Combien de blocs ? » : mesurer un mur, entrer le nombre calculé par le binôme, le voir se monter.
import {soundControl} from './son.js?v=17'
import {landmark,rendu} from './poste.js?v=31'
import * as T from './three.js'
import {buildScene} from './model.js?v=28'
import {soigne,echelle} from './qualite.js?v=27'
import {daylight} from './lumiere.js?v=28'
import {enter} from './session7.js?v=31'
import {loadGround} from './sol.js?v=28'
import {preparer,pourcent} from './prechauffe.js?v=31'
import {interruption} from './trace.js?v=22'
import {tape,pointer} from './ruban.js?v=27'
import {sourceState,actionOf} from './vr-mesure.js?v=28'
import {boutDoigt} from './mains.js?v=28'
import {murs,metres,MAXIMUM,PALETTES} from './murs.js?v=32'
import {partie} from './comptage.js?v=32'
import {murNeuf} from './mur-neuf.js?v=32'
import {panneau,sous,libelle,bilan,pendant,conseil} from './panneau-blocs.js?v=32'

const el=id=>document.getElementById(id)
const toile=el('scene'),guide=el('guide'),entrer=el('vr')
const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.04,110),suivie=new T.PerspectiveCamera(70,1,.045,110),visee=new T.Raycaster()
// Où l'on se tient devant chaque mur, tourné entre le mur et le panneau pour voir les deux d'un coup d'œil.
// depart : x, -z, sol, puis le point regardé. oeil et voir : sur écran, d'où l'on regarde et ce qui doit
// tenir dans l'image, dans le plan du mur : vers la droite, vers le haut, vers soi. pose : ce qui s'y ajoute quand le
// mur se monte, pour les blocs qui passent au-dessus et la palette où ils retournent.
const PLACES={
 sejour:{depart:[8.45,8.05,0,7.7,4.7],panneau:[6.62,1.42,-6.55],oeil:[2,1.6,4.6],voir:[[-.25,0,0],[-.25,2.1,0],[4.25,0,0],[4.25,2.1,0]],pose:[[.2,2.45,0],[3.8,2.45,0],[1.78,0,1.05],[2.98,0,1.05]]},
 jardin:{depart:[2.4,11.4,-.115,-1.6,12.25],panneau:[.55,1.3,-13],oeil:[2.6,1.9,7.4],voir:[[-.9,-.15,2.9],[-.9,1.1,1.7],[.2,-.15,2.9],[3.9,-.1,0],[3.9,2.1,0]]}
}
const place=()=>PLACES[murs[rang].lieu]
let renderer,ground,neuf,afficheur,jeu,rang=0,dansCasque=false,ouverture=false,compatible=false,image=0,avis,tete=null,demenager=false
const son=soundControl(el('sound'),[8.35,-8,0,1])

// ---------- Repères, ruban et cotes, dans le plan du mur : x vers la droite, y en haut, z vers soi ----------
const plan=new T.Group();plan.name='Mesures';scene.add(plan)
const uni=c=>new T.MeshBasicMaterial({color:c}),encre=uni(0x2f3a48),blanc=uni(0xffffff),lavande=uni(0xe1d6f7),ambre=uni(0xffc24a)
const disque=new T.CircleGeometry(.066,40),anneau=new T.RingGeometry(.043,.058,40),centre=new T.CircleGeometry(.014,24)
const ruban=tape(plan)
let points=[],cotes=[]
function etiquette(texte){
 const c=document.createElement('canvas');c.width=420;c.height=150;const k=c.getContext('2d')
 k.fillStyle='#2f3a48';k.beginPath();if(k.roundRect)k.roundRect(0,0,420,150,40);else k.rect(0,0,420,150);k.fill()
 k.font='700 88px Poppins, sans-serif';k.fillStyle='#fff';k.textAlign='center';k.textBaseline='middle';k.fillText(texte,210,79)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=2
 return new T.Mesh(new T.PlaneGeometry(.504,.18),new T.MeshBasicMaterial({map,transparent:true,toneMapped:false}))
}
function vider(liste){for(const {groupe} of liste){plan.remove(groupe);groupe.traverse(o=>{if(o.isMesh&&![disque,anneau,centre].includes(o.geometry)){o.geometry.dispose();o.material.map?.dispose()}})}}
function preparerReperes(){
 vider(points);vider(cotes)
 points=jeu.reperes.map(r=>{
  const g=new T.Group(),a=new T.Mesh(anneau,lavande),b=new T.Mesh(centre,blanc);a.position.z=.002;b.position.z=.003
  // Au ras du sol ou contre le mur de la maison, le repère est écarté pour rester visible en entier.
  g.position.set(jeu.mur.lieu==='sejour'?Math.max(.075,Math.min(3.95,r.x)):r.x,Math.max(.07,r.y),.07);g.add(new T.Mesh(disque,encre),a,b);plan.add(g)
  return {groupe:g,anneau:a,r}
 })
 cotes=jeu.liste.map(({cle,valeur,a,b})=>{
  const g=new T.Group(),v=Math.abs(b.y-a.y)>.01,l=v?b.y-a.y:b.x-a.x,x=(a.x+b.x)/2,y=(a.y+b.y)/2
  const t=new T.Mesh(new T.BoxGeometry(v?.02:l,v?l:.02,.01),ambre);t.position.set(x,y,.03);g.add(t)
  for(const p of [a,b]){const e=new T.Mesh(new T.BoxGeometry(v?.12:.02,v?.02:.12,.01),ambre);e.position.set(p.x,p.y,.03);g.add(e)}
  const e=etiquette(metres(valeur))
  // La longueur est annoncée hors de l'ouverture, la hauteur à gauche de son trait.
  if(cle==='long')e.position.set(jeu.mur.long*.66,a.y+.22,.09)
  else if(cle==='haut')e.position.set(x-.36,1.12,.09)
  else if(cle==='large')e.position.set(x,y+.2,.09)
  else e.position.set(x,a.y+(b.y-a.y)*.27,.09)
  g.add(e);g.visible=false;plan.add(g);return {groupe:g,cle}
 })
}
function dessinerMesures(){
 const e=jeu.etat,mesure=e.phase==='mesurer',attendu=jeu.attendu
 for(const {groupe,anneau:a,r} of points){
  groupe.visible=mesure
  const choisi=e.crochet===r||e.fin===r||attendu===r,sur=e.survol===r
  // Sans indication, tous les coins se ressemblent : de petites marques, plus grandes quand on les vise.
  a.material=choisi||sur?ambre:lavande;groupe.scale.setScalar(sur?1.3:attendu===r?1.15:jeu.guide||choisi?1:.72)
 }
 const enCours=e.crochet&&(!e.fin||e.fin.cle!==e.crochet.cle)?null:e.crochet?.cle
 for(const c of cotes)c.groupe.visible=(mesure||e.phase==='compter')&&e.prises[c.cle]!==null&&c.cle!==(mesure?enCours:null)
 const bout=e.fin||e.survol||null
 ruban(mesure?e.crochet:null,mesure?bout:null)
}

// ---------- Un mur ----------
// On ne se téléporte ni dans le mur, ni sur une palette, ni dans le panneau.
const bloquer=()=>{const [x,,z]=place().panneau;ground?.obstacles([...neuf.obstacles,[x-.2,z-.2,x+.2,z+.2]])}
function commencer(i){
 const lieu=jeu&&murs[rang].lieu
 rang=i;jeu=partie(murs[i],son?.cue)
 // Le mur 3 est au jardin : dans le casque, on s'y retrouve après une brève coupure de l'image.
 demenager=!!lieu&&lieu!==murs[i].lieu
 neuf.choisir(murs[i]);neuf.placer(plan)
 const {depart:[x,y],panneau:p}=place();afficheur.placer(p,[x,-y])
 if(!dansCasque)son?.listen?.(x,-y,0,1)
 preparerReperes();bloquer()
 for(const [k,b] of [...document.querySelectorAll('nav button')].entries())b.setAttribute('aria-pressed',String(k===i))
 history.replaceState(null,'','#mur-'+(i+1))
 if(dansCasque)rafraichir();else cadrer()
}
function agir(action){
 if(typeof action==='number')jeu.changer(action)
 else if(action==='p1'||action==='p-1')jeu.changerPalettes(+action.slice(1))
 else if(action==='compter'){neuf.vider();bloquer();jeu.aller('compter');son?.cue('strap',.6)}
 else if(action==='mesurer'){neuf.vider();bloquer();jeu.aller('mesurer');son?.cue('strap',.6)}
 else if(action==='suivant'){son?.cue('strap',.6);commencer((rang+1)%murs.length);return}
 else if(action==='monter'){
  const n=jeu.monter();if(!n)return
  neuf.monter(n,{tete:()=>dansCasque?tete:null,cue:son?.cue,livre(){jeu.rendre();bloquer();rafraichir()},fini(){jeu.finir();bloquer();rafraichir()}});bloquer()
  boucle()
 }
 rafraichir()
}
let bloque=0
function boucle(){
 if(dansCasque)return
 let avant=performance.now()
 const pas=t=>{
  if(dansCasque)return
  const suite=neuf.avancer(Math.max(0,t-avant)/1000);avant=t
  rafraichir();if(suite)requestAnimationFrame(pas)
 }
 cancelAnimationFrame(bloque);bloque=requestAnimationFrame(pas)
}

// ---------- Affichage ----------
function rafraichir(vise=null){
 dessinerMesures()
 if(dansCasque){afficheur.dessiner({etat:jeu.etat,mur:murs[rang],lignes:jeu.liste,dernier:rang===murs.length-1,vise});return}
 ecran()
 // Le panneau du bas change de taille avec l'étape : le mur reste visible au-dessus.
 if((Math.abs(el('meter').offsetHeight-hauteur)>24||large!==surPose())&&!el('meter').hidden){cadrer();return}
 if(!image)image=requestAnimationFrame(()=>{image=0;if(dansCasque||renderer.xr.isPresenting)return;renderer.render(scene,camera)})
}
let ancien=''
function ecran(){
 const e=jeu.etat,m=murs[rang],dernier=rang===murs.length-1,commande=!!m.commande,tour=e.commandes+(e.phase==='compter'?1:0)
 for(const p of ['mesurer','compter','monter','resultat'])el('p-'+p).hidden=e.phase!==p
 el('etape').textContent=m.nom+' · '+{mesurer:'Mètre ruban',compter:commande?'La commande':'Combien de blocs ?',monter:e.rend?'Résultat':'Pose en cours',resultat:'Résultat'}[e.phase]+(tour>1&&e.phase!=='mesurer'?' · Commande '+tour:'')
 if(e.phase==='mesurer'){
  el('consigne').textContent=e.consigne
  const ligne=(nom,v,recent)=>`<div${recent?' class="recent"':''}><dt>${nom}</dt><dd>${v===null?'…':metres(v)}</dd></div>`
  const html=jeu.guide?jeu.liste.map(({cle,nom})=>ligne(nom,e.prises[cle],e.fin?.cle===cle&&!e.alerte)).join(''):e.libres.map((x,i,l)=>ligne('Mesure '+x.numero,x.valeur,i===l.length-1)).join('')||`<p>${conseil(m).join(' ')}</p>`
  if(html!==ancien)el('mesures').innerHTML=ancien=html
  el('entrer').textContent=commande?'Commander les blocs':'Entrer le nombre de blocs';el('entrer').classList.toggle('primary',e.toutes)
 }else if(e.phase==='compter'){
  for(const [id,v] of [['nombre',e.nombre],['palettes',e.palettes]])if(document.activeElement!==el(id)||+el(id).value!==v)el(id).value=v
  el('p-compter').classList.toggle('livraison',commande);el('nombre').setAttribute('aria-label',commande?'Blocs qui resteront':'Nombre de blocs')
  el('monter').textContent=libelle('monter',{commande});pret()
 }else if(e.phase==='monter'){
  const p=pendant(e);if(el('pose').dataset.titre!==p.titre){el('pose').dataset.titre=p.titre;el('pose').innerHTML=`<b>${p.titre}</b> ${p.texte||''}`}
 }else if(e.phase==='resultat'){
  const b=bilan(e.resultat,dernier),juste=e.resultat.etat==='fini'
  el('bilan').innerHTML=`<b>${b.titre}</b> ${b.texte}`;el('suite').textContent=b.suite
  el('apres').textContent=libelle(juste?'suivant':'compter',{dernier});el('apres').onclick=()=>agir(juste?'suivant':'compter');el('apres').classList.toggle('primary',juste)
  el('refaire').hidden=!(juste&&commande)
 }
}
const pret=()=>{const e=jeu.etat;el('monter').disabled=!(murs[rang].commande?e.palettes:e.nombre);el('plafond').hidden=!e.plafond}
let hauteur=0,large=false
const surPose=()=>['monter','resultat'].includes(jeu.etat.phase)
function cadrer(){
 if(dansCasque||!neuf)return
 large=surPose()
 const w=innerWidth,h=innerHeight,{oeil,voir:base,pose=[]}=place(),voir=large?[...base,...pose]:base,pts=voir.map(p=>plan.localToWorld(new T.Vector3(...p))),p=new T.Vector3()
 hauteur=el('meter').offsetHeight
 const bas=-1+2*Math.min(.5,(hauteur+34)/h),haut=1-2*Math.min(.2,84/h)
 camera.aspect=w/h;plan.localToWorld(camera.position.set(...oeil))
 // Direction moyenne de ce qu'il faut voir, puis le plus petit champ où tout tient au-dessus du panneau.
 const [u,,d]=oeil,az=voir.map(([x,,z])=>Math.atan2(x-u,d-z)),cap=(Math.min(...az)+Math.max(...az))/2
 cherche:for(let fov=30;fov<=112;fov+=1)for(let t=.2;t>-.9;t-=.02){
  camera.fov=fov;camera.updateProjectionMatrix();camera.rotation.set(0,0,0);camera.lookAt(plan.localToWorld(new T.Vector3(u+Math.sin(cap)*9,oeil[1]+Math.tan(t)*9,d-Math.cos(cap)*9)));camera.updateMatrixWorld(true)
  if(pts.every(q=>{p.copy(q).project(camera);return Math.abs(p.x)<.95&&p.y>bas&&p.y<haut}))break cherche
 }
 renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));renderer.setSize(w,h,false);rafraichir()
}
// Point du plan du mur touché par un rayon : u vers la droite, y en haut, à la distance t.
const inverse=new T.Matrix4(),lo=new T.Vector3(),ld=new T.Vector3()
function dansPlan({origin,direction}){
 inverse.copy(plan.matrixWorld).invert();lo.copy(origin).applyMatrix4(inverse);ld.copy(direction).transformDirection(inverse)
 if(lo.z<=.02||ld.z>=-.05)return null
 const t=-lo.z/ld.z;return {u:lo.x+ld.x*t,y:lo.y+ld.y*t,t}
}
function dire(texte,duree=0){clearTimeout(avis);el('loading').hidden=!texte;el('loading').textContent=texte;if(duree)avis=setTimeout(()=>dire(''),duree)}

// ---------- Souris et doigt ----------
function vise(ev){
 visee.setFromCamera({x:ev.clientX/innerWidth*2-1,y:1-ev.clientY/innerHeight*2},camera)
 const p=dansPlan(visee.ray);return p&&jeu.proche(p.u,p.y,ev.pointerType==='touch'?.24:.17)
}
function brancher(){
 toile.onpointermove=ev=>{if(dansCasque||!ev.isPrimary||ev.pointerType==='touch'||jeu.etat.phase!=='mesurer')return;const p=vise(ev);toile.style.cursor=p?'pointer':'crosshair';if(p===jeu.etat.survol)return;jeu.viser(p);rafraichir()}
 toile.onpointerleave=()=>{if(!dansCasque&&jeu.etat.survol){jeu.viser(null);rafraichir()}}
 toile.onpointerdown=ev=>{if(dansCasque||!ev.isPrimary||ev.button!==0)return;const p=vise(ev);if(p&&jeu.appuyer(p)){jeu.viser(null);rafraichir()}}
 el('entrer').onclick=()=>agir('compter');el('revoir').onclick=()=>agir('mesurer');el('monter').onclick=()=>agir('monter')
 el('refaire').onclick=()=>agir('compter')
 for(const b of document.querySelectorAll('[data-pas]'))b.onclick=()=>agir(+b.dataset.pas)
 for(const b of document.querySelectorAll('[data-palettes]'))b.onclick=()=>agir('p'+b.dataset.palettes)
 el('nombre').max=MAXIMUM;el('palettes').max=PALETTES
 for(const [id,fixer] of [['nombre',n=>jeu.fixer(n)],['palettes',n=>jeu.fixerPalettes(n)]]){
  el(id).oninput=()=>{const n=parseInt(el(id).value,10);fixer(Number.isFinite(n)?n:0);pret()}
  el(id).onkeydown=ev=>{if(ev.key==='Enter')agir('monter')}
 }
 for(const [i,b] of [...document.querySelectorAll('nav button')].entries()){b.disabled=false;b.onclick=()=>{if(!dansCasque&&i!==rang)commencer(i)}}
 window.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!dansCasque&&!guide.open){jeu.effacer();rafraichir()}})
 window.addEventListener('resize',cadrer)
 entrer.disabled=false;entrer.onclick=versCasque
}

// ---------- Dans le casque ----------
function activite(){
 const etats=new Map(),matrice=new T.Matrix4(),rayon=new T.Ray(),pointe=new T.Vector3(),traits=[pointer(scene,0xdcd3ee),pointer(scene,0xffcb65)]
 let principal=null,pret=false,avant=0,repete=null
 const etat=s=>{if(!etats.has(s))etats.set(s,sourceState());return etats.get(s)}
 const cacher=()=>{for(const t of traits)t(null,null)}
 function connect(session){
  for(const n of ['select','squeeze']){
   session.addEventListener(n+'start',ev=>{const s=etat(ev.inputSource);s[n]=true;if(pret)s.pending=n})
   session.addEventListener(n+'end',ev=>{etat(ev.inputSource)[n]=false})
  }
  session.addEventListener('inputsourceschange',ev=>{for(const s of ev.removed)etats.delete(s)})
  dansCasque=true;afficheur.racine.visible=true;afficheur.oublier();jeu.viser(null);rafraichir()
 }
 // Ce que touche un rayon : un bouton du panneau, ou un repère du mur.
 function cible(){
  const p=afficheur.toucher(rayon)
  if(p)return {point:p.point,action:sous(jeu.etat,p.x,p.y,murs[rang].commande)}
  const q=jeu.etat.phase==='mesurer'&&dansPlan(rayon)
  if(!q||q.t>9||q.u<-.6||q.u>jeu.mur.long+jeu.mur.amorce+.5||q.y<-.1||q.y>2.5)return null
  const r=jeu.proche(q.u,q.y,.19)
  return {point:plan.localToWorld(r?new T.Vector3(r.x,Math.max(.07,r.y),.075):new T.Vector3(q.u,q.y,0)),repere:r}
 }
 function tick(frame,space,actif,ou,bouge=false){
  pret=actif;cacher();tete=ou
  const t=performance.now(),dt=Math.min(.1,(t-(avant||t))/1000);avant=t
  if(jeu.etat.phase==='monter')neuf.avancer(dt)
  let focus=null,ordre=null
  for(const s of frame.session.inputSources){
   if(!s.targetRaySpace)continue
   const e=etat(s),action=actionOf(s,e,actif)
   if(bouge)continue
   const pose=frame.getPose(s.targetRaySpace,space);if(!pose)continue
   matrice.fromArray(pose.transform.matrix);rayon.origin.setFromMatrixPosition(matrice);rayon.direction.set(0,0,-1).transformDirection(matrice)
   const c=cible(),doigt=boutDoigt(s.handedness)
   traits[s.handedness==='left'?0:1](rayon.origin,c?.point,doigt&&pointe.copy(doigt))
   if(action&&!ordre)ordre={s,action,c}
   if(c&&(!focus||s===principal))focus={s,c,serre:e.pressed}
  }
  if(ordre){
   principal=ordre.s
   if(ordre.action==='clear')jeu.effacer()
   else if(ordre.action==='select'&&ordre.c){
    const a=ordre.c.action
    if(a!==undefined&&a!==null){if(typeof a==='number'||a[0]==='p')son?.cue('hook',.5);agir(a);repete=typeof a==='number'?{a,s:ordre.s,t:t+450}:null}
    else if(ordre.c.repere)jeu.appuyer(ordre.c.repere)
   }
  }
  // Gâchette maintenue sur + ou − : le nombre défile.
  if(repete){
   if(!focus||focus.s!==repete.s||!focus.serre||focus.c.action!==repete.a)repete=null
   else if(t>repete.t){repete.t=t+130;jeu.changer(repete.a)}
  }
  jeu.viser(focus?.c.repere||null)
  rafraichir(focus?.c.action??null)
  // Le mur suivant est ailleurs : la séance reprend à l'endroit prévu pour lui.
  if(demenager){demenager=false;return true}
  return false
 }
 function suspend(){pret=false;principal=null;repete=null;avant=0;etats.clear();cacher()}
 function finish(){
  suspend();dansCasque=false;tete=null;afficheur.racine.visible=false
  // Le mur commencé dans le casque se termine d'un coup sur l'écran.
  if(neuf.enCours)neuf.finir()
  jeu.viser(null);cadrer()
 }
 return {connect,tick,suspend,finish,get station(){return place().depart}}
}
async function versCasque(){
 if(ouverture||dansCasque)return
 if(!compatible){el('device').hidden=false;guide.showModal();return}
 son?.arm();ouverture=true;entrer.disabled=true
 try{
  const session=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor']})
  await enter({sound:son,renderer,scene,camera:suivie,session,ground,activity:activite(),done(texte,bilan){
   ouverture=false;entrer.disabled=false
   if(bilan.shown&&(!bilan.reason||bilan.reason==='VR quittée.'))el('return').showModal?.()
   else dire(texte,9000)
  }})
 }catch(e){ouverture=false;entrer.disabled=false;dire('Ouverture VR impossible ('+e.name+'). Vérifie l’autorisation du casque.',7000)}
}

el('help').onclick=()=>{el('device').hidden=true;guide.showModal()}
async function demarrer(){
 try{compatible=!!navigator.xr&&await navigator.xr.isSessionSupported('immersive-vr')}catch{compatible=false}
 renderer=new T.WebGLRenderer({canvas:toile,antialias:soigne||!compatible,alpha:false})
 renderer.xr.enabled=true;renderer.xr.setFramebufferScaleFactor(echelle(.68))
 scene.background=new T.Color(0xabdaef);scene.fog=new T.FogExp2(0xcde1ed,.0135)
 const soleil=new T.DirectionalLight(0xffebce,3.25);soleil.position.set(17,16.3,-10);soleil.target.position.set(5,0,-5)
 scene.add(soleil,soleil.target,new T.HemisphereLight(0xe4f3ff,0xd3bea6,1.77))
 const lumiere=daylight('eclairage-visite',{construit:true})
 const [carte]=await Promise.all([compatible?loadGround('visite'):null,buildScene(scene,renderer,{bake:lumiere}),rendu,...[500,600,700].map(p=>document.fonts.load(p+' 40px Poppins').catch(()=>{}))])
 ground=carte;landmark(scene,ground)
 neuf=await murNeuf(scene,await lumiere)
 afficheur=panneau(scene);afficheur.racine.visible=false
 const voulu=/^#mur-([1-3])$/.exec(location.hash);commencer(voulu?+voulu[1]-1:0)
 if(compatible){
  entrer.querySelector('span').textContent='Entrer en VR';entrer.setAttribute('aria-label','Entrer en VR')
  afficheur.racine.visible=true
  await preparer({renderer,scene,camera:suivie,ground,sound:son,avance:pourcent(t=>dire('Préparation du chantier… '+t))})
  afficheur.racine.visible=false
 }
 brancher();el('meter').hidden=false;cadrer();dire(compatible&&interruption||'',12000)
}
demarrer().catch(e=>{
 console.error(e);dire('Le chantier n’a pas pu être chargé. Vérifie la connexion et WebGL.')
 entrer.disabled=false;entrer.querySelector('span').textContent='Réessayer';entrer.setAttribute('aria-label','Réessayer');entrer.onclick=()=>location.reload()
})

// Mission 03, « Combien de blocs ? » : mesurer un mur, entrer le nombre calculé par le binôme, le voir se monter.
import {soundControl} from './son.js?v=17'
import {landmark,rendu} from './poste.js?v=27'
import * as T from './three.js'
import {buildScene} from './model.js?v=27'
import {soigne,echelle} from './qualite.js?v=27'
import {daylight} from './lumiere.js?v=27'
import {enter} from './session7.js?v=27'
import {loadGround} from './sol.js?v=27'
import {preparer,pourcent} from './prechauffe.js?v=27'
import {interruption} from './trace.js?v=22'
import {tape,pointer} from './ruban.js?v=27'
import {sourceState,actionOf} from './vr-mesure.js?v=27'
import {boutDoigt} from './mains.js?v=27'
import {murs,metres,MAXIMUM} from './murs.js?v=27'
import {partie} from './comptage.js?v=27'
import {murNeuf,ANGLE,AVANT} from './mur-neuf.js?v=27'
import {panneau,zones,sous,libelle} from './panneau-blocs.js?v=27'

const el=id=>document.getElementById(id)
const toile=el('scene'),guide=el('guide'),entrer=el('vr')
const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.04,110),suivie=new T.PerspectiveCamera(70,1,.045,110),visee=new T.Raycaster()
// Arrivée dans le séjour, côté jardin, tourné entre le mur et le panneau pour voir les deux d'un coup d'œil.
// Format : x, -z, sol, puis le point regardé.
const DEPART=[8.45,8.05,0,7.7,4.7],PANNEAU=[6.62,1.42,-6.55]
let renderer,ground,neuf,afficheur,jeu,rang=0,dansCasque=false,ouverture=false,compatible=false,image=0,avis,tete=null
const son=soundControl(el('sound'),[8.35,-8,0,1])

// ---------- Repères, ruban et cotes, dans le plan du mur : x vers la droite, y en haut, z vers soi ----------
const plan=new T.Group();plan.name='Mesures';plan.rotation.y=Math.PI;scene.add(plan)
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
  g.position.set(jeu.mur.amorce?r.x:Math.max(.075,r.x),Math.max(.07,r.y),.07);g.add(new T.Mesh(disque,encre),a,b);plan.add(g)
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
  else e.position.set(x,a.y+(b.y-a.y)*(jeu.mur.baie.genre==='porte'?.27:.24),.09)
  g.add(e);g.visible=false;plan.add(g);return {groupe:g,cle}
 })
}
function dessinerMesures(){
 const e=jeu.etat,mesure=e.phase==='mesurer',attendu=jeu.attendu
 for(const {groupe,anneau:a,r} of points){
  groupe.visible=mesure
  const choisi=e.crochet===r||e.fin===r||attendu===r,sur=e.survol===r
  a.material=choisi||sur?ambre:lavande;groupe.scale.setScalar(sur?1.3:attendu===r?1.15:1)
 }
 const enCours=e.crochet&&(!e.fin||e.fin.cle!==e.crochet.cle)?null:e.crochet?.cle
 for(const c of cotes)c.groupe.visible=(mesure||e.phase==='compter')&&e.prises[c.cle]!==null&&c.cle!==(mesure?enCours:null)
 const bout=e.fin||e.survol||null
 ruban(mesure?e.crochet:null,mesure?bout:null)
}

// ---------- Un mur ----------
// On ne se téléporte ni dans le mur, ni sur une palette, ni sur le pied du panneau.
const bloquer=()=>ground?.obstacles([...neuf.obstacles,[PANNEAU[0]-.2,PANNEAU[2]-.2,PANNEAU[0]+.2,PANNEAU[2]+.2]])
function commencer(i){
 rang=i;jeu=partie(murs[i],son?.cue)
 neuf.choisir(murs[i]);plan.position.set(ANGLE-murs[i].amorce,0,AVANT);plan.updateMatrixWorld(true)
 preparerReperes();bloquer()
 for(const [k,b] of [...document.querySelectorAll('nav button')].entries())b.setAttribute('aria-pressed',String(k===i))
 history.replaceState(null,'','#mur-'+(i+1))
 rafraichir()
}
function agir(action){
 if(typeof action==='number')jeu.changer(action)
 else if(action==='compter'){neuf.vider();bloquer();jeu.aller('compter');son?.cue('strap',.6)}
 else if(action==='mesurer'){jeu.aller('mesurer');son?.cue('strap',.6)}
 else if(action==='suivant'){son?.cue('strap',.6);commencer((rang+1)%murs.length);return}
 else if(action==='monter'){
  const n=jeu.monter();if(!n)return
  neuf.monter(n,{tete:dansCasque?tete:null,cue:son?.cue,fini(){jeu.finir();bloquer();rafraichir()}})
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
let dernierCompte=0
function rafraichir(vise=null){
 dessinerMesures()
 if(dansCasque){
  // Pendant la pose, quatre mises à jour par seconde suffisent : l'image du panneau est lourde pour un casque.
  const e=jeu.etat,t=performance.now();if(e.phase==='monter'&&t-dernierCompte<240)return
  dernierCompte=t
  afficheur.dessiner({etat:e,mur:{nom:murs[rang].nom,lignes:jeu.liste},dernier:rang===murs.length-1,poses:neuf.poses,vise,tous:murs.length})
  return
 }
 ecran()
 if(!image)image=requestAnimationFrame(()=>{image=0;if(dansCasque||renderer.xr.isPresenting)return;renderer.render(scene,camera)})
}
let ancien=''
function ecran(){
 const e=jeu.etat,m=murs[rang],dernier=rang===murs.length-1
 for(const p of ['mesurer','compter','monter','resultat'])el('p-'+p).hidden=e.phase!==p
 el('etape').textContent=m.nom+' · '+{mesurer:'Mètre ruban',compter:'Combien de blocs ?',monter:'Pose en cours',resultat:'Résultat'}[e.phase]
 if(e.phase==='mesurer'){
  el('consigne').textContent=e.consigne
  const html=jeu.liste.map(({cle,nom})=>`<div${e.fin?.cle===cle&&!e.alerte?' class="recent"':''}><dt>${nom}</dt><dd>${e.prises[cle]===null?'…':metres(e.prises[cle])}</dd></div>`).join('')
  if(html!==ancien)el('mesures').innerHTML=ancien=html
  el('entrer').classList.toggle('primary',e.toutes)
 }else if(e.phase==='compter'){
  if(document.activeElement!==el('nombre')||+el('nombre').value!==e.nombre)el('nombre').value=e.nombre
  el('monter').disabled=!e.nombre;el('plafond').hidden=!e.plafond
 }else if(e.phase==='monter')el('compteur').textContent=neuf.poses
 else{
  const {complet,reste,poses}=e.resultat,juste=complet&&!reste
  el('bilan').innerHTML=`<b>${poses}</b> ${poses>1?'blocs posés':'bloc posé'}`+(reste?` · <b class="trop">${reste}</b> ${reste>1?'blocs en trop':'bloc en trop'}`:complet?', le mur est complet':', le mur n’est pas fini')
  el('suite').textContent=!juste?'Cherchez à deux d’où vient l’écart.':dernier?'Les trois murs sont montés.':'Échangez les rôles pour le mur suivant.'
  el('apres').textContent=libelle(juste?'suivant':'compter',dernier);el('apres').onclick=()=>agir(juste?'suivant':'compter');el('apres').classList.toggle('primary',juste)
 }
}
function cadrer(){
 if(dansCasque||!neuf)return
 const w=innerWidth,h=innerHeight,a=w/h,bas=Math.min(.42,el('meter').offsetHeight/h+.05)
 // Tout le mur dans la partie libre de l'écran, au-dessus du panneau.
 camera.position.set(8.62,1.6,-9.35);const d=AVANT-camera.position.z
 const large=2*Math.atan(2.55/d),haut=2*Math.atan(1.55/d)/(1-bas)
 camera.aspect=a;camera.fov=T.MathUtils.radToDeg(Math.min(1.9,Math.max(haut,2*Math.atan(Math.tan(large/2)/a))))
 const centreY=1.02,demi=d*Math.tan(T.MathUtils.degToRad(camera.fov)/2)
 camera.lookAt(8.62,centreY-demi*bas,AVANT);camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
 renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));renderer.setSize(w,h,false);rafraichir()
}
function dire(texte,duree=0){clearTimeout(avis);el('loading').hidden=!texte;el('loading').textContent=texte;if(duree)avis=setTimeout(()=>dire(''),duree)}

// ---------- Souris et doigt ----------
function vise(ev){
 visee.setFromCamera({x:ev.clientX/innerWidth*2-1,y:1-ev.clientY/innerHeight*2},camera)
 const {origin:o,direction:d}=visee.ray;if(d.z<=.01)return null
 const t=(AVANT-o.z)/d.z;return jeu.proche(plan.position.x-(o.x+d.x*t),o.y+d.y*t,ev.pointerType==='touch'?.24:.17)
}
function brancher(){
 toile.onpointermove=ev=>{if(dansCasque||!ev.isPrimary||ev.pointerType==='touch'||jeu.etat.phase!=='mesurer')return;const p=vise(ev);toile.style.cursor=p?'pointer':'crosshair';if(p===jeu.etat.survol)return;jeu.viser(p);rafraichir()}
 toile.onpointerleave=()=>{if(!dansCasque&&jeu.etat.survol){jeu.viser(null);rafraichir()}}
 toile.onpointerdown=ev=>{if(dansCasque||!ev.isPrimary||ev.button!==0)return;const p=vise(ev);if(p&&jeu.appuyer(p)){jeu.viser(null);rafraichir()}}
 el('entrer').onclick=()=>agir('compter');el('revoir').onclick=()=>agir('mesurer');el('monter').onclick=()=>agir('monter')
 for(const b of document.querySelectorAll('[data-pas]'))b.onclick=()=>agir(+b.dataset.pas)
 el('nombre').max=MAXIMUM
 el('nombre').oninput=()=>{const n=parseInt(el('nombre').value,10);jeu.fixer(Number.isFinite(n)?n:0);el('monter').disabled=!jeu.etat.nombre;el('plafond').hidden=!jeu.etat.plafond}
 el('nombre').onkeydown=ev=>{if(ev.key==='Enter')agir('monter')}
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
  if(p)return {point:p.point,action:sous(jeu.etat,p.x,p.y)}
  if(jeu.etat.phase!=='mesurer'||rayon.direction.z<=.05||rayon.origin.z>=AVANT)return null
  const t=(AVANT-rayon.origin.z)/rayon.direction.z;if(t>9)return null
  const q=rayon.at(t,new T.Vector3()),u=plan.position.x-q.x
  if(u<-.6||u>jeu.mur.long+.5||q.y<-.1||q.y>2.5)return null
  const r=jeu.proche(u,q.y,.19)
  return {point:r?new T.Vector3(plan.position.x-r.x,Math.max(.07,r.y),AVANT-.075):q,repere:r}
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
    if(a!==undefined&&a!==null){if(typeof a==='number')son?.cue('hook',.5);agir(a);repete=typeof a==='number'?{a,s:ordre.s,t:t+450}:null}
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
  return false
 }
 function suspend(){pret=false;principal=null;repete=null;avant=0;etats.clear();cacher()}
 function finish(){
  suspend();dansCasque=false;tete=null;afficheur.racine.visible=false
  // Le mur commencé dans le casque se termine d'un coup sur l'écran.
  if(neuf.enCours)neuf.finir()
  jeu.viser(null);cadrer()
 }
 return {connect,tick,suspend,finish,get station(){return DEPART}}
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
 afficheur=panneau(scene,PANNEAU,[DEPART[0],-DEPART[1]]);afficheur.racine.visible=false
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

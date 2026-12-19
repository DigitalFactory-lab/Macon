import {Panorama} from './panorama.js?v=7'
import {ambience} from './ambiance.js'
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)]
const view=$('#viewer'),pano=new Panorama($('#pano')),nav=$('#angles'),notice=$('#notice')
const choices={pano:['Jardin','Seuil','Rue'],live:['Jardin','Séjour','Entrée','Ensemble','Rue'],photo:['Avant / après','Cuve','Seuil','Joints','Portail']}
const street=location.hash==='#rue'
const index={pano:street?2:0,live:street?4:0,photo:street?4:0}
let mode='pano',walk,loading,active=0,timer,audio,requested=false
function note(t,ms=0){
 clearTimeout(timer);notice.textContent=t;notice.hidden=!t
 if(ms)timer=setTimeout(()=>{notice.hidden=true},ms)
}
const reveal=$('#reveal')
reveal.oninput=()=>{
 $('#cadre').style.setProperty('--pct',reveal.value+'%')
 $('.left').hidden=reveal.value<22;$('.right').hidden=reveal.value>78
}
function selected(){[...nav.children].forEach((el,i)=>el.setAttribute('aria-pressed',String(index[mode]===i)))}
async function jump(i,tips=false){
 const seq=++active
 index[mode]=i;selected();note('')
 if(mode==='pano'&&i===2)index.live=4
 if(mode==='pano'){
  const name=['jardin','seuil','rue'][i]
  if(name!==pano.name)note('Ouverture du panorama…')
  try{await pano.load(name)}catch{
   if(seq!==active)return
   index.photo=[0,2,4][i]
   await select('photo');note('Panorama indisponible. Les vues HD restent accessibles.',3500);return
  }
  if(seq!==active)return
  note(tips?'Fais glisser la vue pour explorer le chantier.':'',3300)
 }else if(mode==='live'){
  walk.goto(i);if(tips)note('Marche avec le disque ou les flèches. Glisse pour regarder autour de toi.',4400)
 }else{
  const path=['baie','cuve','interieur','joints','portail'][i]
  $('#photoCaption').textContent=['La baie côté jardin','La bétonnière','Depuis le séjour','La maçonnerie','Accès depuis la rue'][i]
  $('#photoGuide').textContent=['Déplace le curseur pour comparer les deux versions.','La cuve, le volant et le bâti vus de près.','Le passage entre les deux côtés de la baie.','Les joints au bord de l’ouverture.','Le portail ouvert et les palettes de livraison à droite.'][i]
  $('#compare').hidden=i!==0
  $('#apres').src=path+'.webp?v=7'
  $('#apres').alt=['Baie de trois mètres et bétonnière','Détail du volant et de la cuve','Depuis le séjour, vers le jardin','Blocs et joints du tableau de baie','Accès au chantier depuis le trottoir opposé'][i]
  if(i===0){reveal.value=34;reveal.oninput()}
 }
}
let order=0
async function select(next,tips=true){
 const token=++order
 if(next==='live'&&!walk){
  const c=$('#live')
  if(!(c.getContext('webgl2',{antialias:true,alpha:false})||c.getContext('webgl',{antialias:true,alpha:false}))){
   note('WebGL est désactivé dans ce navigateur. Tu peux explorer les panoramas et les vues HD.',5400);return
  }
  note('Chargement de la visite libre…')
  try{loading??=import('./tour.js?v=7').then(m=>m.tour());walk=await loading}
  catch(e){loading=null;console.error(e);if(token===order)note('La visite libre ne peut pas se charger. Réessaie ou ouvre les vues HD.',5200);return}
  if(token!==order){if(mode!=='live')$('#pad').hidden=true;return}
 }
 mode=next;view.dataset.mode=next
 for(const m of Object.keys(choices))$('#'+m).hidden=m!==mode
 $('#pad').hidden=true
 for(const el of $$('nav button'))el.setAttribute('aria-pressed',String(mode===el.dataset.go))
 nav.replaceChildren(...choices[mode].map((s,i)=>{const b=document.createElement('button');b.textContent=s;b.onclick=()=>jump(i);return b}))
 await jump(index[mode],tips)
}
$('#apres').onerror=()=>note('Cette vue est indisponible. Sélectionne un autre angle.',3800)
for(const el of $$('nav button'))el.onclick=()=>select(el.dataset.go)
$('#help').onclick=()=>{note('');$('#aide').showModal()}
$('#aide').onclick=e=>{if(e.target===$('#aide')&&e.offsetX<0)$('#aide').close()}
$('#sound').onclick=async()=>{
 try{
  audio??=ambience(()=>mode==='live'?walk.heading():mode==='pano'?pano.yaw-[2.42,.534,.04][index.pano]:-2.42)
  requested=!requested
  if(requested)await audio.resume();else await audio.suspend()
  $('#sound').setAttribute('aria-pressed',String(requested));$('#sound').setAttribute('aria-label',(requested?'Couper':'Activer')+' l’ambiance sonore')
 }catch{requested=false;note('Son indisponible dans ce navigateur.',2800)}
}
document.addEventListener('visibilitychange',()=>{if(audio&&requested){if(document.hidden)audio.suspend();else audio.resume()}})
for(const elem of [$('#pano'),$('#live'),$('#pad')])elem.addEventListener('pointerdown',()=>note(''))
window.addEventListener('resize',()=>{if(mode==='pano')pano.schedule(false)})
window.addEventListener('keydown',e=>{
 if(mode!=='pano'||$('#aide').open)return
 if(e.key==='ArrowLeft')pano.yaw-=.087;else if(e.key==='ArrowRight')pano.yaw+=.087;else if(e.key==='ArrowUp')pano.pitch+=.087;else if(e.key==='ArrowDown')pano.pitch-=.087;else return
 pano.schedule(true)
})
select('pano')


import {Panorama} from './panorama.js?v=7'
import {ambience} from './ambiance.js'
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)]
const view=$('#viewer'),pano=new Panorama($('#pano')),nav=$('#angles'),notice=$('#notice')
const choices={pano:['Jardin','Seuil','Rue'],live:['Jardin','Séjour','Entrée','Ensemble','Rue']}
const street=location.hash==='#rue'
const index={pano:street?2:0,live:street?4:0}
let mode='pano',walk,loading,active=0,timer,audio,requested=false
function note(t,ms=0){
 clearTimeout(timer);notice.textContent=t;notice.hidden=!t
 if(ms)timer=setTimeout(()=>{notice.hidden=true},ms)
}
if(new URLSearchParams(location.search).get('depuis')==='02'){
 const step=new URLSearchParams(location.search).get('etape')==='1'?'1':'0'
 $('#return').href='./?v=15&etape='+step+'#mission-02'
 $('#return small').textContent='Mission 02'
 $('#xrLink').href='visite-simple.html?v=15&depuis=02&etape='+step
}
function selected(){[...nav.children].forEach((el,i)=>el.setAttribute('aria-pressed',String(index[mode]===i)))}
async function jump(i,tips=false){
 const seq=++active
 index[mode]=i;selected();note('')
 if(mode==='pano')index.live=[0,1,4][i]
 if(mode==='pano'){
  const name=['jardin','seuil','rue'][i]
  if(name!==pano.name)note('Ouverture du panorama…')
  try{await pano.load(name)}catch{
   if(seq!==active)return
   note('Le panorama ne se charge pas. Vérifie la connexion puis choisis un autre point de vue.');return
  }
  if(seq!==active)return
  note(tips?'Fais glisser la vue pour explorer le chantier.':'',3300)
 }else if(mode==='live'){
  walk.goto(i);index.pano=i===4?2:i===1?1:0;if(tips)note('Marche avec le disque ou les flèches. Glisse pour regarder autour de toi.',4400)
 }
}
async function fallback(token){
 if(token!==order)return
 await select('pano',false)
 if(token+1===order&&notice.hidden)note('Visite en panorama. La marche en 3D est indisponible sur cet appareil.',5200)
}
let order=0
async function select(next,tips=true){
 const token=++order
 if(next==='live'&&!walk){
  const c=$('#live')
  if(!c.getContext('webgl2',{antialias:true,alpha:false})){
   return fallback(token)
  }
  note('Chargement de la visite libre…')
  try{loading??=import('./tour.js?v=15').then(m=>m.tour());walk=await loading}
  catch{loading=null;return fallback(token)}
  if(token!==order){if(mode!=='live')$('#pad').hidden=true;return}
 }
 mode=next;view.dataset.mode=next
 for(const m of Object.keys(choices))$('#'+m).hidden=m!==mode
 $('#pad').hidden=true
 for(const el of $$('nav button'))el.setAttribute('aria-pressed',String(mode===el.dataset.go))
 nav.replaceChildren(...choices[mode].map((s,i)=>{const b=document.createElement('button');b.textContent=s;b.onclick=()=>jump(i);return b}))
 await jump(index[mode],tips)
}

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
select('live')

// Copie complète de l'activité dans l'appareil, pour travailler sans Internet.
// La liste des fichiers (hors-ligne.json) est dressée par sources/hors-ligne.py à chaque publication.
// Si on a oublié de la refaire, la copie prend quand même ce que le site sert, et retrouve les fichiers ajoutés.
const REGISTRE='declic-chantier',racine=new URL('./',import.meta.url).href
export const possible=()=>window.isSecureContext&&'serviceWorker' in navigator&&'caches' in window&&!!window.crypto?.subtle
const pause=ms=>new Promise(f=>setTimeout(f,ms))

export async function liste(){
 const r=await fetch(racine+'hors-ligne.json',{cache:'no-store'})
 if(!r.ok)throw Error('Liste absente')
 return r.json()
}
// Ce que l'appareil garde déjà : null, ou la liste enregistrée avec la copie.
export async function etat(){
 const actif=await (await caches.open(REGISTRE)).match(racine+'actif')
 if(!actif)return null
 const nom=await actif.text(),l=await (await caches.open(nom)).match(racine+'hors-ligne.json')
 return l?{nom,...await l.json()}:null
}
// Octets à télécharger pour passer de la copie présente à la version en ligne.
export function reste(neuf,ancien){
 const avant=new Map(ancien?.fichiers.map(([f,,h])=>[f,h]))
 return neuf.fichiers.reduce((somme,[f,octets,h])=>somme+(avant.get(f)===h?0:octets),0)
}
async function empreinte(octets){
 const h=await crypto.subtle.digest('SHA-256',octets)
 return [...new Uint8Array(h).slice(0,6)].map(b=>b.toString(16).padStart(2,'0')).join('')
}
const marque=r=>r?.headers.get('x-empreinte')
// Un fichier qui ne correspond plus à la liste est pris tel que le site le sert, s'il arrive deux fois pareil.
async function chercher(f,attendue){
 let avant
 for(let essai=1;;essai++){
  try{
   const r=await fetch(racine+encodeURI(f)+'?copie='+attendue+essai,{cache:'no-store'})
   if(r.status===404)return null
   if(!r.ok)throw Error(f+' · '+r.status)
   const octets=await r.arrayBuffer(),h=await empreinte(octets)
   if(h===attendue||h===avant)return {h,octets,type:r.headers.get('content-type')||'application/octet-stream'}
   avant=h
  }catch(e){if(essai>3)throw e}
  await pause(1200*essai)
 }
}
const adresses=/["'`(]\.?\/?((?:[\w-]+\/)*[\w-]+\.(?:js|css|html|json|dat|webp|jpg|png|svg|mp3|woff2|pdf))(?:\?v=[\w.]+)?(?=["'`)#&])/g
export async function preparer(avance=()=>{}){
 const neuf=await liste(),ancien=await etat()
 if(ancien?.version!==neuf.version||!ancien.exact){
  // Demander au navigateur de ne pas effacer la copie quand la mémoire se remplit.
  await Promise.race([navigator.storage?.persist?.().catch(()=>{}),pause(1500)])
  const nom=REGISTRE+' '+neuf.version,copie=await caches.open(nom),vieille=ancien&&await caches.open(ancien.nom)
  const total=neuf.fichiers.reduce((a,[,o])=>a+o,0),file=[...neuf.fichiers],pris=new Map();let fait=0
  async function garder([f,octets,h]){
   const cle=racine+encodeURI(f),present=await copie.match(cle)
   if(present&&marque(present)===h){pris.set(f,[f,octets,h]);return}
   const vieux=await vieille?.match(cle)
   if(vieux&&marque(vieux)===h){await copie.put(cle,vieux);pris.set(f,[f,octets,h]);return}
   const recu=await chercher(f,h)
   if(!recu)return
   await copie.put(cle,new Response(recu.octets,{headers:{'content-type':recu.type,'x-empreinte':recu.h}}))
   pris.set(f,[f,recu.octets.byteLength,recu.h])
  }
  const tout=(quoi,suivre)=>Promise.all(Array.from({length:6},async()=>{while(quoi.length){const x=quoi.shift();await garder(x);suivre?.(x)}}))
  await tout(file,x=>{fait+=x[1];avance(fait/total)})
  // Fichiers cités par les pages et les modules, mais absents de la liste.
  let exact=neuf.fichiers.every(([f,,h])=>pris.get(f)?.[2]===h),lus=new Set()
  for(;;){
   const aLire=[...pris.keys()].filter(f=>/\.(html|js|css)$/.test(f)&&!/^(three|cannon)\.js$/.test(f)&&!lus.has(f)),ajouts=new Set()
   for(const f of aLire){
    lus.add(f)
    for(const [,g] of (await (await copie.match(racine+encodeURI(f))).text()).matchAll(adresses))if(!pris.has(g)&&!absents.has(g))ajouts.add(g)
   }
   if(!ajouts.size)break
   for(const g of ajouts)absents.add(g)
   await tout([...ajouts].map(g=>[g,0,'']))
   for(const g of ajouts)if(pris.has(g))exact=false
  }
  await copie.put(racine+'hors-ligne.json',new Response(JSON.stringify({...neuf,exact,fichiers:[...pris.values()]}),{headers:{'content-type':'application/json'}}))
  await (await caches.open(REGISTRE)).put(racine+'actif',new Response(nom))
  for(const k of await caches.keys())if(k.startsWith(REGISTRE+' ')&&k!==nom)await caches.delete(k)
 }
 await navigator.serviceWorker.register(racine+'sw.js')
 await navigator.serviceWorker.ready
 return neuf
}
// Adresses déjà essayées sans succès, ou jamais utiles sans Internet.
const absents=new Set(['hors-ligne.json','sw.js'])
export async function retirer(){
 for(const k of await caches.keys())if(k.startsWith(REGISTRE))await caches.delete(k)
 const s=await navigator.serviceWorker.getRegistration(racine)
 await s?.unregister()
}
// Sur l'accueil, avec Internet, un appareil déjà préparé reprend seul les fichiers qui ont changé.
export async function tenirAJour(){
 if(!possible()||!navigator.onLine||!await etat())return
 await preparer()
}
export function pageHorsLigne(root,{entry,back}){
 root.innerHTML=`<div class="page">${back}${entry('Préparer les appareils','Travailler','sans Internet','Le casque et la tablette peuvent garder toute l’activité en mémoire. À faire une fois sur chaque appareil, avant l’atelier.')}
 <div class="pair equal"><article class="panel copie"><h2>Cet appareil</h2>
 <p role="status" id="copie-etat">Vérification…</p><progress max="1" value="0" hidden aria-label="Avancement du téléchargement"></progress>
 <div class="actions"><button type="button" class="button" id="copie-garder" hidden></button><button type="button" class="button alt" id="copie-retirer" hidden>Effacer la copie</button></div></article>
 <div class="box"><h2>Le jour de l’atelier</h2><div class="step"><b>1</b><div><h3>Ouvrir la même adresse</h3><p>Dans le navigateur de l’appareil, ouvre l’accueil comme d’habitude. Garde-le dans les favoris.</p></div></div>
 <div class="step"><b>2</b><div><h3>Travailler sans Wi-Fi</h3><p>Les missions, les fiches et le chantier s’ouvrent depuis la mémoire de l’appareil.</p></div></div>
 <div class="step"><b>3</b><div><h3>Mettre à jour</h3><p>Quand le Wi-Fi revient, ouvre l’accueil et laisse-le affiché une minute. La copie se met à jour toute seule.</p></div></div></div></div></div>`
 const $=s=>root.querySelector(s),etatTexte=$('#copie-etat'),barre=$('progress'),garder=$('#copie-garder'),effacer=$('#copie-retirer')
 const mo=o=>o<1e6?'moins de 1 Mo':Math.round(o/1e6)+' Mo'
 const jour=d=>new Date(d+'T12:00').toLocaleDateString('fr-BE',{day:'numeric',month:'long',year:'numeric'})
 async function montrer(){
  barre.hidden=true;garder.disabled=effacer.disabled=false
  if(!possible()){garder.hidden=effacer.hidden=true;etatTexte.textContent='Ce navigateur ne sait pas garder l’activité. Il faut une connexion pour l’utiliser.';return}
  const copie=await etat(),neuf=await liste().catch(()=>null)
  effacer.hidden=!copie;garder.hidden=!neuf||copie?.version===neuf.version
  if(!copie){
   etatTexte.textContent=neuf?'Pas encore prêt. Connecte-le au Wi-Fi, puis télécharge l’activité.':'Pas encore prêt. Il faut une connexion pour télécharger l’activité.'
   if(neuf)garder.textContent='Télécharger l’activité · '+mo(reste(neuf))
  }else if(garder.hidden)etatTexte.textContent='Prêt. Tu peux couper le Wi-Fi. Copie du '+jour(copie.date)+'.'
  else{etatTexte.textContent='Prêt, mais une version plus récente existe.';garder.textContent='Mettre à jour · '+mo(reste(neuf,copie))}
 }
 garder.onclick=async()=>{
  garder.disabled=effacer.disabled=true;barre.hidden=false;barre.value=0
  try{
   await preparer(part=>{barre.value=part;etatTexte.textContent='Téléchargement… '+Math.round(part*100)+' %. Garde cette page ouverte.'})
   await montrer()
  }catch(e){
   console.warn(e);await montrer()
   etatTexte.textContent='Le téléchargement s’est arrêté. Vérifie le Wi-Fi et relance : il reprend où il en était.'
  }
 }
 effacer.onclick=async()=>{effacer.disabled=true;await retirer();await montrer()}
 montrer().catch(e=>{console.warn(e);etatTexte.textContent='La mémoire du navigateur n’est pas accessible.'})
}

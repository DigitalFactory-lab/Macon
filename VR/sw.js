// Travail sans Internet. Ce fichier n'agit que sur les appareils préparés depuis la page « Sans Internet ».
// Avec Internet, tout passe par le réseau, comme avant. Sans Internet, la copie gardée prend le relais.
const racine=new URL('./',self.location.href).href,REGISTRE='declic-chantier'
const PAGE=6000,FICHIER=20000   // attente du réseau avant de prendre la copie, en millisecondes
const surCopie=new Set()        // pages ouvertes depuis la copie : leurs fichiers en viennent aussi

self.addEventListener('install',()=>self.skipWaiting())
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 const q=e.request
 // Les téléchargements de la copie elle-même (no-store) ne passent pas par ici.
 if(q.method!=='GET'||!q.url.startsWith(racine)||q.cache==='no-store')return
 e.respondWith(servir(e))
})
async function garde(q){
 const actif=await (await caches.open(REGISTRE)).match(racine+'actif')
 if(!actif)return
 const u=new URL(q.url)
 if(u.pathname.endsWith('/'))u.pathname+='index.html'
 return (await caches.open(await actif.text())).match(u.origin+u.pathname,{ignoreVary:true})
}
function attendre(promesse,ms){
 return new Promise((oui,non)=>{
  const t=setTimeout(()=>non(Error('Réseau trop lent')),ms)
  promesse.then(r=>{clearTimeout(t);oui(r)},e=>{clearTimeout(t);non(e)})
 })
}
async function servir(e){
 const q=e.request,page=q.mode==='navigate'
 if(!page&&surCopie.has(e.clientId)){const r=await garde(q);if(r)return r}
 try{
  const r=await attendre(fetch(q),page?PAGE:FICHIER)
  if(r.status<500)return r
  throw Error('Serveur '+r.status)
 }catch(erreur){
  const r=await garde(q)
  if(!r)throw erreur
  if(page&&e.resultingClientId)surCopie.add(e.resultingClientId)
  return r
 }
}

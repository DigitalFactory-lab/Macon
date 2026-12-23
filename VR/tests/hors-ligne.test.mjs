import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'

const ici=f=>fileURLToPath(new URL('../'+f,import.meta.url)),site='https://exemple.test/Macon/VR/'
test('Sans Internet · la liste des fichiers à garder est à jour',()=>{
 const r=spawnSync('python3',['-I',ici('sources/hors-ligne.py'),'--verifie'],{encoding:'utf8'})
 assert.equal(r.status,0,r.stdout+r.stderr)
})
// Un service worker minimal : un cache, un réseau que l'on coupe, et le journal des demandes qui passent par le réseau.
function monter({copie=true}={}){
 const recu={},reseau={ok:true,vu:[]},boites=new Map()
 const boite=n=>{if(!boites.has(n))boites.set(n,new Map());const m=boites.get(n);return {match:async k=>m.get(k)?.clone(),put:async(k,r)=>void m.set(k,r)}}
 const monde={URL,Response,Promise,Error,Set,setTimeout,clearTimeout,caches:{open:async n=>boite(n)},
  fetch:async q=>{reseau.vu.push(q.url);if(!reseau.ok)throw TypeError('coupé');return new Response('réseau '+q.url,{status:reseau.status||200})}}
 monde.self={location:{href:site+'sw.js'},addEventListener:(n,f)=>{recu[n]=f},skipWaiting(){},clients:{claim(){}}}
 vm.runInNewContext(readFileSync(ici('sw.js'),'utf8'),monde)
 const demander=async(chemin,{mode='cors',cache='default',method='GET',page='p1',ouvre=''}={})=>{
  let reponse;recu.fetch({request:{url:new URL(chemin,site).href,mode,cache,method},clientId:page,resultingClientId:ouvre,respondWith:p=>{reponse=p}})
  return reponse&&(await reponse).text()
 }
 const pret=copie?Promise.all([boite('declic-chantier').put(site+'actif',new Response('declic-chantier v1')),
  ...['index.html','three.js','visite.html'].map(f=>boite('declic-chantier v1').put(site+f,new Response('copie '+f)))]):null
 return {demander,reseau,pret}
}
test('Sans Internet · avec une connexion, rien ne vient de la copie',async()=>{
 const m=monter();await m.pret
 assert.equal(await m.demander('?v=3',{mode:'navigate'}),'réseau '+site+'?v=3')
 assert.equal(await m.demander('three.js?v=2'),'réseau '+site+'three.js?v=2')
})
test('Sans Internet · la copie prend le relais, sans tenir compte du numéro de version',async()=>{
 const m=monter();await m.pret;m.reseau.ok=false
 assert.equal(await m.demander('',{mode:'navigate',ouvre:'p2'}),'copie index.html')
 assert.equal(await m.demander('visite.html?v=16#rue',{mode:'navigate',ouvre:'p3'}),'copie visite.html')
 m.reseau.vu.length=0
 assert.equal(await m.demander('three.js?v=9',{page:'p3'}),'copie three.js')
 assert.deepEqual(m.reseau.vu,[],'une page ouverte depuis la copie prend aussi ses fichiers dans la copie')
 await assert.rejects(m.demander('inconnu.webp',{page:'p3'}))
})
test('Sans Internet · une panne du site ouvre la copie, une page absente reste absente',async()=>{
 const m=monter();await m.pret;m.reseau.status=503
 assert.equal(await m.demander('',{mode:'navigate',ouvre:'p2'}),'copie index.html')
 m.reseau.status=404
 assert.equal(await m.demander('visite.html',{mode:'navigate',ouvre:'p2'}),'réseau '+site+'visite.html')
})
test('Sans Internet · le téléchargement de la copie et les autres sites ne sont pas détournés',async()=>{
 const m=monter();await m.pret
 assert.equal(await m.demander('three.js?copie=abc',{cache:'no-store'}),undefined)
 assert.equal(await m.demander('https://exemple.test/Macon/index.html',{mode:'navigate'}),undefined)
 assert.equal(await m.demander('three.js',{method:'POST'}),undefined)
})

// Préparation d'un appareil : un petit site, un cache, et le compte des téléchargements.
const boites=new Map(),site2={fichiers:{},liste:null,panne:null,vu:[]}
const empreinte=t=>createHash('sha256').update(t).digest('hex').slice(0,12)
const dresser=()=>{const f=Object.entries(site2.fichiers).map(([n,t])=>[n,Buffer.byteLength(t),empreinte(t)]);site2.liste={version:empreinte(JSON.stringify(f)),date:'2026-12-23',fichiers:f}}
globalThis.window=globalThis;globalThis.isSecureContext=true
globalThis.caches={
 open:async n=>{if(!boites.has(n))boites.set(n,new Map());const m=boites.get(n);return {match:async k=>m.get(k)?.clone(),put:async(k,r)=>void m.set(k,r)}},
 keys:async()=>[...boites.keys()],delete:async n=>boites.delete(n)}
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true,serviceWorker:{register:async()=>{},ready:Promise.resolve(),getRegistration:async()=>null}}})
globalThis.setTimeout=(f=>(g,ms)=>f(g,ms>50?1:ms))(setTimeout)
globalThis.fetch=async u=>{
 const n=decodeURI(new URL(u).pathname.split('/VR/')[1]);site2.vu.push(n)
 if(site2.panne?.(n))throw TypeError('coupé')
 if(n==='hors-ligne.json')return new Response(JSON.stringify(site2.liste))
 return n in site2.fichiers?new Response(site2.fichiers[n],{headers:{'content-type':'text/plain'}}):new Response('',{status:404})
}
const {preparer,etat,retirer,reste}=await import('../hors-ligne.js')
const garde=async n=>{const e=await etat();return (await (await caches.open(e.nom)).match(new URL('../'+n,import.meta.url).href))?.text()}
const telecharges=()=>{const l=[...new Set(site2.vu)].filter(n=>n!=='hors-ligne.json');site2.vu.length=0;return l.sort()}

test('Sans Internet · préparer, puis ne reprendre que ce qui a changé',async()=>{
 site2.fichiers={'index.html':'<script src="./a.js?v=1">','a.js':'un','b.webp':'image'};dresser()
 const parts=[];await preparer(p=>parts.push(p))
 assert.equal(parts.at(-1),1);assert.deepEqual(telecharges(),['a.js','b.webp','index.html'])
 assert.equal(await garde('a.js'),'un');assert.equal((await etat()).exact,true)
 await preparer();assert.deepEqual(telecharges(),[],'déjà à jour')
 site2.fichiers['a.js']='deux';dresser()
 assert.equal(reste(site2.liste,await etat()),4)
 await preparer();assert.deepEqual(telecharges(),['a.js'])
 assert.equal(await garde('a.js'),'deux');assert.equal(await garde('b.webp'),'image')
 assert.equal([...boites.keys()].length,2,'l’ancienne copie est effacée')
})
test('Sans Internet · une coupure garde l’ancienne copie, et la reprise continue où elle en était',async()=>{
 const avant=(await etat()).version
 site2.fichiers['a.js']='trois';site2.fichiers['c.dat']='données';dresser();site2.panne=n=>n==='c.dat'
 await assert.rejects(preparer())
 assert.equal((await etat()).version,avant);assert.equal(await garde('a.js'),'deux')
 site2.panne=null;telecharges();await preparer()
 assert.deepEqual(telecharges(),['c.dat']);assert.equal(await garde('a.js'),'trois')
})
test('Sans Internet · une liste oubliée n’empêche pas de préparer l’appareil',async()=>{
 await retirer();dresser()
 site2.fichiers['a.js']="import './neuf.js?v=9';fetch('dossier/plan.dat?v=2')";site2.fichiers['neuf.js']='ajout';site2.fichiers['dossier/plan.dat']='plan';delete site2.fichiers['b.webp']
 await preparer()
 assert.equal(await garde('neuf.js'),'ajout');assert.equal(await garde('dossier/plan.dat'),'plan')
 assert.equal(await garde('a.js'),site2.fichiers['a.js']);assert.equal((await etat()).exact,false)
 dresser();telecharges();await preparer()
 assert.equal((await etat()).exact,true);assert.deepEqual(telecharges(),[],'rien à reprendre : le contenu était déjà le bon')
})

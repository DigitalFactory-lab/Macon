// Sort la géométrie du vestiaire, du mannequin et de chaque équipement, telle que l'appli la construit.
import {writeFileSync,mkdirSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const ctx=new Proxy({},{get:(o,k)=>k==='createRadialGradient'?()=>({addColorStop(){}}):()=>({})})
globalThis.window=globalThis
globalThis.document={createElement:()=>({getContext:()=>ctx,width:1,height:1})}
const V=new URL('../../',import.meta.url).href,D=fileURLToPath(new URL('./out/',import.meta.url))
mkdirSync(D,{recursive:true})
// Les formes façonnées dans Blender se lisent sur le disque, comme le ferait la page.
const reseau=globalThis.fetch
globalThis.fetch=async u=>/^[a-z]+:/.test(u)?reseau(u):new Response(readFileSync(new URL(String(u).split('?')[0],V)))
// Les modules partagent finitions.js par son adresse complète, numéro compris.
const numero=(f,n)=>readFileSync(new URL(f,V),'utf8').match(new RegExp(n.replace('.','\\.')+'\\?v=[\\w.]+'))[0]
const {soin}=await import(V+numero('cabine.js','finitions.js'))
const lot={}
// Une forme à points partagés est dépliée pour le calcul ; .idx garde le lien entre chaque coin et son point.
const garde=(nom,mesh,plus={})=>{const partage=mesh.geometry.index,g=partage?mesh.geometry.toNonIndexed():mesh.geometry,p=mesh.geometry.attributes.position.array
 let somme=0;for(let i=0;i<p.length;i++)somme+=Math.abs(p[i])
 lot[nom]={n:g.attributes.position.count,points:p.length/3,somme,...plus}
 if(partage)writeFileSync(D+nom.replaceAll('/','_')+'.idx',Buffer.from(new Uint32Array(partage.array).buffer))
 writeFileSync(D+nom.replaceAll('/','_')+'.f32',Buffer.concat(['position','normal','color'].map(k=>Buffer.from(new Float32Array(g.attributes[k].array).buffer))))}
soin.local=(mesh,panels)=>garde('local',mesh,{panels:[...panels]})
soin.corps=d=>{d.children.forEach(m=>{const x=m.isMesh?m:m.children[0];garde('corps_'+(m.name||'tenue'),x)})}
soin.tenue=(model,kind,cle)=>garde(cle,model.children[0],{kind})
const {cabin}=await import(V+numero('vestiaire.js','cabine.js'))
const T=await import(V+'three.js'),{gear}=await import(V+numero('cabine.js','tenue.js'))
const {prets}=await import(V+numero('tenue.js','modeles.js'));await prets
const s=new T.Scene();cabin(s,null)
for(const [kind,modeles] of Object.entries({casque:['chantier*','casquette'],gilet:['hauteVisibilite*','multipoches'],bottes:['securite','pluie','travail'],gants:['alcalis*','robustes*'],lunettes:['projections*','impacts*'],masque:['confort','rp17*','rp28*'],oreilles:['coquilles*','arceau']}))
 for(const m of modeles){const model=m.replace('*','');for(const defect of m.endsWith('*')?[0,1,-1]:[0])gear({kind,model,defect});gear({kind,model,defect:0},true)}
writeFileSync(D+'lot.json',JSON.stringify(lot))
let t=0;for(const [k,v] of Object.entries(lot)){t+=v.n;console.log(k,v.n)}console.log(Object.keys(lot).length,'pièces',t,'sommets')

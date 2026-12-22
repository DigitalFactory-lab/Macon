// Sort la géométrie du vestiaire, du mannequin et de chaque équipement, telle que l'appli la construit.
import {writeFileSync,mkdirSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const ctx=new Proxy({},{get:(o,k)=>k==='createRadialGradient'?()=>({addColorStop(){}}):()=>({})})
globalThis.document={createElement:()=>({getContext:()=>ctx,width:1,height:1})}
const V=new URL('../../',import.meta.url).href,D=fileURLToPath(new URL('./out/',import.meta.url))
mkdirSync(D,{recursive:true})
// Les modules partagent finitions.js par son adresse complète, numéro compris.
const numero=(f,n)=>readFileSync(new URL(f,V),'utf8').match(new RegExp(n.replace('.','\\.')+'\\?v=[\\w.]+'))[0]
const {soin}=await import(V+numero('cabine.js','finitions.js'))
const lot={}
const garde=(nom,mesh,plus={})=>{const g=mesh.geometry;lot[nom]={n:g.attributes.position.count,...plus};writeFileSync(D+nom.replaceAll('/','_')+'.f32',Buffer.concat(['position','normal','color'].map(k=>Buffer.from(new Float32Array(g.attributes[k].array).buffer))))}
soin.local=(mesh,panels)=>garde('local',mesh,{panels:[...panels]})
soin.corps=d=>{d.children.forEach(m=>{const x=m.isMesh?m:m.children[0];garde('corps_'+(m.name||'tenue'),x)})}
soin.tenue=(model,kind,cle)=>garde(cle,model.children[0],{kind})
const {cabin}=await import(V+numero('vestiaire.js','cabine.js'))
const T=await import(V+'three.js'),{gear}=await import(V+numero('cabine.js','tenue.js'))
const s=new T.Scene();cabin(s,null)
for(const [kind,modeles] of Object.entries({casque:['chantier*','casquette'],gilet:['hauteVisibilite*','multipoches'],bottes:['securite','pluie','travail'],gants:['alcalis*','robustes*'],lunettes:['projections*','impacts*'],masque:['confort','rp17*','rp28*'],oreilles:['coquilles*','arceau']}))
 for(const m of modeles){const model=m.replace('*','');for(const defect of m.endsWith('*')?[0,1,-1]:[0])gear({kind,model,defect});gear({kind,model,defect:0},true)}
writeFileSync(D+'lot.json',JSON.stringify(lot))
let t=0;for(const [k,v] of Object.entries(lot)){t+=v.n;console.log(k,v.n)}console.log(Object.keys(lot).length,'pièces',t,'sommets')

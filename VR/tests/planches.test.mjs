import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from '../three.js'
import {debiter,plans} from '../planches.js'

const lire=n=>{const b=readFileSync(new URL('../'+n,import.meta.url));return b[0]===31?gunzipSync(b):b}
// Le groupe « bois » d'une maquette, comme model.js le construit.
function bois(asset){
 const {groups}=JSON.parse(lire(asset+'.json')),data=lire(asset+'.dat');let p=0
 for(const [nom,n] of groups){
  if(nom==='bois'){
   const pos=new Float32Array(n*9)
   for(let i=0;i<n;i++)for(let k=0;k<9;k+=3){
    const o=(p+i)*22+k*2
    pos[i*9+k]=data.readInt16LE(o)*.001;pos[i*9+k+1]=data.readInt16LE(o+4)*.001;pos[i*9+k+2]=-data.readInt16LE(o+2)*.001
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*6).fill(-9),2));g.setAttribute('color',new T.BufferAttribute(new Uint8Array(n*9).fill(240),3,true))
   return g
  }
  p+=n
 }
}
const zones=Object.entries(plans.chantier).filter(([k])=>k!=='taille'&&k!=='creux').flatMap(([nom,l])=>l.map(([x,y,w,h])=>({nom,x,y,w,h})))
const [L,H]=plans.chantier.taille
for(const asset of ['visite','releve'])test('chaque face de bois tient dans une seule découpe : '+asset,()=>{
 const g=bois(asset);debiter(g)
 const uv=g.attributes.uv.array,noms={}
 for(let i=0;i<uv.length;i+=6){
  const q=[0,1,2].map(k=>[uv[i+k*2]*L,(1-uv[i+k*2+1])*H])
  const z=zones.find(z=>q.every(([x,y])=>x>=z.x-.6&&x<=z.x+z.w+.6&&y>=z.y-.6&&y<=z.y+z.h+.6))
  assert.ok(z,'triangle '+i/6+' hors découpe '+JSON.stringify(q.map(v=>v.map(Math.round))))
  noms[z.nom]=(noms[z.nom]||0)+1
 }
 // Tréteaux, palettes, patins, montants, bouts, portes et manche de truelle ont chacun leur bois.
 for(const nom of ['P','Pc','Pb','B','Bc','R','M','S','E','D','H'])assert.ok(noms[nom],nom+' inutilisé '+JSON.stringify(noms))
 assert.ok(g.attributes.color.array.every(v=>v>=180&&v<=240))
})
test('les découpes ne se chevauchent pas et restent dans leur image',()=>{
 for(const plan of Object.values(plans)){
  const z=Object.entries(plan).filter(([k])=>k!=='taille'&&k!=='creux').flatMap(([,l])=>l)
  for(const [x,y,w,h] of z)assert.ok(x>=0&&y>=0&&x+w<=plan.taille[0]&&y+h<=plan.taille[1])
  z.forEach((a,i)=>z.slice(i+1).forEach(b=>assert.ok(a[0]+a[2]<=b[0]||b[0]+b[2]<=a[0]||a[1]+a[3]<=b[1]||b[1]+b[3]<=a[1],JSON.stringify([a,b]))))
 }
})

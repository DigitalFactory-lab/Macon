import './formes.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Scene} from '../three.js'

// La lumière du vestiaire est calculée pour un mobilier et des équipements précis.
// Si l'une de ces formes change, relancer sources/vestiaire : sinon elle reprend son ancien aspect.
// Tous les modules doivent partager la même adresse de finitions.js, sinon le nouveau rendu ne s'installe pas.
const adresses=['cabine.js','tenue.js','gestes.js','local.js'].map(f=>readFileSync(new URL('../'+f,import.meta.url),'utf8').match(/finitions\.js\?v=[\w.]+/)?.[0])
const {soin}=await import('../'+adresses[0])
const octets=gunzipSync(readFileSync(new URL('../local/lumiere.dat',import.meta.url)))
const taille=octets.readUInt32LE(0),tete=JSON.parse(octets.subarray(4,4+taille))
const somme=a=>a.reduce((s,v)=>s+Math.abs(v),0)
const recu={}
const range=(nom,mesh)=>{const p=mesh.geometry.attributes.position;recu[nom]=[p.count,somme(p.array)]}
const verifie=(nom,[n,s])=>{
 assert.ok(recu[nom],nom+' absent')
 assert.equal(recu[nom][0],n,nom+' · nombre de sommets')
 assert.ok(Math.abs(recu[nom][1]-s)<.02+s*2e-6,nom+' · forme modifiée depuis le calcul de la lumière')
}
const image=new Proxy({},{get:(o,k)=>k==='createRadialGradient'?()=>({addColorStop(){}}):()=>({width:1})})
globalThis.document??={createElement:()=>({getContext:()=>image,width:1,height:1})}
soin.local=mesh=>{range('local',mesh);return true}
soin.corps=d=>{for(const m of d.children)range('corps/'+(m.isMesh?'tenue':m.name),m.isMesh?m:m.children[0])}
soin.tenue=(model,kind,cle)=>{range(cle,model.children[0]);return true}
const {cabin}=await import('../cabine.js')
const {gear}=await import('../tenue.js')

test('Vestiaire · le mobilier et le mannequin sont ceux de la lumière calculée',()=>{
 cabin(new Scene(),null)
 verifie('local',[tete.boites*36,tete.somme])
 for(const [k,v] of Object.entries(tete.corps))verifie('corps/'+k,v)
})
test('Vestiaire · chaque équipement a son ombre propre et son ombre de contact',()=>{
 for(const [cle,v] of Object.entries(tete.tenue)){
  const [kind,model,defect,worn]=cle.split('/')
  gear({kind,model,defect:Number(defect)},worn==='true')
  verifie(cle,v)
  if(worn==='false')assert.equal(tete.contacts[cle]?.length,5,cle)
 }
})
test('Vestiaire · une seule adresse pour les finitions',()=>assert.equal(new Set(adresses).size,1))
test('Vestiaire · le fichier de lumière est complet',()=>{
 const [x,y,z]=tete.axes.map(a=>a.length),n=o=>Object.values(o).reduce((s,[k])=>s+k,0)
 assert.equal(octets.length,4+taille+tete.boites*6+tete.cartes*24+tete.petites*24+n(tete.corps)*3+x*y*z*18+n(tete.tenue)*2)
})

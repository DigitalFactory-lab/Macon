import test from 'node:test'
import assert from 'node:assert/strict'
import {equipment} from '../equipement.js'
import {postes,optionsFor,inspectionRow} from '../fiches-epi.js'
import {mannequin,gear,fitting} from '../tenue.js'
import {board} from '../panneau.js'
import {cabin} from '../cabine.js'
import {interactions} from '../gestes.js'
import {Scene,Box3,Ray,Vector3} from '../three.js'

function finish(m){
 for(const [kind,id] of Object.entries(m.state.job.fiche.besoins)){
  const item=m.state.stock.find(i=>i.kind===kind&&i.model===id&&!i.defect)
  assert.ok(item)
  m.select(item);m.equip()
  assert.equal(m.state.fitted[kind],item)
 }
 m.check()
 assert.equal(m.state.complete,true)
}

test('À chaque poste, refuser le défaut et le modèle intact hors fiche',()=>{
 for(const seed of [.12,.76]){
  const m=equipment(()=>seed)
  for(const fiche of Object.values(postes)){
   assert.equal(m.state.job.fiche.id,fiche.id)
   assert.ok(fiche.tache&&fiche.matiere&&fiche.consigne)
   m.check();assert.equal(m.state.complete,false)
   for(const [kind,id] of Object.entries(fiche.besoins)){
    const choices=m.state.stock.filter(item=>item.kind===kind)
    assert.equal(choices.filter(item=>!item.problem).length,1)
    if(['casque','lunettes','masque'].includes(kind)){
     assert.ok(choices.some(item=>!item.defect&&item.model!==id))
     assert.ok(choices.some(item=>item.defect&&item.model===id))
    }
    for(const item of choices.filter(p=>p.defect||p.model!==id)){
     m.select(item);m.equip()
     assert.equal(m.state.issue,item)
     assert.equal(m.state.fitted[kind],undefined)
     m.hint();m.hint()
     assert.ok(m.state.notice)
     m.putBack()
    }
   }
   finish(m)
   assert.equal(m.state.fitted.casque.model,'chantier')
   m.next()
  }
  assert.equal(m.state.records.length,3)
  m.reset()
  assert.equal(m.state.records.length,0)
  assert.deepEqual(m.state.fitted,{})
 }
})
test('Gâchage et découpe · inverser les choix de lunettes, filtres et gants',()=>{
 for(const kind of ['lunettes','masque','gants']){
  const a=optionsFor(postes.mortier,kind),b=optionsFor(postes.decoupe,kind)
  assert.deepEqual(a.map(i=>i.model),b.map(i=>i.model).reverse())
  assert.ok(a[1].problem&&b[1].problem)
  assert.ok(!a[0].problem&&!b[0].problem)
 }
})
test('Modèles 3D à taille réelle et vues de repli distinctes pour les deux côtés du défaut',()=>{
 const box=new Box3().setFromObject(mannequin())
 assert.ok(Math.abs(box.max.y-1.80)<.005)
 const rows=new Map()
 for(const seed of [.12,.76]){
  const m=equipment(()=>seed)
  for(let stage=0;stage<3;stage++){
   for(const item of m.state.stock){
    const row=inspectionRow(item)
    const type=item.model+'-'+(item.defect||0)
    if(rows.has(row))assert.equal(rows.get(row),type)
    rows.set(row,type)
    for(const worn of [true,false]){
     const obj=gear(item,worn)
     assert.ok(fitting[item.kind])
     assert.ok(obj.children[0].geometry.boundingBox.getSize(new Vector3()).length()<.95)
     if(item.kind==='lunettes')assert.ok(obj.children[1].material.transparent)
     obj.traverse(o=>{
      if(!o.isMesh)return
      assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
      assert.ok(o.geometry.attributes.normal.array.every(Number.isFinite))
     })
    }
   }
   finish(m);m.next()
  }
 }
 assert.deepEqual([...rows.keys()].sort((a,b)=>a-b),Array.from({length:29},(_,i)=>i))
})

test('Panneau VR et rayonnage · atteindre les étiquettes et lire sans changer la sélection',()=>{
 const previous=globalThis.document
 const ctx=new Proxy({measureText:s=>({width:s.length*18}),createRadialGradient:()=>({addColorStop(){}})},{get:(target,key)=>target[key]||(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 try{
  const c=cabin(new Scene()),p=board(c.root),m=equipment(()=>.33)
  const hit=interactions(c,p)
  const origin=new Vector3(-1.6,1.58,4.04)
  for(let stage=0;stage<3;stage++){
   c.update(m.state);p.draw(m.state)
   for(const item of c.items){
    const direction=item.label.getWorldPosition(new Vector3()).sub(origin).normalize()
    assert.equal(hit(new Ray(origin,direction),m.state),item.item)
   }
   const key=m.state.stock[0];m.select(key);p.draw(m.state)
   assert.equal(p.at({x:.5,y:.95}),'sheet')
   p.toggleSheet();p.draw(m.state)
   assert.equal(p.at({x:.5,y:.2}),null)
   p.toggleSheet();p.draw(m.state)
   assert.equal(p.at({x:.5,y:.2}),'equip')
   assert.equal(m.state.selected,key)
   m.putBack();finish(m);c.update(m.state)
   assert.equal(c.dummy.getObjectByName('gants').visible,stage===0)
   assert.equal(c.dummy.getObjectByName('bottes').visible,false)
   m.next()
  }
 }finally{globalThis.document=previous}
})

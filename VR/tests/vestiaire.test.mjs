import './formes.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {equipment} from '../equipement.js'
import {postes,optionsFor,inspectionRow} from '../fiches-epi.js'
import {mannequin,gear,fitting} from '../tenue.js'
import {board} from '../panneau.js'
import {cabin,origin as roomOrigin} from '../cabine.js'
import {interactions,vestiaireXR} from '../gestes.js'
import {Scene,Box3,Ray,Vector3,Matrix4,Color} from '../three.js'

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
    assert.equal(choices.length,3)
    if(kind==='bottes'){
     assert.deepEqual(choices.map(i=>i.model).sort(),['pluie','securite','travail'])
     assert.ok(choices.every(i=>!i.defect))
     const shoe=choices.find(i=>i.model==='travail')
     assert.match(shoe.desc,/sans embout ni semelle anti-perforation/)
     assert.match(shoe.problem[1],/bloc.*clou/)
    }else{
     assert.equal(choices.filter(item=>!item.defect).length,2)
     assert.ok(choices.some(item=>!item.defect&&item.model!==id))
     assert.ok(choices.some(item=>item.defect===(seed<.5?-1:1)&&item.model===id))
    }
    for(const item of choices.filter(p=>p.defect||p.model!==id)){
     m.select(item);m.equip()
     assert.equal(m.state.issue,item)
     assert.equal(m.state.fitted[kind],undefined)
     m.hint()
     assert.ok(m.state.notice)
     assert.equal(m.state.notice,item.problem[0])
     assert.notEqual(item.problem[0],item.problem[1])
     m.hint()
     assert.ok(m.state.notice)
     assert.equal(m.state.notice,item.problem[1])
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
test('Gâchage et découpe · inverser les choix de lunettes et gants',()=>{
 for(const kind of ['lunettes','gants']){
  const a=optionsFor(postes.mortier,kind),b=optionsFor(postes.decoupe,kind)
  assert.deepEqual(a.map(i=>i.model),b.map(i=>i.model).reverse())
  assert.ok(a[1].problem&&b[1].problem)
  assert.ok(!a[0].problem&&!b[0].problem)
 }
})
test('La coque sans marquage est refusée aux deux postes',()=>{
 for(const [fiche,model,risk] of [[postes.mortier,'rp17',/ciment.*RP-17/],[postes.decoupe,'rp28',/quartz.*RP-28.*captage/]]){
  const [good,cup]=optionsFor(fiche,'masque')
  assert.equal(good.model,model)
  assert.ok(!good.problem)
  assert.equal(cup.model,'confort')
  assert.match(cup.problem[0],/FFP2.*FFP3/)
  assert.match(cup.problem[1],risk)
 }
})
test('Modèles 3D à taille réelle et vues de repli distinctes pour les deux côtés du défaut',()=>{
 const box=new Box3().setFromObject(mannequin())
 assert.ok(Math.abs(box.max.y-1.79)<.02)
 assert.ok(Math.abs(box.min.y)<.004)
 assert.equal(inspectionRow({model:'travail'}),7)
 assert.equal(inspectionRow({model:'confort'}),8)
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
     assert.equal(!!fitting[item.kind],['casque','lunettes','masque','oreilles'].includes(item.kind))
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
 assert.deepEqual([...rows.keys()].sort((a,b)=>a-b),Array.from({length:34},(_,i)=>i))
})

test('Casque fêlé · le défaut est petit et à l’arrière : il faut tourner le casque pour le voir',()=>{
 const blanchi=new Color(0xffd696),points=defect=>{
  const {position:p,color:c}=gear({kind:'casque',model:'chantier',defect}).children[0].geometry.attributes,l=[]
  for(let i=0;i<p.count;i++)if(Math.hypot(c.getX(i)-blanchi.r,c.getY(i)-blanchi.g,c.getZ(i)-blanchi.b)<.004)l.push(new Vector3().fromBufferAttribute(p,i))
  return l
 }
 assert.equal(points(0).length,0)
 for(const defect of [1,-1]){
  const l=points(defect),box=new Box3().setFromPoints(l),taille=box.getSize(new Vector3())
  assert.ok(l.length>50)
  assert.ok(box.max.z<-.09)
  assert.ok(taille.y>.03&&taille.y<.06&&taille.x<.03)
  assert.ok(l.every(v=>v.x*defect>0))
 }
})

function withCanvas(run){
 const previous=globalThis.document
 const ctx=new Proxy({measureText:s=>({width:s.length*18}),createRadialGradient:()=>({addColorStop(){}})},{get:(target,key)=>target[key]||(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 try{run()}finally{globalThis.document=previous}
}

test('Panneau VR et rayonnage · atteindre les étiquettes et lire sans changer la sélection',()=>{
 withCanvas(()=>{
  const c=cabin(new Scene()),p=board(c.root),m=equipment(()=>.33)
  const hit=interactions(c,p)
  const origin=new Vector3(-1.6,1.58,4.04)
  for(let stage=0;stage<3;stage++){
   c.update(m.state);p.draw(m.state)
   assert.equal(c.items.length,[9,9,12][stage])
   for(const [i,item] of c.items.entries()){
    const direction=item.label.getWorldPosition(new Vector3()).sub(origin).normalize()
    assert.equal(hit(new Ray(origin,direction),m.state),item.item)
    const prev=c.items[i-1]
    if(prev&&prev.center.y===item.center.y){
     const hand=prev.center.clone().lerp(item.center,.53).add(new Vector3(...roomOrigin))
     assert.equal(hit(new Ray(),m.state,hand),item.item)
    }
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
 })
})

test('Manette simulée · prendre, tourner, reposer puis habiller le mannequin sur les trois postes',()=>{
 withCanvas(()=>{
  const scene=new Scene(),c=cabin(scene),p=board(c.root),m=equipment(()=>.52)
  const buttons=Array.from({length:6},()=>({pressed:false}))
  const src={handedness:'right',targetRaySpace:{},gripSpace:{},gamepad:{buttons}}
  const session=new EventTarget()
  session.inputSources=[src]
  const pose=new Matrix4()
  const frame={getPose:()=>({transform:{matrix:pose.elements}})}
  const invoke=action=>{
   if(typeof action==='object')m.select(action)
   else if(action==='equip')m.equip()
   else if(action==='back')m.putBack()
   else assert.fail(action)
   c.update(m.state)
  }
  const xr=vestiaireXR({cabin:c,board:p,session,scene,model:m,invoke,render(){},inside(){}})
  function move(point,press=false){
   pose.makeTranslation(point.clone().add(new Vector3(...roomOrigin)))
   buttons[0].pressed=press
   xr.tick(frame,{},true,null,false)
  }
  c.update(m.state)
  xr.connect()
  try{
   const body=new Vector3(.61,1.3,.62)
   for(let stage=0;stage<3;stage++){
    const example=c.items.find(o=>o.item.defect)
    move(example.center,true)
    assert.equal(m.state.selected,example.item)
    assert.ok(xr.held)
    const table=new Vector3(1.445,1.1,.9)
    move(table)
    assert.ok(!xr.held)
    buttons[4].pressed=true;move(table);buttons[4].pressed=false
    assert.equal(scene.children.at(-1).rotation.y,Math.PI/2)
    buttons[5].pressed=true;move(table);buttons[5].pressed=false;move(table)
    assert.equal(m.state.selected,null)
    for(const slot of c.items.filter(o=>!o.item.problem)){
     move(slot.center,true)
     assert.equal(m.state.selected,slot.item)
     move(body)
     assert.equal(m.state.fitted[slot.item.kind],slot.item)
    }
    m.check()
    assert.ok(m.state.complete)
    assert.equal(c.worn.size,[3,6,7][stage])
    m.next();c.update(m.state)
   }
  }finally{xr.finish()}
  assert.deepEqual(scene.children.map(o=>o.name),['Vestiaire'])
 })
})

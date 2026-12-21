import test from 'node:test'
import assert from 'node:assert/strict'
import {mixAt,synthesize,handling} from '../bruitages.js'
import {soundControl} from '../son.js'
import {makeMeter} from '../releves.js'
import {Scene,Matrix4,Quaternion,Vector3} from '../three.js'
import {station} from '../pc-mode.js'
import {exitSign} from '../sortie.js'

test('Synthèse · aucun son vide, saturé ou non fini',()=>{
 for(const [name,clip] of Object.entries(synthesize())){
  const peak=clip.reduce((m,x)=>Math.max(m,Math.abs(x)),0)
  assert.ok(peak>.001&&peak<.85,name+' '+peak)
 }
 assert.equal(handling('gilet'),'cloth')
 assert.equal(handling('casque'),'plastic')
 assert.equal(handling('bottes'),'boot')
 assert.equal(handling('masque'),'strap')
})

test('Ambiance · distance à la rue, rotation de la tête et atténuation dans le vestiaire',()=>{
 const street=mixAt(7.8,14,0,-1),garden=mixAt(10,-12,0,1),room=mixAt(-1.6,4,0,-1)
 assert.ok(street.road[0]>garden.road[0])
 assert.ok(garden.garden[0]>street.garden[0])
 assert.ok(room.wind[0]<street.wind[0]*.2)
 assert.equal(room.room[0],1)
 assert.ok(street.road[1]<0)
 assert.equal(street.road[1],-mixAt(7.8,14,0,1).road[1])
})

test('Mètre · un son par geste, aucun indice sur la bonne réponse',()=>{
 for(const autonomous of [true,false]){
  const actions=[],m=makeMeter(autonomous,a=>actions.push(a))
  m.clear();m.press(null);m.press({x:0,y:.30})
  m.point({x:.67,y:.30});m.press({x:0,y:.30})
  m.press({x:.84,y:.30});m.clear();m.clear()
  m.press({x:0,y:.30});m.press({x:1.04,y:.30})
  assert.deepEqual(actions,['hook','lock','rewind','hook','lock'])
 }
})

test('Contact du bloc · une seule percussion à la collision, sur bois ou maçonnerie',()=>{
 for(const [distance,name] of [[0,'wood'],[.60,'stone']]){
  const actions=[],work=station(new Scene(),type=>actions.push(type))
  work.pick();work.shift(distance,-.02);work.drop()
  assert.deepEqual(actions,['grip'])
  for(let i=0;i<130;i++)work.update(16.7)
  assert.deepEqual(actions,['grip',name])
  work.reset()
  assert.equal(actions.length,2)
 }
})

test('Commande VR · le même appui par événement et bouton ne coupe pas la session',()=>{
 const original=globalThis.document,ctx=new Proxy({},{get:()=>()=>{}})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 try{
  const scene=new Scene(),session=new EventTarget(),key={pressed:false}
  const src={targetRaySpace:{},gamepad:{buttons:[key]}}
  session.inputSources=[src]
  let closed=0,plays=0,changes=0
  const sound={available:true,enabled:false,listen(){},toggle(){plays++;this.enabled=!this.enabled}}
  const sign=exitSign(scene,session,()=>closed++,sound)
  const ref={},matrix=new Matrix4(),origin=new Vector3(1,1.3,1),head=new Vector3(1,1.6,1)
  const pose=new Matrix4().setPosition(origin)
  const frame={getPose:()=>({transform:{matrix:pose.elements}})}
  const tick=()=>sign.tick(10,frame,ref,head,new Quaternion(),matrix,true)
  const fire=type=>session.dispatchEvent(Object.assign(new Event(type),{inputSource:src,frame}))
  session.addEventListener('select',()=>changes++)
  tick()
  const exit=scene.getObjectByName('Quitter la VR')
  const target=new Vector3(0,-.126,0).applyMatrix4(exit.matrixWorld)
  pose.lookAt(origin,target,new Vector3(0,1,0))
  fire('selectstart');key.pressed=true
  assert.ok(tick());assert.ok(tick())
  key.pressed=false;fire('selectend');fire('select');tick()
  assert.equal(changes,0);assert.equal(plays,1);assert.equal(closed,0)
  pose.lookAt(origin,exit.position,new Vector3(0,1,0))
  fire('selectstart')
  assert.equal(closed,1)
  sign.dispose()
  assert.equal(scene.children.length,0)
 }finally{globalThis.document=original}
})

test('Web Audio · démarrage volontaire, pause, reprise et fermeture',async()=>{
 const previous={window:globalThis.window,document:globalThis.document,sessionStorage:globalThis.sessionStorage}
 const win=globalThis.window=new EventTarget(),doc=globalThis.document=new EventTarget()
 globalThis.sessionStorage={getItem(){return 'off'},setItem(){}}
 let count=0,played=0,ctx
 const param=()=>({value:0,setTargetAtTime(v){this.value=v}})
 const node=()=>({connect(x){return x},disconnect(){}})
 win.AudioContext=class{
  constructor(){ctx=this;count++;this.state='running';this.currentTime=1}
  createGain(){return {...node(),gain:param()}}
  createBuffer(n,size){return {getChannelData:()=>new Float32Array(size)}}
  createBufferSource(){return {...node(),playbackRate:param(),start(){played++},stop(){this.onended?.()}}}
  async suspend(){this.state='suspended'}
  async resume(){this.state='running'}
  async close(){this.state='closed'}
 }
 const button=Object.assign(new EventTarget(),{setAttribute(){},querySelector(){},contains(){return false}})
 try{
  const control=soundControl(button,[8,-11,0,1])
  assert.equal(count,0)
  control.toggle();await new Promise(resolve=>setImmediate(resolve))
  assert.equal(played,5)
  control.pause(true);assert.equal(ctx.state,'suspended')
  control.cue('lock');assert.equal(played,5)
  control.pause(false);ctx.currentTime+=.2
  control.cue('hook');assert.equal(played,6)
  control.toggle();assert.equal(ctx.state,'suspended')
  doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'))
  doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'))
  assert.equal(ctx.state,'suspended')
  win.dispatchEvent(new Event('pagehide'))
  assert.equal(ctx.state,'closed')
 }finally{Object.assign(globalThis,previous)}
})

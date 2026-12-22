import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {synthesize,handling} from '../bruitages.js'
import {partition,abri,eloignement} from '../ambiance.js'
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

// Tirage répétable, pour écouter la même demi-heure à chaque essai.
const tirage=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}

test('Fond sonore · des oiseaux, un outil de temps en temps, aucune route',()=>{
 for(let graine=1;graine<40;graine++){
  const notes=partition(tirage(graine))(1800),outils=notes.filter(n=>n.nom==='outil')
  assert.ok(notes.length-outils.length>150)
  assert.ok(outils[0].quand>=11&&outils[0].quand<=16)
  outils.slice(1).forEach((n,i)=>{
   const pause=n.quand-outils[i].quand-outils[i].duree
   assert.ok(pause>=35&&pause<=70,'pause '+pause)
   assert.notEqual(n.debut,outils[i].debut)
  })
  for(const n of notes){
   assert.ok(['oiseaux','outils'].includes(n.fichier))
   assert.ok(n.niveau>0&&n.niveau<=1.1&&n.lieu.every(Number.isFinite))
  }
 }
 for(const nom of ['fond','oiseaux','outils'])assert.ok(statSync(new URL('../sons/'+nom+'.mp3',import.meta.url)).size>50000)
 for(const nom of ['road','wind','room','garden'])assert.ok(!(nom in synthesize()))
})

test('Fond sonore · avancer par petits pas donne la même suite, sans doublon',()=>{
 const tout=partition(()=>.42)(300),suite=partition(()=>.42),pas=[]
 for(let t=.5;t<=300;t+=.5)pas.push(...suite(t))
 assert.equal(pas.length,tout.length)
 assert.deepEqual(pas.map(n=>n.quand).sort((a,b)=>a-b),tout.map(n=>n.quand))
})

test('Fond sonore · atténué au fond du vestiaire et avec la distance',()=>{
 assert.equal(abri(-1.6,4),1)
 assert.equal(abri(7.8,14.4),0)
 assert.equal(abri(10.75,-13.1),0)
 assert.ok(eloignement(5)>eloignement(20)&&eloignement(20)>eloignement(60))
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
 const previous={window:globalThis.window,document:globalThis.document,sessionStorage:globalThis.sessionStorage,fetch:globalThis.fetch}
 const lus=[]
 globalThis.fetch=async url=>{lus.push(String(url).match(/sons\/(\w+)/)[1]);return {ok:true,arrayBuffer:async()=>new ArrayBuffer(8)}}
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
  async decodeAudioData(){return {}}
  async suspend(){this.state='suspended'}
  async resume(){this.state='running'}
  async close(){this.state='closed'}
 }
 const button=Object.assign(new EventTarget(),{setAttribute(){},querySelector(){},contains(){return false}})
 try{
  const control=soundControl(button,[8,-11,0,1])
  assert.equal(count,0)
  assert.deepEqual(lus,[])
  control.toggle();for(let i=0;i<5;i++)await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(lus,['fond','oiseaux','outils'])
  // Le geste d'activation, la boucle de campagne et le premier oiseau.
  assert.equal(played,3)
  control.pause(true);assert.equal(ctx.state,'suspended')
  control.cue('lock');assert.equal(played,3)
  control.pause(false);ctx.currentTime+=.2
  control.cue('hook');assert.equal(played,4)
  control.toggle();assert.equal(ctx.state,'suspended')
  doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'))
  doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'))
  assert.equal(ctx.state,'suspended')
  win.dispatchEvent(new Event('pagehide'))
  assert.equal(ctx.state,'closed')
 }finally{Object.assign(globalThis,previous)}
})

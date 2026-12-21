import {rate,mixAt,synthesize} from './bruitages.js?v=16'

function clips(){
 if(!globalThis.Worker)return Promise.resolve().then(synthesize)
 return new Promise((resolve,reject)=>{
  const worker=new Worker(new URL('./son-worker.js?v=16',import.meta.url),{type:'module'})
  worker.onmessage=e=>{worker.terminate();resolve(e.data)}
  worker.onerror=()=>{worker.terminate();reject(Error('Génération audio indisponible'))}
 }).catch(synthesize)
}

export function soundControl(button,initial){
 const Context=window.AudioContext||window.webkitAudioContext
 if(!Context||!button){if(button)button.hidden=true;return null}
 let ctx,master,disposed=false,hidden=false,paused=false,muted=true,ready=false,failed=false
 let point=initial,stamp=-Infinity,previous=-Infinity,pending=false
 const sources=new Set(),buffers={},layers={}
 const key='declic-son'
 try{muted=sessionStorage.getItem(key)!=='on'}catch{}
 const playing=()=>!muted&&!failed&&!hidden&&!paused&&!disposed
 function label(){
  const text=failed?'Son indisponible':muted?'Activer le son':'Couper le son'
  button.title=text
  button.setAttribute('aria-label',text)
  button.setAttribute('aria-pressed',String(!muted))
  button.disabled=failed
  const caption=button.querySelector('span')
  if(caption)caption.textContent=failed?'Son indisponible':muted?'Activer le son':'Couper le son'
 }
 function fail(){
  failed=true;muted=true
  if(master)master.gain.value=0
  label()
 }
 function update(){
  if(!ctx||disposed||failed)return
  const on=playing()
  master.gain.setTargetAtTime(on ? .76 : 0,ctx.currentTime,.017)
  if(on){
   if(ctx.state!=='running')ctx.resume().catch(fail)
  }else if(hidden||paused||muted){
   for(const src of sources)src.stop()
   sources.clear()
   if(ctx.state!=='suspended')ctx.suspend().catch(()=>{})
  }
 }
 function apply(){
  if(!ready||disposed||failed)return
  const mix=mixAt(...point)
  for(const [name,{gain,pan}] of Object.entries(layers)){
   const [level,balance]=mix[name]
   gain.gain.setTargetAtTime(level,ctx.currentTime,.23)
   pan?.pan.setTargetAtTime(balance,ctx.currentTime,.065)
  }
 }
 function install(bank){
  if(disposed||failed)return
  for(const [name,samples] of Object.entries(bank)){
   const b=ctx.createBuffer(1,samples.length,rate)
   b.getChannelData(0).set(samples)
   buffers[name]=b
  }
  for(const name of ['wind','garden','road','room']){
   const source=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner?.()
   source.buffer=buffers[name];source.loop=true;gain.gain.value=0
   source.connect(gain)
   if(pan)gain.connect(pan).connect(master)
   else gain.connect(master)
   source.start()
   layers[name]={gain,pan}
  }
  ready=true
  apply()
  if(pending&&playing())cue('strap')
  pending=false
 }
 // Le premier démarrage est toujours lié à une action de l'utilisateur.
 function arm(){
  if(disposed||failed)return
  try{
   if(!ctx){
    ctx=new Context()
    master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination)
    clips().then(install).catch(fail)
   }
   update()
  }catch{fail()}
 }
 function toggle(){
  if(failed||disposed)return
  muted=!muted
  try{sessionStorage.setItem(key,muted?'off':'on')}catch{}
  label()
  arm()
  if(!muted){
   previous=-Infinity
   if(ready)cue('strap')
   else pending=true
  }
 }
 function cue(name,strength=1){
  if(!ready||!playing()||!buffers[name]||ctx.state!=='running')return
  const now=ctx.currentTime
  if(now-previous<.04||sources.size>=5)return
  previous=now
  const src=ctx.createBufferSource(),level=ctx.createGain()
  src.buffer=buffers[name]
  src.playbackRate.value=.965+Math.random()*.07
  level.gain.value=Math.min(1,Math.max(0,strength))
  src.connect(level).connect(master)
  sources.add(src)
  src.onended=()=>{sources.delete(src);src.disconnect();level.disconnect()}
  src.start()
 }
 function listen(x,z,dx,dz,time){
  if(time!==undefined&&time>=stamp&&time-stamp<90)return
  if(![x,z,dx,dz].every(Number.isFinite))return
  stamp=time??-Infinity
  point=[x,z,dx,dz]
  if(playing())apply()
 }
 function pause(value){
  if(paused===value)return
  paused=value
  if(!value)apply()
  update()
 }
 const unlock=e=>{if(!muted&&e.target!==button&&!button.contains(e.target)&&ctx?.state!=='running')arm()}
 function visible(){
  hidden=document.hidden
  update()
 }
 function close(event){
  hidden=true;update()
  if(event.persisted)return
  disposed=true
  ctx?.close().catch(()=>{})
 }
 button.hidden=false
 button.addEventListener('click',toggle)
 label()
 document.addEventListener('pointerdown',unlock,true)
 document.addEventListener('keydown',unlock,true)
 document.addEventListener('visibilitychange',visible)
 window.addEventListener('pagehide',close)
 window.addEventListener('pageshow',visible)
 return {arm,toggle,cue,listen,pause,get enabled(){return !muted&&!failed},get available(){return !failed}}
}

import * as T from './three.js'
import {landmark,rendu} from './poste.js?v=18'
import {free} from './obstacles.js?v=7'
import {buildScene} from './model.js?v=17'
import {daylight} from './lumiere.js?v=17'
const $=q=>document.querySelector(q),canvas=$('#live'),pad=$('#pad'),stick=$('#stick')
export async function tour(sound){
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false}),scene=new T.Scene(),cam=new T.PerspectiveCamera(67,1,.04,110)
let x,y,yaw,pitch,vx=0,vy=0,air,keys={},current=0,changed=true
function resize(){
 renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));renderer.setSize(innerWidth,innerHeight)
 cam.aspect=innerWidth/innerHeight
 cam.fov=air?(cam.aspect<1?68:41):(cam.aspect<1?82:62);cam.updateProjectionMatrix();changed=true
}
window.addEventListener('resize',resize)
scene.background=new T.Color(0xabdaef);scene.fog=new T.FogExp2(0xcde1ed,.0135)
const sun=new T.DirectionalLight(0xffebce,3.25);sun.position.set(17,16.3,-10);sun.target.position.set(5,0,-5);scene.add(sun,sun.target,new T.HemisphereLight(0xe4f3ff,0xd3bea6,1.77))
await Promise.all([buildScene(scene,renderer,{bake:daylight('eclairage-visite')}),rendu])
const camp=landmark(scene)
function canStand(x,y){
 return free(x,y)&&!camp.bounds.some(([a,b,c,d])=>x>a-.21&&x<c+.21&&-y>b-.21&&-y<d+.21)
}
function reset(){keys={};vx=vy=0;stick.style.transform='none';id=look=null}
function goto(i){
 current=i;[x,y,yaw,pitch]=[[10.75,13.14,-2.42,-.19],[9.65,1.3,-.415,-.12],[4.6,-2.05,0,-.12],[14,-16,-.397,-.714],[7.8,-14.36,-.033,-.074]][i]
 air=i===3;pad.hidden=air;reset();resize()
}
let id,look,lx,ly
pad.onpointerdown=e=>{if(id!=null)return;id=e.pointerId;pad.setPointerCapture(id);pad.onpointermove(e)}
pad.onpointermove=e=>{if(id!==e.pointerId)return;let r=pad.getBoundingClientRect(),a=e.clientX-r.left-r.width/2,b=e.clientY-r.top-r.height/2,d=Math.max(31,Math.hypot(a,b));vx=a/d;vy=-b/d;stick.style.transform='translate('+vx*31+'px,'+(-vy*31)+'px)'}
pad.onlostpointercapture=pad.onpointercancel=pad.onpointerup=()=>{vx=vy=0;id=null;stick.style.transform='none'}
canvas.onpointerdown=e=>{if(look!=null)return;look=e.pointerId;canvas.setPointerCapture(look);lx=e.clientX;ly=e.clientY}
canvas.onpointermove=e=>{if(e.pointerId!==look)return;yaw-=(e.clientX-lx)*.005;pitch=T.MathUtils.clamp(pitch+(e.clientY-ly)*.005,-1.4,air?-.22:1.32);lx=e.clientX;ly=e.clientY;changed=true}
canvas.onlostpointercapture=()=>look=null
window.onkeydown=e=>{if(!canvas.hidden&&!$('dialog').open)keys[e.key.toLowerCase()]=1};window.onkeyup=e=>keys[e.key.toLowerCase()]=0;window.onblur=reset
const held=(...k)=>+k.some(v=>keys[v]);let prev=0
function frame(now){
 requestAnimationFrame(frame)
 if(canvas.hidden||$('dialog').open){reset();return}
 let dt=Math.min(.05,(now-prev)/1000);prev=now
 if(air){
 let d=Math.max(26,14.4/cam.aspect);cam.position.set(5.5-d*Math.sin(yaw)*Math.cos(pitch),.6-d*Math.sin(pitch),-4.5+d*Math.cos(yaw)*Math.cos(pitch))
 }else{
 let a=vx+held('arrowright','d')-held('arrowleft','q','a'),b=vy+held('arrowup','z','w')-held('arrowdown','s'),speed=dt*1.65/Math.max(1,Math.hypot(a,b)),dx=speed*(a*Math.cos(yaw)+b*Math.sin(yaw)),dy=speed*(b*Math.cos(yaw)-a*Math.sin(yaw))
 if(dx||dy)changed=true
 if(canStand(x+dx,y))x+=dx;if(canStand(x,y+dy))y+=dy
 const ramp=T.MathUtils.smoothstep
 const curb=.025*ramp(-y,5.5,5.85)-.075*ramp(-y,7.05,7.44)+.075*ramp(-y,13.06,13.45)
 cam.position.set(x,1.535+curb+.115*ramp(Math.min(x,11-x,y,9-y),-.25,.25),-y)
 }
 if(!changed)return
 sound?.listen(cam.position.x,cam.position.z,Math.sin(yaw),-Math.cos(yaw),now)
 cam.rotation.set(pitch,-yaw,0,'YXZ');renderer.render(scene,cam);changed=false
}
goto(0);requestAnimationFrame(frame)
return {goto,reset,heading:()=>yaw}
}


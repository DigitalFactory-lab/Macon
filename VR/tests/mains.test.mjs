import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Matrix4,Quaternion,Euler,Scene,Vector3} from '../three.js'

const lire=chemin=>readFileSync(new URL('../'+chemin.replace(/\?.*/,''),import.meta.url))
const V=(...a)=>new Vector3(...a),HAUT=V(0,1,0)

test('Mains · modèle complet, doigts qui se referment et source créditée',()=>{
 const buf=gunzipSync(lire('mains/mains.dat')),taille=buf.readUInt32LE(0),{n,t,echelle,normale,index,montre}=JSON.parse(buf.toString('utf8',4,4+taille))
 const debut=4+taille
 assert.equal(buf.length,debut+n*(18+9+7+4)+t*6)
 const court=(i,k)=>(buf[debut+2*k*n+i]|buf[debut+(2*k+1)*n+i]<<8)<<16>>16
 const point=(i,f)=>{const g=f*[0,1,2].reduce((s,k)=>s+buf[debut+27*n+k*n+i]/255,0);return [0,1,2].map(k=>(court(i,k)+g*(court(i,3+k)+g*court(i,6+k)))/32767*echelle)}
 let ouvert=Infinity,ferme=Infinity,large=0
 for(let i=0;i<n;i++){
  const a=point(i,0),b=point(i,1)
  for(const v of [...a,...b])large=Math.max(large,Math.abs(v))
  ouvert=Math.min(ouvert,Math.hypot(...a.map((v,k)=>v-index[0][k])));ferme=Math.min(ferme,Math.hypot(...b.map((v,k)=>v-index[2][k])))
 }
 // Le bout de l'index annoncé, qui sert à toucher les boutons, colle bien au modèle.
 assert.ok(large<.22&&normale>=1);assert.ok(ouvert<.013&&ferme<.013)
 // Le bracelet entoure bien le poignet, plus large d'un côté que de l'autre.
 assert.equal(montre.tour.length,24);assert.ok(Math.min(...montre.tour)>18&&Math.max(...montre.tour)<36)
 assert.ok(Math.hypot(...index[0].map((v,k)=>v-index[2][k]))>.05)
 const faces=debut+n*38,indice=(i,k)=>buf[faces+2*k*t+i]|buf[faces+(2*k+1)*t+i]<<8
 for(let i=0;i<t;i++){const f=[0,1,2].map(k=>indice(i,k));assert.ok(Math.max(...f)<n&&new Set(f).size===3)}
 assert.equal(lire('mains/relief.webp').toString('latin1',8,12),'WEBP')
 assert.match(lire('mains/LICENCE.md').toString(),/MakeHuman[\s\S]*CC0/)
})

test('Montre · menu caché au travail, ouvert quand on la regarde, au rayon et au toucher',async t=>{
 const original={document:globalThis.document,window:globalThis.window,fetch:globalThis.fetch}
 t.after(()=>Object.assign(globalThis,original))
 const ctx=new Proxy({},{get:()=>()=>{}})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 globalThis.window=globalThis
 globalThis.fetch=async chemin=>new Response(lire(chemin))
 const {mains}=await import('../mains.js'),{exitSign}=await import('../sortie.js')
 const scene=new Scene(),session=new EventTarget(),poses=new Map()
 const source=handedness=>({handedness,gripSpace:{},targetRaySpace:{},gamepad:{buttons:[{pressed:false,value:0},{pressed:false,value:0}]}})
 const gauche=source('left'),droite=source('right')
 session.inputSources=[gauche,droite]
 const frame={session,getPose(s){
  const m=poses.get(s)
  return m&&{transform:{matrix:m.elements,orientation:new Quaternion().setFromRotationMatrix(m)}}
 }}
 // Même inclinaison entre poignée et rayon que sur une manette Quest : 45°.
 const incline=a=>new Matrix4().makeRotationX(a*Math.PI/180)
 function poser(src,position,doigts,dos){
  const y=doigts.clone().normalize().negate(),d=dos.clone().addScaledVector(y,-dos.dot(y)).normalize()
  const x=src===gauche?d.negate():d,m=new Matrix4().makeBasis(x,y,x.clone().cross(y)).multiply(incline(-27)).setPosition(position)
  poses.set(src.gripSpace,m);poses.set(src.targetRaySpace,m.clone().multiply(incline(-45)))
 }
 function viser(position,cible){
  const m=new Matrix4().lookAt(position,cible,HAUT).setPosition(position)
  poses.set(droite.targetRaySpace,m);poses.set(droite.gripSpace,m.clone().multiply(incline(45)))
 }
 let quitte=0,bascule=0,time=0
 const son={available:true,enabled:false,listen(){},toggle(){bascule++;this.enabled=!this.enabled}}
 const hands=mains(scene),menu=exitSign(scene,session,()=>quitte++,son,hands)
 for(let i=0;i<200&&!hands.pretes;i++)await new Promise(f=>setTimeout(f,10))
 assert.ok(hands.pretes)
 const ref={},repere=new Matrix4(),tete=V(0,1.6,0),regard=new Quaternion()
 const baisser=(tangage,lacet=0)=>regard.setFromEuler(new Euler(tangage*Math.PI/180,lacet*Math.PI/180,0,'YXZ'))
 let capture
 const passer=(ms,libre=true)=>{for(const fin=time+ms;time<fin;){time+=16;hands.tick(time,frame,ref,!libre);capture=menu.tick(time,frame,ref,tete,regard,repere,true,libre)}}
 const panneau=scene.getObjectByName('Quitter la VR'),bouton=y=>V(0,y,0).applyMatrix4(panneau.matrixWorld)

 // Au travail, mains devant soi : aucun menu. L'aide au poignet s'efface d'elle-même.
 baisser(-14)
 const repos=()=>{poser(gauche,V(-.21,1.22,-.44),V(.18,-.05,-1),V(-1,.35,0));poser(droite,V(.21,1.22,-.44),V(-.18,-.05,-1),V(1,.35,0))}
 repos();passer(1000)
 const visibles=()=>scene.children.filter(m=>m.isMesh&&m.visible).length
 assert.equal(panneau.visible,false);assert.equal(visibles(),1)
 passer(13000);assert.equal(visibles(),0)
 // Gestes de travail de la main gauche, en la regardant : tendre la main vers un bloc, paume vers le bas,
 // la garder à plat au-dessus de la table, viser le mur ou le sol. Toujours rien.
 for(const [tangage,position,doigts,dos] of [[-45,V(-.06,1.08,-.45),V(0,-.35,-1),V(0,1,0)],[-52,V(-.05,1,-.40),V(.1,0,-1),V(0,1,0)],[-52,V(-.15,1,-.40),V(.3,0,-1),V(-.2,1,0)],[-30,V(-.15,1.25,-.45),V(.1,.05,-1),V(-1,.4,0)],[-35,V(-.2,1.1,-.4),V(.2,-.6,-1),V(-1,.5,0)]]){
  baisser(tangage);poser(gauche,position,doigts,dos);passer(800);assert.equal(panneau.visible,false,'geste '+doigts.toArray())
 }
 // Trois façons naturelles de regarder sa montre : avant-bras en travers, en biais, ou main levée.
 for(const [tangage,position,doigts,dos] of [[-34,V(.06,1.28,-.36),V(.95,.12,-.25),V(-.1,.62,.75)],[-38,V(-.02,1.2,-.36),V(.7,.1,-.7),V(0,.8,.6)],[-20,V(-.08,1.38,-.40),V(.3,1,-.1),V(.1,.2,1)]]){
  baisser(-5);repos();passer(600);assert.equal(panneau.visible,false)
  baisser(tangage,4);poser(gauche,position,doigts,dos);passer(500);assert.ok(panneau.visible,'montre '+doigts.toArray())
 }

 // Regarder sa montre : le menu s'ouvre au-dessus, tourné vers les yeux.
 const montre=()=>{baisser(-34,4);poser(gauche,V(.06,1.28,-.36),V(.95,.12,-.25),V(-.1,.62,.75))}
 baisser(-5);repos();passer(600)
 montre();passer(100);assert.equal(panneau.visible,false)
 passer(900);assert.ok(panneau.visible)
 const face=V(0,0,1).transformDirection(panneau.matrixWorld)
 assert.ok(face.dot(tete.clone().sub(panneau.position).normalize())>.9)
 const cadran={cadran:V(),face:V(),doigts:V()};hands.montre(cadran)
 assert.ok(panneau.position.distanceTo(cadran.cadran)<.16&&panneau.position.y>cadran.cadran.y+.05)
 // Avec un objet en main, il se referme.
 passer(100,false);assert.equal(panneau.visible,false)
 passer(900);assert.ok(panneau.visible)

 // Rayon et gâchette : un seul changement par appui, même si l'événement et le bouton arrivent ensemble.
 const appuyer=on=>{droite.gamepad.buttons[0].pressed=on;session.dispatchEvent(Object.assign(new Event(on?'selectstart':'select'),{inputSource:droite,frame}))}
 viser(V(.24,1.17,-.16),bouton(-.126));passer(200);assert.equal(quitte,0)
 appuyer(true);passer(100);assert.equal(capture,true);appuyer(false);passer(100)
 assert.equal(bascule,1)
 // La main droite restée basse, presque sous le panneau, vise encore juste.
 viser(V(.27,1.12,-.34),bouton(-.126));passer(200);appuyer(true);passer(50);appuyer(false);passer(50);assert.equal(bascule,2)
 // Toucher du bout de l'index, sans gâchette : une fois par contact.
 function toucher(cible){
  poser(droite,V(),V(-.7,.25,-.45),V(.4,.8,.1));hands.tick(time,frame,ref)
  const ecart=cible.clone().sub(hands.doigt('right'));poser(droite,ecart,V(-.7,.25,-.45),V(.4,.8,.1))
 }
 toucher(bouton(-.126));passer(1500);assert.equal(bascule,3)
 poser(droite,V(.3,1.2,-.1),V(-.7,.25,-.45),V(.4,.8,.1));passer(200)
 toucher(bouton(-.126));passer(600);assert.equal(bascule,4);assert.equal(quitte,0)

 // Manette gauche éteinte : un panneau attend sur la gauche, hors du champ de vision, sans suivre le regard.
 session.inputSources=[droite];baisser(0);repos();passer(1000);assert.equal(panneau.visible,false)
 passer(1500);assert.ok(panneau.visible)
 const lieu=panneau.position.clone(),vers=lieu.clone().sub(tete).normalize()
 assert.ok(vers.x<0&&Math.acos(-vers.z)>58*Math.PI/180)
 baisser(-10,70);passer(3000);assert.ok(panneau.position.distanceTo(lieu)<1e-9)
 // La manette revient : la montre reprend la main.
 session.inputSources=[gauche,droite];baisser(-14);passer(500);assert.equal(panneau.visible,false)

 montre();passer(1000);viser(V(.24,1.17,-.16),bouton(0));passer(200)
 droite.gamepad.buttons[0].pressed=true;passer(16);assert.equal(quitte,1)
 menu.dispose();hands.dispose();assert.equal(scene.children.length,0)
})

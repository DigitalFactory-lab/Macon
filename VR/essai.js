// Page d'essai du casque, à part de l'application. Deux essais, du plus simple au plus lourd.
// Le résultat est gardé au fur et à mesure : il reste lisible même s'il a fallu fermer le navigateur.
const $=id=>document.getElementById(id),cle='declic-essai'
const COULEURS=[['orange',[.93,.46,.07],'#ed7512'],['bleu',[.07,.36,.86],'#125cdb'],['vert',[.08,.52,.25],'#148540'],['violet',[.5,.2,.68],'#8033ad']]
let journal={}
try{journal=JSON.parse(localStorage.getItem(cle))||{}}catch(e){}
const garder=()=>{try{localStorage.setItem(cle,JSON.stringify(journal))}catch(e){}}
const attendre=ms=>new Promise(f=>setTimeout(f,ms))
const maintenant=()=>performance.now()
const lignes=(id,liste)=>{$(id).innerHTML=liste.map(x=>'<li>'+x+'</li>').join('')}
const pastille=i=>'<span class="pastille" style="background:'+COULEURS[i][2]+'"></span>'

function montrer(){
 const a=journal.un,b=journal.deux
 if(a){
  const l=[]
  if(a.coupe)l.push('<b>Interrompu.</b> '+a.coupe)
  COULEURS.forEach(([nom],i)=>{
   const e=(a.etapes||[])[i]
   l.push(pastille(i)+(i+1)+' '+nom+' : '+(e&&e.n?'<b>'+(e.n>1?Math.round((e.n-1)*1000/Math.max(1,e.fin-e.debut)):1)+' images par seconde</b>'+(e.trou>400?', plus longue attente '+(e.trou/1000).toFixed(1)+' s':''):'pas atteint'))
  })
  if(a.pose)l.push('Position du casque : <b>'+a.pose+'</b> · manettes : <b>'+(a.manettes||0)+'</b>')
  if(a.message)l.push(a.message)
  lignes('bilan1',l)
 }
 if(b){
  const l=[]
  if(b.coupe)l.push('<b>Interrompu.</b> '+b.coupe)
  if(b.preparation)l.push('Préparation sur la page : <b>'+(b.preparation/1000).toFixed(0)+' s</b>')
  if(b.premiere)l.push('Premier affichage dans le casque : <b>'+(b.premiere/1000).toFixed(1)+' s</b>')
  if(b.n)l.push('Rythme : <b>'+Math.round((b.n-1)*1000/Math.max(1,b.fin-b.debut))+' images par seconde</b>'+(b.trou>400?', plus longue attente '+(b.trou/1000).toFixed(1)+' s':''))
  if(b.pose)l.push('Position du casque : <b>'+b.pose+'</b>')
  if(b.message)l.push(b.message)
  lignes('bilan2',l)
 }
 $('details').textContent=[navigator.userAgent,journal.carte,journal.webxr].filter(Boolean).join(' · ')
}
// Un essai jamais refermé : le navigateur a été quitté ou la page rechargée en route.
for(const [k,nom] of [['un','premier'],['deux','second']]){
 const e=journal[k]
 if(e&&e.encours){
  delete e.encours
  e.coupe='Le '+nom+' essai ne s’est pas refermé. Dernière étape : '+(e.etape||'demande d’entrée')+'.'
  garder()
 }
}
montrer()

async function ouvrir(r){
 r.encours=true;r.etape='demande d’entrée';garder()
 const s=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor']})
 r.etape='séance ouverte';garder()
 journal.webxr='séance '+s.visibilityState+(s.renderState.layers===undefined?'':' · couches')+(s.enabledFeatures?' · '+[...s.enabledFeatures].join(' '):'')
 s.addEventListener('visibilitychange',()=>{r.visibilite=(r.visibilite||'')+' '+s.visibilityState;garder()})
 return s
}

// ---------- 1. Des couleurs numérotées, sans Three.js ----------
const VERT=`#version 300 es
in vec3 p;in vec2 t;uniform mat4 P,V,M;out vec2 u;out vec3 q;
void main(){u=t;q=p;gl_Position=P*V*M*vec4(p,1.);}`
const FRAG=`#version 300 es
precision mediump float;in vec2 u;in vec3 q;uniform sampler2D s;uniform vec4 c;uniform float k;out vec4 o;
void main(){if(k>.5){o=texture(s,u);if(o.a<.5)discard;}else o=vec4(c.rgb*(.72+.5*q.y),1.);}`
function numero(gl,i){
 const c=document.createElement('canvas');c.width=c.height=512
 const x=c.getContext('2d');x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle'
 x.font='700 400px Poppins, sans-serif';x.fillText(String(i+1),256,240)
 x.font='600 54px Poppins, sans-serif';x.fillText(COULEURS[i][0]+' · '+(i+1)+' sur 4',256,474)
 const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t)
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c)
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
 return t
}
function atelier(gl){
 const prog=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,VERT],[gl.FRAGMENT_SHADER,FRAG]]){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);gl.attachShader(prog,s)}
 gl.linkProgram(prog)
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error('Programme refusé : '+gl.getProgramInfoLog(prog))
 const u={};for(const n of ['P','V','M','c','k','s'])u[n]=gl.getUniformLocation(prog,n)
 const v=[],h=.5
 // Un carré pour le numéro, puis un cube.
 for(const [x,y] of [[-h,-h],[h,-h],[h,h],[-h,-h],[h,h],[-h,h]])v.push(x,y,0,x+h,y+h)
 for(const [a,b,c] of [[0,1,2],[1,2,0],[2,0,1]])for(const s of [-1,1])for(const [x,y] of [[-h,-h],[h,-h],[h,h],[-h,-h],[h,h],[-h,h]]){const p=[0,0,0];p[a]=x;p[b]=y;p[c]=s*h;v.push(p[0],p[1],p[2],0,0)}
 const vao=gl.createVertexArray();gl.bindVertexArray(vao)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW)
 for(const [n,t,o] of [['p',3,0],['t',2,12]]){const l=gl.getAttribLocation(prog,n);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,t,gl.FLOAT,false,20,o)}
 return {prog,u,vao}
}
const place=(x,y,z,e,lacet=0)=>{const c=Math.cos(lacet)*e,s=Math.sin(lacet)*e;return new Float32Array([c,0,-s,0, 0,e,0,0, s,0,c,0, x,y,z,1])}
async function essai1(){
 const r=journal.un={quand:Date.now(),etapes:[]}
 $('etat1').textContent='Connexion au casque…'
 const session=await ouvrir(r)
 let fini=false,arret='',garde=0
 const refermer=t=>{if(fini||arret)return;arret=t;session.end().catch(()=>{arret=''})}
 session.addEventListener('end',()=>{
  fini=true;clearInterval(garde);delete r.encours
  r.message=arret==='fini'?'':arret||'La VR a été refermée par le casque.'
  garder();montrer();$('un').disabled=false;$('etat1').textContent='Essai 1 terminé. Quels numéros as-tu vus ?'
 })
 try{
  const toile=document.createElement('canvas'),gl=toile.getContext('webgl2',{alpha:false,antialias:false,xrCompatible:true})
  if(!gl)throw Error('WebGL 2 indisponible')
  if(gl.makeXRCompatible)await gl.makeXRCompatible()
  const info=gl.getExtension('WEBGL_debug_renderer_info')
  journal.carte=(info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER))+' · lissage '+gl.getParameter(gl.MAX_SAMPLES)+' · image '+gl.getParameter(gl.MAX_TEXTURE_SIZE)
  const outil=atelier(gl),chiffres=COULEURS.map((_,i)=>numero(gl,i))
  const couche=lisse=>new XRWebGLLayer(session,gl,{alpha:false,antialias:lisse,framebufferScaleFactor:.68})
  session.updateRenderState({baseLayer:couche(false),depthNear:.05,depthFar:60})
  let repere;try{repere=await session.requestReferenceSpace('local-floor');r.repere='sol'}catch(e){repere=await session.requestReferenceSpace('local');r.repere='local'}
  r.etape='avant la première image';garder()
  let i=-1,depuis=0,avant=0,ancre=null,charge=[],bloc=null
  const debut=maintenant()
  // Chaque étape dure cinq secondes à partir de sa première image. Sans image, on referme.
  garde=setInterval(()=>{const t=maintenant();if(i<0?t-debut>20000:t-avant>20000)refermer(i<0?'Aucune image demandée par le casque en 20 secondes.':'Plus aucune image demandée par le casque pendant 20 secondes.')},500)
  const image=(temps,frame)=>{
   if(fini||arret)return
   session.requestAnimationFrame(image)
   try{
    const t=maintenant()
    if(i<0||t-depuis>5000){
     if(i===3){refermer('fini');return}
     i++;depuis=t;avant=t
     r.etapes[i]={n:0,debut:t,fin:t,trou:0};r.etape='couleur '+(i+1)+' ('+COULEURS[i][0]+')';garder()
     // Étape 2 : contours lissés. Étape 3 : 260 Mo d'images. Étape 4 : retour au simple, avec les manettes.
     if(i===1||i===2)session.updateRenderState({baseLayer:couche(i===1)})
     if(i===3){for(const x of charge)gl.deleteTexture(x);charge=[];bloc=null}
    }
    const e=r.etapes[i]
    if(e.n)e.trou=Math.max(e.trou,t-avant)
    e.n++;e.fin=avant=t
    if(i===2&&charge.length<12&&e.n%6===0){
     bloc=bloc||new Uint8Array(2048*2048*4).fill(120)
     const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x)
     gl.texStorage2D(gl.TEXTURE_2D,12,gl.RGBA8,2048,2048);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,2048,2048,gl.RGBA,gl.UNSIGNED_BYTE,bloc);gl.generateMipmap(gl.TEXTURE_2D)
     charge.push(x);r.charge=charge.length;garder()
    }
    const pose=frame.getViewerPose(repere),L=session.renderState.baseLayer,c=COULEURS[i][1]
    gl.bindFramebuffer(gl.FRAMEBUFFER,L.framebuffer)
    gl.enable(gl.DEPTH_TEST);gl.clearColor(c[0],c[1],c[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    r.pose=pose?(pose.emulatedPosition?'estimée':'réelle'):'aucune'
    let n=0;const mains=[]
    for(const s of session.inputSources){const p=s.gripSpace&&frame.getPose(s.gripSpace,repere);if(p){n++;mains.push(p.transform.position)}}
    r.manettes=Math.max(r.manettes||0,n)
    if(pose){
     const p=pose.transform.position,o=pose.transform.orientation
     if(!ancre){const l=Math.atan2(2*(o.w*o.y+o.x*o.z),1-2*(o.x*o.x+o.y*o.y));ancre={x:p.x-Math.sin(l)*2.2,y:p.y,z:p.z-Math.cos(l)*2.2,l,o:p}}
     gl.useProgram(outil.prog);gl.bindVertexArray(outil.vao)
     for(const v of pose.views){
      const g=L.getViewport(v);gl.viewport(g.x,g.y,g.width,g.height)
      gl.uniformMatrix4fv(outil.u.P,false,v.projectionMatrix);gl.uniformMatrix4fv(outil.u.V,false,v.transform.inverse.matrix)
      gl.uniform1f(outil.u.k,0);gl.uniform4f(outil.u.c,1,1,1,1)
      // Des cubes tout autour, sauf derrière le numéro.
      for(let k=0;k<11;k++){
       const a=ancre.l+(k-5)*.48
       gl.uniformMatrix4fv(outil.u.M,false,place(ancre.o.x+Math.sin(a)*3.4,ancre.y-.9+(k%3)*.55,ancre.o.z+Math.cos(a)*3.4,.42,temps*.0006+k))
       gl.drawArrays(gl.TRIANGLES,6,36)
      }
      for(const m of mains){gl.uniformMatrix4fv(outil.u.M,false,place(m.x,m.y,m.z,.09,temps*.002));gl.drawArrays(gl.TRIANGLES,6,36)}
      gl.uniform1f(outil.u.k,1);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,chiffres[i])
      gl.uniformMatrix4fv(outil.u.M,false,place(ancre.x,ancre.y,ancre.z,1.3,ancre.l));gl.drawArrays(gl.TRIANGLES,0,6)
     }
    }
    if(e.n===2){
     const err=gl.getError();if(err||gl.isContextLost()){r.erreur=(r.erreur||'')+' '+(i+1)+':'+(gl.isContextLost()?'contexte perdu':err);garder()}
    }
    if(e.n%60===0)garder()
   }catch(x){refermer('Erreur à l’étape '+(i+1)+' : '+x.name+' '+x.message)}
  }
  session.requestAnimationFrame(image)
 }catch(x){refermer('Erreur au démarrage : '+x.name+' '+x.message)}
}
$('un').onclick=async()=>{
 $('un').disabled=true
 try{await essai1()}catch(e){
  const r=journal.un||{};delete r.encours;r.message='Entrée refusée : '+e.name+' '+e.message;garder();montrer()
  $('un').disabled=false;$('etat1').textContent='L’essai 1 n’a pas pu démarrer.'
 }
}

// ---------- 2. Le chantier, entièrement préparé avant l'entrée ----------
let pret=null
async function preparerChantier(){
 const t0=maintenant()
 $('barre').hidden=false;$('etat2').textContent='Chargement du chantier…'
 const [T,{landmark,rendu},{loadGround},{buildScene},{soigne,echelle},{daylight},{preparer},{enter}]=await Promise.all([
  import('./three.js'),import('./poste.js?v=23'),import('./sol.js?v=19'),import('./model.js?v=19'),import('./qualite.js?v=17'),import('./lumiere.js?v=19'),import('./prechauffe.js?v=23'),import('./session7.js?v=23')])
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(70,1,.045,110)
 const renderer=new T.WebGLRenderer({antialias:soigne,alpha:false})
 renderer.xr.enabled=true;renderer.xr.setFramebufferScaleFactor(echelle(.68))
 scene.background=new T.Color(0xabdaef);scene.fog=new T.FogExp2(0xcde1ed,.0135)
 const sun=new T.DirectionalLight(0xffebce,3.25)
 sun.position.set(17,16.3,-10);sun.target.position.set(5,0,-5)
 scene.add(sun,sun.target,new T.HemisphereLight(0xe4f3ff,0xd3bea6,1.77))
 const [ground]=await Promise.all([loadGround('visite'),buildScene(scene,renderer,{bake:daylight('eclairage-visite')}),rendu])
 landmark(scene,ground)
 const bilan=await preparer({renderer,scene,camera,ground,avance(n,total){$('barre').value=100*n/total;$('etat2').textContent='Préparation : '+Math.round(100*n/total)+' %'}})
 pret={T,scene,camera,renderer,ground,enter,duree:maintenant()-t0,bilan}
 $('barre').hidden=true;$('deux').textContent='Entrer dans le chantier';$('deux').disabled=false
 $('etat2').textContent='Chantier prêt en '+Math.round(pret.duree/1000)+' s. Tu peux entrer.'
}
async function essai2(){
 const r=journal.deux={quand:Date.now(),preparation:Math.round(pret.duree)}
 $('etat2').textContent='Connexion au casque…'
 const session=await ouvrir(r),debut=maintenant();let avant=0,fini=false
 // Compter les images à côté du rendu, sans rien y changer.
 const compte=(t,frame)=>{
  if(fini)return
  session.requestAnimationFrame(compte)
  const m=maintenant();if(!r.n){r.n=0;r.debut=m;r.trou=0;r.etape='première image demandée';garder()}else r.trou=Math.max(r.trou,m-avant)
  r.n++;r.fin=avant=m
  if(r.n%60===0)garder()
  try{const p=frame.getViewerPose(pret.renderer.xr.getReferenceSpace());r.pose=p?(p.emulatedPosition?'estimée':'réelle'):'aucune'}catch(e){}
 }
 session.requestAnimationFrame(compte)
 const rendu0=pret.renderer.render;let vu=false
 pret.renderer.render=function(s,c){const x=rendu0.call(this,s,c);if(s===pret.scene&&!vu){vu=true;r.premiere=maintenant()-debut;r.etape='chantier affiché';garder()}return x}
 await pret.enter({renderer:pret.renderer,scene:pret.scene,camera:pret.camera,ground:pret.ground,bench:null,session,done(message){
  fini=true;pret.renderer.render=rendu0;delete r.encours;r.message=message;garder();montrer()
  $('deux').disabled=false;$('etat2').textContent='Essai 2 terminé. As-tu vu le chantier ?'
 }})
}
$('deux').onclick=async()=>{
 $('deux').disabled=true
 try{if(pret)await essai2();else await preparerChantier()}catch(e){
  const r=journal.deux=journal.deux||{};delete r.encours;r.message=(pret?'Entrée refusée : ':'Préparation impossible : ')+e.name+' '+e.message;garder();montrer()
  $('barre').hidden=true;$('deux').disabled=false;$('etat2').textContent='L’essai 2 n’a pas pu démarrer.'
 }
}

Promise.resolve(navigator.xr&&navigator.xr.isSessionSupported('immersive-vr')).catch(()=>false).then(possible=>{
 if(!possible){$('etat1').textContent='Ce navigateur ne propose pas la VR. Ouvre cette page dans le navigateur du casque.';return}
 $('un').disabled=$('deux').disabled=false
 $('etat1').textContent=journal.un?'Résultat du dernier essai ci-dessous. Tu peux le refaire.':'Prêt.'
})

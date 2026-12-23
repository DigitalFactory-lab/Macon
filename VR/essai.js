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
  if(b.n>1)l.push('Rythme : <b>'+Math.round((b.n-1)*1000/Math.max(1,b.fin-b.debut))+' images par seconde</b>'+(b.trou>400?', plus longue attente '+(b.trou/1000).toFixed(1)+' s':''))
  if(b.pose)l.push('Position du casque : <b>'+b.pose+'</b>')
  if(b.message)l.push(b.message)
  lignes('bilan2',l)
 }
 const c=journal.trois
 if(c){
  const l=[],faits=c.reglages||[]
  if(c.coupe)l.push('<b>Interrompu.</b> '+c.coupe)
  $('dicter').hidden=!faits.length
  $('dicter').textContent=faits.map(x=>x.lettre+' '+x.ips).join(' · ')
  for(const x of faits)l.push(x.lettre+' : <b>'+x.ips+' image'+(x.ips>1?'s':'')+' par seconde</b>, '+x.nom+' ('+x.taille+', calcul '+x.calcul.toFixed(1)+' ms)')
  if(c.message)l.push(c.message)
  lignes('bilan3',l)
 }
 $('details').textContent=[navigator.userAgent,journal.carte,journal.webxr].filter(Boolean).join(' · ')
}
// Un essai jamais refermé : le navigateur a été quitté ou la page rechargée en route.
for(const [k,nom] of [['un','premier'],['deux','deuxième'],['trois','troisième']]){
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
async function preparerChantier(etat){
 const t0=maintenant(),dire=t=>{$(etat).textContent=t}
 $('barre').hidden=false;dire('Chargement du chantier…');$('trois').disabled=$('deux').disabled=true
 const [T,{landmark,rendu},{loadGround},{buildScene},{soigne,echelle,retenir},{daylight},{preparer},{enter},{anchor},{allege},{lissage}]=await Promise.all([
  import('./three.js'),import('./poste.js?v=29'),import('./sol.js?v=28'),import('./model.js?v=28'),import('./qualite.js?v=27'),import('./lumiere.js?v=28'),import('./prechauffe.js?v=29'),import('./session7.js?v=29'),import('./tracking7.js?v=11'),import('./allege.js?v=29'),import('./lissage.js?v=27')])
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(70,1,.045,110)
 const renderer=new T.WebGLRenderer({antialias:soigne,alpha:false})
 renderer.xr.enabled=true;renderer.xr.setFramebufferScaleFactor(echelle(.68))
 scene.background=new T.Color(0xabdaef);scene.fog=new T.FogExp2(0xcde1ed,.0135)
 const sun=new T.DirectionalLight(0xffebce,3.25)
 sun.position.set(17,16.3,-10);sun.target.position.set(5,0,-5)
 scene.add(sun,sun.target,new T.HemisphereLight(0xe4f3ff,0xd3bea6,1.77))
 const [ground]=await Promise.all([loadGround('visite'),buildScene(scene,renderer,{bake:daylight('eclairage-visite')}),rendu])
 landmark(scene,ground)
 const bilan=await preparer({renderer,scene,camera,ground,avance(n,total){$('barre').value=100*n/total;dire('Préparation : '+Math.round(100*n/total)+' %')}})
 pret={T,scene,camera,renderer,ground,enter,anchor,allege,lissage,retenir,duree:maintenant()-t0,bilan}
 $('barre').hidden=true;$('deux').textContent='Entrer dans le chantier';$('deux').disabled=$('trois').disabled=false
 $('trois').textContent='Entrer pour l’essai 3'
 dire('Chantier prêt en '+Math.round(pret.duree/1000)+' s. Tu peux entrer.')
}
async function essai2(){
 const r=journal.deux={quand:Date.now(),preparation:Math.round(pret.duree)}
 $('etat2').textContent='Connexion au casque…'
 const session=await ouvrir(r),debut=maintenant();let avant=0,fini=false
 // Compter les images à côté du rendu, sans rien y changer.
 const compte=(t,frame)=>{
  if(fini)return
  session.requestAnimationFrame(compte)
  const m=maintenant();if(r.n===undefined){r.n=0;r.trou=0;r.etape='première image demandée';garder()}else if(r.debut)r.trou=Math.max(r.trou,m-avant)
  avant=m
  // Le rythme se mesure deux secondes après l'affichage du chantier.
  if(vu&&m-vuA>2000){if(!r.debut)r.debut=m;r.n++;r.fin=m}
  if(r.n%60===0)garder()
  try{const p=frame.getViewerPose(pret.renderer.xr.getReferenceSpace());r.pose=p?(p.emulatedPosition?'estimée':'réelle'):'aucune'}catch(e){}
 }
 session.requestAnimationFrame(compte)
 const rendu0=pret.renderer.render;let vu=false,vuA=0
 pret.renderer.render=function(s,c){const x=rendu0.call(this,s,c);if(s===pret.scene&&!vu){vu=true;vuA=maintenant();r.premiere=maintenant()-debut;r.etape='chantier affiché';garder()}return x}
 await pret.enter({renderer:pret.renderer,scene:pret.scene,camera:pret.camera,ground:pret.ground,bench:null,session,done(message){
  fini=true;pret.renderer.render=rendu0;delete r.encours;r.message=message;garder();montrer()
  $('deux').disabled=false;$('etat2').textContent='Essai 2 terminé. As-tu vu le chantier ?'
 }})
}
$('deux').onclick=async()=>{
 $('deux').disabled=true
 try{if(pret)await essai2();else await preparerChantier('etat2')}catch(e){
  const r=journal.deux=journal.deux||{};delete r.encours;r.message=(pret?'Entrée refusée : ':'Préparation impossible : ')+e.name+' '+e.message;garder();montrer()
  $('barre').hidden=true;$('deux').disabled=false;$('etat2').textContent='L’essai 2 n’a pas pu démarrer.'
 }
}

// ---------- 3. Le même chantier, avec plusieurs réglages d'image ----------
// Lettre, description, taille de l'image, échantillons par pixel, netteté de la copie, objets retirés.
const REGLAGES=[
 ['A','lissé, image à 85 %, sans netteté : le réglage du 22 décembre',.58,4,0],
 ['B','lissé et net, image à 85 % : le réglage de départ',.58,4,.4],
 ['C','lissé et net, image à 93 %',.63,4,.4],
 ['D','lissé et net, grande image',.68,4,.35],
 ['E','lissé et net, image à 78 %',.53,4,.5],
 ['F','comme B, sans les arbres',.58,4,.4,'arbres'],
 ['G','écran vide',.68,0,0,'tout']]
// ?duree=8000 : temps passé sur chaque réglage, en millisecondes.
const DUREE=+new URLSearchParams(location.search).get('duree')||6200
// La lettre du réglage, posée devant soi, un peu sous les yeux.
function etiquette(T){
 const c=document.createElement('canvas');c.width=c.height=256
 const x=c.getContext('2d'),map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const m=new T.Mesh(new T.PlaneGeometry(.2,.2),new T.MeshBasicMaterial({map,transparent:true,depthTest:false,toneMapped:false,fog:false}))
 m.renderOrder=9999;m.frustumCulled=false
 m.userData.ecrire=t=>{x.clearRect(0,0,256,256);x.beginPath();x.arc(128,128,122,0,7);x.fillStyle='#8c4292';x.fill();x.fillStyle='#fff';x.font='700 170px Poppins, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(t,128,138);map.needsUpdate=true}
 return m
}
// Le plus net des réglages lissés qui reste fluide. Il est gardé dans le navigateur, et l'appli s'en sert ensuite.
// Un navigateur qui lisse lui-même, comme celui du Quest, garde le réglage d'origine.
function choisir(r,retenir){
 if(r.natif){retenir();return 'Ce navigateur lisse déjà les contours : l’appli garde son réglage d’origine.'}
 const ips=Object.fromEntries(r.reglages.map(x=>[x.lettre,x.ips])),seuil=.95*(ips.G||90),lisses=['D','C','B','E'].filter(l=>ips[l])
 const l=lisses.find(l=>ips[l]>=seuil)||lisses.sort((a,b)=>ips[b]-ips[a])[0]
 if(!l)return ''
 const [,nom,echelle,points,pique]=REGLAGES.find(x=>x[0]===l)
 retenir(echelle/.68,points,pique);r.retenu=l
 return 'Réglage retenu pour ce casque : <b>'+l+'</b>, '+nom+'. L’appli s’en sert dès maintenant.'
}
async function essai3(){
 const {T,scene,renderer,anchor,allege,lissage,retenir}=pret,r=journal.trois={quand:Date.now(),reglages:[]}
 $('etat3').textContent='Connexion au casque…'
 const session=await ouvrir(r),gl=renderer.getContext(),leger=allege(scene),lettre=etiquette(T),arbres=[]
 let fini=false,arret='',vu=maintenant(),lisse=null
 const refermer=t=>{if(fini||arret)return;arret=t;session.end().catch(()=>{arret=''})}
 const garde=setInterval(()=>{if(maintenant()-vu>20000)refermer('Plus aucune image demandée par le casque pendant 20 secondes.')},500)
 session.addEventListener('end',()=>{
  fini=true;clearInterval(garde);for(const a of arbres)a.visible=true
  leger.fin();lisse?.liberer();scene.remove(lettre)
  renderer.setRenderTarget(null);renderer.xr.enabled=true
  delete r.encours;r.message=arret==='fini'?choisir(r,retenir):arret||'La VR a été refermée par le casque.'
  garder();montrer();$('trois').disabled=$('deux').disabled=false;$('etat3').textContent='Essai 3 terminé. Donne-moi la ligne en grand, et la lettre de l’image que tu préfères.'
 })
 try{
  if(gl.makeXRCompatible)await gl.makeXRCompatible()
  let base,sol=true;try{base=await session.requestReferenceSpace('local-floor')}catch(e){sol=false;base=await session.requestReferenceSpace('local')}
  for(const o of scene.children)if(o.name==='Arbres')arbres.push(o)
  scene.add(lettre)
  r.natif=new XRWebGLLayer(session,gl,{antialias:true,framebufferScaleFactor:.2}).antialias===true
  // Deux yeux dessinés comme le fait Three.js, mais avec une image que l'on peut changer en route.
  renderer.xr.enabled=false
  const yeux=[0,1].map(()=>{const c=new T.PerspectiveCamera();c.matrixAutoUpdate=c.matrixWorldAutoUpdate=false;c.viewport=new T.Vector4();return c})
  const double=new T.ArrayCamera(yeux);double.matrixAutoUpdate=double.matrixWorldAutoUpdate=false
  double.projectionMatrix.copy(new T.PerspectiveCamera(118,1.15,.045,110).projectionMatrix)
  const tete=new T.Vector3(),devant=new T.Vector3()
  let i=-1,depuis=0,couche=null,cible=null,espace=null,mesure=null
  function toile(){
   cible=new T.WebGLRenderTarget(couche.framebufferWidth,couche.framebufferHeight,{colorSpace:renderer.outputColorSpace})
   cible.isXRRenderTarget=true
  }
  function suivant(t){
   if(mesure&&mesure.n>1){const [l,nom]=REGLAGES[i];r.reglages.push({lettre:l,nom,ips:Math.round((mesure.n-1)*1000/(mesure.fin-mesure.debut)),calcul:mesure.js/mesure.n,taille:cible.width+' × '+cible.height});garder()}
   if(++i===REGLAGES.length){refermer('fini');return false}
   const [l,,echelle,points,pique,sans]=REGLAGES[i];r.etape='réglage '+l;garder()
   lisse?.liberer();lisse=points?lissage(renderer,points,pique):null
   couche=new XRWebGLLayer(session,gl,{antialias:false,alpha:true,depth:true,stencil:true,framebufferScaleFactor:echelle})
   session.updateRenderState({baseLayer:couche,depthNear:.045,depthFar:110});toile()
   for(const a of arbres)a.visible=sans!=='arbres'
   lettre.userData.ecrire(l);lettre.userData.posee=false
   depuis=t;mesure={n:0,js:0}
   return true
  }
  suivant(maintenant())
  const image=(temps,frame)=>{
   if(fini||arret)return
   session.requestAnimationFrame(image)
   try{
    const t=vu=maintenant()
    if(t-depuis>DUREE&&!suivant(t))return
    // La première seconde de chaque réglage ne compte pas : le casque change d'image.
    if(t-depuis>1000){if(!mesure.n)mesure.debut=t;mesure.n++;mesure.fin=t}
    const L=session.renderState.baseLayer
    if(L!==couche)return
    if(L.framebufferWidth!==cible.width)toile()
    let pose=frame.getViewerPose(espace||base)
    if(pose&&!espace){espace=anchor(base,0,pose,sol);pose=frame.getViewerPose(espace)}
    renderer.setRenderTargetFramebuffer(cible,L.framebuffer);renderer.setRenderTarget(cible)
    if(!pose||REGLAGES[i][5]==='tout'){renderer.setClearColor(0xabdaef,1);renderer.clear();return}
    double.matrixWorld.fromArray(pose.transform.matrix);double.matrixWorldInverse.copy(double.matrixWorld).invert()
    tete.setFromMatrixPosition(double.matrixWorld);devant.set(0,0,-1).transformDirection(double.matrixWorld);leger.tick(tete,devant)
    if(!lettre.userData.posee){lettre.position.copy(tete).addScaledVector(devant.setY(0).normalize(),1.5);lettre.position.y=tete.y-.38;lettre.lookAt(tete);lettre.userData.posee=true}
    pose.views.forEach((v,k)=>{
     const c=yeux[k],p=L.getViewport(v)
     c.matrixWorld.fromArray(v.transform.matrix);c.matrixWorldInverse.copy(c.matrixWorld).invert()
     c.projectionMatrix.fromArray(v.projectionMatrix);c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
     c.viewport.set(p.x,p.y,p.width,p.height)
    })
    if(lisse)lisse.dessiner(scene,double,L)
    else renderer.render(scene,double)
    if(mesure.n)mesure.js+=maintenant()-t
   }catch(x){refermer('Erreur au réglage '+(REGLAGES[i]||['?'])[0]+' : '+x.name+' '+x.message)}
  }
  session.requestAnimationFrame(image)
 }catch(x){refermer('Erreur au démarrage : '+x.name+' '+x.message)}
}
$('trois').onclick=async()=>{
 $('trois').disabled=true
 try{if(pret)await essai3();else await preparerChantier('etat3')}catch(e){
  const r=journal.trois=journal.trois||{};delete r.encours;r.message=(pret?'Entrée refusée : ':'Préparation impossible : ')+e.name+' '+e.message;garder();montrer()
  $('trois').disabled=false;$('etat3').textContent='L’essai 3 n’a pas pu démarrer.'
 }
}

Promise.resolve(navigator.xr&&navigator.xr.isSessionSupported('immersive-vr')).catch(()=>false).then(possible=>{
 if(!possible){$('etat1').textContent='Ce navigateur ne propose pas la VR. Ouvre cette page dans le navigateur du casque.';return}
 $('un').disabled=$('deux').disabled=$('trois').disabled=false
 $('etat1').textContent=journal.un?'Résultat du dernier essai ci-dessous. Tu peux le refaire.':'Prêt.'
})

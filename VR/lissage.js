import {BufferAttribute,BufferGeometry,GLSL3,Mesh,NearestFilter,NoBlending,OrthographicCamera,RawShaderMaterial,Scene,ShaderLib,WebGLRenderTarget} from './three.js'
import {soigne,points,pique,finesse} from './qualite.js?v=27'

// Une image réduite choisit des textures trop floues : on prend le niveau de détail juste au-dessus.
// Rien de plus à calculer pour le casque, et cela ne change rien pour les autres navigateurs.
if(finesse)for(const m of Object.values(ShaderLib))if(m.fragmentShader)m.fragmentShader=`#undef texture2D
#define texture2D(s,u) texture(s,u,${finesse.toFixed(2)})
`+m.fragmentShader

// Netteté de la copie : chaque point s'écarte un peu de ses quatre voisins, sans jamais dépasser leurs valeurs extrêmes.
// Les bords déjà francs ne bougent presque pas, le grain des matières ressort. D'après RCAS (AMD FidelityFX, licence MIT).
const NETTETE=`precision mediump float;
uniform mediump sampler2D image;uniform float force;out vec4 sortie;
void main(){
 ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(image,0)-1;
 vec3 e=texelFetch(image,p,0).rgb,
  h=texelFetch(image,min(p+ivec2(0,1),m),0).rgb,b=texelFetch(image,max(p-ivec2(0,1),ivec2(0)),0).rgb,
  d=texelFetch(image,min(p+ivec2(1,0),m),0).rgb,g=texelFetch(image,max(p-ivec2(1,0),ivec2(0)),0).rgb;
 vec3 petit=min(min(h,b),min(d,g)),grand=max(max(h,b),max(d,g));
 vec3 l=max(-min(petit,e)/(4.*grand+.001),(1.-max(grand,e))/(4.*petit-4.001));
 float k=max(-.1875,min(max(l.r,max(l.g,l.b)),0.))*force;
 sortie=vec4((k*(h+b+d+g)+e)/(4.*k+1.),1.);
}`

// Contours lissés dans les casques dont le navigateur ne sait pas le faire.
// Le navigateur des HTC est de la famille Firefox : il ignore la demande de lissage en VR, et tout scintille.
// Le chantier est alors dessiné dans une image à nous, avec plusieurs échantillons par pixel, puis recopié dans celle du casque.
export function lissage(renderer,echantillons=points,force=pique){
 const gl=renderer.getContext(),etat=renderer.state
 let image=null,cadre=null,couleur=null,profondeur=null,essais=0,plate=null,passe=null
 function liberer(){
  // Firefox refuse qu'on supprime ces images tant que celle du casque est choisie comme destination.
  if(cadre)etat.bindFramebuffer(gl.FRAMEBUFFER,null)
  for(const r of[couleur,profondeur])if(r)gl.deleteRenderbuffer(r)
  if(cadre)gl.deleteFramebuffer(cadre)
  plate?.dispose()
  image=cadre=couleur=profondeur=plate=null
 }
 // Image à un seul échantillon, relue par la passe de netteté.
 function aplanir(l,h){
  plate=new WebGLRenderTarget(l,h,{depthBuffer:false,minFilter:NearestFilter,magFilter:NearestFilter,generateMipmaps:false})
  renderer.setRenderTarget(plate)
  plate.cadre=renderer.properties.get(plate).__webglFramebuffer
  if(!passe){
   const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3))
   const m=new RawShaderMaterial({name:'Nettete',glslVersion:GLSL3,uniforms:{image:{value:null},force:{value:force}},depthTest:false,depthWrite:false,blending:NoBlending,
    vertexShader:'in vec3 position;void main(){gl_Position=vec4(position,1.);}',fragmentShader:NETTETE})
   const o=new Mesh(g,m);o.frustumCulled=false
   passe={scene:new Scene(),camera:new OrthographicCamera(-1,1,1,-1,0,1),m,g};passe.scene.add(o)
  }
  passe.m.uniforms.image.value=plate.texture
 }
 function affiner(vers){
  renderer.setRenderTarget(vers)
  // Un simple rectangle : la caméra du casque n'a rien à y voir.
  const xr=renderer.xr.enabled;renderer.xr.enabled=false
  try{renderer.render(passe.scene,passe.camera)}finally{renderer.xr.enabled=xr}
  if(!essais)return
  const p=renderer.info.programs.find(p=>p.name==='Nettete'),e=gl.getError()
  if(e||p&&!gl.getProgramParameter(p.program,gl.LINK_STATUS))throw Error('Passe refusée '+e)
 }
 function preparer(l,h){
  liberer()
  const n=Math.min(echantillons,gl.getParameter(gl.MAX_SAMPLES))
  while(gl.getError());
  essais=3
  couleur=gl.createRenderbuffer();profondeur=gl.createRenderbuffer();cadre=gl.createFramebuffer()
  gl.bindRenderbuffer(gl.RENDERBUFFER,couleur);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,gl.RGBA8,l,h)
  gl.bindRenderbuffer(gl.RENDERBUFFER,profondeur);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,gl.DEPTH_COMPONENT24,l,h)
  gl.bindRenderbuffer(gl.RENDERBUFFER,null)
  etat.bindFramebuffer(gl.FRAMEBUFFER,cadre)
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,couleur)
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,profondeur)
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Image lissée refusée')
  image=new WebGLRenderTarget(l,h,{colorSpace:renderer.outputColorSpace})
  // Mêmes programmes que pour l'image du casque.
  image.isXRRenderTarget=true
  renderer.setRenderTargetFramebuffer(image,cadre)
  if(force>0)try{aplanir(l,h)}catch(e){console.warn('Netteté indisponible',e);force=0;plate=null}
 }
 return {
  // vers : l'image du casque, déjà choisie comme destination par Three.js.
  dessiner(scene,camera,couche){
   const vers=renderer.getRenderTarget(),l=couche.framebufferWidth,h=couche.framebufferHeight
   if(!image||image.width!==l||image.height!==h)preparer(l,h)
   renderer.setRenderTarget(image)
   renderer.render(scene,camera)
   // La profondeur ne sert plus : le casque n'a pas à la ranger en mémoire.
   gl.invalidateFramebuffer(gl.FRAMEBUFFER,[gl.DEPTH_ATTACHMENT])
   etat.setScissorTest(false)
   // garder : les échantillons resserviront si la passe de netteté est refusée. Sinon, rien à ranger en mémoire.
   const copier=(cible,garder=false)=>{
    etat.bindFramebuffer(gl.READ_FRAMEBUFFER,cadre);etat.bindFramebuffer(gl.DRAW_FRAMEBUFFER,cible)
    gl.blitFramebuffer(0,0,l,h,0,0,l,h,gl.COLOR_BUFFER_BIT,gl.NEAREST)
    if(!garder)gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0])
    etat.bindFramebuffer(gl.READ_FRAMEBUFFER,null)
   }
   if(plate)try{copier(plate.cadre,essais>0);affiner(vers)}
   catch(e){
    // Sans la passe de netteté, l'image lissée reste bonne : on la copie telle quelle.
    console.warn('Netteté indisponible',e);force=0;plate.dispose();plate=null
    copier(couche.framebuffer)
   }else copier(couche.framebuffer)
   renderer.setRenderTarget(vers)
   // Contrôle des premières images seulement : cette question ralentit le casque.
   if(essais){essais--;const e=gl.getError();if(e)throw Error('Copie lissée refusée '+e)}
  },
  liberer(){liberer();passe?.g.dispose();passe?.m.dispose();passe=null}
 }
}
// Le navigateur a-t-il refusé le lissage demandé ?
export const aLisser=couche=>soigne&&!!couche&&couche.antialias===false&&!!couche.framebuffer

import {WebGLRenderTarget} from './three.js'
import {soigne,points} from './qualite.js?v=24'

// Contours lissés dans les casques dont le navigateur ne sait pas le faire.
// Le navigateur des HTC est de la famille Firefox : il ignore la demande de lissage en VR, et tout scintille.
// Le chantier est alors dessiné dans une image à nous, avec plusieurs échantillons par pixel, puis recopié dans celle du casque.
export function lissage(renderer,echantillons=points){
 const gl=renderer.getContext(),etat=renderer.state
 let image=null,cadre=null,couleur=null,profondeur=null,essais=0
 function liberer(){
  for(const r of[couleur,profondeur])if(r)gl.deleteRenderbuffer(r)
  if(cadre){etat.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(cadre)}
  image=cadre=couleur=profondeur=null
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
   etat.bindFramebuffer(gl.READ_FRAMEBUFFER,cadre);etat.bindFramebuffer(gl.DRAW_FRAMEBUFFER,couche.framebuffer)
   gl.blitFramebuffer(0,0,l,h,0,0,l,h,gl.COLOR_BUFFER_BIT,gl.NEAREST)
   gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0])
   etat.bindFramebuffer(gl.READ_FRAMEBUFFER,null)
   renderer.setRenderTarget(vers)
   // Contrôle des premières images seulement : cette question ralentit le casque.
   if(essais){essais--;const e=gl.getError();if(e)throw Error('Copie lissée refusée '+e)}
  },
  liberer
 }
}
// Le navigateur a-t-il refusé le lissage demandé ?
export const aLisser=couche=>soigne&&!!couche&&couche.antialias===false&&!!couche.framebuffer

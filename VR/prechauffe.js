import {Vector4} from './three.js'
import {mains} from './mains.js?v=21'
import {exitSign} from './sortie.js?v=21'
import {navigation} from './navigation.js?v=21'

// Prépare la carte graphique avant l'entrée en VR : images envoyées et programmes compilés un par un,
// pendant que la page est encore à l'écran. Sans cela, 250 Mo d'images et 24 programmes partent d'un
// coup dans la première image du casque : il reste noir pendant ce temps, et on ne peut pas en sortir.
const COUCHE=30
const souffle=()=>new Promise(f=>setTimeout(f,0))
export async function prechauffe(renderer,scene,camera,avance=()=>{}){
 const gl=renderer.getContext(),objets=[],lumieres=[],images=new Set()
 const image=v=>{if(v&&v.isTexture&&!v.isRenderTargetTexture&&v.image)images.add(v)}
 scene.traverse(o=>{
  if(o.isLight)lumieres.push(o)
  if(!o.geometry||!o.material)return
  objets.push(o)
  for(const m of[].concat(o.material)){
   for(const v of Object.values(m))image(v)
   for(const u of Object.values(m.uniforms||{}))image(u&&u.value)
  }
 })
 let fait=0
 const total=images.size+objets.length
 async function suivant(){
  // Cette lecture attend que le travail demandé soit fini, même si le navigateur dessine dans un autre processus.
  gl.getError()
  if(gl.isContextLost())throw Error('Mémoire graphique insuffisante')
  avance(++fait,total)
  await souffle()
 }
 for(const t of images){renderer.initTexture(t);await suivant()}
 // Chaque objet est dessiné une fois, dans un seul pixel, sans toucher à ce qui est affiché.
 const oeil=camera.clone()
 oeil.layers.set(COUCHE)
 for(const l of lumieres)l.layers.enable(COUCHE)
 const vue=new Vector4(),coupe=new Vector4()
 for(const o of objets){
  const caches=[],tri=o.frustumCulled,auto=renderer.autoClear,ciseaux=renderer.getScissorTest()
  renderer.getViewport(vue);renderer.getScissor(coupe)
  for(let p=o;p;p=p.parent)if(!p.visible){p.visible=true;caches.push(p)}
  o.layers.enable(COUCHE);o.frustumCulled=false
  renderer.autoClear=false
  renderer.setViewport(0,0,1,1);renderer.setScissor(0,0,1,1);renderer.setScissorTest(true)
  try{renderer.render(scene,oeil)}
  finally{
   renderer.setViewport(vue);renderer.setScissor(coupe);renderer.setScissorTest(ciseaux)
   renderer.autoClear=auto
   o.layers.disable(COUCHE);o.frustumCulled=tri
   for(const p of caches)p.visible=false
  }
  await suivant()
 }
 for(const l of lumieres)l.layers.disable(COUCHE)
 // Three.js jette un programme dès qu'aucun objet ne s'en sert : garder ceux qui viennent d'être préparés.
 for(const p of renderer.info.programs)p.usedTimes++
 return {images:images.size,objets:objets.length,programmes:renderer.info.programs.length}
}

// Le chantier, plus tout ce que la séance ajoute : mains, montre, menu et visée de déplacement.
export async function preparer({renderer,scene,camera,ground,sound=null,avance}){
 const seance={addEventListener(){},removeEventListener(){},inputSources:[]}
 const m=mains(scene),menu=exitSign(scene,seance,()=>{},sound,m),visee=ground?navigation(scene,ground):null
 try{
  for(let i=0;i<50&&!m.pretes;i++)await new Promise(f=>setTimeout(f,100))
  return await prechauffe(renderer,scene,camera,avance)
 }finally{visee?.dispose();menu.dispose();m.dispose()}
}

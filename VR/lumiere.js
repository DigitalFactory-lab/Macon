import * as T from './three.js'
import { geom } from './model.js?v=28'
import {soigne} from './qualite.js?v=27'
import { concrete, blockFinish, groundTint, timber, enamel, facades } from './matieres.js?v=15'

// Un seul échantillon de la texture d'éclairage par pixel, partagé par les yeux.
// Les objets mobiles et le mètre restent indépendants de cet éclairage statique.
export async function daylight(asset='lumiere',options={}) {
  if(!soigne) return ordinaire(asset)
  try {
    const lighting = await (await import('./chantier.js?v=28')).chantier(asset==='lumiere'?'releve':'visite',options)
    // Repris par model.js si la maquette a changé depuis le calcul de la lumière soignée.
    lighting.repli = () => ordinaire(asset)
    return lighting
  } catch(e) {
    console.warn('Chantier sans rendu soigné',e)
    return ordinaire(asset)
  }
}
async function ordinaire(asset) {
  const [lightMap, data] = await Promise.all([
    new T.TextureLoader().loadAsync(asset+'.webp?v=15'), geom(asset+'.dat?v=10')
  ])
  lightMap.flipY = false
  lightMap.channel = 1
  lightMap.colorSpace = T.NoColorSpace
  const raw = new Uint8Array(data)
  function material(name, g, start, map) {
    const n = g.attributes.position.count, rgb = g.attributes.color.array
    const lightUV = new Uint16Array(n*2)
    if (name==='mat') map=facades(g)
    if (name==='sol') groundTint(g)
    if (name==='bois') timber(g)
    if (map) map.anisotropy = Math.min(map.anisotropy, name==='sol'||name==='dalle' ? 4 : 2)
    const normal=g.attributes.normal.array
    for (let i=0; i<n; i+=3) {
      const t = (start+i/3)*15
      for (let j=0; j<6; j++) lightUV[i*2+j] = raw[t+j*2] + 256*raw[t+j*2+1]
      // Accentuer les retours des murs et l'ombre du chant de dalle.
      let shade=1
      if(name==='bloc'||name==='joint') shade=1-.23*Math.abs(normal[i*3])
      if(name==='dalle'&&Math.abs(normal[i*3+1])<.1) shade=.78
      for (let j=0; j<9; j++) rgb[i*3+j]=Math.round(rgb[i*3+j]*shade*raw[t+12+j%3]/255)
    }
    g.setAttribute('uv1',new T.BufferAttribute(lightUV,2,true))
    const surface = new T.MeshBasicMaterial({map, lightMap, lightMapIntensity:Math.PI*2.25, vertexColors:true, side:T.DoubleSide})
    if (name==='bloc') {
      concrete(g)
      blockFinish(surface)
    }
    if (name==='peinture'||name==='metallic') enamel(surface)
    return surface
  }
  return {count:raw.length/15, material}
}

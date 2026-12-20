import * as T from './three.js'
import { geom } from './model.js?v=8'
import { concrete, facades } from './matieres.js'

// Un seul échantillon de la texture d'éclairage par pixel, partagé par les yeux.
// Les objets mobiles et le mètre restent indépendants de cet éclairage statique.
export async function daylight(asset='lumiere') {
  const [lightMap, data] = await Promise.all([
    new T.TextureLoader().loadAsync(asset+'.webp?v=9'), geom(asset+'.dat?v=9')
  ])
  lightMap.flipY = false
  lightMap.channel = 1
  lightMap.colorSpace = T.NoColorSpace
  const raw = new Uint8Array(data)
  function material(name, g, start, map) {
    const n = g.attributes.position.count, rgb = g.attributes.color.array
    const lightUV = new Uint16Array(n*2)
    if (name==='mat') map=facades(g)
    if (map) map.anisotropy = 2
    for (let i=0; i<n; i+=3) {
      const t = (start+i/3)*15
      for (let j=0; j<6; j++) lightUV[i*2+j] = raw[t+j*2] + 256*raw[t+j*2+1]
      for (let j=0; j<9; j++) rgb[i*3+j] = Math.round(rgb[i*3+j]*raw[t+12+j%3]/255)
    }
    g.setAttribute('uv1',new T.BufferAttribute(lightUV,2,true))
    const surface = new T.MeshBasicMaterial({map, lightMap, lightMapIntensity:Math.PI*2.25, vertexColors:true, side:T.DoubleSide})
    if (name==='bloc') concrete(g,surface)
    return surface
  }
  return {count:raw.length/15, material}
}

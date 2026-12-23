import {geom} from './model.js?v=27'
import {Matrix4,Vector3} from './three.js'

// Même emprise que sources/navigation.py. Le Y du plan correspond à -Z en VR.
const width=950, rows=1407, count=width*rows
const radius=.21

export async function loadGround(model){
  return groundMap(new Uint8Array(await geom('nav-'+model+'.dat?v=11')))
}

export function groundMap(bytes){
  if(bytes.length!==2*count)throw Error('Carte de déplacement incomplète')
  const clearance=bytes.subarray(0,count), height=bytes.subarray(count)
  let inverse, block
  const local=new Vector3()
  const poles=[]
  let boxes=[],floor,ajouts=[]
  function enclosure(bounds,base){boxes=bounds;floor=base}
  // Ce qui se monte pendant une mission : [x min, z min, x max, z max].
  function obstacles(liste){ajouts=liste}
  function index(x,z){
    const i=Math.floor((x+4)*50), j=Math.floor((14.68-z)*50)
    return i>=0&&i<width&&j>=0&&j<rows ? j*width+i : -1
  }
  function level(x,z){
    if(floor&&x>floor[0]&&z>floor[1]&&x<floor[2]&&z<floor[3])return floor[4]
    return -(height[index(x,z)]??115)*.001
  }
  // Les éléments de l'atelier et les mires sont ajoutés après l'export.
  function workshop(bench){
    inverse=new Matrix4().copy(bench.root.matrixWorld).invert()
    block=bench.piece.position
  }
  function pole(site){
    poles.push({x:site.origin,z:site.planeZ})
  }
  function room(x,z){
    let gap=(clearance[index(x,z)]||0)*.01
    if(floor&&x<floor[2]+.4&&x>floor[0]-.4&&z<floor[3]+.4&&z>floor[1]-.4){
      for(const b of boxes){
        gap=Math.min(gap,Math.hypot(Math.max(b[0]-x,0,x-b[2]),Math.max(b[1]-z,0,z-b[3])))
      }
    }
    if(inverse){
      local.set(x,0,z).applyMatrix4(inverse)
      const u=local.x,v=local.z
      gap=Math.min(gap,
        Math.hypot(Math.max(-.562-u,u,0),Math.max(-.79-v,v+.241,0)),
        Math.hypot(Math.max(.025-u,u-.615,0),Math.max(-.605-v,v+.415,0)),
        Math.hypot(u-block.x,v-block.z)-.22)
    }
    for(const p of poles)gap=Math.min(gap,Math.hypot(p.x-x,p.z-z)-.13)
    for(const b of ajouts)gap=Math.min(gap,Math.hypot(Math.max(b[0]-x,0,x-b[2]),Math.max(b[1]-z,0,z-b[3])))
    return Math.max(0,gap)
  }
  function allows(start,end){
    const dx=end.x-start.x, dz=end.z-start.z
    const distance=Math.hypot(dx,dz)
    if(!(distance>=.18&&distance<=6)||room(end.x,end.z)<radius)return false
    // Contrôler tout le trajet au sol, même si la parabole passe au-dessus
    // d'un mur bas. Une tête déjà près du mur peut s'en écarter.
    const steps=Math.ceil(distance/.018)
    const minimum=Math.max(.01,Math.min(.16,room(start.x,start.z)-.02))
    for(let i=1;i<steps;i++){
      const gap=room(start.x+dx*i/steps,start.z+dz*i/steps)
      if(gap<minimum)return false
    }
    return true
  }
  return {room,level,allows,workshop,pole,enclosure,obstacles}
}

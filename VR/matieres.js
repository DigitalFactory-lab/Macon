import * as T from './three.js'

// Les deux triangles d'un même parement partagent les mêmes bornes.
// Mesurer les distances aux arêtes dans les coordonnées locales de la face.
function bounds(uv,i) {
  const u = Math.min(uv[i],uv[i+2],uv[i+4]), v = Math.min(uv[i+1],uv[i+3],uv[i+5])
  return [u,v,Math.max(uv[i],uv[i+2],uv[i+4])-u,Math.max(uv[i+1],uv[i+3],uv[i+5])-v]
}
export function concrete(geometry,material) {
  const uv = geometry.attributes.uv.array
  const edges = new Float32Array(uv.length*2)
  for (let i=0; i<uv.length; i+=6) {
    const [u,v,w,h] = bounds(uv,i)
    const dx = Math.sin(17*u+19*v), dy = Math.cos(11*u-21*v)
    for (let j=i; j<i+6; j+=2) {
      const x = uv[j]-u, y = uv[j+1]-v
      edges[j*2] = x
      edges[j*2+1] = y
      edges[j*2+2] = w-x
      edges[j*2+3] = h-y
      // Décaler le grain d'un bloc au suivant, sans changer l'échelle.
      uv[j] += dx
      uv[j+1] += dy
    }
  }
  geometry.setAttribute('edge',new T.BufferAttribute(edges,4))
  material.onBeforeCompile = shader=>{
    shader.vertexShader = 'attribute vec4 edge; varying vec4 vEdge;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n vEdge = edge;')
    shader.fragmentShader = 'varying vec4 vEdge;\n' + shader.fragmentShader.replace(
      '#include <map_fragment>', `
        #include <map_fragment>
        vec2 face = min(vEdge.xy, vEdge.zw);
        float grain = clamp((diffuseColor.r - 0.30) * 2.8, -0.75, 0.75);
        float r = min(face.x, face.y) + grain * 0.007;
        float contact = mix(0.61, 1.0, smoothstep(0.0, 0.009, r));
        float rim = (1.0 - smoothstep(0.0, 0.005, vEdge.w)) * 0.42;
        diffuseColor.rgb *= (contact + rim) * (1.0 + 0.30 * grain);
      `)
  }
}

// Une seule texture pour les briques, les vitrages, les haies et l'enduit des
// maisons voisines. Les autres pièces utilisent la zone blanche de la texture.
function surroundings() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const ctx = canvas.getContext('2d')
  let seed = 193
  const random = ()=>((seed = Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  function tone(n) {
    const t = Math.round(n)
    ctx.fillStyle = 'rgb('+[t,t,t]+')'
  }
  tone(255)
  ctx.fillRect(0,0,1024,1024)
  for(let y=0;y<535;y+=6) for(let x=(y%12 ? -8 : 0);x<1024;x+=16) {
    tone(163+74*random())
    ctx.fillRect(x,y,15.2,5.25)
  }
  const shade = ctx.createLinearGradient(0,0,0,535)
  shade.addColorStop(0,'rgba(24,22,32,.65)')
  shade.addColorStop(.065,'rgba(24,22,32,.07)')
  shade.addColorStop(.8,'rgba(24,22,32,0)')
  shade.addColorStop(1,'rgba(24,22,32,.44)')
  ctx.fillStyle = shade
  ctx.fillRect(0,0,1024,535)
  const glass = ctx.createLinearGradient(0,554,0,806)
  glass.addColorStop(0,'#1d3342')
  glass.addColorStop(.23,'#658494')
  glass.addColorStop(.57,'#81929b')
  glass.addColorStop(1,'#384a55')
  for(let n=0;n<3;n++) {
    const left = n*256
    ctx.fillStyle = glass
    ctx.fillRect(left,554,256,252)
    for(let i=0;i<256;i+=3) {
      const y = 677 + 26*Math.sin(i/41+n*7)+random()*20
      ctx.fillStyle='rgba(12,29,25,.22)'
      ctx.fillRect(left+i,y,3.8,806-y)
      if(n!==2 && i>18 && (i<54 || i>202) && i<238) {
        ctx.fillStyle='rgba(232,222,215,'+(.14+random()*.22)+')'
        ctx.fillRect(left+i,563,3,242)
      }
    }
    ctx.fillStyle='rgba(11,14,21,.58)'
    ctx.fillRect(left,554,256,17)
    ctx.fillRect(left,554,14,252)
    ctx.fillRect(left+247,554,9,252)
  }
  tone(166)
  ctx.fillRect(0,828,1024,196)
  for(let i=0;i<47000;i++){
    tone(91+random()*148)
    ctx.fillRect(1023*random(),828+196*random(),3.5,2.1)
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.flipY=false
  return texture
}

export function facades(g) {
  const rgb = g.attributes.color.array, uv = g.attributes.uv.array
  for (let i=0; i<uv.length; i+=6) {
    const j=i*1.5
    const code=rgb[j]*65536+rgb[j+1]*256+rgb[j+2]
    const brick=code===0x23150f || code===0x43170b
    const glass=code===0x0f171d
    const hedge=code===0x060b07
    const white=code===0xc7c1b0
    const [u,v,w,h]=bounds(uv,i)
    const variant=Math.abs(Math.round(u*14+v*5))%3
    for (let k=0;k<3;k++) {
      const p=i+2*k,q=j+3*k
      const x=(uv[p]-u)/Math.max(w,.0001), y=1-(uv[p+1]-v)/Math.max(h,.0001)
      if (brick || white) {
        const scale=(white ? 1 : code===0x23150f ? 1.45 : 1.175)
        uv[p]=(.02+x*Math.min(.96,w*scale/13.6))
        uv[p+1]=(.015+y*Math.min(.49,h*scale/12))
        if (brick) {
          for (let d=0;d<3;d++) rgb[q+d]=Math.round(rgb[q+d]*1.14)
        }
      } else if (glass) {
        uv[p]=(variant*256+3+250*x)/1024
        uv[p+1]=(557+246*y)/1024
        rgb[q]=rgb[q+1]=rgb[q+2]=125+19*variant
      } else if (hedge) {
        uv[p]=.012+.976*x
        uv[p+1]=.82+.17*y
        rgb[q]=25
        rgb[q+1]=44
        rgb[q+2]=16
      } else {
        uv[p]=.88
        uv[p+1]=.658
        if (code===0x1b1c1c && g.attributes.position.array[q+1]<0) {
          // Empreintes du pneu dans la terre.
          rgb[q]=52
          rgb[q+1]=34
          rgb[q+2]=21
        }
      }
    }
  }
  return surroundings()
}

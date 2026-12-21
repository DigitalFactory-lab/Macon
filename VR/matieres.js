import * as T from './three.js'

// Les deux triangles d'un même parement partagent les mêmes bornes.
// Mesurer les distances aux arêtes dans les coordonnées locales de la face.
function bounds(uv,i) {
  const u = Math.min(uv[i],uv[i+2],uv[i+4]), v = Math.min(uv[i+1],uv[i+3],uv[i+5])
  return [u,v,Math.max(uv[i],uv[i+2],uv[i+4])-u,Math.max(uv[i+1],uv[i+3],uv[i+5])-v]
}
// Distances au bord en mètres, sur 16 bits. Le grain reste attaché à la
// pièce en main comme au mur. Les sommets de collision ne bougent pas.
export function concrete(geometry) {
  const uv = geometry.attributes.uv.array
  const edges = new Uint16Array(uv.length*2)
  const pack = x=>Math.round(Math.min(1,Math.max(0,x))*65535)
  for (let i=0; i<uv.length; i+=6) {
    const [u,v,w,h] = bounds(uv,i)
    const dx = Math.sin(17*u+19*v), dy = Math.cos(11*u-21*v)
    for (let j=i; j<i+6; j+=2) {
      const x = uv[j]-u, y = uv[j+1]-v
      edges[j*2] = pack(x*1.025)
      edges[j*2+1] = pack(y*1.025)
      edges[j*2+2] = pack((w-x)*1.025)
      edges[j*2+3] = pack((h-y)*1.025)
      uv[j] += dx
      uv[j+1] += dy
    }
  }
  geometry.setAttribute('edge',new T.BufferAttribute(edges,4,true))
}

export function blockFinish(material) {
  material.onBeforeCompile = shader=>{
    shader.vertexShader = 'attribute vec4 edge; varying vec4 vEdge;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n vEdge = edge;')
    shader.fragmentShader = 'varying vec4 vEdge;\n' + shader.fragmentShader.replace(
      '#include <map_fragment>', `
        #include <map_fragment>
        vec2 face = min(vEdge.xy, vEdge.zw);
        float grain = clamp((diffuseColor.g - 0.285) * 3.2, -0.8, 0.7);
        float border = min(face.x,face.y);
        float footprint = max(fwidth(border),0.0005);
        float nearView = 1.0 - smoothstep(0.003,0.014,footprint);
        float d = border + grain * 0.0033 * nearView;
        float contact = mix(0.51,1.0,smoothstep(-footprint*0.4,0.006+footprint*0.42,d));
        float rim = min(vEdge.w,vEdge.z+0.0015);
        float bevel = 1.0-smoothstep(0.0008,0.0045,rim+grain*0.002);
        diffuseColor.rgb *= (contact + bevel*0.54*nearView) * (1.0+grain*0.18);
      `)
  }
}

// Les variations larges viennent du relief du terrain, sans deuxième
// lecture de texture ni motif de terre répété toutes les 2,40 m.
export function groundTint(g) {
  const p=g.attributes.position.array, c=g.attributes.color.array
  for(let i=0;i<p.length;i+=3) {
    const x=p[i],y=p[i+1],z=p[i+2]
    const patch=Math.sin(1.7*x-.88*z)+Math.cos(.84*x+1.4*z)+.56*Math.sin(3.21*x+1.7*z)
    const dry=Math.max(-.26,Math.min(.2,(y+.112)*3.1+.069*patch))
    for(let k=0;k<3;k++) c[i+k]=Math.min(255,Math.round(c[i+k]*(1+dry*(.93+k*.12))))
  }
}

// Fil parallèle au grand côté de la planche, y compris les montants.
export function timber(g) {
  const uv=g.attributes.uv.array
  for(let i=0;i<uv.length;i+=6) {
    const [u,v,w,h]=bounds(uv,i)
    const offset=Math.sin(u*29+v*13)
    for(let k=i;k<i+6;k+=2) {
      const x=uv[k],y=uv[k+1]
      uv[k]=(h>w?y:x)
      uv[k+1]=(h>w?x:y)+offset
    }
  }
}

// Reflet large du ciel sur la cuve et l'acier. Calcul par sommet,
// atténué à l'ombre par la même carte de lumière que la peinture.
export function enamel(material) {
  material.onBeforeCompile = shader=>{
    shader.vertexShader = 'varying vec3 vGlaze;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
      vec3 viewDir = normalize(cameraPosition - position);
      vec3 ref = reflect(-viewDir, normal);
      float rim = 1.0 - abs(dot(normal,viewDir));
      float sheen = max(dot(ref,normalize(vec3(.77,.94,-.63))),0.0);
      float sky = smoothstep(-.16,.52,ref.y);
      vGlaze = vec3(.19,.28,.41)*sky*(.035+.31*rim*rim)
          + vec3(.38,.34,.27)*pow(sheen,18.0);
      `)
    shader.fragmentShader = 'varying vec3 vGlaze;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb += vGlaze;')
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
    tone(155+75*random())
    ctx.fillRect(x,y,15.2,5.25)
  }
  const shade = ctx.createLinearGradient(0,0,0,535)
  shade.addColorStop(0,'rgba(24,22,32,.65)')
  shade.addColorStop(.10,'rgba(24,22,32,.19)')
  shade.addColorStop(.65,'rgba(24,22,32,0)')
  shade.addColorStop(1,'rgba(24,22,32,.44)')
  ctx.fillStyle = shade
  ctx.fillRect(0,0,1024,535)
  const glass = ctx.createLinearGradient(0,554,0,806)
  glass.addColorStop(0,'#1d3342')
  glass.addColorStop(.23,'#abc8d6')
  glass.addColorStop(.58,'#506777')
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
    ctx.fillStyle='rgba(213,231,246,.13)'
    ctx.beginPath()
    ctx.moveTo(left+17,675)
    ctx.lineTo(left+248,565)
    ctx.lineTo(left+248,624)
    ctx.lineTo(left+17,734)
    ctx.fill()
    ctx.fillStyle='rgba(11,14,21,.58)'
    ctx.fillRect(left,554,256,17)
    ctx.fillRect(left,554,14,252)
    ctx.fillRect(left+247,554,9,252)
  }
  tone(148)
  ctx.fillRect(0,828,1024,196)
  for(let i=0;i<47000;i++){
    const x=1023*random(),y=828+196*random()
    const tuft=24*Math.sin(x*.09+y*.067)*Math.cos(y*.18-x*.061)
    tone(73+random()*137+tuft)
    ctx.fillRect(x,y,2+random()*4,1+random()*3.5)
  }
  const leaves=ctx.createLinearGradient(0,828,0,1024)
  leaves.addColorStop(0,'rgba(250,255,183,.55)')
  leaves.addColorStop(.15,'rgba(208,229,123,.14)')
  leaves.addColorStop(.54,'rgba(23,46,16,.09)')
  leaves.addColorStop(1,'rgba(6,23,20,.75)')
  ctx.fillStyle=leaves
  ctx.fillRect(0,828,1024,196)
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
        const side=Math.abs(g.attributes.normal.array[j])
        const factor=(brick?1.12:1)*(1-.32*side)
        for(let d=0;d<3;d++) rgb[q+d]=Math.round(rgb[q+d]*factor)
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

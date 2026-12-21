import * as T from './three.js'
export async function geom(path){
 const resp=await fetch(path)
 if(!resp.ok)throw Error('Modèle indisponible')
 const compressed=await resp.arrayBuffer()
 if(new Uint8Array(compressed)[0]!==31)return compressed
 if(window.DecompressionStream){
 const st=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));return new Response(st).arrayBuffer()
 }
 const {gunzipSync}=await import('./inflate.js')
 return gunzipSync(new Uint8Array(compressed)).slice().buffer
}
export async function buildScene(scene,renderer,{asset='visite',version=7,bake=null}={}){
 const loader=new T.TextureLoader()
 async function texture(path,color=true){
  const t=await loader.loadAsync(path);t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return t
 }
 const [{groups,trees},data,lighting]=await Promise.all([
  fetch(asset+'.json?v='+version).then(r=>r.json()),
  geom(asset+'.dat?v='+version),bake
 ])
 if(data.byteLength!==22*groups.reduce((a,g)=>a+g[1],0))throw Error('Géométrie incomplète')
 if(lighting && lighting.count!==data.byteLength/22)throw Error('Éclairage incompatible avec le modèle')
 const points=new Int16Array(data),bytes=new Uint8Array(data)
 let p=0
 const materials=groups.map(async ([name,count])=>{
  const first=p/22
  const n=count*3,pos=new Float32Array(n*3),rgb=new Uint8Array(n*3),uv=new Float32Array(2*n),g=new T.BufferGeometry()
  const withMap=name!=='mat'&&name!=='metallic'
  for(let i=0;i<count;i++,p+=22){
   const j=i*9
   for(let k=0;k<9;k+=3){
    let u=p/2+k;pos[j+k]=points[u]*.001;pos[j+k+1]=points[u+2]*.001;pos[j+k+2]=-points[u+1]*.001
   }
   const x=pos[j+3]-pos[j],y=pos[j+4]-pos[j+1],z=pos[j+5]-pos[j+2],x2=pos[j+6]-pos[j],y2=pos[j+7]-pos[j+1],z2=pos[j+8]-pos[j+2]
   const nx=Math.abs(y*z2-z*y2),ny=Math.abs(z*x2-x*z2),nz=Math.abs(x*y2-y*x2),scale=40/bytes[p+21]
   for(let k=0;k<3;k++){
    const a=j+k*3,b=i*6+k*2,X=pos[a],Y=pos[a+1],Z=-pos[a+2]
    uv[b]=(nx>ny&&nx>nz?Z:X)*scale;uv[b+1]=(ny>=nx&&ny>=nz?Z:Y)*scale
    const shade=!lighting&&(name==='bloc'||name==='joint')?Math.min(1,.7+Y*.77):1
    for(let d=0;d<3;d++)rgb[a+d]=Math.round((bytes[p+18+d]**2/255)*shade)
   }
  }
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(rgb,3,true));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.computeVertexNormals()
  if(lighting){
   const map=withMap?await texture('mats/'+name+'.webp?v=15'):null
   const mesh=new T.Mesh(g,lighting.material(name,g,first,map))
   mesh.name=name;scene.add(mesh);return
  }
  const opt={side:T.DoubleSide,roughness:.89,vertexColors:true}
  if(withMap){
   const [map,normalMap]=await Promise.all([texture('mats/'+name+'.webp'),texture('mats/'+name+'-n.webp',false)])
   let amount=name==='bloc'?.48:name==='sol'?.63:.45
   Object.assign(opt,{map,normalMap,normalScale:new T.Vector2(amount,amount)})
  }
  if(name==='metal'||name==='metallic'||name==='peinture'){opt.metalness=name==='peinture'?.13:.3;opt.roughness=.49}
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial(opt))
  mesh.name=name
  mesh.receiveShadow=mesh.castShadow=true;scene.add(mesh)
 })
 const world=new T.Mesh(new T.PlaneGeometry(180,180),new T.MeshStandardMaterial({color:0x68834c,roughness:1}))
 world.rotation.x=-Math.PI/2;world.position.y=-.23;world.receiveShadow=true;scene.add(world)
 const sky=texture('mats/nuage.webp',false).then(map=>{
  const sky=new T.Mesh(new T.SphereGeometry(88,40,28),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{cloud:{value:map}},
  vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:`
    varying vec3 dir;
    uniform sampler2D cloud;
    void main() {
      vec3 u=normalize(dir);
      float h=max(.0,u.y);
      vec3 sun=normalize(vec3(.78,.92,-.62));
      float light=max(0.0,dot(u,sun));
      float sunHaze=light*light*light*light;
      vec3 air=mix(vec3(.835,.894,.916),vec3(.236,.511,.807),smoothstep(.0,.53,h));
      air+=vec3(.16,.12,.08)*sunHaze;
      float c=texture2D(cloud,u.xz*.17/max(.086,h)).r;
      float veil=smoothstep(.355,.795,c)*smoothstep(.017,.19,h);
      vec3 vapor=mix(vec3(.755,.818,.864),vec3(.995,.981,.936),smoothstep(.37,.69,c));
      vec3 sky=mix(air,vapor,veil)+vec3(.31,.28,.22)*pow(light,80.0);
      gl_FragColor=vec4(sky,1.);
    }`}))
  scene.add(sky)
 })
 const woods=[0,1].map(async id=>{
  const map=await texture('a'+id+'.webp')
  map.wrapS=map.wrapT=T.ClampToEdgeWrapping
  const src=trees.filter(t=>t[0]===id)
  const crown=new T.PlaneGeometry(7.52,9.4)
  const tones=[1,.98,.89, .93,.99,.96, .44,.52,.57, .41,.49,.5]
  crown.setAttribute('color',new T.Float32BufferAttribute(tones,3))
  const o=new T.InstancedMesh(crown,new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:.49}),src.length*3)
  let ii=0
  for(const [,x,y,z,sz,rot] of src)for(let k=0;k<3;k++)o.setMatrixAt(ii++,new T.Matrix4().makeRotationY(rot+k*Math.PI/3).scale(new T.Vector3(sz,sz,sz)).setPosition(x,z+4.14*sz,-y))
  o.castShadow=true;scene.add(o)
 })
 await Promise.all([...materials,sky,...woods])
}


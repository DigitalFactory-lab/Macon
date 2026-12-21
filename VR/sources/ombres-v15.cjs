// Ombres de proximité reportées dans les atlas existants, sans passe supplémentaire en VR.
const sharp=require('sharp'),fs=require('fs'),{gunzipSync}=require('node:zlib')
const {min,max,cos,sin,ceil,floor,round,exp,abs}=Math
const path=require('node:path')
if(!process.argv[2])throw Error('Fournir le répertoire VR du tirage initial, avant les ombres de contact')
const root=path.resolve(process.argv[2])+path.sep
if(fs.realpathSync(root)===fs.realpathSync('VR'))throw Error('Utiliser une copie distincte des cartes initiales')
function raster(a,b,c,fn,limit){
 const x0=max(0,ceil(min(a.x,b.x,c.x)-.5)),x1=min(limit-1,floor(max(a.x,b.x,c.x)-.5))
 const y0=max(0,ceil(min(a.y,b.y,c.y)-.5)),y1=min(limit-1,floor(max(a.y,b.y,c.y)-.5))
 const ux=b.x-a.x,uy=b.y-a.y,vx=c.x-a.x,vy=c.y-a.y,d=ux*vy-uy*vx
 if(abs(d)<.00001)return
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
  const dx=x+.5-a.x,dy=y+.5-a.y,l=(dx*vy-dy*vx)/d,k=(dy*ux-dx*uy)/d
  if(k>=-1e-5&&l>=-1e-5&&k+l<=1.00001)fn(y*limit+x,1-l-k,l,k)
 }
}
async function bake(source,out){
 const {groups}=JSON.parse(fs.readFileSync(root+source+'.json'))
 const buf=gunzipSync(fs.readFileSync(root+source+'.dat')),b=gunzipSync(fs.readFileSync(root+out+'.dat'))
 const {data:atlas,info}=await sharp(root+out+'.webp').removeAlpha().raw().toBuffer({resolveWithObject:true})
 if(info.width!==2048||info.height!==2048||info.channels!==3)throw Error('Atlas incompatible')
 const count=groups.reduce((total,[,n])=>total+n,0)
 if(buf.length!==count*22||b.length!==count*15)throw Error('Géométrie ou carte UV incompatible')
 const size=2048,ppm=80,X=v=>(v+7.5)*ppm,Y=v=>(v+8.5)*ppm
 const high=new Float32Array(size**2).fill(-.32),tris=[]
 let i=0
 for(const [name,n] of groups)for(let k=0;k<n;k++,i++){
  const p=[]
  for(let j=0;j<3;j++){
   let t=i*22+j*6,z=i*15+j*4
   p.push({x:buf.readInt16LE(t)*.001,y:buf.readInt16LE(t+2)*.001,h:buf.readInt16LE(t+4)*.001,u:b.readUInt16LE(z)/32,v:b.readUInt16LE(z+2)/32})
  }
  if(p.every(t=>t.x>17||t.x< -6||t.y>15||t.y< -6.5))continue
  if(name!=='sol')raster(...p.map(v=>({x:X(v.x),y:Y(v.y)})),(at,a,b,c)=>{
   let h=a*p[0].h+b*p[1].h+c*p[2].h
   high[at]=max(high[at],h)
  },size)
  if(p.some(t=>t.u>12||t.v>12))tris.push({name,p})
 }
 // Échantillonnage sur un hémisphère à plusieurs rayons.
 const radii=[2,4,8,15,27,51,95,162]
 const rays=Array.from({length:16},(_,i)=>radii.map(r=>{
  let angle=(i+.28)*Math.PI*2/16
  return round(cos(angle)*r)+size*round(sin(angle)*r)
 }))
 const ao=new Float32Array(size**2)
 for(let y=190;y<1860;y++)for(let x=198;x<1888;x++){
  const z=(y+.5)/ppm-8.5,u=(x+.5)/ppm-7.5,h=(u>0&&u<11&&z>0&&z<9)?0:-.126
  const at=x+y*size
  let sum=0
  if(high[at]>h+.02){ao[at]=.84;continue}
  for(let r=0;r<rays.length;r++){
   const chain=rays[r];let weight=0
   for(let j=0;j<radii.length;j++){
    const dh=high[at+chain[j]]-h-.008
    if(dh<=0)continue
    const dist=radii[j]/ppm
    weight=max(weight,(dh*dh)/(dh*dh+dist*dist)*1/(1+dist*2.7))
   }
   sum+=weight
  }
  ao[at]=min(.84,sum/16*1.72)
 }
 const shade=new Float32Array(size*size)
 for(const {name,p} of tris){
  const [a,b,c]=p
  const isWall=name==='bloc'||name==='joint'
  // La carte de lumière est partagée par des rangées entières.
  const dx=max(a.x,b.x,c.x)-min(a.x,b.x,c.x),dy=max(a.y,b.y,c.y)-min(a.y,b.y,c.y)
  const nx=dx<dy?(a.x>5.5?1:-1):0,ny=!nx?(a.y>4.5?1:-1):0
  raster(...p.map(t=>({x:t.u,y:t.v})),(at,l,m,n)=>{
   let x=a.x*l+b.x*m+c.x*n,y=a.y*l+b.y*m+c.y*n,h=a.h*l+b.h*m+c.h*n
   let f=0
   if(isWall){
    f=.30*exp(-max(0,h)*6)+.16*exp(-max(0,h)*21)
    let side=0
    // Recoins entre deux murs perpendiculaires.
    for(const dir of [-1,1])for(const step of [4,11,24,46,87]){
     if(high[floor(X(x)+nx*2+ny*step*dir)+size*floor(Y(y)+ny*2+nx*step*dir)]>h+.09){
      if(high[floor(X(x)+nx*2)+size*floor(Y(y)+ny*2)]<h+.02)
       side+=.21/(1+step*.055)
      break
     }
    }
    f+=min(.21,side)
   }else if(name==='sol'||name==='dalle'||name==='mat'){
    const u=X(x)-.5,v=Y(y)-.5,t=floor(u)+size*floor(v),fx=u-floor(u),fy=v-floor(v)
    f=((ao[t]*(1-fx)+ao[t+1]*fx)*(1-fy)+(ao[t+size]*(1-fx)+ao[t+size+1]*fx)*fy)
    if(name==='dalle')f*=.79
    else{
     const d=Math.hypot(max(0,-x,x-11),max(0,-y,y-9))
     if(d>0)f=max(f,.51*exp(-d*7)+.16*exp(-d*1.35))
    }
   }
   shade[at]=max(shade[at],min(.8,f))
  },size)
 }
 const plane=Buffer.from(shade.map(x=>round(255*x)))
 const soft=await sharp(plane,{raw:{width:size,height:size,channels:1}}).blur(1.45).greyscale().raw().toBuffer()
 for(let j=0;j<shade.length;j++){
  const weight=.52*shade[j]+.48*soft[j]/255
  for(let k=0;k<3;k++){
   let v=atlas[j*3+k],sunny=min(1,max(0,(v-64)/125))
   let color=[.96+.07*sunny,1,1.055-.072*sunny][k]
   atlas[j*3+k]=min(255,round(v*color*(1-weight*[1.02,1,.97][k])))
  }
 }
 await sharp(atlas,{raw:{width:size,height:size,channels:3}}).webp({quality:93,effort:5}).toFile('VR/'+out+'.webp')
}
bake('releve','lumiere').then(()=>bake('visite','eclairage-visite'))

// Générateur hors ligne des matériaux du chantier (mètres, variantes déterministes).
// Depuis la racine du dépôt, avec Node.js et sharp, lancer
// node VR/sources/textures-v15.cjs [bloc joint dalle bois metal sol]
const sharp=require('sharp')
let seed=28055719
function rand(){return (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296}
const {sin,cos,sqrt,floor,round,min,max,exp,PI}=Math,tau=PI*2
const sat=x=>Math.min(1,Math.max(0,x)),mix=(x,y,k)=>x+(y-x)*k
function rng(){return (rand()+rand()+rand()-1.5)*2}
const noise=Float32Array.from({length:1048576},()=>rand()*2-1)
function at(x,y){return noise[(Math.imul(x,734269)^Math.imul(y,1604813))&1048575]}
function p(x,y,n,m=n,ox=n*27,oy=m*23){
 x=x*n; y=y*m
 let i=floor(x),j=floor(y),a=x-i,b=y-j;i=(i%n+n)%n;j=(j%m+m)%m
 a=a*a*(3-2*a);b=b*b*(3-2*b)
 let h=(i+1)%n,k=(j+1)%m
 return mix(mix(at(i+ox,j+oy),at(h+ox,j+oy),a),mix(at(i+ox,k+oy),at(h+ox,k+oy),a),b)
}
function fb(x,y,n=4){return p(x,y,n)+.58*p(x,y,2*n)+.35*p(x,y,4*n)+.21*p(x,y,8*n)}
function tile(n){
 const data=new Float32Array(n*n*3)
 function fill(fn){for(let i=0;i<n;i++)for(let j=0;j<n;j++){let off=(i*n+j)*3;let c=fn((j+.5)/n,(i+.5)/n); for(let b=0;b<3;b++)data[off+b]=c[b]}}
 function spots(count,r1,r2,op,detail=2){
  for(let i=0;i<count;i++){
   let x=rand()*n,y=rand()*n,r=mix(r1,r2,rand()**detail)
   let a=tau*rand(),c=cos(a),s=sin(a),e=.49+.52*rand(),v=rand(),t=rand(),z=rand(),rr=r*1.6+1
   for(let j=floor(y-rr);j<=y+rr;j++)for(let k=floor(x-rr);k<=x+rr;k++){
    let u=(k+.5-x)/r,b=(j+.5-y)/r
    let l=(u*c+b*s),m=(b*c-u*s)/e
    let d=sqrt(l*l+m*m)+.09*sin(l*5+t*9)*sin(m*4-v*9)+.07*sin(8*m+l*3+9*z)
    if(d>1.5)continue
    let q=((j+n)%n*n+(k+n)%n)*3
    op(data,q,d,(b+u*.44)*.94,r,v,t,z)
   }
  }
 }
 function grit(count,lo,hi,strength,shade){
  spots(count,lo,hi,(buf,i,d,y,r,v,t,z)=>{
   let a=sat((1.05-d)*min(3,r*1.7)),s=(t-.5)*strength+shade
   let g=(s*(.65+.35*z)-y*strength*.18)*a
   buf[i]+=g;buf[i+1]+=g;buf[i+2]+=g*(.95+.13*v)
  })
 }
 function pores(count,lo,hi,strength){
  spots(count,lo,hi,(buf,i,d,y,r,v,t,z)=>{
   let a=sat((1.02-d)*min(6,r*1.4)),lit=exp(-((d-.93)**2)*27)
   const k=(.38+.6*t)*strength
   let f=1-k*a*(.88+.12*v)+k*lit*(.34*y+.07)
   for(let j=i;j<i+3;j++)buf[j]=max(buf[j]*f,21)
  })
 }
 async function save(name,q=79){
  let bytes=Buffer.alloc(data.length)
  for(let i=0;i<bytes.length;i++)bytes[i]=max(0,min(255,round(data[i])))
  let out=await sharp(bytes,{raw:{width:n,height:n,channels:3}}).webp({quality:q,effort:5,smartSubsample:true}).toFile('VR/mats/'+name+'.webp')
  console.log(name,n,out.size)
 }
 return {data,fill,grit,pores,spots,save}
}
const jobs={
 async bloc(){
  const o=tile(1024)
  o.fill((x,y)=>{
   let pool=fb(x,y,5),bed=fb(x,y,38),g=p(x,y,97),salt=p(x,y,202),t=p(x,y,310),coarse=fb(x,y,14)
   let v=151+7*pool+5*coarse+7*bed+7*g+10*salt+18*t+13*rng()
   // Grains de ciment et arrachements sous les granulats.
   v-=sat((.68*g+.65*salt+.42*t+.14*bed-.54)*2.5)*39
   v+=sat((.77*g+.43*salt-.63)*2)*25
   return [v+2.7*pool+1,v+.9*pool,v-3-1.6*pool]
  })
  o.grit(28000,.45,3.8,84,7);o.grit(8700,1.2,5.6,54,1)
  o.pores(31200,.56,2.0,.87);o.pores(2150,1.4,3.7,.80)
  await o.save('bloc',80)
 },
 async joint(){
  const o=tile(512)
  o.fill((x,y)=>{
   let v=181+7*fb(x,y,8)+5*p(x,y,31)+4*p(x,y,18,173)+9*p(x,y,140)+rng()*8
   return [v+4,v+1,v-7]
  })
  o.pores(4700,.4,1.6,.6);o.grit(7000,.45,2,60,2);await o.save('joint',76)
 },
 async dalle(){
  const o=tile(1024)
  o.fill((x,y)=>{
   let a=fb(x,y,4),b=fb(x,y,13),s=fb(x,y,45)
   let u=x+.007*b,v=y+.009*fb(x,y,5)
   let g=166+11*a+5.4*b+4.1*s+3.1*p(u,v,11,56)+3*p(x,y,6,340)+5.7*rng()
   return [g+3+a,g+1,g-3-2*a]
  })
  // Arcs de taloche incomplets, secondaires par rapport aux repères du maçon.
  for(let k=0;k<88;k++){
   let x=rand()*1024,y=rand()*1024,a=rand()*tau,radius=95+230*rand(),n=round(4+33*rand()),strength=(rand()-.56)*18,sw=.18+.94*rand()
   for(let i=0;i<n;i++){
    let r=radius+i,m=(.22+rand()**2)*strength*sin(PI*i/n)
    for(let t=0;t<1;t+=.95/(sw*r)){
     let X=round(x+r*sin(a+t*sw)),Y=round(y+r*cos(a+t*sw))
     let h=((Y+2048)%1024*1024+(X+2048)%1024)*3
     let l=m*sin(t*PI)*(.6+rand()*.65)
     for(let j=h;j<h+3;j++)o.data[j]+=l
    }
   }
  }
  o.grit(17000,.47,1.56,55,-1);o.pores(4700,.56,1.9,.75);o.pores(174,1.4,3.3,.62)
  await o.save('dalle',79)
 },
 async sol(){
  const o=tile(1024)
  o.fill((x,y)=>{
   let a=fb(x,y,4),b=fb(x,y,15),s=fb(x,y,56),d=p(x,y,195),v=p(x,y,381)
   let earth=12*a+9*b+10*s+13*d+9*v+rng()*9-sat((p(x,y,32)+v-1)*1.6)*34
   let dust=sat(.78*p(x,y,7)+.42*b+.42*s+.21*v)
   return [136+earth+16*dust,102+earth*.95+21*dust,72+earth*.88+24*dust]
  })
  o.grit(36000,.45,3.4,90,3);o.pores(11500,.6,3,.54)
  o.spots(10000,.78,5.4,(arr,i,d,y,r,v,t,z)=>{
   let k=sat((1-d)*min(5,r*1.35)),lit=t*55+77+(z-.5)*51-31*y+8*rng()-17*d
   for(let j=0;j<3;j++){
    let sh=(.27+.11*z)*exp(-((d-1.03)**2)*14)*sat(y+.45)
    let color=lit+[27,8,-9][j]*(.25+.94*v)
    arr[i+j]=mix(arr[i+j]*(1-sh),color,.92*k)
   }
  },3)
  await o.save('sol',74)
 },
 async bois(){
  const o=tile(768)
  const knots=Array.from({length:12},()=>[rand(),rand(),.014+.021*rand()])
  o.fill((x,y)=>{
   let yy=y+.006*p(x,y,4,8)+.002*fb(x,y,10),knot=0
   for(const [u,v,r] of knots){
    let dx=(x-u-round(x-u)),dy=(y-v-round(y-v)),t=(dx*dx*.41+dy*dy)/(r*r)
    if(t>27)continue
    yy+=dy*1.6*exp(-.43*t)
    knot+=sat(1-t*1.85)*(67+15*sin(t*44))
   }
   let k=p(x,yy,5,39),b=p(x,yy,8,286),ring=sin(tau*(87*yy+.35*k+.27*p(x,yy,3,11)))
   let l=10*fb(x,y,4)+6*k+9*b+8*ring-20*max(0,ring)**6+6*p(x,y,6,574)+4*rng()-knot
   return [193+l*.83,151+l,101+l*.97]
  })
  o.pores(780,.5,1.4,.32);await o.save('bois',82)
 },
 async metal(){
  const o=tile(512)
  o.fill((x,y)=>{
   let d=fb(x,y,7),s=p(x,y,29),g=153+7*d+6*s+9*p(x,y,5,410)+5*rng()+3*p(x,y,87)
   return [g-8+d,g-2,g+4-d]
  })
  o.grit(1900,.56,1.49,49,1);o.pores(180,.5,1.8,.52)
  await o.save('metal',80)
 }
}
async function main(names){
 for(const name of names)if(!Object.hasOwn(jobs,name))throw Error('Matière inconnue '+name)
 for(const name of names.length?names:Object.keys(jobs)){
  seed=268419+name.charCodeAt(1)*249
  await jobs[name]()
 }
}
main(process.argv.slice(2)).catch(err=>{console.error(err);process.exitCode=1})

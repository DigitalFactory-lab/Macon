// Sons de synthèse mono. Les échantillons sont calculés une seule fois,
// sans fichier réseau, micro ni accès à la parole du binôme.
export const rate=22050
const tau=2*Math.PI
const samples=t=>Math.round(t*rate)
const clip=seconds=>new Float32Array(samples(seconds))
const clamp=x=>Math.min(1,Math.max(0,x))

// Bruit coloré par deux filtres passe-bas. Les sons tenus se referment
// en fondu croisé, sans intervalle ni clic de raccord.
function noise(out,seed,lo,hi,volume,envelope,delay=0,length=out.length/rate,loop=false){
 const a=1-Math.exp(-tau*lo/rate),b=1-Math.exp(-tau*hi/rate)
 const n=samples(length),offset=samples(delay),overlap=loop?samples(.18):0
 let low=0,high=0
 for(let i=0;i<n+overlap;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const white=seed/2147483648-1
  low+=a*(white-low)
  high+=b*(white-high)
  const blend=loop?Math.min(1,i/overlap,(n+overlap-i)/overlap):1
  const j=i%n
  if(j+offset<out.length)out[j+offset]+=(high-low)*volume*blend*envelope(j/rate,j/n)
 }
}

function tone(out,start,hz,end,life,gain,decay=0){
 const n=samples(life),offset=samples(start)
 let phase=0
 for(let i=0;i<n&&i+offset<out.length;i++){
  const t=i/n
  phase+=tau*(hz+(end-hz)*t)/rate
  const shape=decay ? Math.exp(-t*decay)*clamp(i/15)*clamp((1-t)*12) : Math.sin(t*Math.PI)**2
  out[i+offset]+=gain*Math.sin(phase)*shape
 }
}

function knock(out,delay,body,gain,tail){
 const ring=[1,1.58,2.77,4.22]
 ring.forEach((f,i)=>tone(out,delay,f*body,f*body*.963,tail/(1+i*.36),gain/(1+i*.77),6))
 noise(out,751+samples(delay),120,7150,gain*1.35,t=>Math.exp(-t*127),delay,.066)
}

function strike(hz,gain,tail,second){
 const out=clip(tail+.14)
 knock(out,.002,hz,gain,tail)
 if(second)knock(out,second,hz*1.23,gain*.46,tail*.67)
 return out
}

function rustle(seconds,lo,hi,gain,seed){
 const out=clip(seconds)
 noise(out,seed,lo,hi,gain,(t,u)=>Math.sin(Math.PI*u)**2*(.64+.36*Math.sin(31*t)))
 noise(out,seed+21,540,4700,gain*.38,(t,u)=>Math.sin(Math.PI*u)**2,seconds*.34,seconds*.64)
 return out
}

export function synthesize(){
 const wind=clip(9.7),road=clip(17.9),room=clip(5.5),garden=clip(24.3)
 noise(wind,19,100,610,.124,(t,u)=>.75+.17*Math.sin(tau*u)+.07*Math.sin(3*tau*u),0,9.7,true)
 noise(wind,83,590,2600,.025,(t,u)=>.65+.30*Math.sin(tau*u*2),0,9.7,true)
 noise(road,97,62,480,.11,()=>.68,0,17.9,true)
 // Un véhicule passe dans la rue, à distance des postes de travail.
 noise(road,98,142,1230,.128,(t,u)=>Math.sin(Math.PI*u)**4,2.2,7)
 for(let i=1;i<=3;i++)tone(road,3,118*i,79*i,5.6,.010/i)
 noise(room,67,86,365,.09,(t,u)=>.74+.12*Math.sin(tau*u),0,5.5,true)
 tone(room,0,102,102,5.5,.004)
 for(const [t,hz] of [[1.1,2410],[1.29,2150],[1.76,2470],[13.46,1820],[13.62,2240]]){
  tone(garden,t,hz,hz*1.25,.085,.011)
  tone(garden,t+.067,hz*1.25,hz*.83,.067,.007)
 }
 const hook=strike(1290,.105,.087,.038)
 const lock=clip(.205)
 noise(lock,54,1640,6900,.116,(t,u)=>Math.sin(Math.PI*u),0,.085)
 knock(lock,.072,823,.144,.12)
 const rewind=clip(.49)
 noise(rewind,94,550,5040,.104,(t,u)=>Math.sin(Math.PI*u)**.65,0,.36)
 for(let i=0;i<10;i++)knock(rewind,i*.023+i*i*.00153,1180+i*25,.032,.024)
 knock(rewind,.368,719,.152,.11)
 const cloth=rustle(.36,190,2680,.182,980)
 const grip=rustle(.25,345,5270,.16,951)
 const stone=strike(136,.19,.24,.048)
 noise(stone,231,265,4300,.14,t=>Math.exp(-t*29),.011,.185)
 const wood=strike(198,.181,.31,.069)
 const plastic=strike(535,.116,.14,.059)
 const strap=strike(782,.096,.073,.043)
 const boot=strike(117,.162,.18,.074)
 const gravel=rustle(.28,385,3850,.135,109)
 for(let i=0;i<6;i++)knock(gravel,.019+i*.025,420+i*53,.026,.057)
 return {wind,road,room,garden,hook,lock,rewind,cloth,grip,stone,wood,plastic,strap,boot,gravel}
}

// Repère Three.js, +Z vers la rue. Un son situé à droite garde ce côté
// quand on l'approche et change d'oreille quand on se retourne.
export function mixAt(x,z,dx,dz){
 const length=Math.hypot(dx,dz)||1
 const pan=(a,b)=>.76*((b-z)*dx-(a-x)*dz)/(length*(Math.hypot(a-x,b-z)||1))
 const inside=clamp(Math.min(x+3.68,.46-x,z-1.54,4.84-z)*3)
 const outside=1-.86*inside
 const street=clamp((z+13)/26)
 return {
  wind:[.84*outside,0],
  road:[(.12+.88*street)*outside,pan(5,14.4)],
  garden:[(1-.84*street)*outside,pan(12,-15)],
  room:[inside,0]
 }
}

export function handling(kind){
 if(kind==='gilet'||kind==='gants')return 'cloth'
 if(kind==='bottes')return 'boot'
 if(kind==='lunettes'||kind==='masque')return 'strap'
 return 'plastic'
}

// Bruits des gestes et des pas, en synthèse mono. Les échantillons sont
// calculés une seule fois, sans micro ni accès à la parole du binôme.
// Le fond sonore du chantier est dans ambiance.js.
export const rate=22050
const tau=2*Math.PI
const samples=t=>Math.round(t*rate)
const clip=seconds=>new Float32Array(samples(seconds))
const clamp=x=>Math.min(1,Math.max(0,x))

// Bruit coloré par deux filtres passe-bas.
function noise(out,seed,lo,hi,volume,envelope,delay=0,length=out.length/rate){
 const a=1-Math.exp(-tau*lo/rate),b=1-Math.exp(-tau*hi/rate)
 const n=samples(length),offset=samples(delay)
 let low=0,high=0
 for(let i=0;i<n;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const white=seed/2147483648-1
  low+=a*(white-low)
  high+=b*(white-high)
  if(i+offset<out.length)out[i+offset]+=(high-low)*volume*envelope(i/rate,i/n)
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
 return {hook,lock,rewind,cloth,grip,stone,wood,plastic,strap,boot,gravel}
}

export function handling(kind){
 if(kind==='gilet'||kind==='gants')return 'cloth'
 if(kind==='bottes')return 'boot'
 if(kind==='lunettes'||kind==='masque')return 'strap'
 return 'plastic'
}

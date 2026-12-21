import {protection,adult} from './protections.js?v=14'
import {group,bake,box,oval,line,profile} from './formes.js?v=12'
const pair=[-1,1],navy=0x30475a,carbon=0x18222c,rubber=0x303439,band=0xd4e1dd,
  ochre=0xad622b,amber=0xfda51b,orange=0xe6741f,hi=0xe0ea1d,black=0x111921
function trace(g,c,points,r){
 for(let i=1;i<points.length;i++)line(g,c,points[i-1],points[i],r)
}
function vest(g,s){
 profile(g,hi,[[-.255,.193,.139],[-.24,.198,.14],[.12,.205,.152],[.205,.213,.13],[.247,.111,.094]])
 for(const h of [-.17,-.084]){
  const a=profile(g,band,[[h-.019,.203,.151],[h+.019,.204,.152]])
  if(s&&h===-.084){
   box(g,hi,.083,h,s*.144,.062,.047,.03)
   trace(g,carbon,[[.087,h+.029,.16*s],[.064,h+.003,.16*s],[.096,h-.008,.16*s],[.07,h-.025,.16*s]],.006)
  }
 }
 for(const x of pair){
  for(const z of pair)box(g,band,x*.112,.063,.12*z,.039,.334,.023)
  box(g,band,x*.112,.202,0,.04,.018,.201)
  box(g,navy,.098*x,-.218,.122,.114,.011,.014)
  trace(g,navy,[[0,.111,.155],[x*.052,.19,.132],[x*.074,.235,.092]],.008)
 }
 box(g,navy,0,-.065,.149,.012,.355,.013)
 box(g,band,.081,.079,.151,.064,.043,.012)
}
function boot(g,s){
 for(const i of pair){
  const b=group(g,i*.084,0,0)
  const sole=group(b)
  profile(sole,carbon,[[-.147,.071,.151,0,.051],[-.127,.074,.157,0,.05],[-.108,.075,.155,0,.05]])
  for(let n=0;n<7;n++)box(sole,rubber,0,-.148,-.07+n*.039,.109,.012,.02)
  if(i===s){sole.position.set(0,-.019,-.017);sole.rotation.x=.175}
  profile(b,ochre,[[-.108,.075,.154,0,.05],[-.06,.075,.15,0,.045],[-.033,.069,.118,0,.017],[.004,.062,.084],[.121,.072,.089]])
  oval(b,rubber,0,-.075,.145,.067,.042,.063)
  profile(b,carbon,[[.095,.075,.092],[.133,.075,.091],[.134,.063,.079]])
  for(let n=0;n<4;n++){
   const h=-.01+n*.026,z=.096-n*.0025
   for(const k of pair)line(b,amber,[-.033*k,h,z],[.033*k,h+.023,z-.003],.004)
  }
  box(b,amber,0,.055,-.088,.014,.077,.01)
 }
}
function gloves(g,s,manual){
 for(const i of pair){
  const a=group(g,i*.076,0,0),c=manual?0xd69441:0x16877a
  profile(a,c,[[-.139,.076,.044],[-.086,.066,.041],[-.059,.046,.031],[.038,.052,.028],[.055,.046,.021]])
  for(let j=0;j<4;j++){
   const x=(j-1.5)*.023,h=[.115,.137,.142,.126][j]
   line(a,c,[x,.038,0],[x,h,0],.011)
   oval(a,manual?rubber:c,x,h,0,.011,.015,.013)
  }
  line(a,c,[-i*.041,-.027,0],[-i*.067,.04,.016],.018)
  box(a,band,0,-.103,.033,.049,.024,.003)
  if(i===s){
   oval(a,black,.012,.008,-.025,.018,.021,.005)
   line(a,black,[-.02,-.029,-.027],[.012,.008,-.028],.004)
  }
 }
}
function ears(g,s){
 for(const i of pair){
  const e=group(g,i*.113,0,0)
  oval(e,orange,0,0,0,.036,.082,.062)
  oval(e,rubber,-i*.027,0,0,.024,.084,.057)
  oval(e,black,-i*.047,0,0,.006,.049,.029)
  box(e,navy,i*.016,.083,0,.025,.087,.022)
  box(e,carbon,0,.122,0,.031,.02,.039)
  if(s===i){
   box(e,0xb7afa4,-i*.036,-.018,.047,.032,.016,.027)
   line(e,black,[-i*.055,-.023,.047],[-i*.026,-.008,.062],.004)
  }
 }
}
const makers={bottes:boot,gilet:vest,gants:gloves,oreilles:ears}
const cache=new Map()
export function gear(item,worn=false){
 const key=[item.kind,item.model,item.defect,item.kind==='gants'&&worn,item.kind==='oreilles'&&worn].join('/')
 if(!cache.has(key)){
  if(!makers[item.kind]){
   cache.set(key,protection(item))
   return cache.get(key).clone()
  }
  const g=group()
  makers[item.kind](g,item.defect,item.model==='robustes')
  if(worn&&item.kind==='gants')for(const hand of g.children){
   const side=Math.sign(hand.position.x)
   hand.position.x=side*.323
   hand.rotation.set(0,-side*1.21,Math.PI+side*.20,'ZYX')
   hand.scale.set(1,1,1.5)
  }
  if(!worn&&item.kind==='oreilles')for(const cup of g.children)cup.rotation.y=Math.sign(cup.position.x)*.64
  cache.set(key,bake(g))
 }
 return cache.get(key).clone()
}
export const fitting={casque:[1.758,0],gilet:[1.225,0],bottes:[.154,.024],lunettes:[1.648,0],masque:[1.577,.01],gants:[.799,.052],oreilles:[1.626,0]}
export const mannequin=adult

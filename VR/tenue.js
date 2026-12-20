import {group,bake,box,oval,line,profile} from './formes.js?v=12'
const pair=[-1,1],navy=0x30475a,carbon=0x18222c,rubber=0x303439,slate=0x647888,band=0xd4e1dd,
  ochre=0xad622b,amber=0xfda51b,orange=0xe6741f,ice=0x9ec9dd,hi=0xe0ea1d,black=0x111921
function trace(g,c,points,r){
 for(let i=1;i<points.length;i++)line(g,c,points[i-1],points[i],r)
}
function helmet(g,s){
 profile(g,amber,[[-.04,.123,.149],[-.021,.116,.14],[.016,.112,.131],[.052,.09,.111],[.076,.052,.065],[.085,.007,.009]],26)
 oval(g,amber,0,-.036,.025,.134,.009,.176)
 oval(g,carbon,0,-.044,-.006,.102,.008,.123)
 for(const x of [-.041,0,.041])oval(g,amber,x,.059,0,.012,.029-x*x*3,.083)
 for(const x of pair){
  box(g,ochre,x*.119,-.024,-.024,.012,.018,.044)
  box(g,band,x*.119,-.004,0,.006,.02,.055)
 }
 if(s)trace(g,black,[[.012,.076,.065*s],[-.009,.048,.12*s],[.021,.032,.128*s],[-.004,.012,.139*s],[.031,-.032,.148*s]],.0054)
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
  box(g,band,x*.112,.216,0,.04,.022,.21)
  box(g,navy,.098*x,-.218,.122,.114,.011,.014)
  line(g,navy,[0,.111,.155],[x*.074,.242,.085],.01)
 }
 box(g,navy,0,-.04,.15,.012,.416,.013)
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
function glasses(g,s){
 box(g,carbon,0,.03,.067,.187,.017,.024)
 for(const i of pair){
  oval(g,navy,i*.049,0,.072,.052,.039,.017)
  oval(g,ice,i*.049,-.003,.078,.047,.034,.018)
  line(g,carbon,[i*.09,.022,.073],[i*.085,.011,-.081],.008)
  if(i===s)for(let n=0;n<4;n++){
   const x=i*.049-.022+n*.011
   line(g,0x405964,[x,.024,.094],[x+.014,-.026,.094],.0025)
  }
 }
}
function gloves(g,s,manual){
 for(const i of pair){
  const a=group(g,i*.076,0,0),c=manual?0xd69441:0x16877a
  profile(a,c,[[-.139,.061,.032],[-.06,.043,.023],[.038,.052,.028],[.055,.046,.021]])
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
function mask(g,s){
 profile(g,slate,[[-.07,.043,.049,0,.077],[-.022,.071,.053,0,.076],[.018,.066,.049,0,.078],[.075,.023,.023,0,.062]])
 oval(g,carbon,0,-.02,.13,.032,.033,.016)
 for(const i of pair){
  oval(g,0x284864,.059*i,-.023,.107,.041,.046,.038)
  oval(g,ice,.07*i,-.022,.133,.035,.038,.023)
  for(const k of pair){
   const start=[i*.058,k*.025,.077],end=[i*.093,k*.041,-.084]
   if(s===i&&k===1){
    line(g,rubber,start,[i*.071,k*.028,.024],.008)
    line(g,rubber,[i*.093,k*.045,-.038],end,.008)
   }else line(g,rubber,start,end,.008)
  }
 }
 for(const k of pair)line(g,rubber,[-.093,k*.041,-.084],[.093,k*.041,-.084],.008)
}
function ears(g,s){
 for(const i of pair){
  const e=group(g,i*.12,0,0)
  oval(e,orange,0,0,0,.036,.082,.062)
  oval(e,rubber,-i*.027,0,0,.024,.084,.057)
  oval(e,black,-i*.047,0,0,.006,.049,.029)
  box(e,navy,i*.016,.083,0,.025,.087,.022)
  box(e,carbon,0,.122,0,.051,.02,.039)
  if(s===i){
   box(e,0xb7afa4,-i*.036,-.018,.047,.032,.016,.027)
   line(e,black,[-i*.055,-.023,.047],[-i*.026,-.008,.062],.004)
  }
 }
}
const makers={casque:helmet,bottes:boot,gilet:vest,lunettes:glasses,gants:gloves,masque:mask,oreilles:ears}
const cache=new Map()
export function gear(item,worn=false){
 const key=[item.kind,item.defect,item.desc,worn].join('/')
 if(!cache.has(key)){
  const g=group()
  makers[item.kind](g,item.defect,item.desc.startsWith('Manutention'))
  if(worn&&item.kind==='gants')for(const hand of g.children){
   hand.position.x=Math.sign(hand.position.x)*.328;hand.rotation.z=Math.PI
  }
  if(!worn&&item.kind==='oreilles')for(const cup of g.children)cup.rotation.y=Math.sign(cup.position.x)*.64
  cache.set(key,bake(g))
 }
 return cache.get(key).clone()
}
export const fitting={casque:[1.765,0],gilet:[1.225,0],bottes:[.154,.024],lunettes:[1.67,.04],masque:[1.59,.046],gants:[.82,.05],oreilles:[1.648,0]}
export function mannequin(){
 const g=group(),skin=0xd4d7d4
 profile(g,skin,[[1.515,.037,.048,0,.049],[1.535,.064,.071,0,.031],[1.595,.079,.087,0,.014],[1.674,.09,.094],[1.727,.084,.093],[1.778,.063,.073],[1.802,0,0]])
 oval(g,0xcacfcf,0,1.633,.102,.017,.032,.018)
 line(g,skin,[0,1.443,0],[0,1.56,0],.061)
 profile(g,navy,[[.805,.158,.103],[.95,.161,.112],[1.05,.159,.116],[1.326,.188,.132],[1.403,.205,.115],[1.472,.085,.081]])
 profile(g,carbon,[[.929,.173,.124],[.982,.174,.123]])
 box(g,slate,0,.956,.125,.061,.051,.009)
 box(g,carbon,0,1.201,.13,.013,.456,.009)
 for(const s of pair){
  oval(g,0xc6cecf,s*.089,1.627,.002,.016,.032,.019)
  const leg=group(g,.082*s,0,0)
  profile(leg,navy,[[.075,.061,.084],[.205,.068,.076],[.418,.062,.079],[.516,.074,.083],[.769,.086,.096],[.94,.082,.107]])
  box(leg,carbon,0,.012,.047,.121,.023,.26)
  oval(leg,rubber,0,.053,.048,.061,.048,.125)
  box(leg,0x263a49,0,.5,.078,.103,.155,.029)
  box(leg,0x273c4d,s*.071,.736,0,.04,.139,.133)
  for(const h of [.236,.283])profile(leg,band,[[h,.071,.081],[h+.025,.071,.081]])
  const arm=group(g,s*.188,1.399,0)
  arm.rotation.z=s*.235
  profile(arm,navy,[[-.532,.052,.065,0,.046],[-.325,.069,.074,0,.012],[-.135,.079,.082],[-.021,.077,.079],[.041,.033,.044]])
  profile(arm,band,[[-.227,.079,.084],[-.189,.079,.085]])
  oval(arm,skin,0,-.594,.046,.036,.087,.042)
  oval(arm,skin,-s*.032,-.588,.06,.017,.043,.022)
  line(g,slate,[s*.042,1.37,.132],[s*.085,1.482,.059],.026)
  box(g,0x253947,s*.099,1.324,.114,.092,.093,.027)
  box(g,slate,s*.099,1.358,.132,.096,.018,.02)
 }
 return bake(g)
}

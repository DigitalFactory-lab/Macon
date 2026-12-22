import {finishGear,soin} from './finitions.js?v=18'
import {protection,adult,grid,path} from './protections.js?v=14.1'
import {group,bake,box,oval,line,profile} from './formes.js?v=12'

const sides=[-1,1],pi=Math.PI
const navy=0x20344a,dark=0x142230,rubber=0x293138,edge=0x405363,
      silver=0xd4e2e4,steel=0x8c9aa0,ochre=0xc48237,leather=0x93542b,
      gold=0xffb330,orange=0xf38810,fluo=0xe6ef25,green=0x0b897e
const mix=(a,b,t)=>a+(b-a)*t
const clamp=x=>Math.max(0,Math.min(1,x))
const samples=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))

// Chaque quartier va de la fermeture ou du milieu du dos à l'emmanchure.
// Toutes les bandes suivent la surface du tissu, même dans le dos.
function vest(g,defect,model){
 const visible=model==='hauteVisibilite',cloth=visible?fluo:0x516277
 const hem=-.262,top=.199
 const bounds=(h,d)=>[
  .43*clamp((h-(d===1?.066:.167))/(d===1?.133:.032)),
  pi/2-.744*Math.sqrt(clamp((h+.017)/.122))+.073*clamp((h-.105)/.094)
 ]
 for(const d of sides)for(const side of sides){
  function fabric(a,h,r=0){
   const waist=Math.exp(-(((h+.146)/.092)**2))
   const w=.207-.018*waist+.009*clamp(h/.1)
   const z=.155-.017*waist-.036*clamp((h-.1)/.099)
   return [side*(w+r)*Math.sin(a),h,d*(z+r)*Math.cos(a)]
  }
  function seam(u,h,r=0){
   const [lo,hi]=bounds(h,d)
   return fabric(mix(lo,hi,u),h,r)
  }
  grid(g,cloth,18,26,(u,v)=>seam(u,mix(hem,top,v)))
  // Biais de col, bord des manches et ourlet.
  for(const u of [0,1]){
   const h=u?-.017:d===1?.066:.167
   path(g,navy,samples(10,t=>seam(u,mix(h,top,t),.001)),.006)
  }
  grid(g,navy,18,1,(u,v)=>seam(u,hem+.018*v,.002))
  if(visible){
   for(const base of [-.203,-.105]){
    const torn=defect===d&&side===1&&base===-.105
    const cut=v=>.6+[0,-.071,.044,-.029,.026][Math.round(v*4)]
    const stripe=(left,right)=>grid(g,silver,16,torn?4:2,(u,v)=>
      fabric(mix(left(v),right(v),u),base+.044*v,.0028))
    if(torn){
     stripe(()=>0,v=>cut(v)-.074)
     stripe(v=>cut(v)+.074,()=>pi/2)
     path(g,dark,samples(4,v=>fabric(cut(v),base+.044*v,.004)),.0038)
    }else stripe(()=>0,()=>pi/2)
   }
   grid(g,silver,5,16,(u,v)=>fabric(.48+.25*u,mix(-.063,top,v),.0035))
  }
  if(d===1){
   // Poches rapportées avec rabat et bouton-pression.
   const pocket=(h,a,w,height)=>{
    grid(g,navy,9,3,(u,v)=>fabric(a+u*w,h+v*height,.007))
    grid(g,edge,9,2,(u,v)=>fabric(a+u*w,h+height*(.73+.27*v),.011))
    grid(g,visible?silver:gold,8,1,(u,v)=>fabric(a+u*w,h+height*.73+.004*v,.013))
    const pt=fabric(a+w*.5,h+.86*height,.014)
    oval(g,steel,...pt,.005,.005,.004)
   }
   if(!visible){pocket(-.187,.105,.76,.119);pocket(.008,.123,.57,.082)}
   if(visible&&side===1)pocket(-.033,.114,.543,.089)
   if(visible&&side===-1){
    grid(g,navy,8,1,(u,v)=>fabric(.169+.35*u,.038+v*.035,.008))
    grid(g,silver,5,1,(u,v)=>fabric(.2+.28*u,.044+v*.023,.011))
   }
  }
  if(d===-1)continue
  // Le pont sur l'épaule relie avant et dos sans fermer l'encolure.
  const bridge=(a,t,r=0)=>{
   const [x,,z]=fabric(a,top,r)
   return [x,top+(.038-.047*(a-.43))*Math.sin(pi*t)+r,z*Math.cos(pi*t)]
  }
  grid(g,cloth,9,12,(u,v)=>bridge(.43+.47*u,v))
  for(const a of [.43,.9])path(g,navy,samples(10,t=>bridge(a,t)),.006)
  if(visible)grid(g,silver,5,12,(u,v)=>bridge(.48+.25*u,v,.0035))
 }
 const zipper=h=>.155-.017*Math.exp(-(((h+.146)/.092)**2))
 path(g,navy,samples(16,t=>{const h=mix(hem,.066,t);return [0,h,zipper(h)]}),.009)
 path(g,steel,samples(16,t=>{const h=mix(hem,.066,t);return [0,h,zipper(h)+.009]}),.0019)
 box(g,silver,0,.053,.166,.017,.031,.006)
 box(g,navy,0,.048,.17,.008,.012,.002)
}

// Un profil plus carré à la pointe qu'au talon laisse les crampons sous
// la semelle. La semelle décollée reste attachée au talon.
function boot(g,defect,model){
 const safety=model==='securite',low=model==='travail'
 const curve=x=>Math.sign(x)*Math.abs(x)**.72
 for(const i of sides){
  const b=group(g,i*.084,0,0),sole=group(b)
  function shape([h,w,d,z],angle){
   const c=Math.cos(angle)
   return [w*curve(Math.sin(angle))*(.94+.06*c),h,z+d*curve(c)]
  }
  const rings=(parent,tint,sections,n=28)=>grid(parent,tint,n,sections.length-1,
    (u,v)=>shape(sections[Math.round(v*(sections.length-1))],2*pi*u),true)
  rings(sole,dark,[[-.145,.001,.001,.059],[-.145,.069,.154,.059],[-.138,.076,.16,.059],[-.121,.076,.16,.059],[-.112,.074,.157,.059],[-.111,.001,.001,.059]])
  rings(sole,edge,[[-.124,.077,.161,.059],[-.118,.077,.161,.059]])
  for(let n=0;n<9;n++){
   const z=-.067+n*.031
   for(const j of sides)box(sole,rubber,j*.026,-.148,z,n===8?.039:.052,.012,.02).rotation.y=j*.27
  }
  if(low){
   // Semelle amincie en gardant les crampons au sol.
   sole.scale.y=.61
   sole.position.y=-.154*(1-sole.scale.y)
   rings(b,ochre,[[-.13,.074,.157,.059],[-.103,.075,.155,.059],
    [-.084,.073,.15,.057],[-.071,.071,.138,.049],[-.055,.07,.117,.03],
    [-.032,.07,.103,.011],[-.008,.071,.094,0]])
   rings(b,rubber,[[-.024,.072,.101,.006],[-.006,.075,.098,0],
    [.006,.071,.091,0],[.006,.061,.079,0],[-.042,.059,.074,0],[-.047,0,0,0]])
   rings(b,leather,[[-.128,.075,.158,.059],[-.119,.076,.158,.059]])
   grid(b,leather,18,3,(u,v)=>shape(
    [-.123+.099*v,.076,.158-.054*v,.059-.049*v],pi+(u-.5)*(2.38-.6*v)))
   const lace=[[-.061,.163],[-.046,.137],[-.03,.116],[-.014,.104]]
   grid(b,leather,8,3,(u,v)=>{
    const [y,z]=lace[Math.round(3*v)]
    return [(u-.5)*.068,y,z-.003-.008*(2*u-1)**2]
   })
   const eye=(j,n)=>[j*.03,lace[n][0]+.003,lace[n][1]]
   line(b,gold,eye(-1,0),eye(1,0),.0026)
   for(const j of sides){
    for(let n=0;n<lace.length;n++){
     const [x,y,z]=eye(j,n)
     box(b,dark,x,y-.005,z-.005,.016,.013,.012).rotation.x=-.65
     oval(b,steel,x,y,z,.005,.004,.004)
     if(n)line(b,gold,eye(-j,n-1),eye(j,n),.0026)
    }
   }
   continue
  }
  const base=[[-.112,.001,.001,.059],[-.111,.074,.157,.059],[-.092,.075,.156,.059],
   [-.069,.074,.151,.059],[-.056,.073,.143,.055],[-.043,.071,.122,.037],[-.022,.069,.107,.017],[.007,.069,.097,0]]
  if(!safety){
   rings(b,0x456456,[...base,[.071,.067,.089,0],[.174,.079,.095,0],[.194,.08,.096,0],[.195,.072,.089,0],[.132,.071,.084,0],[.126,0,0,0]])
   rings(b,0x1b403e,[[.174,.081,.097,0],[.197,.082,.097,0],[.2,.073,.089,0]])
   rings(b,0xb7bf98,[[.149,.077,.096,0],[.161,.079,.096,0]])
   continue
  }
  rings(b,ochre,[...base,[.052,.074,.094,0],[.097,.076,.092,0],[.119,.077,.092,0]])
  rings(b,rubber,[[.082,.076,.094,0],[.096,.08,.098,0],[.119,.081,.099,0],[.127,.076,.095,0],[.128,.065,.082,0],[.094,.06,.073,0],[.086,0,0,0]])
  rings(b,leather,[[.069,.077,.095,0],[.08,.078,.096,0]])
  // Pare-pierre et contrefort.
  grid(b,rubber,20,5,(u,v)=>{
   const [h,w,d,z]=base[1+Math.round(v*5)]
   return shape([h,w+.0017,d+.0017,z],(u-.5)*(2.68-.80*v))
  })
  grid(b,leather,16,6,(u,v)=>{
   const [h,w,d,z]=base[1+Math.round(v*6)]
   return shape([h,w+.002,d+.002,z],pi+(u-.5)*(2.54-v))
  })
  box(b,navy,0,.047,-.096,.024,.159,.008)
  box(b,gold,0,.098,-.1,.012,.068,.006)
  // Languette, œillets et lacets croisés.
  const laceZ=[.132,.114,.099,.098,.097,.097]
  const hole=(j,n,dh=0)=>[j*(.032-.001*n),-.023+n*.022+dh,laceZ[n]]
  grid(b,0x784327,6,5,(u,v)=>[(u-.5)*.064,-.026+.125*v,laceZ[Math.round(5*v)]-.004-.009*Math.abs(2*u-1)])
  for(const j of sides){
   for(let n=0;n<6;n++){
    const [x,h,z]=hole(j,n)
    box(b,dark,x,h,z-.009,.019,.016,.014).rotation.y=j*.4
    box(b,steel,x,h,z-.001,.012,.01,.006)
    if(n)line(b,gold,hole(-j,n-1),hole(j,n),.0028)
   }
   const tab=group(b,j*.072,.011,-.028)
   box(tab,leather,0,0,0,.008,.086,.061).rotation.x=.32
   for(const h of [-.01,.003])box(tab,navy,j*.005,h,0,.005,.008,.063).rotation.x=.32
  }
  line(b,gold,hole(-1,0),hole(1,0),.0028)
 }
}

// Les deux gants ont des doigts articulés, légèrement repliés vers la paume.
// Les pouces sont tournés vers l'avant lorsque le mannequin porte la paire.
function gloves(g,defect,model,worn){
 const work=model==='robustes'
 for(const side of sides){
  const a=group(g,side*(worn?.322:.085),0,0),thumb=worn?side:-side
  const body=work?ochre:green,palm=work?rubber:0x106758
  if(worn)a.rotation.set(0,-side*1.23,pi+side*.20,'ZYX')
  const cuff=work?-.105:-.164
  const coat=worn?.062:.04
  profile(a,work?navy:body,[[cuff,.067,coat],[cuff+.012,.066,coat],
    [-.082,.06,coat*.92],[-.061,.05,.033],[-.042,.042,.026]],16)
  profile(a,work?gold:0xe9ece2,[[cuff-.003,.068,coat+.001],[cuff+.008,.068,coat+.001]],16)
  profile(a,body,[[-.064,.047,.03],[-.042,.043,.027],[-.016,.047,.027],
    [.008,.052,.026],[.032,.053,.025],[.052,.049,.021],[.057,.042,.017]],18)
  for(const h of [-.058,-.05,-.042]){
   const w=.048-(h+.058)*.15
   profile(a,palm,[[h,w,.03],[h+.004,w,.03]],16)
  }
  if(work){
   profile(a,navy,[[-.081,.061,coat*.97],[-.061,.054,.038]],16)
   box(a,leather,0,-.071,coat*.96,.074,.022,.006)
   box(a,silver,0,-.07,coat,.037,.006,.003)
   for(let j=0;j<4;j++)box(a,palm,(j-1.5)*.021,.028, .023,.018,.036,.009).rotation.z=(j-1.5)*.051
  }else{
   const z=coat*.964
   box(a,0x114a4c,0,-.116,z,.067,.028,.004)
   for(const x of [-.017,0,.017])box(a,silver,x,-.116,z+.002,.011,.015,.003)
   for(const h of [.014,.023,.032])line(a,0x29a394,[-.033,h,.018],[.033,h,.018],.0025)
  }
  // Renfort de paume sur les deux références.
  oval(a,palm,0,.003,-.021,.043,.044,.009)
  if(side===defect){
   oval(a,0x10181b,.006,.005,-.031,.014,.017,.002)
   path(a,0x10181b,[[-.021,-.024,-.028],[-.005,.006,-.033],[.012,.003,-.033],[.018,.027,-.03]],.0033)
   line(a,0xddcdb3,[.017,.009,-.032],[.019,-.002,-.032],.0023)
  }
  for(let j=0;j<4;j++){
   const x=thumb*(1.5-j)*.024
   const finger=group(a,x,.042-j*j*.001,0)
   finger.rotation.z=-x*2.15
   const h=[.088,.096,.089,.073][j],r=[.012,.012,.0115,.0105][j]
   profile(finger,body,[[0,r*1.13,.017],[h*.32,r,.014,0,-.002],[h*.59,r,.013,0,-.006],
    [h*.74,r*.93,.012,0,-.011],[h*.91,r*.88,.011,0,-.016],[h,.005,.006,0,-.02],[h+.002,.001,.001,0,-.021]],9)
   if(work){
    profile(finger,palm,[[h*.70,r*.98,.013,0,-.01],[h*.92,r*.92,.012,0,-.016],
      [h+.001,.007,.008,0,-.02],[h+.004,.001,.001,0,-.021]],9)
    box(finger,leather,0,h*.36,.011,.015,.02,.004)
   }else profile(finger,palm,[[h*.39,r*1.04,.014,0,-.003],[h*.44,r*1.04,.014,0,-.004]],9)
  }
  const thumbPart=group(a,thumb*.033,-.027,-.008)
  thumbPart.rotation.set(-.26,0,-thumb*.49)
  profile(thumbPart,body,[[0,.014,.017],[.027,.023,.022],[.063,.017,.018],
    [.085,.015,.015,-thumb*.006,-.004],[.094,.008,.01,-thumb*.01,-.008],[.096,.001,.001,-thumb*.01,-.009]],12)
  if(work)profile(thumbPart,palm,[[.064,.017,.019],[.086,.016,.016,-thumb*.006,-.004],[.096,.009,.01,-thumb*.01,-.008],[.098,.001,.001,-thumb*.01,-.009]],12)
 }
}

function ears(g,defect,model,worn){
 const headband=model==='arceau'
 for(const i of sides){
  const base=group(g,i*.117,0,-.009)
  if(!worn&&!headband)base.rotation.y=i*.72
  const cup=group(base)
  cup.rotation.z=-i*pi/2
  // Coque rigide, mousse interne et bourrelet annulaire du coussinet.
  profile(cup,navy,[[-.009,.067,.051],[.001,.069,.053],[.006,.068,.052]],30)
  profile(cup,orange,[[.003,.067,.051],[.013,.067,.052],[.026,.061,.047],[.035,.051,.039],[.039,.044,.034]],30)
  profile(cup,0xeb6212,[[.01,.0678,.053],[.014,.0676,.053]],30)
  profile(cup,dark,[[.039,.042,.032],[.041,.039,.03]],24)
  for(const x of [-.016,0,.016])box(cup,edge,x,.041,0,.006,.003,.035)
  profile(cup,edge,[[-.014,.048,.033],[-.011,.052,.04]],24)
  const split=i===defect
  grid(cup,rubber,36,10,(u,v)=>{
   const a=2*pi*u+(split?pi/2+.235-.47*u:0),b=v*2*pi
   return [(.055+.014*Math.cos(b))*Math.cos(a),-.016+.016*Math.sin(b),(.04+.014*Math.cos(b))*Math.sin(a)]
  },!split)
  if(split){
   // La mousse se voit sur le bord avant, même sans inclinaison verticale.
   box(cup,0xe3c7a2,0,-.017,.041,.018,.021,.019)
   path(cup,dark,[[-.007,-.028,.033],[.002,-.029,.041],[-.003,-.028,.051],[-.004,-.014,.052]],.0024)
  }
  for(const j of sides){
   const z=.052*j
   box(base,navy,i*.015,.005,z,.017,.025,.01)
   line(base,steel,[i*.015,.005,z],[i*.015,.005,z*1.14],.005)
   path(base,steel,[[i*.015,.005,z*1.14],[i*.025,.045,z*1.10],[i*.027,.072,j*.028],[i*.012,.094,j*.012]],.003)
  }
  box(base,dark,i*.014,.094,0,.029,.03,.046)
  box(base,edge,i*.028,.094,0,.005,.022,.038)
  if(!headband){
   box(base,navy,0,.111,-.006,.025,.017,.043)
   box(base,steel,0,.12,-.006,.012,.008,.026)
  }
 }
 if(headband){
  for(const z of [-.014,.014]){
   path(g,dark,samples(18,t=>[.131*Math.cos(t*pi),.087+.114*Math.sin(t*pi),z]),.006)
  }
  grid(g,navy,18,4,(u,v)=>[.135*Math.cos(u*pi),.087+.119*Math.sin(u*pi),.037*(v-.5)])
  grid(g,edge,16,6,(u,v)=>[.121*Math.cos(u*pi),.087+.104*Math.sin(u*pi),.035*(v-.5)])
 }
}

const makers={bottes:boot,gilet:vest,gants:gloves,oreilles:ears}
const cache=new Map()
export function gear(item,worn=false){
 const {kind,model,defect}=item
 const key=[kind,model,defect||0,worn&&(kind==='gants'||kind==='oreilles')].join('/')
 if(!cache.has(key)){
  if(makers[kind]){
   const g=group()
   makers[kind](g,defect,model,worn)
   cache.set(key,bake(g))
  }else cache.set(key,protection(item))
  finishGear(cache.get(key),kind,key)
 }
 const copie=cache.get(key).clone()
 soin.pose?.(copie)
 return copie
}
export const fitting={casque:[1.758,0],gilet:[1.225,0],bottes:[.154,0],lunettes:[1.648,0],masque:[1.577,.01],gants:[.802,.05],oreilles:[1.619,0]}
export const mannequin=adult

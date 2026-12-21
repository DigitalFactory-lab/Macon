// Géométrie en mètres. Même modèle pour le rayon, l'inspection et le port.
// Les parties opaques sont regroupées par bake(). Seul le verre reste séparé.
import * as T from './three.js'
import {group,profile,box,line,oval,bake} from './formes.js?v=12'
const dark=0x172734,slate=0x385263,steel=0x84949c,trim=0xb3c6cd,white=0xe6eae9
const orange=0xff920b,honey=0xdf6308,teal=0x008e91,pair=[-1,1]
const pi=Math.PI,tau=2*pi
export function grid(parent,tint,n,m,point,loop=false){
 const positions=[],faces=[]
 for(let j=0;j<=m;j++)for(let i=0;i<=(loop?n-1:n);i++){
  positions.push(...point(i/n,j/m))
  if(j===0||(!loop&&i===n))continue
  const w=loop?n:n+1,a=(j-1)*w+i,b=(j-1)*w+(i+1)%w
  faces.push(a,b,a+w,b,b+w,a+w)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setIndex(faces);geo.computeVertexNormals()
 const mesh=new T.Mesh(geo,null)
 mesh.userData.tint=tint
 parent.add(mesh)
 return mesh
}
export function path(g,c,pts,r){
 for(let i=1;i<pts.length;i++)line(g,c,pts[i-1],pts[i],r)
}
function belt(g,c,pts,width,depth=.002){
 for(let j=1;j<pts.length;j++){
  const a=new T.Vector3(...pts[j-1]),b=new T.Vector3(...pts[j]),d=b.clone().sub(a)
  const u=new T.Vector3(0,1,0),x=u.clone().cross(d).normalize()
  const y=d.clone().cross(x).normalize()
  const o=box(g,c,...a.lerp(b,.5).toArray(),depth,width,d.length()+.001)
  o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,d.normalize()))
 }
}
// Le bord de la visière s'allonge vers l'avant et se relève aux tempes.
function brim(g,col,radius,reach,y){
 const edge=(u,v)=>{
  const a=u*tau,s=Math.sin(a),z=Math.cos(a),nose=Math.max(0,z)
  return [s*(radius+v*.013+v*.036*nose*nose),y+v*(.005*s*s-.018*nose**3),z*(radius+.018+v*.014+v*reach*nose)]
 }
 grid(g,col,56,4,edge,true)
 grid(g,col,56,2,(u,v)=>{const [x,h,z]=edge(u,1);return [x,h-.006*v,z]},true)
 grid(g,col,56,2,(u,v)=>{const [x,h,z]=edge(u,1-v);return [x,h-.006,z]},true)
}
function hardhat(g,s,model){
 if(model==='casquette'){
  profile(g,0x405e78,[[-.042,.098,.117],[-.008,.099,.115],[.042,.082,.09],[.062,.056,.067],[.071,.009,.009]],32)
  const peak=(u,v)=>{
   const a=(u-.5)*2.22
   return [Math.sin(a)*(.098+v*.025),-.035-v*.028+.006*Math.cos(a*2),Math.cos(a)*(.115+v*.077)]
  }
  grid(g,0x2a4057,30,4,peak)
  grid(g,0x3e5870,30,1,(u,v)=>{const [x,y,z]=peak(u,1);return [x,y-.006*v,z]})
  grid(g,0x31425a,32,1,(u,v)=>[.099*Math.sin(tau*u),-.046+.016*v,.118*Math.cos(tau*u)],true)
  oval(g,slate,0,.071,0,.012,.007,.012)
  for(const x of pair)box(g,0x83a6b8,.097*x,-.018,.006,.003,.009,.067)
  return
 }
 const shell=[[-.037,.111,.134],[-.03,.114,.135],[-.018,.114,.135],[-.011,.111,.131],[.018,.106,.125],[.041,.097,.115],[.059,.083,.101],[.073,.064,.082],[.081,.047,.061],[.086,.026,.037],[.088,.001,.002]]
 // Calotte creuse, bord de renfort et gouttière.
 const point=(i,a,offset=0)=>{
  const [y,w,d]=shell[i]
  return [(w+offset)*Math.sin(a),y+offset*.55,(d+offset)*Math.cos(a)]
 }
 grid(g,orange,48,shell.length-1,(u,v)=>point(Math.round(v*(shell.length-1)),u*tau),true)
 grid(g,0xffaf32,40,shell.length-1,(u,v)=>point(Math.round((1-v)*(shell.length-1)),u*tau,-.003),true)
 brim(g,orange,.11,.041,-.035)
 grid(g,honey,48,1,(u,v)=>[.1143*Math.sin(tau*u),-.026+v*.003,.1354*Math.cos(tau*u)],true)
 // Trois nervures embouties.
 for(const n of [-1,0,1]){
  const curve=(u,v)=>{
   const a=(v-.5)*2.82,x=.043*n+(u-.5)*(n?.017:.034)
   const f=Math.sqrt(1-(x/.112)**2)
   return [x,-.011+.098*f*Math.cos(a)+(.013-.002*Math.abs(n))*Math.sin(u*pi)*Math.sin(v*pi),.132*f*Math.sin(a)]
  }
  grid(g,orange,10,26,curve)
 }
 for(const i of pair){
  // Fentes moulées, adaptateurs et bande réfléchissante.
  const pad=group(g,i*.111,-.024,-.016)
  pad.rotation.y=.097*i
  box(pad,honey,0,0,0,.014,.025,.052)
  box(pad,dark,i*.005,.012,0,.009,.004,.039)
  box(pad,orange,i*.007,0,0,.004,.021,.047)
  for(let n=0;n<5;n++){
   const angle=i*(1.12+n*.156)
   const p=group(g,.106*Math.sin(angle),.018,.125*Math.cos(angle))
   p.rotation.y=angle;p.rotation.x=-.31
   box(p,honey,0,0,0,.012,.008,.003)
   box(p,dark,0,.001,.001,.009,.004,.002)
  }
  grid(g,white,13,1,(u,v)=>pointOnBand(i*(1.27+u*.88),v))
 }
 function pointOnBand(a,v){
  return [(.1126-.0016*v)*Math.sin(a),-.014+.011*v,(.1332-.002*v)*Math.cos(a)]
 }
 grid(g,dark,36,1,(u,v)=>[.095*Math.sin(tau*u),-.053+.029*v,.109*Math.cos(tau*u)],true)
 for(const i of pair)for(const j of pair)
  belt(g,slate,[[i*.084,-.037,j*.056],[i*.071,.011,j*.058],[i*.032,.049,j*.026],[0,.055,0]],.018,.004)
 box(g,slate,0,-.055,-.113,.079,.023,.014)
 const knob=group(g,0,-.054,-.121)
 knob.rotation.x=-pi/2
 profile(knob,dark,[[-.005,.014,.014],[.004,.016,.016],[.012,.013,.013]])
 if(s){
  const pts=[[.034,8],[.051,7],[.027,6],[.046,5],[.028,4],[.042,3],[.023,2],[.037,0]]
  path(g,0x361c19,pts.map(([x,i])=>[x,shell[i][0]+.001,s*(shell[i][2]*Math.sqrt(1-(x/shell[i][1])**2)+.002)]),.0027)
 }
}
// Monture continue incurvée. Les deux modèles se distinguent par le pont,
// le cadre et les fixations, sans changer l'emplacement des yeux.
function goggles(g,s,model){
 const impact=model==='impacts',accent=impact?0x4877a6:teal
 const at=(u,v,z=0)=>{
  const a=(u-.5)*2.40,x=.104*Math.sin(a)
  const bridge=.020*Math.exp(-((x/.018)**2))
  const low=-.032+bridge+.006*a*a,top=.033-.006*a*a
  return [x,low+(top-low)*v,.118-.065*(1-Math.cos(a))+z]
 }
 const lens=grid(g,0x9fe5f5,42,6,(u,v)=>at(u,v))
 const frame=(u,v,z)=>at(u,v,z)
 for(const top of [0,1]){
  const sign=top?1:-1
  grid(g,dark,40,4,(u,v)=>frame(u,top+sign*.17*v,-.004+.005*Math.sin(pi*v)))
  grid(g,accent,40,3,(u,v)=>frame(u,top+sign*(.09+.055*v),.001))
  grid(g,slate,40,4,(u,v)=>frame(u,top+sign*(.168+.035*v),-.004-.017*v))
  grid(g,dark,40,3,(u,v)=>frame(u,top+sign*(.201-v*.125),-.021-.004*v))
 }
 for(const i of pair){
  const a=group(g,i*.095,0,.063)
  a.rotation.y=i*1.22
  box(a,dark,0,0,0,.036,.058,.013)
  box(a,accent,-i*.002,.002,.006,.031,.042,.006)
  box(a,dark,-i*.005,.002,.009,.014,.027,.005)
  for(let j=-1;j<2;j++)box(a,steel,-i*.003,j*.0065+.002,.012,.008,.002,.003)
  if(impact)for(const v of [.38,.62])box(a,trim,.012*i,(v-.5)*.24,.006,.013,.006,.004)
  const band=[[.099*i,0,.061],[.101*i,0,.02],[.097*i,0,-.051],[.077*i,0,-.089],[.04*i,0,-.11],[0,0,-.116]]
  belt(g,dark,band,.028,.0035)
  belt(g,accent,band.map(([x,y,z])=>[x*1.02,y+.003,z*1.02]),.003)
  for(const z of [-.062,-.037])box(g,slate,.098*i,0,z,.009,.034,.007)
  if(i===s)for(let k=0;k<5;k++){
   const u=.5+i*(.118+.04*k)
   path(g,k%2?white:0x233d48,[at(u,.78,.001),at(u+.035,.51,.0015),at(u+.053,.18,.001)],.00125)
  }
 }
 g.remove(lens)
 lens.material=new T.MeshPhongMaterial({color:0x84d8eb,specular:0xffffff,shininess:85,opacity:.36,transparent:true,side:T.DoubleSide,depthWrite:false})
 return lens
}
// Masque de confort en papier plissé : sans filtre ni soupape, il ne retient pas les poussières.
function comfortMask(g){
 const paper=0xf2f3f0,elastic=0xe8e6df
 // Le papier tombe de la pointe du nez au menton et s'enroule jusqu'aux joues.
 // Trois plis horizontaux : chaque bande avance un peu sur la suivante.
 const front=(u,v)=>{
  const x=(u-.5)*.144,y=-.068+v*.126
  const peak=y>.025?.13-(y-.025)*.67:.13-(.025-y)*.35
  const fold=v>.12&&v<.88?((v-.12)/.76*3)%1:0
  return [x,y,peak-(peak-.045)*(x/.072)**2+.0035*fold]
 }
 const steps=n=>Array.from({length:n},(_,k)=>k/(n-1))
 grid(g,paper,32,54,front)
 for(const k of [1,2])
  path(g,0xd3d6d1,steps(21).map(u=>{const [x,y,z]=front(u,.12+.76*k/3-.01);return [x,y,z+.0009]}),.0009)
 // Barrette nasale pliée sur l'arête du nez.
 path(g,0xb9c0c2,steps(9).map(u=>{const [x,y,z]=front(.3+.4*u,1);return [x,y-.004,z+.0016]}),.0014)
 for(const i of pair){
  const u=i>0?1:0,[x0,y0,z0]=front(u,.86),[x1,y1,z1]=front(u,.14)
  path(g,0xe2e3de,steps(13).map(v=>front(u,v)),.002)
  // Une boucle élastique passe derrière chaque oreille.
  path(g,elastic,[[x0,y0,z0],[i*.083,.068,.008],[i*.088,.068,-.022],[i*.092,.035,-.036],[i*.088,0,-.022],[i*.081,-.016,0],[x1,y1,z1]],.0017)
 }
}
function respirator(g,s,model){
 if(model==='antigene')return comfortMask(g)
 const is28=model==='rp28',accent=is28?0xb64323:teal
 // Joint facial souple et enveloppe rigide, moulés du menton à l'arête nasale.
 profile(g,0x263346,[[-.072,.026,.032,0,.071],[-.066,.046,.048,0,.071],[-.042,.065,.052,0,.068],[-.012,.077,.055,0,.064],[.012,.068,.054,0,.061],[.031,.047,.045,0,.071],[.061,.024,.026,0,.085],[.069,.012,.017,0,.089]],36)
 profile(g,0x577080,[[-.07,.024,.023,0,.088],[-.06,.044,.027,0,.096],[-.023,.074,.04,0,.091],[.008,.067,.042,0,.087],[.028,.045,.036,0,.087],[.052,.018,.02,0,.091],[.057,.011,.014,0,.092]],32)
 // Soupape centrale et déflecteur.
 const valve=group(g,0,-.021,.129)
 valve.rotation.x=pi/2+.24
 profile(valve,dark,[[-.01,.031,.033],[.005,.033,.033],[.01,.03,.03]],32)
 profile(valve,accent,[[.009,.029,.029],[.014,.028,.028],[.016,.025,.025]],32)
 for(let j=-2;j<=2;j++)box(valve,dark,0,.0165,j*.007,.04-.003*j*j,.002,.0037)
 for(const i of pair){
  const mount=group(g,i*.054,-.02,.105)
  mount.rotation.order='YXZ'
  mount.rotation.y=i*.72
  mount.rotation.x=pi/2-.27
  profile(mount,dark,[[-.022,.028,.028],[.008,.029,.029],[.01,.034,.034]],28)
  profile(mount,white,[[.009,.036,.036],[.015,.043,.043],[.022,.044,.044],[.049,.044,.044],[.057,.041,.041],[.059,.037,.037]],36)
  const ring=(y,c)=>profile(mount,c,[[y,.0443,.0443],[y+.004,.0445,.0445]],36)
  ring(.021,accent)
  if(is28)ring(.029,accent)
  profile(mount,0xabb9bd,[[.058,.036,.036],[.06,.035,.035]],36)
  profile(mount,dark,[[.06,.032,.032],[.061,.032,.032]],36)
  // Les capots diffèrent aussi de forme. La référence se vérifie sur la fiche.
  if(is28){
   for(let j=0;j<12;j++){
    const a=j*pi/6
    const o=box(mount,white,.019*Math.sin(a),.062,.019*Math.cos(a),.004,.003,.026)
    o.rotation.y=a
   }
   profile(mount,white,[[.061,.01,.01],[.064,.009,.009]])
  }else for(let j=-5;j<=5;j++)
    box(mount,white,0,.062,.0056*j,2*Math.sqrt(.032**2-(.0056*j)**2),.003,.0027)
  const high=[[i*.053,.012,.099],[i*.075,.019,.067],[i*.084,.024,.037],[i*.088,.027,.005],[i*.085,.029,-.035],[i*.068,.033,-.074],[i*.04,.036,-.1],[0,.036,-.111]]
  const low=[[i*.044,-.049,.088],[i*.063,-.048,.043],[i*.073,-.049,.006],[i*.062,-.047,-.044],[i*.038,-.042,-.068],[0,-.04,-.078]]
  if(s===i){
   belt(g,dark,high.slice(0,3),.015,.003);belt(g,dark,high.slice(4),.015,.003)
  }else belt(g,dark,high,.015,.003)
  belt(g,dark,low,.016,.003)
  for(const [x,y,z] of [high[1],low[1]]){
   const o=group(g,x,y,z)
   o.rotation.y=i*.99
   box(o,steel,0,0,0,.028,.022,.005)
   box(o,dark,0,0,.003,.016,.014,.003)
  }
 }
}
const makers={casque:hardhat,lunettes:goggles,masque:respirator}
export function protection({kind,defect,model}){
 const g=group()
 const lens=makers[kind](g,defect,model)
 bake(g)
 if(lens)g.add(lens)
 return g
}

// Mannequin de vitrine adulte, 1,80 m hors casque. Le relief du visage fait
// partie de la surface continue pour que les lunettes restent inspectables.
function head(g){
 const skin=0xd4d8d6
 const rings=[
  [1.507,.021,.037,.048],[1.516,.044,.058,.035],[1.531,.059,.074,.021],
  [1.552,.068,.084,.013],[1.575,.073,.089,.009],[1.607,.076,.094,.005],
  [1.64,.081,.099,0],[1.667,.083,.101,-.002],[1.703,.084,.105,-.003],
  [1.729,.082,.102,-.003],[1.755,.074,.094,-.006],[1.776,.059,.078,-.007],
  [1.791,.041,.055,-.008],[1.799,.019,.027,-.008],[1.801,0,0,-.008]]
 const bell=(a,b)=>Math.exp(-a*a-b*b)
 grid(g,skin,72,76,(u,v)=>{
  const t=v*(rings.length-1),k=Math.min(rings.length-2,Math.floor(t))
  const [y,w,d,z]=rings[k].map((p,i)=>p+(rings[k+1][i]-p)*(t-k))
  const a=u*tau,x=w*Math.sin(a),cos=Math.cos(a),e=Math.abs(x)
  if(cos<0)return [x,y,z+d*cos]
  const socket=(e-.034)/.022
  const relief=.024*bell(x/.013,(y-1.602)/.014)+.016*bell(x/.011,(y-1.626)/.034)
    +.01*bell((e-.013)/.007,(y-1.598)/.006)-.004*bell(x/.016,(y-1.59)/.004)
    +.007*bell(x/.027,(y-1.563)/.011)-.005*bell(x/.024,(y-1.563)/.002)
    +.006*bell(x/.024,(y-1.535)/.014)+.006*bell((e-.047)/.021,(y-1.614)/.016)
    -.011*bell(socket,(y-1.647)/.016)+.006*bell(socket,(y-1.669+.11*e)/.009)
    +.005*bell(socket,(y-1.646)/.006)
  return [x,y,z+d*Math.pow(cos,.77)+relief]
 },true)
 for(const i of pair){
  oval(g,skin,i*.0805,1.609,-.006,.013,.033,.019)
  oval(g,0xb7bfbe,i*.0905,1.611,-.004,.003,.021,.012)
 }
 profile(g,skin,[[1.418,.077,.074,0,-.009],[1.469,.061,.061,0,-.009],[1.527,.055,.058,0,-.014],[1.576,.059,.063,0,-.018]],28)
}
export function adult(){
 const shoes=group(),hands=group(),chest=group()
 const g=group(),fabric=0x304966,navy=0x1d3046,panel=0x405e78,band=0xafbdc4
 head(g)
 profile(g,fabric,[[.824,.158,.102],[.884,.176,.117],[.973,.168,.117],[1.015,.168,.12],[1.057,.162,.116],[1.099,.168,.119],[1.204,.18,.124],[1.292,.194,.134],[1.343,.206,.127],[1.39,.214,.107],[1.415,.19,.099],[1.449,.102,.084],[1.453,.074,.071]],32)
 profile(g,navy,[[1.366,.213,.12],[1.393,.216,.108],[1.42,.19,.099],[1.455,.095,.081]],32)
 profile(g,navy,[[1.421,.096,.088],[1.448,.097,.083],[1.485,.077,.075],[1.487,.068,.069]],32)
 profile(g,panel,[[1.46,.092,.081],[1.478,.083,.078]],32)
 profile(g,dark,[[.946,.175,.124],[.99,.175,.125]],32)
 box(g,steel,0,.968,.127,.069,.043,.012)
 box(g,navy,0,.968,.135,.049,.023,.005)
 for(const i of pair){
  const leg=group(g,i*.084,0,0)
  profile(leg,fabric,[[.074,.061,.076],[.15,.064,.071],[.209,.067,.078],[.224,.069,.076],[.235,.065,.073],[.333,.064,.076,0,-.006],[.396,.065,.077],[.447,.066,.081],[.474,.062,.083],[.529,.073,.087],[.56,.075,.087],[.58,.073,.085],[.663,.077,.09],[.798,.088,.103],[.912,.089,.107]])
  profile(leg,navy,[[.403,.064,.079],[.458,.069,.086],[.485,.068,.087],[.551,.077,.089],[.599,.077,.089]])
  box(leg,navy,i*.066,.732,.008,.052,.164,.143)
  box(leg,panel,i*.068,.782,.006,.056,.043,.149)
  for(const z of [-.04,.04])oval(leg,steel,i*.098,.777,z,.003,.007,.007)
  for(const h of [.244,.28])profile(leg,band,[[h,.068,.079],[h+.019,.068,.08]])
  const foot=group(shoes,i*.084,0,0)
  profile(foot,dark,[[0,.064,.132,0,.036],[.022,.066,.134,0,.036],[.048,.064,.13,0,.034],[.064,.06,.122,0,.029],[.098,.058,.082],[.132,.063,.078]])
  profile(foot,slate,[[.019,.066,.134,0,.036],[.029,.066,.134,0,.036]])
  // Manche légèrement fléchie et main au repos, doigts individualisés.
  const arm=group(g,i*.196,1.387,-.002)
  arm.rotation.z=i*.22
  profile(arm,fabric,[[-.538,.042,.049,0,.051],[-.507,.048,.052,0,.043],[-.482,.057,.058,0,.036],[-.467,.054,.062,0,.032],[-.413,.059,.066,0,.015],[-.357,.066,.072,0,-.006],[-.334,.063,.065,0,-.009],[-.307,.071,.071,0,-.012],[-.293,.062,.069,0,-.012],[-.204,.072,.077],[-.097,.079,.087],[-.035,.079,.094],[.009,.069,.08],[.032,.048,.066],[.045,.013,.019]])
  profile(arm,navy,[[-.546,.045,.049,0,.054],[-.506,.05,.055,0,.046]])
  profile(arm,navy,[[-.131,.079,.088],[-.039,.082,.095],[.009,.071,.081],[.033,.049,.067],[.046,.012,.02]])
  for(const h of [-.228,-.197])profile(arm,band,[[h,.076,.083],[h+.019,.077,.084]])
  const wrist=arm.clone(false)
  hands.add(wrist)
  const palm=group(wrist,0,-.54,.051)
  palm.rotation.z=-i*.24
  profile(palm,0xd4d8d6,[[-.091,.021,.033],[-.063,.026,.043],[-.035,.023,.04],[.006,.026,.032]])
  for(let n=0;n<4;n++){
   const h=[.13,.145,.154,.147][n],z=(n-1.5)*.019
   const middle=[-i*.009,-h+.024,z],tip=[-i*.021,-h,z+.003]
   line(palm,0xd4d8d6,[0,-.069,z],middle,.009)
   line(palm,0xd4d8d6,middle,tip,.0085)
   oval(palm,0xd4d8d6,...tip,.008,.008,.008)
  }
  line(palm,0xd4d8d6,[-i*.012,-.027,.023],[-i*.034,-.087,.044],.013)
  oval(palm,0xd4d8d6,-i*.034,-.087,.044,.013,.014,.013)
  const pocket=group(chest,.097*i,1.299,.113)
  pocket.rotation.y=i*.365
  box(pocket,navy,0,0,0,.114,.115,.021)
  box(pocket,panel,0,.04,.011,.115,.035,.01)
  box(pocket,band,0,.016,.013,.108,.006,.006)
  box(pocket,dark,0,.042,.019,.021,.011,.004)
  if(i===1)box(pocket,orange,.039,.043,.018,.012,.034,.003)
  box(g,navy,i*.102,.97,.105,.024,.073,.015).rotation.y=i*.55
 }
 path(chest,dark,[[0,.993,.121],[0,1.15,.124],[0,1.301,.136],[0,1.38,.118],[0,1.424,.089],[0,1.478,.077]],.006)
 box(chest,steel,0,1.413,.103,.015,.037,.009).rotation.x=-.48
 bake(g)
 for(const [name,part] of Object.entries({gants:hands,bottes:shoes,gilet:chest})){
  part.name=name
  g.add(bake(part))
 }
 return g
}

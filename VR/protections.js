// Géométrie en mètres. Même modèle pour le rayon, l'inspection et le port.
// Les parties opaques sont regroupées par bake(). Seul le verre reste séparé.
import * as T from './three.js'
import {group,profile,box,line,oval,bake} from './formes.js?v=29'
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
function casquette(g){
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
}
// Tirage au sort toujours identique : un défaut garde la même forme d'une partie à l'autre.
function alea(graine){return ()=>{graine=(Math.imul(graine,1664525)+1013904223)>>>0;return graine/4294967296}}
// Un écran usé par le sable : beaucoup de rayures fines, quelques-unes plus profondes.
function rayures(g,at,cote){
 const r=alea(cote>0?905:4711),ecart=()=>r()+r()+r()-1.5
 for(let k=0;k<64;k++){
  const profonde=k%9===0,u0=.5+cote*.185+ecart()*.105,v0=.52+ecart()*.30
  const a=-1.12*cote+ecart()*.42,l=(profonde?.30:.09+.20*r())*(.7+.6*r()),courbe=ecart()*.25,large=(profonde?.00072:.00028+.00022*r())
  const point=t=>[u0+Math.cos(a+courbe*t)*l*(t-.5)*.42,Math.min(.95,Math.max(.05,v0+Math.sin(a+courbe*t)*l*(t-.5)*1.9))]
  grid(g,white,5,1,(t,w)=>{
   const [u,v]=point(t),e=(w-.5)*large*Math.sin(Math.PI*Math.min(1,.12+t*.9))
   const p=at(u,v,.0007)
   return [p[0]+e*Math.abs(Math.sin(a)),p[1]-e*Math.cos(a)*cote,p[2]]
  })
 }
}
// Sangle qui pend, vrillée par son propre poids, avec des fils à la cassure.
function lambeau(g,pts,largeur,graine){
 const r=alea(graine),c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),n=22,L=[],bout=Array.from({length:7},()=>.0015+.0050*r())
 let w=new T.Vector3(0,1,0)
 for(let k=0;k<=n;k++){
  const t=c.getTangentAt(k/n);w=w.clone().addScaledVector(t,-w.dot(t)).normalize()
  L.push([c.getPointAt(k/n),t,w,t.clone().cross(w)])
 }
 const place=(u,v,e)=>{
  const k=Math.min(n,Math.floor(v*n)),[p,t,lar,nor]=L[k],q=p.clone().addScaledVector(lar,(u-.5)*largeur).addScaledVector(nor,e)
  if(k===n)q.addScaledVector(t,bout[Math.round(u*6)]-.003)
  return q.toArray()
 }
 for(const e of [.0013,-.0013])grid(g,dark,6,n,(u,v)=>place(e>0?u:1-u,v,e))
 const [p,t,lar,nor]=L[n]
 for(let k=0;k<15;k++){
  const u=(k+.5)/15-.5,long=.004+.009*r(),q0=p.clone().addScaledVector(lar,u*largeur)
  const q1=q0.clone().addScaledVector(t,long*.55).addScaledVector(nor,(r()-.5)*.004),q2=q0.clone().addScaledVector(t,long).addScaledVector(lar,(r()-.5)*.006).addScaledVector(nor,(r()-.5)*.007)
  path(g,k%3?0x3d4d59:dark,[q0,q1,q2].map(v=>v.toArray()),.00032)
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
  if(i===s)rayures(g,at,i)
 }
 g.remove(lens)
 lens.material=new T.MeshPhongMaterial({color:0x84d8eb,specular:0xffffff,shininess:85,opacity:.36,transparent:true,side:T.DoubleSide,depthWrite:false})
 return lens
}
function comfortMask(g){
 // Bord moulé sur les joues, plus étroit au niveau du nez.
 function cup(a,r){
  const y=r*Math.sin(a),x=r*Math.cos(a)*(1-.24*y)
  const z=.036+.113*Math.sqrt(Math.max(0,1-.94*r*r))-.025*x*x
    +.049*Math.max(y,0)**3+.022*Math.max(-y,0)**3
    +.115*Math.max(y,0)*(r*r-y*y)
  return [.071*x,.062*y-.005,z]
 }
 grid(g,0xfafaf6,64,24,(u,v)=>cup(tau*u,1-v),true)
 const rim=Array.from({length:65},(_,i)=>cup(tau*i/64,1))
 path(g,0xe4e6df,rim,.0024)
 // Barrette en aluminium et élastique sous les oreilles.
 grid(g,steel,28,2,(u,v)=>{
  const [x,y,z]=cup(pi/2+(u-.5)*1.24,.81+.12*v)
  return [x,y,z+.0015]
 })
 for(const i of pair){
  const side=cup(i===1?0:pi,1)
  path(g,white,[side,[i*.074,-.012,.025],[i*.074,-.018,.003],
   [i*.071,-.018,-.028],[i*.062,-.014,-.052],[i*.046,-.009,-.072],
   [i*.024,-.006,-.089],[0,-.005,-.094]],.0018)
 }
}
function respirator(g,s,model){
 if(model==='confort')return comfortMask(g)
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
   // Bride rompue : les deux bouts pendent, la trame s'effiloche à la cassure.
   belt(g,dark,high.slice(0,2),.015,.003)
   lambeau(g,[high[1],[i*.083,.021,.050],[i*.090,.010,.036],[i*.093,-.010,.030],[i*.091,-.031,.029]],.015,i*7+20)
   lambeau(g,[[0,.036,-.111],[i*.04,.036,-.1],[i*.068,.031,-.076],[i*.083,.015,-.056],[i*.088,-.008,-.048],[i*.086,-.026,-.047]],.015,i*5+40)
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
const makers={casque:casquette,lunettes:goggles,masque:respirator}
export function protection({kind,defect,model}){
 const g=group()
 const lens=makers[kind](g,defect,model)
 bake(g)
 if(lens)g.add(lens)
 return g
}

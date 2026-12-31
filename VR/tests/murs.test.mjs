import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {groundMap} from '../sol.js'
import {murs,surface,nombre,pieces,pleins,poser,retour,compte,mesures,rangs,temoin,contour,EXEMPLE,MAXIMUM,PALETTE,RETOUR,metres} from '../murs.js'

const regle=m2=>m2*EXEMPLE.blocs/EXEMPLE.surface
test('la règle de trois donne exactement le nombre de blocs dessinés',()=>{
 assert.deepEqual(murs.map(surface),[6.4,4.4,4.64])
 assert.deepEqual(murs.map(nombre),[80,55,58])
 for(const m of murs)assert.ok(Math.abs(regle(surface(m))-nombre(m))<1e-9)
})
test('mur 2 : le bout déjà monté donne la même règle que l’exemple du mur 1',()=>{
 assert.deepEqual(murs.map(temoin),[null,{surface:1.6,blocs:20},null])
 const t=temoin(murs[1]);assert.equal(t.blocs/t.surface,EXEMPLE.blocs/EXEMPLE.surface);assert.ok(Math.abs(surface(murs[1])*t.blocs/t.surface-55)<1e-9)
})
test('mur 3 : une palette suffit, il reste deux blocs, et chaque oubli coûte une palette',()=>{
 const m=murs[2],n=nombre(m);assert.equal(Math.ceil(n/PALETTE),1);assert.equal(PALETTE-n,2)
 for(const b of m.baies)assert.equal(Math.ceil(regle(surface(m)+b.large*(b.haut-b.bas))/PALETTE),2)
})
test('aucun mur ne reprend l’exemple ni l’exercice 4 de la page « règle de trois »',()=>{
 for(const m of murs)assert.ok(![4,6,10,13].includes(surface(m)))
})
test('chaque rang est couvert sans trou ni chevauchement, avec des blocs entiers et des demi-blocs',()=>{
 for(const m of murs)for(let r=0;r<rangs(m);r++){
  const l=pieces(m).filter(p=>p.r===r)
  for(const [a,b] of pleins(m,r)){
   let u=a
   for(const p of l.filter(p=>p.u>=a-1e-6&&p.u<b-1e-6)){assert.ok(Math.abs(p.u-u)<1e-6);assert.ok([.2,.4].includes(p.l));u+=p.l}
   assert.ok(Math.abs(u-b)<1e-6)
  }
  assert.ok(l.every((p,i)=>!i||p.u>l[i-1].u))
 }
})
test('les joints montants sont croisés d’un rang à l’autre',()=>{
 for(const m of murs)for(let r=1;r<rangs(m);r++){
  const joints=k=>pieces(m).filter(p=>p.r===k).map(p=>Math.round((p.u+p.l)*1000)),bords=new Set([m.long,...m.baies.flatMap(b=>[b.u,b.u+b.large])].map(v=>Math.round(v*1000)))
  const dessous=new Set(joints(r-1))
  assert.ok(joints(r).every(j=>bords.has(j)||!dessous.has(j)),m.nom+' rang '+r)
 }
})
test('erreurs typiques : porte oubliée, règle à l’envers',()=>{
 for(const [i,reste] of [[0,20],[1,25],[2,32]]){
  const oubli=regle(murs[i].long*murs[i].haut),r=poser(murs[i],oubli)
  assert.equal(r.complet,true);assert.equal(r.reste,reste);assert.equal(r.poses,nombre(murs[i]))
  const envers=Math.floor(EXEMPLE.surface*EXEMPLE.blocs/surface(murs[i])),s=poser(murs[i],envers)
  assert.equal(s.complet,false);assert.equal(s.reste,0);assert.equal(s.poses,envers)
 }
 assert.deepEqual(poser(murs[0],80),{pieces:pieces(murs[0]).length,complet:true,reste:0,poses:80})
 assert.equal(poser(murs[0],79).complet,false)
 assert.equal(poser(murs[1],MAXIMUM).reste,145)
})
test('murs 1 et 2 : les blocs en trop retournent sur la palette, toujours en même nombre',()=>{
 for(const m of murs.slice(0,2)){
  const n=nombre(m);for(const trop of [1,2,7,40,MAXIMUM-n])assert.equal(retour(m,n+trop),RETOUR.blocs)
  for(const juste of [n,n-1,1])assert.equal(retour(m,juste),0)
  // La porte oubliée donne un autre écart : compter les blocs rendus ne peut pas confirmer cette erreur.
  assert.notEqual(poser(m,regle(m.long*m.haut)).reste,RETOUR.blocs)
 }
 assert.equal(retour(murs[2],2*PALETTE),0,'au mur 3, ce qui reste sur les palettes est le vrai compte')
})
test('ce qui quitte la palette finit sur le bon nombre',()=>{
 for(const m of murs){const c=compte(m);assert.equal(c.at(-1),nombre(m));assert.ok(c.every((v,i)=>!i||v>=c[i-1]&&v-c[i-1]<=1))}
})
test('mur 1 : quatre mesures, égales à la distance entre leurs repères',()=>{
 for(const q of mesures(murs[0]))assert.ok(Math.abs(Math.hypot(q.a.x-q.b.x,q.a.y-q.b.y)-q.valeur)<1e-6,q.nom)
 assert.equal(metres(.8),'0,80 m')
})
test('le contour suit les parties à monter et leurs ouvertures',()=>{
 const total=m=>contour(m).reduce((s,[a,b,c,d])=>s+c-a+d-b,0)
 // Deux morceaux pleins de part et d'autre d'une porte ; une fenêtre ajoute ses trois côtés et retire le dessus.
 assert.ok(Math.abs(total(murs[0])-(2*(.4+2)+2*(2.8+2)))<1e-9);assert.ok(Math.abs(total(murs[1])-(2*(.8+2)+2*(1.4+2)))<1e-9)
 assert.ok(Math.abs(total(murs[2])-(2*(.4+2)+2*(2.4+2)+2*.8))<1e-9)
})

const sol=()=>groundMap(gunzipSync(readFileSync(new URL('../nav-visite.dat',import.meta.url))))
test('séjour : on passe par la porte, jamais à travers le mur, même avant qu’il soit monté',()=>{
 const g=sol(),ANGLE=10.63,AVANT=-4.75,devant=x=>({x,z:-5.6}),derriere=x=>({x,z:-3.95})
 assert.ok(g.allows(devant(9.83),derriere(9.83)),'passage libre dans la maquette')
 for(const [i,porte] of [[0,9.83],[1,9.33]]){
  const m=murs[i],x=u=>ANGLE-u,l=pleins(m,0).map(([a,b])=>[x(b),AVANT,x(a),AVANT+.19]);if(m.amorce)l.push([x(m.long+m.amorce),AVANT,x(m.long),AVANT+.19])
  g.obstacles(l)
  assert.ok(g.allows(devant(porte),derriere(porte)),m.nom+' : par la porte')
  assert.ok(!g.allows(devant(8.3),derriere(9)),m.nom+' : à travers le mur')
 }
})
test('séjour : la palette des blocs en trop laisse le passage, et on n’y monte pas',()=>{
 const g=sol(),ANGLE=10.63,AVANT=-4.75,depart={x:8.45,z:-8.05},x=u=>ANGLE-u
 const places=JSON.parse(/retour:(\[\[.*?\]\])/.exec(readFileSync(new URL('../mur-neuf.js',import.meta.url),'utf8'))[1]);assert.equal(places.length,2)
 for(const [i,porte] of [[0,9.83],[1,9.33]])for(const [k,[a,c]] of places.entries()){
  const m=murs[i],l=pleins(m,0).map(([a,b])=>[x(b),AVANT,x(a),AVANT+.19]);if(m.amorce)l.push([x(m.long+m.amorce),AVANT,x(m.long),AVANT+.19])
  g.obstacles([...l,[a-.6,c-.4,a+.6,c+.4],[6.42,-6.75,6.82,-6.35]])
  const devant={x:porte,z:-5.45},derriere={x:porte,z:-3.95},detour={x:8.75,z:-5.6}
  assert.ok(g.allows(devant,derriere),m.nom+' : par la porte')
  if(k)assert.ok(g.allows(depart,detour)&&g.allows(detour,devant),m.nom+' : en contournant la seconde place');else assert.ok(g.allows(depart,devant),m.nom+' : tout droit vers la porte')
  assert.ok(!g.allows(depart,{x:a,z:c}),m.nom+' : pas sur la palette')
 }
})
test('jardin : on va du départ au bord de la dalle et aux palettes, mais pas dessus',()=>{
 const g=sol(),depart={x:2.4,z:-11.4},palettes=[[.55,-9.55],[1.95,-9.55],[3.35,-9.55]]
 g.obstacles([[-4.2,-13.6,-1.55,-9.6],...palettes.map(([x,z])=>[x-.6,z-.4,x+.6,z+.4])])
 for(const p of [{x:-1.2,z:-11.6},{x:-.4,z:-10.4},{x:.4,z:-10.3},{x:3.4,z:-10.3}])assert.ok(g.allows(depart,p),JSON.stringify(p))
 for(const p of [{x:-2.5,z:-11.6},{x:.55,z:-9.55}])assert.ok(!g.allows(depart,p),JSON.stringify(p))
})

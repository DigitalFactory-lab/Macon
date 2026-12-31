import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
// Les adresses de la page portent un numéro de version, que Node ne sait pas suivre pour un import nu.
const source=(await readFile(new URL('../comptage.js',import.meta.url),'utf8')).replace(/\?v=\d+/g,'').replace("'./murs.js'","'"+new URL('../murs.js',import.meta.url)+"'")
const {partie}=await import('data:text/javascript,'+encodeURIComponent(source))
const {murs,nombre,PALETTE,PALETTES}=await import('../murs.js')

const mesurer=(p,cle)=>{const [a,b]=p.reperes.filter(r=>r.cle===cle);p.appuyer(a);p.appuyer(b)}
const coin=(p,x,y)=>p.reperes.find(r=>r.x===x&&r.y===y)
test('premier mur : huit repères, quatre mesures annoncées une à une',()=>{
 const m=murs[0],p=partie(m);assert.equal(p.reperes.length,8);assert.equal(p.etat.consigne,'Vise un repère')
 mesurer(p,'long');assert.equal(p.etat.prises.long,m.long);assert.match(p.etat.consigne,/^Annonce\s: \d,\d\d m$/)
 for(const c of ['haut','large','baie'])mesurer(p,c)
 assert.equal(p.etat.toutes,true)
})
test('premier mur : deux repères de mesures différentes ne donnent rien',()=>{
 const p=partie(murs[0]),[a]=p.reperes.filter(r=>r.cle==='long'),[b]=p.reperes.filter(r=>r.cle==='haut')
 p.appuyer(a);assert.equal(p.attendu.cle,'long');p.appuyer(b)
 assert.ok(p.etat.alerte);assert.ok(Object.values(p.etat.prises).every(v=>v===null))
 p.appuyer(a);assert.equal(p.etat.alerte,false)
})
test('murs suivants : on mesure d’un coin à l’autre, et rien ne dit ce qu’on a mesuré',()=>{
 for(const m of murs.slice(1)){
  const p=partie(m);assert.equal(p.liste.length,0);assert.ok(p.reperes.every(r=>r.cle===undefined));assert.equal(p.attendu,null)
  p.appuyer(coin(p,0,0));assert.equal(p.attendu,null);p.appuyer(coin(p,m.long,0));assert.equal(p.etat.consigne.replace(/\s/g,' '),'Annonce : '+m.long.toFixed(2).replace('.',',')+' m')
  for(const b of m.baies){
   p.appuyer(coin(p,b.u,b.haut));p.appuyer(coin(p,Math.round((b.u+b.large)*1000)/1000,b.haut));assert.ok(Math.abs(p.etat.libres.at(-1).valeur-b.large)<1e-9)
   p.appuyer(coin(p,b.u,b.bas));p.appuyer(coin(p,b.u,b.haut));assert.ok(Math.abs(p.etat.libres.at(-1).valeur-(b.haut-b.bas))<1e-9)
  }
  assert.ok(p.etat.libres.length<=4);assert.deepEqual(p.etat.prises,{})
 }
})
test('mur 2 : le bout de mur déjà monté se mesure aussi',()=>{
 const p=partie(murs[1]);p.appuyer(coin(p,3.2,0));p.appuyer(coin(p,4,0));assert.ok(Math.abs(p.etat.libres[0].valeur-.8)<1e-9)
})
test('les repères sont assez écartés pour être visés sans erreur',()=>{
 for(const m of murs){const r=partie(m).reperes;for(let i=0;i<r.length;i++)for(let j=0;j<i;j++)assert.ok(Math.hypot(r[i].x-r[j].x,r[i].y-r[j].y)>.2,m.nom+' '+i+' '+j)}
})
test('le nombre reste entre 0 et 200, et rien ne se monte à zéro',()=>{
 const p=partie(murs[0]);assert.equal(p.changer(10),false);assert.ok(p.aller('compter'));assert.equal(p.monter(),0);assert.equal(p.etat.commandes,0)
 for(let i=0;i<30;i++)p.changer(10);assert.equal(p.etat.nombre,200);assert.ok(p.etat.plafond)
 p.changer(-1);assert.equal(p.etat.nombre,199);assert.equal(p.etat.plafond,false)
 assert.equal(p.changerPalettes(1),false)
 p.fixer(80);assert.equal(p.monter(),80);assert.equal(p.changer(1),false)
})
test('le résultat dit fini, pas fini ou trop, sans jamais donner de nombre',()=>{
 for(const m of murs.slice(0,2))for(const [n,etat] of [[nombre(m),'fini'],[nombre(m)-1,'manque'],[nombre(m)+1,'trop'],[200,'trop'],[1,'manque']]){
  const p=partie(m);p.aller('compter');p.fixer(n);p.monter();assert.deepEqual(p.finir(),{etat});assert.deepEqual(p.etat.resultat,{etat})
 }
})
test('des blocs repartent vers la palette : on le sait pendant la pose seulement, et la commande suivante l’oublie',()=>{
 const p=partie(murs[0]);p.rendre();assert.equal(p.etat.rend,false);p.aller('compter');p.fixer(100);p.monter();assert.equal(p.etat.rend,false)
 p.rendre();assert.equal(p.etat.rend,true);assert.equal(p.finir().etat,'trop')
 p.aller('compter');p.fixer(80);p.monter();assert.equal(p.etat.rend,false)
})
test('nouvelle commande : le nombre repart de zéro, les mesures restent, la commande est comptée',()=>{
 const p=partie(murs[0]);mesurer(p,'long');p.aller('compter');p.fixer(100);p.monter();assert.equal(p.finir().etat,'trop')
 assert.ok(p.aller('compter'));assert.equal(p.etat.nombre,0);assert.equal(p.etat.prises.long,4);assert.equal(p.etat.commandes,1)
 p.fixer(80);p.monter();assert.equal(p.finir().etat,'fini');assert.equal(p.etat.commandes,2)
 // Revoir les mesures avant de commander ne perd rien.
 p.aller('compter');p.fixer(12);p.aller('mesurer');p.aller('compter');assert.equal(p.etat.nombre,12)
})
test('mur 3 : une palette suffit, et la prévision du reste n’est pas jugée',()=>{
 const m=murs[2],juste=nombre(m);assert.equal(juste,58);assert.equal(PALETTE-juste,2)
 const p=partie(m);p.aller('compter');p.fixer(2);assert.equal(p.monter(),0,'pas de palette, pas de livraison')
 p.changerPalettes(1);assert.equal(p.monter(),PALETTE);assert.deepEqual(p.finir(),{etat:'fini',prevu:2})
 p.aller('compter');assert.equal(p.etat.palettes,0);for(let i=0;i<9;i++)p.changerPalettes(1);assert.equal(p.etat.palettes,PALETTES);p.fixer(30);p.monter();assert.deepEqual(p.finir(),{etat:'fini',prevu:30})
 // Une ouverture oubliée fait commander une palette de trop.
 for(const oubli of [m.baies[0],m.baies[1]])assert.equal(Math.ceil((juste+oubli.large*(oubli.haut-oubli.bas)*12.5)/PALETTE),2)
})

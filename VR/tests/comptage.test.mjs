import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
// Les adresses de la page portent un numéro de version, que Node ne sait pas suivre pour un import nu.
const source=(await readFile(new URL('../comptage.js',import.meta.url),'utf8')).replace(/\?v=\d+/g,'').replace("'./murs.js'","'"+new URL('../murs.js',import.meta.url)+"'")
const {partie}=await import('data:text/javascript,'+encodeURIComponent(source))
const {murs,nombre}=await import('../murs.js')

const mesurer=(p,cle)=>{const [a,b]=p.reperes.filter(r=>r.cle===cle);p.appuyer(a);p.appuyer(b)}
test('huit repères, quatre mesures annoncées une à une',()=>{
 for(const m of murs){
  const p=partie(m);assert.equal(p.reperes.length,8);assert.equal(p.etat.consigne,'Vise un repère')
  mesurer(p,'long');assert.equal(p.etat.prises.long,m.long);assert.match(p.etat.consigne,/^Annonce : \d,\d\d m$/)
  for(const c of ['haut','large','baie'])mesurer(p,c)
  assert.equal(p.etat.toutes,true)
 }
})
test('deux repères de mesures différentes ne donnent rien',()=>{
 const p=partie(murs[0]),[a]=p.reperes.filter(r=>r.cle==='long'),[b]=p.reperes.filter(r=>r.cle==='haut')
 p.appuyer(a);assert.equal(p.attendu.cle,'long');p.appuyer(b)
 assert.ok(p.etat.alerte);assert.ok(Object.values(p.etat.prises).every(v=>v===null))
 p.appuyer(a);assert.equal(p.etat.alerte,false)
})
test('les repères sont assez écartés pour être visés sans erreur',()=>{
 for(const m of murs){const r=partie(m).reperes;for(let i=0;i<8;i++)for(let j=0;j<i;j++)assert.ok(Math.hypot(r[i].x-r[j].x,r[i].y-r[j].y)>.2,m.nom+' '+r[i].cle+r[i].bout+' '+r[j].cle+r[j].bout)}
})
test('le nombre reste entre 0 et 200, et rien ne se monte à zéro',()=>{
 const p=partie(murs[0]);assert.equal(p.changer(10),false);assert.ok(p.aller('compter'));assert.equal(p.monter(),0)
 for(let i=0;i<30;i++)p.changer(10);assert.equal(p.etat.nombre,200);assert.ok(p.etat.plafond)
 p.changer(-1);assert.equal(p.etat.nombre,199);assert.equal(p.etat.plafond,false)
 p.fixer(80);assert.equal(p.monter(),80);assert.equal(p.changer(1),false)
})
test('résultat, puis nouvel essai avec le même mur et les mêmes mesures',()=>{
 const p=partie(murs[1]);mesurer(p,'long');p.aller('compter');p.fixer(90);p.monter()
 assert.deepEqual(p.finir(),{pieces:p.finir()?.pieces??p.etat.resultat.pieces,complet:true,reste:25,poses:65});assert.equal(p.etat.phase,'resultat')
 assert.ok(p.aller('compter'));assert.equal(p.etat.nombre,90);assert.equal(p.etat.prises.long,3.6)
 p.fixer(nombre(murs[1]));p.monter();assert.equal(p.finir().reste,0);assert.equal(p.etat.resultat.complet,true)
})

import {strict as assert} from 'node:assert'
import {free} from '../obstacles.js'
import {stops} from '../stations.js'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'

const route=[[4.6,2],[4.6,-1.85],[7.8,-1.85],[7.8,-14.35]]
for(const [x,y] of stops)assert(free(x,y),'Station inaccessible '+[x,y])
for(let i=1;i<route.length;i++){
 const [a,b]=route[i-1],[x,y]=route[i]
 for(let j=0;j<=400;j++){
  const t=j/400
  assert(free(a+t*(x-a),b+t*(y-b)),'Trajet bloqué '+[i,t])
 }
}
for(const [x,y] of [[4,-5.51],[11,-5.51],[4.6,-3.6],[11,-3.6],[13,-2.16],[7.8,-15]])assert(!free(x,y))
for(let x=5.5;x<=10.1;x+=.05)assert(free(x,-5.51))
const read=ext=>readFileSync(new URL('../visite.'+ext,import.meta.url))
const {groups,trees}=JSON.parse(read('json'))
const data=gunzipSync(read('dat'))
assert.equal(data.length,22*groups.reduce((n,[,v])=>n+v,0))
// Le portail est également ouvert dans les triangles réels, du sol à 2,10 m.
for(let i=0;i<data.length;i+=22){
 const xyz=[0,2,4].map(axis=>[0,6,12].map(k=>data.readInt16LE(i+k+axis)))
 const overlap=(values,lo,hi)=>Math.max(...values)>lo&&Math.min(...values)<hi
 assert(!(overlap(xyz[0],5250,10350)&&overlap(xyz[1],-5550,-5490)&&overlap(xyz[2],0,2100)),'Obstacle dans le portail '+i)
}
for(const [,x,y,,r] of trees){
 assert(Math.hypot(Math.max(-x,x-11,0),Math.max(-y,y-9,0))>r*3.76)
 assert(Math.hypot(Math.max(-33-x,x-33,0),Math.max(-14.95-y,y+5.45,0))>r*3.76)
}
console.log('Passage continu, stations et clôtures OK ·',data.length/22,'triangles ·',trees.length,'arbres')

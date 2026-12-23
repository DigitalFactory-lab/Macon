import './formes.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../three.js'
import {concrete,groundTint,timber} from '../matieres.js'
import {gear} from '../tenue.js'
import {station} from '../pc-mode.js'
import {half} from '../physique7.js'

test('Parement · aucune couture sur la diagonale et aucun déplacement des arêtes',()=>{
  const geometry=new T.PlaneGeometry(.39,.19).toNonIndexed()
  const {position,uv}=geometry.attributes
  const original=position.array.slice()
  for(let i=0;i<position.count;i++) uv.setXY(i,position.getX(i)/1.025,position.getY(i)/1.025)
  concrete(geometry)
  const {edge}=geometry.attributes
  assert.deepEqual(position.array,original)
  for(let i=0;i<6;i++){
    assert.ok(Math.abs(edge.getX(i)+edge.getZ(i)-.39)<.00002)
    assert.ok(Math.abs(edge.getY(i)+edge.getW(i)-.19)<.00002)
    for(let j=0;j<i;j++)if(position.getX(i)===position.getX(j)&&position.getY(i)===position.getY(j)){
      assert.equal(uv.getX(i),uv.getX(j))
      assert.equal(uv.getY(i),uv.getY(j))
    }
  }
})

test('Relief du terrain et fil du bois · coordonnées et géométrie stables',()=>{
  const g=new T.PlaneGeometry(1,1).toNonIndexed()
  const {position,uv}=g.attributes
  const original=position.array.slice()
  g.setAttribute('color',new T.BufferAttribute(new Uint8Array(18).fill(210),3,true))
  groundTint(g)
  assert.ok(g.attributes.color.getX(0)>g.attributes.color.getX(1))
  for(let j=0;j<uv.count;j++)uv.setX(j,uv.getX(j)*.09)
  timber(g)
  for(let j=0;j<uv.count;j++)assert.equal(uv.getX(j),position.getY(j)+.5)
  assert.deepEqual(position.array,original)
})

test('Prise en main · même échelle, même prise et même volume après regroupement',()=>{
  const scene=new T.Scene(),map=new T.Texture()
  const wall=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({map}))
  wall.name='bloc'
  scene.add(wall)
  const work=station(scene),piece=work.piece
  work.size(1200,720)
  assert.equal(piece.material.map,map)
  const {position,uv,edge}=piece.geometry.attributes
  assert.equal(position.count,edge.count)
  const size=new T.Box3().setFromBufferAttribute(position).getSize(new T.Vector3())
  assert.ok(size.distanceTo(half.clone().multiplyScalar(2))<.000001)
  assert.ok(uv.array.every(Number.isFinite))
  const before=uv.array.slice()
  work.pick()
  assert.ok(work.held)
  work.rotate(Math.PI/4)
  assert.ok(Math.abs(piece.quaternion.y)>.1)
  work.shift(.60,-.02)
  work.drop()
  for(let frame=0;frame<160;frame++)work.update(16.7)
  assert.equal(work.held,false)
  assert.equal(work.busy,false)
  assert.deepEqual(uv.array,before)
  work.reset()
  assert.ok(piece.position.distanceTo(new T.Vector3(-.28,.931,-.49))<1e-6)
})

test('Vestiaire · matière indépendante par famille, même géométrie au rayon et en main',()=>{
  const item={kind:'gilet',model:'hauteVisibilite'}
  const jacket=gear(item).children[0],helmet=gear({kind:'casque',model:'chantier'}).children[0]
  assert.equal(gear(item,true).children[0].geometry,jacket.geometry)
  assert.ok(helmet.material.roughness<jacket.material.roughness)
  assert.equal(helmet.material.map,null)
  assert.ok(jacket.material.map.generateMipmaps)
  assert.ok(jacket.geometry.attributes.uv.array.every(Number.isFinite))
})

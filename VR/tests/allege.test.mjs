import './formes.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Color,Group,Mesh,BoxGeometry,MeshBasicMaterial,Scene,Vector3} from '../three.js'
import {allege,ordonner,parLaPorte,porteEnVue} from '../allege.js'

const v=(x,y,z)=>new Vector3(x,y,z)
// Mêmes repères que la scène : hauteur en Y, le Y du plan devient −Z.
const etagere=v(-2.4,1.1,1.9),mannequin=v(-1,1.2,2),depart=v(10.75,1.5,-13.14),rue=v(7.8,1.5,14.36),dansLocal=v(-1.6,1.6,4)

test('Vestiaire · visible par sa porte seulement',()=>{
 assert.equal(parLaPorte(depart,etagere,.8),false)
 assert.equal(parLaPorte(depart,mannequin,.9),false)
 assert.equal(parLaPorte(v(-1.6,1.6,9),mannequin,.9),false,'derrière le conteneur')
 assert.equal(parLaPorte(v(9,1.5,6),etagere,.8),true,'en face de la porte, depuis la rue')
 assert.equal(parLaPorte(dansLocal,mannequin,.9),true)
})
test('Dehors · masqué depuis le local si la porte n’est pas dans le champ',()=>{
 assert.equal(porteEnVue(dansLocal,v(0,0,-1)),true,'face aux étagères, la porte est au bord de la vue')
 assert.equal(porteEnVue(dansLocal,v(1,0,0)),true)
 assert.equal(porteEnVue(v(-2.6,1.6,3),v(-1,0,0)),false,'dos à la porte')
 assert.equal(porteEnVue(v(-2.6,1.6,3),v(NaN,NaN,NaN)),true,'dans le doute, on affiche')
})
test('Allègement · rien ne reste caché ni changé en sortant',()=>{
 const scene=new Scene(),boite=()=>new Mesh(new BoxGeometry(1,1,1),new MeshBasicMaterial())
 scene.background=new Color(0xabdaef)
 for(const nom of['sol','Arbres','Ciel']){const m=boite();m.name=nom;scene.add(m)}
 const local=new Group(),coque=new Group(),conteneur=boite(),objet=boite();local.name='Vestiaire';conteneur.name='Conteneur'
 coque.add(conteneur);local.add(coque,objet);objet.position.copy(mannequin);scene.add(local);scene.updateMatrixWorld(true)
 ordonner(scene)
 const rang=n=>scene.getObjectByName(n).renderOrder
 assert.ok(rang('sol')<rang('Arbres')&&rang('Arbres')<rang('Ciel'))
 const jour=scene.background,leger=allege(scene)
 leger.tick(depart,v(0,0,1));assert.equal(objet.visible,false);assert.equal(conteneur.visible,true)
 leger.tick(v(-2.6,1.6,3),v(-1,0,0));assert.equal(objet.visible,true);assert.equal(scene.getObjectByName('sol').visible,false);assert.notEqual(scene.background,jour)
 leger.fin()
 assert.ok(scene.children.every(o=>o.visible));assert.equal(objet.visible,true);assert.equal(scene.background,jour)
 // En atelier, le contenu du vestiaire n'est jamais masqué.
 const atelier=allege(scene,{atelier:true});atelier.tick(depart,v(0,0,1));assert.equal(objet.visible,true);atelier.fin()
})

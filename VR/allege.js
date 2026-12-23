import {FrontSide,Box3,Color,Sphere,Vector3} from './three.js'
import {origin} from './cabine.js?v=29'

// Moins de travail pour le casque, sans rien changer à l'image :
// ce qui cache est dessiné avant ce qui est caché, les faces arrière des formes fermées sont laissées
// de côté, et le vestiaire n'est dessiné que si on peut le voir par sa porte.
const RANG=new Map([
 ...['mat','metallic','bloc','peinture','metal','bois'].map(n=>[n,-30]),...['dalle','joint','Joints des angles'].map(n=>[n,-29]),
 ...['rouge','blanche','tuiles','garnitures'].map(n=>['Voisinage '+n,-20]),['Voisinage haies-soleil',-18],['Voisinage haies-ombre',-18],['Voisinage vitres',-17],
 ...['sol','Rebord du sol','Chaussée','Accès livraisons','Empreintes','Voisinage pelouse'].map(n=>[n,-15]),
 // Le feuillage à trous ne cache rien à l'avance : il passe après tout ce qui est plein. Le ciel ferme la marche.
 ['Voisinage feuilles',-5],['Arbres',-4],['Voisinage lisière',-3],['Ciel',5]
])
// Formes fermées, contrôlées image par image. Les autres (tôles fines, vantaux, feuilles) gardent leurs deux faces.
const PLEINES=/^(metallic|joint|peinture|bois|sol|bloc|Voisinage (rouge|blanche|tuiles|vitres|haies-soleil|haies-ombre)|Accès livraisons|Chaussée)$/
export function ordonner(scene){
 for(const o of scene.children){
  if(!o.isMesh||!RANG.has(o.name))continue
  o.renderOrder=RANG.get(o.name)
  if(PLEINES.test(o.name)&&o.material.side!==FrontSide){o.material.side=FrontSide;o.material.needsUpdate=true}
 }
 scene.getObjectByName('Conteneur')?.traverse(o=>{if(o.isMesh)o.renderOrder=-28})
}

// La seule ouverture du vestiaire, du côté des x positifs.
const [ox,oy,oz]=origin,PORTE={x:ox+2.03,y0:oy-.03,y1:oy+2.13,z0:oz+1.03,z1:oz+2.27}
const dedans=e=>e.x>ox-2.1&&e.x<=PORTE.x+.05&&e.z>oz-.05&&e.z<oz+3.35
// Une boule du vestiaire, vue du dehors : la ligne de vue doit passer par la porte.
export function parLaPorte(e,c,r){
 const d=e.x-PORTE.x
 if(d<=.05)return dedans(e)
 const l=e.x-c.x
 if(l<=d)return true
 const t=d/l,m=r*t*Math.hypot(l,c.y-e.y,c.z-e.z)/l*1.1+.12
 const y=e.y+(c.y-e.y)*t,z=e.z+(c.z-e.z)*t
 return y>PORTE.y0-m&&y<PORTE.y1+m&&z>PORTE.z0-m&&z<PORTE.z1+m
}
const p=new Vector3()
// Depuis l'intérieur : la porte est-elle dans le champ de vision, avec une bonne marge ?
export function porteEnVue(e,devant){
 for(let i=0;i<=2;i++)for(let j=0;j<=2;j++){
  p.set(PORTE.x,PORTE.y0+(PORTE.y1-PORTE.y0)*i/2,PORTE.z0+(PORTE.z1-PORTE.z0)*j/2).sub(e)
  const d=p.length()
  // Écrit à l'envers exprès : dans le doute, le dehors reste affiché.
  if(d<1.2||!(p.dot(devant)<=.2*d))return true
 }
 return false
}
// atelier : le vestiaire sert de pièce de travail, son contenu bouge et doit rester affiché.
export function allege(scene,{atelier=false}={}){
 const racine=scene.getObjectByName('Vestiaire')
 const exterieur=racine?scene.children.filter(o=>o.isMesh&&(RANG.has(o.name))):[]
 const contenu=[]
 if(racine&&!atelier){
  racine.updateMatrixWorld(true)
  for(const o of racine.children){
   if(o.getObjectByName('Conteneur')||!o.visible)continue
   const boite=new Box3().setFromObject(o)
   if(boite.isEmpty()||boite.max.x>PORTE.x+.02)continue
   contenu.push({o,boule:boite.getBoundingSphere(new Sphere())})
  }
  racine.matrixWorldAutoUpdate=false
 }
 // Par les joints du plancher, on voit le sol sombre sous le conteneur, jamais le ciel.
 let dehors=true
 const jour=scene.background,ombre=new Color(0x1b1a18)
 function voir(oui){
  if(dehors===oui)return
  dehors=oui;scene.background=oui?jour:ombre
  for(const o of exterieur)o.visible=oui
 }
 return {
  tick(tete,devant){
   for(const {o,boule} of contenu)o.visible=parLaPorte(tete,boule.center,boule.radius)
   voir(!racine||!dedans(tete)||porteEnVue(tete,devant))
  },
  fin(){voir(true);for(const {o} of contenu)o.visible=true;if(racine)racine.matrixWorldAutoUpdate=true}
 }
}

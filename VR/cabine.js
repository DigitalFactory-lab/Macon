import * as T from './three.js'
import {group,bake,box,shade,plaque} from './formes.js?v=29'
import {finishRoom,soin} from './finitions.js?v=18'
import {mannequin,gear,porter} from './tenue.js?v=29'
import {soigne} from './qualite.js?v=27'
import {prets} from './modeles.js?v=29'

// Lumière et matières calculées : le vestiaire garde son ancien aspect si elles manquent.
export const rendu=Promise.all([prets,soigne&&import('./local.js?v=29').then(m=>m.pret).catch(e=>console.warn('Vestiaire sans rendu soigné',e))])

export const origin=[-1.60,-.045,1.55]
export const departure=[origin[0],-4.04,origin[1],origin[0],-1.7]
export const dummyX=.61
const steel=0x536874,deep=0x293f4c,trim=0x829298,wall=0xd5d9d4,wood=0xb98251,
      edge=0xb1bfc0,blue=0x30546c,white=0xf5f2e7
export function cabin(scene,ground){
 const root=group(scene,...origin),metal=group(root)
 root.name='Vestiaire'
 const panels=[]
 function part(color,...p){
  const floor=color===0x808689||color===0x858b8e
  panels.push(color===wood?1:floor?2:color===backboard?3:0)
  box(metal,color,...p)
 }
 const backboard=0x354e5c
 const bounds=[]
 function block(x,z,w,d){
  bounds.push([origin[0]+x-w/2,origin[2]+z-d/2,origin[0]+x+w/2,origin[2]+z+d/2])
 }
 part(steel,0,-.045,1.65,4.14,.087,3.32)
 for(let i=0;i<16;i++)part(i%3===0?0x808689:0x858b8e,0,-.007,.102+i*.206,4.1,.014,.204)
 for(const z of [.02,3.28]){
  block(0,z,4.12,.08)
  part(wall,0,1.29,z,4.09,2.58,.075)
  const s=z<1?-1:1
  for(let i=0;i<32;i++){
   part(blue,-1.99+i*.128,1.3,z+s*.068,.135,2.56,.055)
   part(0x456880,-1.99+i*.128,1.3,z+s*.105,.056,2.56,.027)
  }
  for(let i=0;i<10;i++)part(edge,-1.9+i*.42,1.29,z-s*.04,.009,2.52,.008)
  for(const y of [.041,2.52])part(deep,0,y,z,4.16,.114,.24)
 }
 for(const x of [-2.025,2.025]){
  for(const z of [.02,3.28])part(deep,x,1.27,z,.16,2.6,.24)
  part(deep,x,.046,1.65,.17,.1,3.31)
  part(steel,x,2.52,1.65,.16,.13,3.32)
 }
 part(wall,-2.015,1.26,1.65,.09,2.52,3.26);block(-2.015,1.65,.09,3.26)
 for(const z of [.53,2.77]){
  part(wall,2.014,1.27,z,.086,2.54,1.04)
  block(2.014,z,.09,1.04)
  for(let i=0;i<8;i++){
   part(blue,2.088,1.26,z-.44+i*.125,.079,2.55,.13)
   part(0x456880,2.133,1.26,z-.44+i*.125,.028,2.55,.052)
  }
 }
 part(blue,2.03,2.32,1.65,.14,.4,1.23)
 for(const z of [1.046,2.254])part(deep,2.025,1.09,z,.2,2.18,.059)
 part(deep,2.02,2.109,1.65,.21,.068,1.22)
 part(trim,2.115,.004,1.65,.37,.025,1.18)
 for(let j=0;j<7;j++)part(deep,1.97+j*.047,.019,1.65,.013,.004,1.16)
 part(0xdcded7,0,2.61,1.65,4.18,.13,3.4)
 for(let i=0;i<14;i++)part(edge,-1.96+i*.304,2.537,1.65,.015,.013,3.22)
 for(const x of [-1.17,.97]){
  part(steel,x,2.49,1.65,.27,.078,1.44)
  part(white,x,2.445,1.65,.22,.025,1.4)
 }
 for(let i=0;i<3;i++){
  const z=1.07+i*.423
  part(deep,-1.779,1.019,z,.384,1.93,.418)
  part(i===1?0x607a87:0x73909b,-1.573,1.024,z,.03,1.87,.393)
  for(const y of [.22,1.78])for(let n=0;n<5;n++)part(deep,-1.551,y+.023*n,z,.019,.012,.203)
  part(edge,-1.55,1.633,z,.024,.094,.145)
  part(white,-1.534,1.633,z,.01,.065,.114)
  part(deep,-1.546,1.09,z-.113,.048,.161,.048)
  part(edge,-1.505,1.09,z-.113,.03,.127,.039)
 }
 block(-1.77,1.5,.46,1.29)
 // Banc : quatre lattes égales, vissées sur deux traverses d'acier.
 for(const x of [-.65,.55]){
  part(deep,x,.424,2.96,.04,.04,.36)
  for(const z of [2.8,3.12]){part(deep,x,.21,z,.04,.388,.04);part(0x1d2830,x,.008,z,.048,.016,.048)}
 }
 part(deep,-.05,.13,3.12,1.16,.03,.03)
 for(let i=0;i<4;i++)part(wood,-.05,.458,2.81+i*.1,1.45,.028,.088)
 block(-.05,2.96,1.45,.39)
 const sign=plaque(root,'VESTIAIRE    /    01',1.33,.242,2.14,2.327,1.66)
 sign.rotation.y=Math.PI/2
 const exit=plaque(root,'SORTIE',.56,.165,1.932,2.314,1.65,'#ffffff','#19735d')
 exit.rotation.y=-Math.PI/2
 for(const x of [-1.78,.18])for(const z of [.12,.604]){
  part(deep,x,1.055,z,.055,2.11,.05)
  for(let j=0;j<29;j++)part(trim,x,.16+j*.067,z+.026,.011,.021,.005)
 }
 for(const y of [.17,.527,1.189,1.854]){
  part(steel,-.8,y,.367,1.981,.087,.555)
  part(trim,-.8,y+.037,.356,1.934,.012,.54)
 }
 for(const y of [.859,1.522])part(steel,-.8,y,.098,1.93,.665,.049)
 for(const x of [-1.449,-.8,-.151]){
  part(deep,x,.349,.42,.618,.244,.391)
  part(trim,x,.392,.623,.18,.032,.029)
 }
 block(-.8,.37,2,.61)
 part(backboard,1.47,1.58,.17,.973,1.288,.199)
 for(const x of [1.01,1.93])part(trim,x,1.58,.273,.018,1.288,.013)
 for(const y of [.951,2.211])part(trim,1.47,y,.273,.92,.015,.013)
 part(wood,1.46,.858,.427,1.015,.082,.574)
 for(const x of [1.035,1.885])for(const z of [.21,.644])part(steel,x,.408,z,.05,.817,.05)
 block(1.46,.427,1.015,.574)
 part(deep,.61,.038,.431,.702,.077,.651)
 part(trim,.61,.081,.431,.692,.017,.644)
 block(.61,.43,.715,.666)
 plaque(root,'ÉQUIPEMENTS   /   CONTRÔLE AVANT USAGE',1.962,.174,-.8,2.007,.65)
 plaque(root,'POSTE  01',.543,.121,.61,2.08,.111,'#293d4d','#f7b632')
 plaque(root,'EXAMEN',.276,.056,1.46,.858,.719,'#1d3342','#efc367',260)
 bake(metal).name='Conteneur'
 finishRoom(metal.children[0],panels)
 const fausses=group(root);fausses.name='Ombres simulées'
 shade(fausses,.61,.092,.441,.78,.62,.75)
 shade(fausses,-.72,.004,.444,3.22,1.59,.66)
 shade(fausses,1.355,.004,.45,1.8,1.3,.52)
 shade(fausses,-1.702,.005,1.519,1.5,2.59,.55)
 shade(fausses,-.02,.005,2.961,2.32,1,.65)
 // Avec le réglage soigné, la vraie ombre du conteneur est dans la carte de lumière.
 if(!soigne)shade(root,.14,-.053,1.9,6.6,4.8,.4)
 const dummy=mannequin()
 dummy.name='Mannequin'
 soin.corps?.(dummy)
 root.add(dummy);dummy.position.set(dummyX,.092,.443)
 const display=group(root),worn=new Map(),items=[]
 display.name='Étagère'
 let lastStock
 function empty(){
  while(items.length){
   const o=items.pop()
   o.label.material.map.dispose();o.label.material.dispose();o.label.geometry.dispose()
   o.shadow.material.dispose();o.shadow.geometry.dispose()
  }
  display.clear()
 }
 function update(state){
  if(lastStock!==state.stock){
   empty();lastStock=state.stock
   const cols=Math.ceil(state.stock.length/2)
   state.stock.forEach((item,i)=>{
    const high=i<cols,n=high?cols:state.stock.length-cols
    const x=-.80+((i%cols+.5)/n-.5)*1.90,y=high?1.233:.571
    const slot=group(display,x,y+(soigne?.0035:.012),.342),model=gear(item)
    slot.add(model)
    const b=model.children[0].geometry.boundingBox
    const scale=Math.min(1.36,Math.min(.4,1.78/n)/(b.max.x-b.min.x),.515/(b.max.y-b.min.y))
    model.scale.setScalar(scale)
    model.position.y=-b.min.y*scale
    if(['masque','lunettes'].includes(item.kind)){model.rotation.x=-.14;model.position.y+=.018}
    const label=plaque(display,item.ref,.157,.068,x,y-.042,.65,'#262d36','#ffe3a2',180)
    const shadow=shade(slot,0,soigne?-.0022:-.005,0,.49,.43,.8)
    soin.contact?.(shadow,item,scale)
    items.push({slot,item,label,model,shadow,center:new T.Vector3(x,y+.22,.36)})
   })
  }
  // Remplacer les mains, chaussures et poches masquées pour éviter
  // que des doigts ou des détails de veste traversent la tenue.
  for(const part of dummy.children)if(part.name)part.visible=part.name==='sous-gilet'?!!state.fitted.gilet:!state.fitted[part.name]
  for(const [key,model] of worn){
   if(state.fitted[key]!==model.userData.item){dummy.remove(model);worn.delete(key)}
  }
  for(const [key,item] of Object.entries(state.fitted)){
   if(worn.has(key))continue
   const m=gear(item,true)
   dummy.add(m)
   porter(m,item);m.userData.item=item
   worn.set(key,m)
  }
  for(const o of items){
   o.slot.visible=state.selected!==o.item&&state.fitted[o.item.kind]!==o.item
   o.label.material.color.setHex(o.slot.visible?0xffffff:0x778389)
  }
  root.updateMatrixWorld(true)
 }
 if(ground)ground.enclosure(bounds,[origin[0]-2.03,origin[2],origin[0]+2.16,origin[2]+3.3,origin[1]])
 return {root,items,worn,dummy,update,empty,bounds}
}

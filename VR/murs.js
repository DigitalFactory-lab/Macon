// Les murs de la mission « Combien de blocs ? ». Tout est en mètres, joints compris.
// u part de l'extrémité gauche de la partie à monter, vue du jardin.
export const BLOC={long:.4,haut:.2,epais:.19}
// Exemple donné sur la tablette, le même que sur la page « La règle de trois sur chantier ».
export const EXEMPLE={surface:4,blocs:50}
export const MAXIMUM=200
// amorce : bout de mur déjà monté à gauche. La place entre les deux murs de la maison fait 4 m.
export const murs=[
 {nom:'Mur 1',amorce:0,long:4,haut:2,baie:{genre:'porte',u:.4,large:.8,bas:0,haut:2}},
 {nom:'Mur 2',amorce:.4,long:3.6,haut:2,baie:{genre:'porte',u:0,large:1,bas:0,haut:2}},
 {nom:'Mur 3',amorce:0,long:4,haut:2,baie:{genre:'fenêtre',u:1.4,large:1.2,bas:1,haut:2}}
]
const net=x=>Math.round(x*1000)/1000
export const metres=v=>v.toFixed(2).replace('.',',')+' m'
export const surface=m=>net(m.long*m.haut-m.baie.large*(m.baie.haut-m.baie.bas))
export const rangs=m=>Math.round(m.haut/BLOC.haut)
// Parties pleines d'un rang : de part et d'autre de la baie, ou d'un bout à l'autre.
export function pleins(m,rang){
 const y=(rang+.5)*BLOC.haut,b=m.baie
 if(y<b.bas||y>b.haut)return [[0,m.long]]
 return [[0,b.u],[b.u+b.large,m.long]].filter(([a,c])=>c-a>.01).map(([a,c])=>[net(a),net(c)])
}
// Pose à joints croisés : un rang sur deux démarre par un demi-bloc. Dans l'ordre du maçon, rang par rang, de gauche à droite.
export function pieces(m){
 const l=[]
 for(let r=0;r<rangs(m);r++)for(const [a,b] of pleins(m,r)){
  let u=a
  while(u<b-.01){
   const k=Math.floor((u+m.amorce+(r%2?.2:0))/.4+1e-6)+1,fin=Math.min(b,net(k*.4-m.amorce-(r%2?.2:0)))
   l.push({u,l:net(fin-u),r});u=fin
  }
 }
 return l
}
const cout=p=>p.l>.3?1:.5
export const nombre=m=>pieces(m).reduce((s,p)=>s+cout(p),0)
// Avec n blocs : combien de pièces sont posées, et combien de blocs restent sur la palette.
export function poser(m,n){
 const l=pieces(m);let k=0,reste=n
 while(k<l.length&&reste>=cout(l[k]))reste-=cout(l[k++])
 const complet=k===l.length
 return {pieces:k,complet,reste:complet?Math.round(reste):0,poses:complet?nombre(m):n}
}
// Blocs entamés après chaque pièce, pour le compteur.
export function compte(m){let s=0;return pieces(m).map(p=>Math.ceil(s+=cout(p)))}
// Les quatre mesures à prendre : deux repères chacune, dans le plan du mur.
export function mesures(m){
 const b=m.baie,nom=b.genre==='porte'?'de la porte':'de la fenêtre',y=b.bas+(b.haut-b.bas)*.55,u=net(b.u+b.large*.5)
 return [
  {cle:'long',nom:'Longueur du mur',valeur:m.long,a:{x:0,y:.3},b:{x:m.long,y:.3}},
  {cle:'haut',nom:'Hauteur du mur',valeur:m.haut,a:{x:net(m.long-.3),y:0},b:{x:net(m.long-.3),y:m.haut}},
  {cle:'large',nom:'Largeur '+nom,valeur:b.large,a:{x:b.u,y},b:{x:net(b.u+b.large),y}},
  {cle:'baie',nom:'Hauteur '+nom,valeur:net(b.haut-b.bas),a:{x:u,y:b.bas},b:{x:u,y:b.haut}}
 ]
}

// Les murs de la mission « Combien de blocs ? ». Tout est en mètres, joints compris.
// u part de l'extrémité gauche de la partie à monter, vue de la personne qui mesure.
export const BLOC={long:.4,haut:.2,epais:.19}
// Exemple donné sur la tablette pour le premier mur, le même que sur la page « La règle de trois sur chantier ».
export const EXEMPLE={surface:4,blocs:50}
export const MAXIMUM=200
// Au troisième mur, les blocs se commandent par palettes entières.
export const PALETTE=60,PALETTES=3
// Aux deux premiers murs, les blocs en trop retournent sur une palette déjà entamée. Il en revient toujours autant,
// pour un bloc de trop comme pour cent : les compter ne donne pas la réponse.
export const RETOUR={avant:18,blocs:18}
// lieu : où le mur se monte. amorce : bout de mur déjà monté à droite, qui sert à compter les blocs.
// guide : les mesures à prendre sont indiquées. commande : on commande des palettes et on prévoit le reste.
export const murs=[
 {nom:'Mur 1',lieu:'sejour',guide:true,amorce:0,long:4,haut:2,baies:[{genre:'porte',u:.4,large:.8,bas:0,haut:2}]},
 {nom:'Mur 2',lieu:'sejour',amorce:.8,long:3.2,haut:2,baies:[{genre:'porte',u:.8,large:1,bas:0,haut:2}]},
 {nom:'Mur 3',lieu:'jardin',commande:true,amorce:0,long:3.6,haut:2,baies:[{genre:'porte',u:.4,large:.8,bas:0,haut:2},{genre:'fenêtre',u:1.8,large:1.2,bas:1.2,haut:2}]}
]
const net=x=>Math.round(x*1000)/1000
export const metres=v=>v.toFixed(2).replace('.',',')+' m'
export const surface=m=>net(m.long*m.haut-m.baies.reduce((s,b)=>s+b.large*(b.haut-b.bas),0))
export const rangs=m=>Math.round(m.haut/BLOC.haut)
// Parties pleines d'un rang : entre les ouvertures, ou d'un bout à l'autre.
export function pleins(m,rang){
 const y=(rang+.5)*BLOC.haut
 let l=[[0,m.long]]
 for(const b of m.baies)if(y>b.bas&&y<b.haut)l=l.flatMap(([a,c])=>[[a,Math.min(c,b.u)],[Math.max(a,b.u+b.large),c]])
 return l.filter(([a,c])=>c-a>.01).map(([a,c])=>[net(a),net(c)])
}
// Pose à joints croisés : un rang sur deux démarre par un demi-bloc. Dans l'ordre du maçon, rang par rang, de gauche à droite.
export function pieces(m){
 const l=[]
 for(let r=0;r<rangs(m);r++)for(const [a,b] of pleins(m,r)){
  let u=a
  while(u<b-.01){
   const k=Math.floor((u+(r%2?.2:0))/.4+1e-6)+1,fin=Math.min(b,net(k*.4-(r%2?.2:0)))
   l.push({u,l:net(fin-u),r});u=fin
  }
 }
 return l
}
const cout=p=>p.l>.3?1:.5
export const nombre=m=>pieces(m).reduce((s,p)=>s+cout(p),0)
// Le bout de mur déjà monté : sa surface et ses blocs, à découvrir sur place.
export const temoin=m=>m.amorce?{surface:net(m.amorce*m.haut),blocs:Math.round(m.amorce/BLOC.long*rangs(m))}:null
// Avec n blocs : combien de pièces sont posées, et combien de blocs restent sur la palette.
export function poser(m,n){
 const l=pieces(m);let k=0,reste=n
 while(k<l.length&&reste>=cout(l[k]))reste-=cout(l[k++])
 const complet=k===l.length
 return {pieces:k,complet,reste:complet?Math.round(reste):0,poses:complet?nombre(m):n}
}
// Blocs qu'on voit retourner sur la palette.
export const retour=(m,n)=>!m.commande&&poser(m,n).reste?RETOUR.blocs:0
// Blocs entamés après chaque pièce : ce qui a quitté la palette.
export function compte(m){let s=0;return pieces(m).map(p=>Math.ceil(s+=cout(p)))}
// Premier mur : les quatre mesures à prendre, deux repères chacune, dans le plan du mur.
export function mesures(m){
 const b=m.baies[0],nom=b.genre==='porte'?'de la porte':'de la fenêtre',y=b.bas+(b.haut-b.bas)*.55,u=net(b.u+b.large*.5)
 return [
  {cle:'long',nom:'Longueur du mur',valeur:m.long,a:{x:0,y:.3},b:{x:m.long,y:.3}},
  {cle:'haut',nom:'Hauteur du mur',valeur:m.haut,a:{x:net(m.long-.3),y:0},b:{x:net(m.long-.3),y:m.haut}},
  {cle:'large',nom:'Largeur '+nom,valeur:b.large,a:{x:b.u,y},b:{x:net(b.u+b.large),y}},
  {cle:'baie',nom:'Hauteur '+nom,valeur:net(b.haut-b.bas),a:{x:u,y:b.bas},b:{x:u,y:b.haut}}
 ]
}
// Murs suivants : tous les coins, sans dire lesquels vont ensemble. Le mètre s'accroche d'un coin à l'autre.
export function coins(m){
 const l=[],met=(x,y)=>{x=net(x);if(!l.some(p=>p.x===x&&p.y===y))l.push({x,y})}
 for(const x of m.amorce?[0,m.long,m.long+m.amorce]:[0,m.long])for(const y of [0,m.haut])met(x,y)
 for(const b of m.baies)for(const x of [b.u,b.u+b.large])for(const y of [b.bas,b.haut])met(x,y)
 return l
}
// Contour des parties à monter : segments horizontaux et verticaux [x1,y1,x2,y2], sans doublon.
export function contour(m){
 const X=[...new Set([0,m.long,...m.baies.flatMap(b=>[b.u,net(b.u+b.large)])])].sort((a,b)=>a-b)
 const Y=[...new Set([0,m.haut,...m.baies.flatMap(b=>[b.bas,b.haut])])].sort((a,b)=>a-b),l=[]
 const plein=(i,j)=>{
  if(i<0||j<0||i>=X.length-1||j>=Y.length-1)return false
  const x=(X[i]+X[i+1])/2,y=(Y[j]+Y[j+1])/2;return !m.baies.some(b=>x>b.u&&x<b.u+b.large&&y>b.bas&&y<b.haut)
 }
 const suite=(n,bord,ecrire)=>{for(let i=0;i<n;i++)if(bord(i)){let j=i;while(j+1<n&&bord(j+1))j++;ecrire(i,j+1);i=j}}
 Y.forEach((y,j)=>suite(X.length-1,i=>plein(i,j-1)!==plein(i,j),(i,k)=>l.push([X[i],y,X[k],y])))
 X.forEach((x,i)=>suite(Y.length-1,j=>plein(i-1,j)!==plein(i,j),(j,k)=>l.push([x,Y[j],x,Y[k]])))
 return l
}

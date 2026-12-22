// Garde la dernière étape atteinte en VR. Si le casque oblige à fermer le navigateur,
// la page peut dire, à la visite suivante, où cela s'est arrêté.
const cle='declic-vr'
export function noter(etape){
 try{
  if(etape)localStorage.setItem(cle,JSON.stringify({etape,quand:Date.now()}))
  else localStorage.removeItem(cle)
 }catch(e){}
}
const lue=(()=>{try{return JSON.parse(localStorage.getItem(cle))}catch(e){return null}})()
noter('')
export const interruption=lue&&Date.now()-lue.quand<36e5?'La dernière fois, la VR s’est arrêtée sans prévenir. Étape atteinte : '+lue.etape+'.':''

import test from 'node:test'
import assert from 'node:assert/strict'

let n=0
async function reglage(gecko,garde){
 const pose=(k,v)=>Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true})
 pose('location',{search:''})
 pose('document',{documentElement:{style:gecko?{MozAppearance:''}:{}}})
 pose('navigator',{userAgent:gecko?'Mozilla/5.0 (Android 10; Mobile VR; rv:128.0) Gecko/128.0 Firefox/128.0':'Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/36.0 Chrome/132.0 VR Safari/537.36'})
 pose('localStorage',{getItem:k=>k==='declic-casque'&&garde?JSON.stringify(garde):null,setItem(){},removeItem(){}})
 try{const m=await import('../qualite.js?essai='+n++);return [+m.echelle(.68).toFixed(3),m.points,m.pique,m.finesse]}
 finally{for(const k of ['location','document','navigator','localStorage'])delete globalThis[k]}
}
test('taille de l’image, lissage et netteté selon le casque',async()=>{
 assert.deepEqual((await reglage(false)).filter((_,i)=>i!==2),[.68,4,0],'Quest : taille et textures d’origine')
 assert.deepEqual(await reglage(true),[.578,4,.4,-.5],'HTC sans réglage retenu')
 assert.deepEqual(await reglage(true,{taille:1,points:2}),[.578,4,.4,-.5],'un lissage à deux échantillons est oublié')
 assert.deepEqual(await reglage(true,{taille:.63/.68,points:4}),[.578,4,.4,-.5],'un réglage gardé avant la netteté aussi')
 assert.deepEqual(await reglage(true,{taille:.63/.68,points:4,pique:.35}),[.63,4,.35,-.5],'réglage retenu par l’essai 3')
})

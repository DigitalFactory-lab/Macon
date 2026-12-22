// Fond sonore du chantier : la campagne, des oiseaux dans les arbres et les
// haies, et de temps en temps un outil au loin. Aucun bruit de route.
// Enregistrements réels et libres de droits, détaillés dans sons/SOURCES.md.
const dossier=new URL('./sons/',import.meta.url),version='?v=1'
const clamp=x=>Math.min(1,Math.max(0,x))

// Début et durée de chaque son dans son fichier, en secondes.
const boucle=[0.4,37.4]
const chants={
 merle:[[0.3,4.867],[5.467,2.755],[8.523,3.054],[11.877,3.161]],
 grive:[[15.337,4.08],[19.717,3.33],[23.347,3.35],[26.997,4.93],[32.227,3.5]],
 troglodyte:[[36.027,7.65],[43.977,9.2]],
 mesange:[[53.477,3.267],[57.045,3.95],[61.295,3.865]],
 moineau:[[65.459,5.763]],
 tourterelle:[[71.523,4.355],[76.178,3.353]],
 coucou:[[79.831,3.95]]
}
const gestes={
 marteau:[[0.3,7.72],[8.32,9.56],[18.18,4.1]],
 scie:[[22.58,5.37],[28.25,4.401]]
}

// Perchoirs dans le repère Three.js : arbres, haies et toits de la maquette.
const perchoirs=[
 ['merle',12.3,6.5,-19.3],['merle',-16,8.6,0],
 ['grive',21.1,8,-.2],['grive',-19.8,10,-12.9],
 ['troglodyte',4,1,-14.6],['troglodyte',16,1,-6.5],
 ['mesange',9.7,5,-18.8],['mesange',-9,5,-6],['mesange',-1.3,3.5,20.3],
 ['moineau',8,6.5,22],['moineau',21,6.5,-10],
 ['tourterelle',24,9,-14],['tourterelle',-8,9,24]
]
// [niveau, phrases à la suite, silence entre deux phrases]
const habitudes={
 merle:[.38,[2,3],[4,8]],grive:[.33,[1,3],[3,6]],troglodyte:[.24,[1,1],[6,10]],
 mesange:[.31,[1,3],[3,6]],moineau:[.23,[1,1],[1,2]],tourterelle:[.26,[1,2],[1,3]]
}
const bois=[-45,6,-62],atelier=[-38,3,-30]

// Qui se fait entendre, quand et d'où. Un oiseau garde son perchoir pour
// quelques phrases : on peut tourner la tête et le trouver. L'outil revient
// toutes les 35 à 70 secondes et ne répète pas deux fois le même geste.
export function partition(hasard=Math.random){
 const entre=(a,b)=>a+(b-a)*hasard(),un=liste=>liste[Math.floor(hasard()*liste.length)]
 const voix=[{quand:1},{quand:8}].map(v=>({...v,reste:0,lieu:null,dernier:-1}))
 const travaux=Object.values(gestes).flat()
 let coucou=entre(35,70),outil=entre(11,16),geste=-1
 function phrase(v){
  if(!v.reste){
   const pris=voix.map(o=>o.lieu)
   v.lieu=un(perchoirs.filter(p=>!pris.some(q=>q&&(q===p||q!==v.lieu&&q[0]===p[0]))))
   v.reste=Math.round(entre(...habitudes[v.lieu[0]][1]));v.dernier=-1
  }
  const [nom,...lieu]=v.lieu,liste=chants[nom],[niveau,,silence]=habitudes[nom]
  let i=Math.floor(hasard()*liste.length)
  if(i===v.dernier)i=(i+1)%liste.length
  v.dernier=i;v.reste--
  const [debut,duree]=liste[i],note={fichier:'oiseaux',nom,quand:v.quand,debut,duree,lieu,niveau:niveau*entre(.8,1.1)}
  v.quand+=duree+entre(...silence)+(v.reste?0:entre(8,20))
  return note
 }
 return fin=>{
  const notes=[]
  for(;;){
   const v=voix[0].quand<=voix[1].quand?voix[0]:voix[1]
   if(v.quand>=fin)break
   notes.push(phrase(v))
  }
  while(coucou<fin){
   const [debut,duree]=chants.coucou[0]
   notes.push({fichier:'oiseaux',nom:'coucou',quand:coucou,debut,duree,lieu:bois,niveau:.6})
   coucou+=entre(70,150)
  }
  while(outil<fin){
   geste=(geste+1+Math.floor(hasard()*(travaux.length-1)))%travaux.length
   const [debut,duree]=travaux[geste]
   notes.push({fichier:'outils',nom:'outil',quand:outil,debut,duree,lieu:atelier,niveau:entre(.58,.74)})
   outil+=duree+entre(35,70)
  }
  return notes.sort((a,b)=>a.quand-b.quand)
 }
}

// 1 au fond du vestiaire, 0 dehors.
export const abri=(x,z)=>clamp(Math.min(x+3.68,.46-x,z-1.54,4.84-z)*3)
export const eloignement=d=>1/(1+d/14)

export function campagne(ctx,sortie,{hasard=Math.random}={}){
 const dehors=ctx.createGain(),porte=ctx.createBiquadFilter?.(),banque={}
 const suite=partition(hasard)
 let origine=0,charge=null,minuterie=null,ici=[0,0]
 if(porte){porte.type='lowpass';porte.frequency.value=16000;porte.Q.value=-3;dehors.connect(porte).connect(sortie)}
 else dehors.connect(sortie)
 async function lire(nom){
  const reponse=await fetch(new URL(nom+'.mp3'+version,dossier))
  if(!reponse.ok)throw Error(nom+' '+reponse.status)
  banque[nom]=await ctx.decodeAudioData(await reponse.arrayBuffer())
 }
 function fond(){
  const source=ctx.createBufferSource(),gain=ctx.createGain(),t=ctx.currentTime
  source.buffer=banque.fond;source.loop=true;[source.loopStart,source.loopEnd]=boucle
  gain.gain.setValueAtTime?.(0,t);gain.gain.linearRampToValueAtTime?.(.095,t+2.5)
  source.connect(gain).connect(dehors)
  source.start(t,boucle[0])
 }
 function jouer(note){
  if(!banque[note.fichier])return
  const source=ctx.createBufferSource(),gain=ctx.createGain(),place=ctx.createPanner?.()
  const [x,y,z]=note.lieu
  source.buffer=banque[note.fichier]
  gain.gain.value=note.niveau*eloignement(Math.hypot(x-ici[0],z-ici[1]))
  source.connect(gain)
  if(place){
   place.panningModel='HRTF';place.rolloffFactor=0
   if(place.positionX){place.positionX.value=x;place.positionY.value=y;place.positionZ.value=z}
   else place.setPosition(x,y,z)
   gain.connect(place).connect(dehors)
  }else gain.connect(dehors)
  source.onended=()=>{source.disconnect();gain.disconnect();place?.disconnect()}
  source.start(Math.max(ctx.currentTime,origine+note.quand),Math.max(0,note.debut-.04),note.duree+.12)
 }
 // L'horloge est celle du son : en pause, rien ne s'accumule.
 const avancer=(marge=1.5)=>{for(const note of suite(ctx.currentTime-origine+marge))jouer(note)}
 return {
  // Chargé seulement quand le son est activé. Sans réseau, le chantier reste
  // silencieux et les bruits des gestes continuent de fonctionner.
  charger(){
   return charge??=(async()=>{
    await lire('fond');fond()
    await Promise.all([lire('oiseaux'),lire('outils')])
    origine=ctx.currentTime;avancer()
    minuterie=setInterval(()=>{if(ctx.state==='running')avancer()},500)
   })().catch(e=>console.warn('Fond sonore indisponible',e.message))
  },
  avancer,
  ecouter(x,z,dx,dz){
   ici=[x,z]
   const o=ctx.listener,t=ctx.currentTime,dedans=abri(x,z),n=Math.hypot(dx,dz)||1
   if(o?.positionX){
    o.positionX.value=x;o.positionY.value=1.6;o.positionZ.value=z
    o.forwardX.value=dx/n;o.forwardY.value=0;o.forwardZ.value=dz/n
   }else if(o?.setPosition){o.setPosition(x,1.6,z);o.setOrientation(dx/n,0,dz/n,0,1,0)}
   // Dans le vestiaire, la campagne reste dehors, derrière la porte ouverte.
   dehors.gain.setTargetAtTime(1-.55*dedans,t,.25)
   porte?.frequency.setTargetAtTime(16000-14200*dedans,t,.25)
  },
  fermer(){clearInterval(minuterie)}
 }
}

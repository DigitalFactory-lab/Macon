// Page de calcul de la mission « Combien de blocs ? », sur la tablette.
// Elle note et prépare le calcul, mais ne dit jamais s'il est juste : c'est le mur, dans le casque, qui répond.
import {murs,mesures,pleins,BLOC,EXEMPLE} from './murs.js?v=27'

const cle='df.declic.blocs'
let carnet={}
try{carnet=JSON.parse(sessionStorage.getItem(cle))||{}}catch{}
const lire=v=>{const t=String(v??'').trim().replace(/\s*m(²|2)?$/i,'').replace(',','.');return /^\d+(\.\d{1,3})?$/.test(t)?Number(t):NaN}
const ecrit=n=>Number.isFinite(n)?String(Math.round(n*1000)/1000).replace('.',','):'…'
const majuscule=t=>t[0].toUpperCase()+t.slice(1)
// L'aide diminue d'un mur à l'autre : au premier, les étapes sont posées. Ensuite, le binôme les retrouve.
const AIDE=[{etapes:true,unite:true},{etapes:false,unite:true},{etapes:false,unite:false}]
const ROLES=[
 'Ton collègue mesure le mur dans le casque et t’annonce les mesures. Toi, tu calcules le nombre de blocs. Il montera le mur avec ton nombre.',
 'Échangez les rôles : celui qui mesurait calcule. Cette fois, trouve toi-même la surface à monter.',
 'Échangez encore les rôles. Regarde bien le dessin avant de calculer : l’ouverture a changé.'
]

// ---------- Croquis à l'échelle, avec un champ sur chaque trait de cote ----------
const E=100,X=16,Y=52,HAUT=2*E,LARGE=4*E,VB=[0,0,508,306]
function croquis(m){
 const x=u=>X+(m.amorce+u)*E,y=h=>Y+HAUT-h*E,b=m.baie,g=x(b.u),d=x(b.u+b.large),fin=x(m.long)
 // Contour des parties à monter, d'après les rangs du vrai mur.
 const bas=pleins(m,0),creux=b.bas>0?`M${x(0)} ${y(0)}H${fin}V${y(m.haut)}H${d}V${y(b.bas)}H${g}V${y(m.haut)}H${x(0)}Z`:bas.map(([a,c])=>`M${x(a)} ${y(0)}H${x(c)}V${y(m.haut)}H${x(a)}Z`).join('')
 const l=BLOC.long*E,h=BLOC.haut*E,mx=(g+d)/2
 const trait=(a,c,e,f)=>a===e?`M${a} ${c}V${f}M${a-6} ${c}h12M${a-6} ${f}h12`:`M${a} ${c}H${e}M${a} ${c-6}v12M${e} ${c-6}v12`
 const vide=b.bas>0?`M${g} ${y(m.haut)}H${d}`:`M${g} ${y(m.haut)}H${d}M${g} ${y(0)}H${d}`
 const places={long:[(x(0)+fin)/2,y(0)+30],haut:[fin+48,y(m.haut/2)],large:[mx,Y-26],baie:[mx,y((b.bas+b.haut)/2)]}
 const mots={long:'longueur',haut:'hauteur',large:'largeur',baie:'hauteur'}
 const champs=mesures(m).map(({cle,nom})=>{const [a,c]=places[cle];return `<label class="cote" style="left:${(a/VB[2]*100).toFixed(2)}%;top:${(c/VB[3]*100).toFixed(2)}%"><input name="${cle}" inputmode="decimal" maxlength="6" autocomplete="off" placeholder="${mots[cle]}" aria-label="${nom} en mètres"><span aria-hidden="true">m</span></label>`}).join('')
 return `<div class="croquis"><svg viewBox="${VB.join(' ')}" role="img" aria-label="Croquis du mur à monter, avec une ${b.genre}.${m.amorce?' Un bout de mur est déjà monté à gauche.':''}">
 <defs><pattern id="appareil" width="${l}" height="${h*2}" patternUnits="userSpaceOnUse" x="${X}" y="${Y}"><path d="M0 0H${l}M0 ${h}H${l}M${l/2} 0V${h}M0 ${h}V${h*2}" stroke="#b9acd2" stroke-width="1.1" fill="none"/></pattern>
 <pattern id="deja" width="${l}" height="${h*2}" patternUnits="userSpaceOnUse" x="${X}" y="${Y}"><path d="M0 0H${l}M0 ${h}H${l}M${l/2} 0V${h}M0 ${h}V${h*2}" stroke="#8d93a1" stroke-width="1.1" fill="none"/></pattern></defs>
 ${m.amorce?`<path d="M${X} ${y(0)}H${x(0)}V${y(m.haut)}H${X}Z" fill="#c9ccd4" stroke="none"/><path d="M${X} ${y(0)}H${x(0)}V${y(m.haut)}H${X}Z" fill="url(#deja)" stroke="#626877" stroke-width="1.6"/>`:''}
 <path d="${creux}" fill="#dcd3ee" stroke="none"/><path d="${creux}" fill="url(#appareil)" stroke="#2f3a48" stroke-width="2"/>
 <path d="${vide}" stroke="#2f3a48" stroke-width="1.4" stroke-dasharray="5 5"/>
 <path stroke="#8c4292" stroke-width="1.6" d="${trait(x(0),y(0)+30,fin,0)}${trait(fin+48,y(m.haut),fin+48,y(0))}${trait(g,Y-26,d,0)}${trait(mx,y(b.haut)+9,mx,y(b.bas)-9)}"/>
 <text x="${mx}" y="${b.bas?y(b.bas)+21:y(0)-30}"${b.bas?' class="plein"':''}>${majuscule(b.genre)}</text>
 ${m.amorce?`<text class="petit" x="${X}" y="${y(0)+20}">déjà monté</text>`:''}
 </svg>${champs}</div>`
}
const champ=(nom,aide,classe='')=>`<input class="v ${classe}" name="${nom}" inputmode="decimal" maxlength="7" autocomplete="off" aria-label="${aide}">`

// ---------- Indices et questions de fin, sans réponse toute faite ----------
function indiceSurface(m,etapes){
 const de=m.baie.genre==='porte'?'la porte':'la fenêtre'
 return `<details class="clue"><summary>Un indice pour la surface</summary><p>${etapes?'La surface se trouve en multipliant deux mesures. Lesquelles pour le mur entier ? Et pour '+de+' ?':'Est-ce qu’on pose des blocs partout sur le dessin ? Regarde ce qui reste vide.'}</p>
 <details><summary>Décomposer le calcul</summary><p>Surface du mur = longueur × hauteur.<br>Surface de ${de} = largeur × hauteur.<br>Surface à monter = surface du mur − surface de ${de}.</p></details></details>`
}
const indiceBlocs=`<details class="clue"><summary>Un indice pour les blocs</summary><p>Ton mur est-il plus grand ou plus petit que ${EXEMPLE.surface} m² ? Ton nombre sera-t-il plus grand ou plus petit que ${EXEMPLE.blocs} ?</p>
 <details><summary>Décomposer le calcul</summary><p>Cherche d’abord pour 1 m² : ${EXEMPLE.blocs} blocs ÷ ${EXEMPLE.surface}.<br>Multiplie ensuite par la surface à monter.</p><p><a href="../regle-de-trois-sur-chantier.html" target="_blank" rel="noopener">Revoir la règle de trois</a> ↗</p></details></details>`
const BILANS=dernier=>[
 ['Il reste des blocs','D’où viennent les blocs en trop ? Comptez-les, puis cherchez quelle surface ils auraient couverte. Retrouvez-vous cette surface sur le dessin ?'],
 ['Il en manque','Relisez les mesures une par une. Ton mur est-il plus grand que '+EXEMPLE.surface+' m² ? Alors, faut-il plus ou moins de '+EXEMPLE.blocs+' blocs ?'],
 ['Le compte est bon',dernier?'Bilan à deux. Comment vérifier votre nombre avant de monter un mur ? Sur un vrai chantier, commanderiez-vous exactement ce nombre de blocs ?':'Explique à ton collègue comment tu as trouvé. Au mur suivant, c’est lui qui calcule.']
]

export function calculBlocs(root,{entry,arrow}){
 const garder=()=>{try{sessionStorage.setItem(cle,JSON.stringify(carnet))}catch{root.querySelector('#save').textContent='Garde cette page ouverte pour conserver les valeurs.'}}
 function ouvrir(i){
  carnet.mur=i
  const m=murs[i],aide=AIDE[i],de=m.baie.genre==='porte'?'de la porte':'de la fenêtre',dernier=i===murs.length-1,notes=carnet[i]||={}
  root.innerHTML=`<div class="page workspace calcul"><a class="back" href="#binome">‹ &nbsp; Espace binôme</a>
  ${entry('Mission 03   /   Tablette','Combien','de blocs ?',ROLES[i])}
  <div class="tabs" role="group" aria-label="Mur à calculer">${murs.map((w,k)=>`<button type="button" aria-pressed="${k===i}">${w.nom}</button>`).join('')}</div>
  <div class="pair"><section class="box"><small>1 · Noter les mesures</small><h2>Le mur à monter</h2>
  ${croquis(m)}
  <div class="surf">${aide.etapes?`<span>Surface du mur</span><i data-op="mur"></i><span>${champ('smur','Surface du mur en mètres carrés')}m²</span>
  <span>Surface ${de}</span><i data-op="baie"></i><span>${champ('sbaie','Surface '+de+' en mètres carrés')}m²</span>`:''}
  <b>Surface à monter</b><i data-op="net"></i><span>${champ('snet','Surface à monter en mètres carrés')}m²</span></div>
  ${aide.etapes?'':'<label class="brouillon">Calcul ou raisonnement (facultatif)<textarea name="texte" rows="2" maxlength="260" placeholder="Note ici tes étapes."></textarea></label>'}
  ${indiceSurface(m,aide.etapes)}</section>
  <section class="panel"><small>2 · Calculer les blocs</small><h2>La règle de trois</h2>
  <table><thead><tr><th><span class="lu">Ligne</span></th><th>Surface</th><th>Blocs</th></tr></thead><tbody>
  <tr class="donne"><td>On te donne</td><td>${EXEMPLE.surface} m²</td><td>${EXEMPLE.blocs}</td></tr>
  ${aide.unite?`<tr><td>Pour 1 m²</td><td>1 m²</td><td>${champ('unite','Nombre de blocs pour 1 mètre carré')}</td></tr>`:''}
  <tr class="final"><td>Ton mur</td><td data-op="surface"></td><td>${champ('blocs','Nombre de blocs pour ton mur','nombre')}</td></tr></tbody></table>
  <p class="permis">La calculatrice est permise, comme sur le chantier.</p>
  ${indiceBlocs}
  <div class="feedback"><b>Annonce ton nombre à ton collègue</b>C’est le mur qui vous dira si le compte est bon.</div>
  <div class="regard"><h3>3 · Regardez le mur ensemble</h3><div class="choix" role="group" aria-label="Ce que montre le mur">${BILANS(dernier).map(([t],k)=>`<button type="button" class="button soft" aria-pressed="${notes.vu===k}">${t}</button>`).join('')}</div>
  <p class="question" aria-live="polite" hidden></p></div>
  <div class="actions">${dernier?`<a class="button" href="#missions">Terminer ${arrow}</a>`:`<button type="button" class="button" id="suivant">Mur suivant ${arrow}</button>`}<button type="button" id="empty">Effacer les trois calculs</button></div>
  </section></div>
  <p class="ref" id="save">Exercice de calcul. Les dimensions comprennent les joints et le compte ne prévoit pas de réserve pour la casse. Le casque et la tablette sont indépendants : les nombres restent dans cet onglet.</p>
  <dialog aria-label="Effacer les calculs" id="erase"><p>Effacer les mesures et les calculs des trois murs pour le prochain binôme ?</p><form method="dialog" class="actions"><button class="button alt" value="cancel">Annuler</button><button class="button" value="reset">Tout effacer</button></form></dialog></div>`
  const $=s=>root.querySelector(s),champs=[...root.querySelectorAll('input')],v=n=>lire(notes[n])
  // Les opérations se posent avec les nombres notés, justes ou non.
  const poser=()=>{
   const op=(n,t)=>{const e=$(`[data-op=${n}]`);if(e)e.textContent=t}
   op('mur',`${ecrit(v('long'))} × ${ecrit(v('haut'))} =`);op('baie',`${ecrit(v('large'))} × ${ecrit(v('baie'))} =`)
   op('net',aide.etapes?`${ecrit(v('smur'))} − ${ecrit(v('sbaie'))} =`:'');op('surface',ecrit(v('snet'))+' m²')
   for(const c of champs){const t=c.value.trim();c.setAttribute('aria-invalid',!!t&&Number.isNaN(lire(t)));const boite=c.closest('.cote');if(boite){boite.classList.toggle('plein',!!t);c.style.width=t?t.replace(/[.,]/,'').length+(/[.,]/.test(t)?.75:.35)+'ch':''}}
  }
  for(const c of [...champs,...root.querySelectorAll('textarea')]){c.value=notes[c.name]||'';c.oninput=()=>{notes[c.name]=c.value;poser();garder()}}
  // Entrée passe au champ suivant.
  root.querySelector('.calcul').onkeydown=ev=>{if(ev.key!=='Enter'||ev.target.tagName!=='INPUT')return;ev.preventDefault();const s=champs[champs.indexOf(ev.target)+1];s?s.focus():ev.target.blur()}
  const vu=k=>{
   notes.vu=k;const q=$('.question');q.hidden=!(k>=0);if(k>=0)q.textContent=BILANS(dernier)[k][1]
   root.querySelectorAll('.choix button').forEach((b,j)=>b.setAttribute('aria-pressed',j===k))
  }
  root.querySelectorAll('.choix button').forEach((b,k)=>b.onclick=()=>{vu(k);garder()})
  const aller=k=>{ouvrir(k);scrollTo(0,0);root.focus({preventScroll:true})}
  root.querySelectorAll('.tabs button').forEach((b,k)=>b.onclick=()=>aller(k))
  if($('#suivant'))$('#suivant').onclick=()=>aller(i+1)
  const boite=$('#erase');$('#empty').onclick=()=>{boite.returnValue='';boite.showModal()}
  boite.onclose=()=>{if(boite.returnValue==='reset'){carnet={};aller(0)}}
  vu(notes.vu);poser();garder()
 }
 ouvrir(murs[carnet.mur]?carnet.mur:0)
}

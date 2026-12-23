// Page de calcul de la mission « Combien de blocs ? », sur la tablette.
// Elle note et prépare le calcul, mais ne dit jamais s'il est juste : c'est le mur, dans le casque, qui répond.
import {murs,EXEMPLE,PALETTE} from './murs.js?v=28'

const cle='df.declic.blocs'
let carnet={}
try{carnet=JSON.parse(sessionStorage.getItem(cle))||{}}catch{}
const lire=v=>{const t=String(v??'').trim().replace(/\s*m(²|2)?$/i,'').replace(',','.');return /^\d+(\.\d{1,3})?$/.test(t)?Number(t):NaN}
const ecrit=n=>Number.isFinite(n)?String(Math.round(n*1000)/1000).replace('.',','):'…'
const majuscule=t=>t[0].toUpperCase()+t.slice(1)
const ROLES=[
 'Ton collègue mesure le mur dans le casque et t’annonce les mesures. Toi, tu calcules le nombre de blocs. Il montera le mur avec ton nombre.',
 'Échangez les rôles. Cette fois, la tablette ne te montre pas le mur : pose des questions à ton collègue et dessine ce qu’il te décrit.',
 'Échangez encore les rôles. Le mur est dehors, et les blocs se commandent par palettes entières.'
]

// ---------- Croquis sans échelle, avec un champ sur chaque trait de cote ----------
// Les blocs dessinés n'ont ni la taille ni le nombre des vrais : les compter ne donne rien.
const X=16,Y=52,L=400,H=200,VB=[508,306],BLOC=[58,34],MAX=3
const CENTRES=[[],[.34],[.27,.71],[.18,.5,.82]]
// baies : [{genre, large, haut, id}], large et haut étant les noms des champs. id : présent si on peut la retirer.
function croquis(baies,libre){
 const [bl,bh]=BLOC,e=baies.length>2?84:104,pose=baies.map((b,i)=>{const g=X+L*CENTRES[baies.length][i]-e/2;return {...b,g,d:g+e,bas:b.genre==='porte'?Y+H:Y+104}})
 // Contour du mur, avec ses ouvertures ; en pointillé, ce qui reste vide.
 let bord=`M${X} ${Y+H}V${Y}`,pied=`M${X} ${Y+H}`,vide=''
 for(const b of pose){
  const porte=b.genre==='porte'
  bord+=porte?`H${b.g}V${Y+H}M${b.d} ${Y+H}V${Y}`:`H${b.g}V${b.bas}H${b.d}V${Y}`
  if(porte)pied+=`H${b.g}M${b.d} ${Y+H}`
  vide+=`M${b.g} ${Y}H${b.d}`+(porte?`M${b.g} ${Y+H}H${b.d}`:'')
 }
 bord+=`H${X+L}V${Y+H}`+pied+`H${X+L}`
 const aplat=pose.reduce((s,b)=>s+`M${b.g} ${Y}H${b.d}V${b.bas}H${b.g}Z`,`M${X} ${Y}H${X+L}V${Y+H}H${X}Z`)
 const trait=(a,c,f,g)=>a===f?`M${a} ${c}V${g}M${a-6} ${c}h12M${a-6} ${g}h12`:`M${a} ${c}H${f}M${a} ${c-6}v12M${f} ${c-6}v12`
 const pc=(a,b)=>`left:${(a/VB[0]*100).toFixed(2)}%;top:${(b/VB[1]*100).toFixed(2)}%`
 const champ=(nom,mot,aide,a,b)=>`<label class="cote" style="${pc(a,b)}"><input name="${nom}" inputmode="decimal" maxlength="6" autocomplete="off" placeholder="${mot}" aria-label="${aide} en mètres"><span aria-hidden="true">m</span></label>`
 const nom=b=>b.genre==='porte'?'de la porte':'de la fenêtre'
 return `<div class="croquis"><svg viewBox="0 0 ${VB.join(' ')}" role="img" aria-label="Croquis du mur, sans échelle${baies.length?', avec '+baies.map(b=>'une '+b.genre).join(' et '):', sans ouverture'}">
 <defs><pattern id="appareil" width="${bl}" height="${bh*2}" patternUnits="userSpaceOnUse" x="${X-13}" y="${Y-9}"><path d="M0 0H${bl}M0 ${bh}H${bl}M${bl/2} 0V${bh}M0 ${bh}V${bh*2}" stroke="#b9acd2" stroke-width="1.1" fill="none"/></pattern></defs>
 <path d="${aplat}" fill-rule="evenodd" fill="#dcd3ee"/><path d="${aplat}" fill-rule="evenodd" fill="url(#appareil)"/>
 <path d="${bord}" fill="none" stroke="#2f3a48" stroke-width="2"/><path d="${vide}" fill="none" stroke="#2f3a48" stroke-width="1.4" stroke-dasharray="5 5"/>
 <path stroke="#8c4292" stroke-width="1.6" d="${trait(X,Y+H+30,X+L,0)}${trait(X+L+48,Y,X+L+48,Y+H)}${pose.map(b=>trait(b.g,Y-26,b.d,0)+trait((b.g+b.d)/2,Y+9,(b.g+b.d)/2,b.bas-9)).join('')}"/>
 ${pose.map(b=>`<text x="${(b.g+b.d)/2}" y="${b.genre==='porte'?Y+H-(b.id===undefined?30:58):b.bas+21}"${b.genre==='porte'?'':' class="plein"'}>${majuscule(b.genre)}</text>`).join('')}
 </svg>${champ('long','longueur','Longueur du mur',X+L/2,Y+H+30)}${champ('haut','hauteur','Hauteur du mur',X+L+48,Y+H/2)}${pose.map(b=>champ(b.large,'largeur','Largeur '+nom(b),(b.g+b.d)/2,Y-26)+champ(b.haut,'hauteur','Hauteur '+nom(b),(b.g+b.d)/2,Y+(b.genre==='porte'?H*.42:52))
  +(b.id===undefined?'':`<button type="button" class="oter" data-oter="${b.id}" style="${pc((b.g+b.d)/2,b.genre==='porte'?Y+H-24:b.bas+48)}" aria-label="Retirer la ${b.genre}">×</button>`)).join('')}</div>
 <p class="echelle">Dessin sans échelle : inutile de compter les blocs.</p>
 ${libre?`<div class="outils" role="group" aria-label="Ajouter une ouverture"><button type="button" class="button soft" data-ajout="porte"${baies.length<MAX?'':' disabled'}>+ Porte</button><button type="button" class="button soft" data-ajout="fenêtre"${baies.length<MAX?'':' disabled'}>+ Fenêtre</button></div>`:''}`
}
const champ=(nom,aide,classe='')=>`<input class="v ${classe}" name="${nom}" inputmode="decimal" maxlength="7" autocomplete="off" aria-label="${aide}">`

// ---------- Indices et questions de fin, sans réponse toute faite ----------
const indice=(titre,texte,calcul)=>`<details class="clue"><summary>${titre}</summary><p>${texte}</p><details><summary>Décomposer le calcul</summary><p>${calcul}</p></details></details>`
const regle='<br><a href="../regle-de-trois-sur-chantier.html" target="_blank" rel="noopener">Revoir la règle de trois</a> ↗'
const SURFACE=[
 indice('Un indice pour la surface','La surface se trouve en multipliant deux mesures. Lesquelles pour le mur entier ? Et pour la porte ?','Surface du mur = longueur × hauteur.<br>Surface de la porte = largeur × hauteur.<br>Surface à monter = surface du mur − surface de la porte.'),
 ...Array(2).fill(indice('Un indice pour la surface','Est-ce qu’on pose des blocs partout ? Demande à ton collègue ce qui reste vide dans le mur.','Surface du mur = longueur × hauteur.<br>Surface d’une ouverture = largeur × hauteur.<br>On enlève chaque ouverture de la surface du mur.'))
]
const BLOCS=[
 indice('Un indice pour les blocs',`Ton mur est-il plus grand ou plus petit que ${EXEMPLE.surface} m² ? Ton nombre sera-t-il plus grand ou plus petit que ${EXEMPLE.blocs} ?`,`Cherche d’abord pour 1 m² : ${EXEMPLE.blocs} blocs ÷ ${EXEMPLE.surface}.<br>Multiplie ensuite par la surface à monter.`+regle),
 indice('Un indice pour les blocs','Deux demi-blocs comptent pour un bloc. La surface du bout déjà monté se calcule comme celle du mur.','Cherche d’abord pour 1 m² : blocs comptés ÷ surface du bout déjà monté.<br>Multiplie ensuite par la surface à monter.'+regle),
 indice('Un indice pour la commande','Une palette ne se coupe pas. S’il manque un seul bloc, il faut une palette de plus.',`Blocs livrés = palettes × ${PALETTE}.<br>Blocs qui resteront = blocs livrés − blocs du mur.`)
]
const JUSTE='Explique à ton collègue comment tu as trouvé. Au mur suivant, c’est lui qui calcule.'
const BILANS=[
 [['Trop de blocs','Y a-t-il un endroit du mur où l’on ne pose pas de blocs ? L’as-tu enlevé de ton calcul ?'],
  ['Mur pas fini','Relisez les mesures une par une. Ton mur est-il plus grand que '+EXEMPLE.surface+' m² ? Alors, faut-il plus ou moins de '+EXEMPLE.blocs+' blocs ?'],
  ['Mur fini',JUSTE]],
 [['Trop de blocs','Ton dessin montre-t-il tout ce que ton collègue voit ? Demande-lui de te décrire le mur encore une fois, de gauche à droite.'],
  ['Mur pas fini','Recomptez les blocs du bout déjà monté, puis relisez ses mesures. Deux demi-blocs font-ils un ou deux blocs dans votre compte ?'],
  ['Mur fini',JUSTE]],
 [['Le reste est celui prévu','Bilan à deux. À quel moment auriez-vous pu vous tromper ? Sur un vrai chantier, commanderiez-vous exactement ce nombre de blocs ?'],
  ['Le reste est différent','Combien de blocs d’écart ? Cherchez quelle surface ils auraient couverte. Retrouvez-vous cette surface sur ton dessin ?'],
  ['Une palette n’a pas servi','Soixante blocs ont été livrés pour rien. Quelle partie du mur as-tu comptée en trop ?']]
]

export function calculBlocs(root,{entry,arrow}){
 const garder=()=>{try{sessionStorage.setItem(cle,JSON.stringify(carnet))}catch{root.querySelector('#save').textContent='Garde cette page ouverte pour conserver les valeurs.'}}
 function ouvrir(i){
  carnet.mur=i
  const m=murs[i],dernier=i===murs.length-1,notes=carnet[i]||={},guide=!!m.guide
  // Premier mur : la porte est sur le dessin. Ensuite, le binôme ajoute ce qu'il a compris du mur.
  const baies=()=>guide?[{genre:'porte',large:'large',haut:'baie'}]:(notes.baies||[]).map(([genre,id])=>({genre,id,large:'l'+id,haut:'h'+id}))
  const ligne=(nom,surface,blocs,classe='')=>`<tr${classe?` class="${classe}"`:''}><td>${nom}</td><td>${surface}</td><td>${blocs}</td></tr>`
  const lignes=[
   [ligne('On te donne',EXEMPLE.surface+' m²',EXEMPLE.blocs,'donne'),ligne('Pour 1 m²','1 m²',champ('unite','Nombre de blocs pour 1 mètre carré'))],
   [ligne('Bout déjà monté',champ('tsurface','Surface du bout de mur déjà monté, en mètres carrés')+' m²',champ('tblocs','Nombre de blocs du bout de mur déjà monté'))],
   [ligne('Pour 1 m²','1 m²',champ('unite','Nombre de blocs pour 1 mètre carré, trouvé aux murs précédents'))]
  ][i]
  const consigne=['','<p class="exemple">L’exemple n’est plus donné. À droite du mur, un bout est déjà monté : ton collègue le mesure et compte ses blocs.</p>','<p class="exemple">Reprends le nombre de blocs pour 1 m², trouvé au mur 2.</p>'][i]
  root.innerHTML=`<div class="page workspace calcul"><a class="back" href="#binome">‹ &nbsp; Espace binôme</a>
  ${entry('Mission 03   /   Tablette','Combien','de blocs ?',ROLES[i])}
  <div class="tabs" role="group" aria-label="Mur à calculer">${murs.map((w,k)=>`<button type="button" aria-pressed="${k===i}">${w.nom}</button>`).join('')}</div>
  <div class="pair"><section class="box"><small>1 · ${guide?'Noter les mesures':'Dessiner et noter les mesures'}</small><h2>Le mur à monter</h2>
  <div id="croquis"></div>
  <div class="surf">${guide?`<span>Surface du mur</span><i data-op="mur"></i><span>${champ('smur','Surface du mur en mètres carrés')}m²</span>
  <span>Surface de la porte</span><i data-op="baie"></i><span>${champ('sbaie','Surface de la porte en mètres carrés')}m²</span>`:''}
  <b>Surface à monter</b><i data-op="net"></i><span>${champ('snet','Surface à monter en mètres carrés')}m²</span></div>
  ${guide?'':'<label class="brouillon">Calcul ou raisonnement (facultatif)<textarea name="texte" rows="2" maxlength="260" placeholder="Note ici tes étapes."></textarea></label>'}
  ${SURFACE[i]}</section>
  <section class="panel"><small>2 · Calculer les blocs</small><h2>La règle de trois</h2>${consigne}
  <table><thead><tr><th><span class="lu">Ligne</span></th><th>Surface</th><th>Blocs</th></tr></thead><tbody>${lignes.join('')}
  ${ligne('Ton mur','<span data-op="surface"></span>',champ('blocs','Nombre de blocs pour ton mur','nombre'),'final')}</tbody></table>
  ${m.commande?`<div class="commande"><p><b>Fiche du fournisseur</b>Bloc creux 39 × 19 × 19 cm, palettes entières de ${PALETTE} blocs.</p>
  <label>Palettes à commander${champ('palettes','Palettes à commander','nombre')}</label><label>Blocs qui resteront${champ('reste','Blocs qui resteront','nombre')}</label></div>`:'<p class="permis">La calculatrice est permise, comme sur le chantier.</p>'}
  ${BLOCS[i]}
  <div class="feedback">${m.commande?'<b>Annonce ta commande à ton collègue</b>Les palettes, puis le nombre de blocs qui resteront. Il ira les compter.':'<b>Annonce ton nombre à ton collègue</b>C’est le mur qui vous dira si le compte est bon.'}</div>
  <div class="regard"><h3>3 · Regardez le mur ensemble</h3><div class="choix" role="group" aria-label="Ce que montre le mur">${BILANS[i].map(([t],k)=>`<button type="button" class="button soft" aria-pressed="${notes.vu===k}">${t}</button>`).join('')}</div>
  <p class="question" aria-live="polite" hidden></p></div>
  <div class="actions">${dernier?`<a class="button" href="#missions">Terminer ${arrow}</a>`:`<button type="button" class="button" id="suivant">Mur suivant ${arrow}</button>`}<button type="button" id="empty">Effacer les trois calculs</button></div>
  </section></div>
  <p class="ref" id="save">Exercice de calcul. Les dimensions comprennent les joints et le compte ne prévoit pas de réserve pour la casse. Le casque et la tablette sont indépendants : les nombres restent dans cet onglet.</p>
  <dialog aria-label="Effacer les calculs" id="erase"><p>Effacer les mesures, les dessins et les calculs des trois murs pour le prochain binôme ?</p><form method="dialog" class="actions"><button class="button alt" value="cancel">Annuler</button><button class="button" value="reset">Tout effacer</button></form></dialog></div>`
  const $=s=>root.querySelector(s),tous=()=>[...root.querySelectorAll('input')],v=n=>lire(notes[n])
  // Les opérations se posent avec les nombres notés, justes ou non.
  const poser=()=>{
   const op=(n,t)=>{const e=$(`[data-op=${n}]`);if(e)e.textContent=t}
   op('mur',`${ecrit(v('long'))} × ${ecrit(v('haut'))} =`);op('baie',`${ecrit(v('large'))} × ${ecrit(v('baie'))} =`)
   op('net',guide?`${ecrit(v('smur'))} − ${ecrit(v('sbaie'))} =`:'');op('surface',ecrit(v('snet'))+' m²')
   for(const c of tous()){const t=c.value.trim();c.setAttribute('aria-invalid',!!t&&Number.isNaN(lire(t)));const boite=c.closest('.cote');if(boite){boite.classList.toggle('plein',!!t);c.style.width=t?t.replace(/[.,]/,'').length+(/[.,]/.test(t)?.75:.35)+'ch':''}}
  }
  const suivre=l=>{for(const c of l){c.value=notes[c.name]||'';c.oninput=()=>{notes[c.name]=c.value;poser();garder()}}}
  // Le croquis se redessine seul quand on ajoute ou retire une ouverture ; le reste de la page ne bouge pas.
  function dessiner(){
   const zone=$('#croquis');zone.innerHTML=croquis(baies(),!guide);suivre(zone.querySelectorAll('input'))
   for(const b of zone.querySelectorAll('[data-ajout]'))b.onclick=()=>{const l=notes.baies||=[],id=notes.rang=(notes.rang||0)+1;l.push([b.dataset.ajout,id]);dessiner();garder();$(`[name=l${id}]`).focus()}
   for(const b of zone.querySelectorAll('[data-oter]'))b.onclick=()=>{const id=+b.dataset.oter;notes.baies=notes.baies.filter(x=>x[1]!==id);delete notes['l'+id];delete notes['h'+id];dessiner();garder()}
   poser()
  }
  dessiner();suivre([...root.querySelectorAll('.surf input,.panel input,textarea')])
  // Entrée passe au champ suivant.
  root.querySelector('.calcul').onkeydown=ev=>{if(ev.key!=='Enter'||ev.target.tagName!=='INPUT')return;ev.preventDefault();const l=tous(),s=l[l.indexOf(ev.target)+1];s?s.focus():ev.target.blur()}
  const vu=k=>{
   notes.vu=k;const q=$('.question');q.hidden=!(k>=0);if(k>=0)q.textContent=BILANS[i][k][1]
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

import {methodes} from './demarche.js?v=10'
import { epi } from './epi.js?v=10'
const $ = s=>document.querySelector(s)
const root = $('#app')
const icon = path=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`
const arrow = icon('M4 12h16m-7-7 7 7-7 7')
const vr = icon('M3 6h18l1 10-1 2h-5l-3-3h-2l-3 3H3l-1-2zM7 11h1m8 0h1')
const screen = icon('M3 4h18v13H3zM8 21h8m-4-4v4')
const back = `<a class="back" href="#missions">${icon('M20 12H4m7-7-7 7 7 7')}Toutes les missions</a>`
const plan = 'Declic-Chantier-VR-RDC.pdf?v=10'
const link = (url,txt)=>`<a href="${url}" target="_blank" rel="noopener">${txt}</a>`
const code = id=>String(id).padStart(2,'0')
const titles = ['','S’équiper avant d’intervenir','Se repérer sur le chantier','Contrôler les dimensions','Lire et interpréter un plan','Réceptionner les matériaux','Préparer le mortier','Préparer l’implantation d’un mur','Contrôler la qualité du travail']
const modes = ['','Choix des EPI','Observation en VR ou sur écran','Écran ou casque VR','Plan coté','Bon de livraison','Calcul de volume','Calcul du rang','Compte rendu']
const symbol = (id,size=54)=>`<img src="pictos/${code(id)}.svg" alt="" width="${size}" height="${size}">`
const entry = (kicker,part,accent,intro='')=>`<header><small>${kicker}</small><h1>${part} <span>${accent}</span></h1>${intro?`<p>${intro}</p>`:''}</header>`
const planImage = `<button type="button" class="zoom" aria-label="Agrandir le plan du rez-de-chaussée"><img src="plan-rdc.webp" alt="Plan coté du rez-de-chaussée. Jardin en haut, rue en bas. Les cotes extérieures sont en centimètres."></button>`
const exercisePlan = `<details open><summary>Plan du rez-de-chaussée · cotes en cm</summary>${planImage}${link(plan,'Consulter le plan A3 à l’indice B')}</details>`
const fds = 'https://www.holcim.be/sites/belgium/files/2023-01/sds-cement-holcim-belgique-v3.0-fr.pdf'
const refs = {
  1:`${link(fds,'Holcim Belgique, FDS Ciment, 01/09/2025')}, rubriques 2, 6, 7 et 8. Pour une intervention réelle, vérifier la fiche du produit utilisé et les consignes du centre.`,
  2:'Forem Formation – Construform, Lecture de plans bâtiments, p. 3 à 7, 16 et 20. Plan pédagogique RDC 01.',
  4:'Forem Formation – Construform, Lecture de plans bâtiments, p. 7 à 9, 12 et 22 à 23.',
  5:'Livraison fictive. Voir Holcim Belgique, Guide du Maçon, juin 2018, p. 32 et 33.',
  6:'Holcim Belgique, Guide du Maçon, juin 2018, p. 22. Exemple de conversion pour la formation, sans valeur de prescription.',
  7:'Hypothèses propres à cet exercice. Les dimensions et les joints sont fixés pour le calcul.',
  8:'Cas fictif indépendant des façades de la mission 03. Aucune tolérance de chantier n’est fixée ici.'
}
// Vue en plan du tronçon de 199 cm, avec un joint de 1 cm entre deux blocs.
function layout(offset){
  return `<figure class="layout"><svg role="img" aria-label="Cinq blocs et quatre joints, vus de dessus. Le tracé violet marque les extrémités prévues." viewBox="-12 -10 236 52">
    <g fill="#dcd3ee" stroke="#2f3a48" stroke-width=".6" stroke-linejoin="miter" transform="translate(${offset} 0)">
    ${[0,40,80,120,160].map(x=>`<rect x="${x}" y="0" width="39" height="19"/><path fill="#fff" d="M${x+4} 4h13v11h-13zM${x+22} 4h13v11h-13z"/>`).join('')}</g>
    <path d="M0 -6V30M199-6V30M0 26H199m-196-3-6 6m199 0 6-6" stroke="#8c4292" stroke-width="1"/>
    <text x="99.5" y="38" text-anchor="middle" fill="#2f3a48" stroke="none" font-size="8" font-weight="600">199 cm</text>
  </svg><figcaption>${offset?'Les traits violets indiquent les deux repères prévus sur le plan.':'Vue en plan du premier rang entre les deux repères.'}</figcaption></figure>`
}
const scenarios = {
  1:epi,
  2:[
    {title:'Choisir la bonne révision',extra:'<div class="sample">'+link(plan,'Voir le cartouche du plan A3')+'</div>',ask:'Le dossier contient le plan RDC 01 à l’indice A et une révision B qui le remplace. Quelle référence annonces-tu pour que ton binôme ouvre le bon document ?',choices:['RDC 01, indice A','RDC 01, indice B','Le premier plan au format A3'],index:1,why:'Le cartouche du plan de travail indique RDC 01, indice B. Annonce la référence et l’indice avant de comparer les mesures.'},
    {title:'Guider depuis le plan',ask:'Ton collègue est dans la rue, face à la maison. Il cherche la grande ouverture du garage. Quelle consigne lui donnes-tu ?',extra:exercisePlan,choices:['Reste côté rue et regarde à gauche de l’entrée.','Reste côté rue et regarde à droite de l’entrée.','Passe côté jardin, près de la cuisine.'],index:0,why:'Le garage est sur la façade avant, à gauche de la porte d’entrée quand on regarde depuis la rue. Pour vérifier, demande au collègue de reformuler ta consigne.'}
  ],
  4:[
    {title:'Lire une chaîne de cotes',extra:exercisePlan,ask:'Côté jardin, quelle est la largeur de la plus grande baie, en mètres ? Lis le chiffre entre les deux bords de l’ouverture.',values:[['Largeur en m',3]],why:'Les 300 cm indiqués entre les deux bords correspondent à 3 m. Les 80 cm voisins mesurent la distance jusqu’à l’angle.'},
    {title:'Vérifier l’échelle',ask:'Sur le tirage A3 au 1/50, la barre de 5 m doit mesurer combien de centimètres sur la feuille ?',values:[['Longueur en cm',10]],why:'5 m correspondent à 500 cm. Au 1/50, la barre mesure 500 ÷ 50 = 10 cm. Un affichage zoomé ne respecte pas cette échelle.'},
    {title:'Choisir le bon dessin',ask:'Tu dois vérifier la hauteur du seuil par rapport au sol fini. Quel document demander pour voir les deux niveaux au droit de la baie ?',choices:['Un plan de situation','Le même plan du rez-de-chaussée agrandi','Une coupe verticale cotée passant par la baie'],index:2,why:'Une coupe dans l’axe de la baie permet de lire les niveaux du seuil et du sol fini. Le plan fourni ici ne donne que les cotes horizontales.'}
  ],
  5:[{title:'Contrôler les étiquettes',ask:'La commande porte sur des sacs de 25 kg de CEM II/B-M 32,5 N. Quel lot correspond aux trois mentions de la commande ?',
    extra:`<div class="sample"><table><caption>Bordereau reçu</caption><thead><tr><th>Lot</th><th>Type</th><th>Classe</th><th>Masse</th></tr></thead><tbody><tr><td>A</td><td>CEM II/B-M</td><td>42,5 N</td><td>25 kg</td></tr><tr><td>B</td><td>CEM II/B-M</td><td>32,5 N</td><td>25 kg</td></tr><tr><td>C</td><td>CEM II/B-M</td><td>32,5 N</td><td>20 kg</td></tr></tbody></table></div>`,
    choices:['Lot A','Lot B','Lot C'],index:1,why:'Le lot B reprend le type, la classe et la masse commandés. Le lot A diffère par sa classe et le lot C par la masse du sac. Fais préciser les deux écarts à ton collègue.'}],
  6:[{title:'Convertir un volume de sable',ask:'Pour l’exemple du guide, le binôme doit répartir 90 L de sable en seaux de 10 L remplis à la même marque. Combien de seaux faut-il ?',extra:'<div class="sample">Extrait de la fiche de travail · Blocs lourds, colonne CEM à 300 kg/m³. Seul le volume de sable est demandé.</div>',values:[['Seaux de 10 L',9]],why:'90 L ÷ 10 L par seau = 9 seaux. Pour contrôler le calcul, ton binôme peut remultiplier ce nombre par le volume d’un seau.'},
    {title:'Adapter le calcul',ask:'Un autre binôme dispose uniquement de seaux de 12 L. Après sept seaux pleins, combien de litres restent à mesurer pour arriver à 90 L ?',values:[['Reste en litres',6]],why:'Sept fois 12 L donnent 84 L. Il reste 6 L, soit la moitié d’un seau de 12 L.'}],
  7:[{title:'Préparer le premier rang',ask:'Le tronçon mesure 199 cm entre deux repères. Les blocs entiers font 39 cm et chaque joint vertical fait 1 cm. On compte uniquement les joints entre les blocs, sans joint aux extrémités. Combien faut-il de blocs et de joints ?',
    values:[['Blocs entiers',5],['Joints verticaux',4]],why:'5 × 39 cm + 4 × 1 cm = 199 cm. Il y a un intervalle de moins que de blocs. Fais vérifier la longueur totale par ton collègue avant de tracer.'},
    {title:'Vérifier l’implantation',ask:'Le premier rang mesure bien 199 cm. Place-le entre les deux repères violets sans modifier sa longueur.',why:'Il fallait décaler le rang de 9 cm vers la gauche. Sa longueur reste de 199 cm. Les deux repères permettent de contrôler sa position. Le cordeau tendu entre eux donne ensuite une référence pour l’alignement.'}],
  8:[{title:'Transmettre une anomalie',ask:'Une autre baie est cotée à 180 cm. Tu relèves 180 cm en bas et 178 cm en haut. Que peux-tu affirmer et que reste-t-il à vérifier ?',
    choices:['La baie est conforme puisque la largeur en bas est correcte.','Le tableau gauche est incliné de 2 cm. Il faut le refaire.','Baie de 180 cm au plan. Je relève 180 cm en bas et 178 cm en haut. Je demande un contrôle des deux tableaux.'],index:2,why:'En haut, l’écart est de −2 cm. Les deux largeurs ne suffisent pas à identifier le bord en cause. Annonce les points, les unités et le contrôle demandé.'}]
}

function home(){
  root.innerHTML=`<section class="hero">
    <div class="copy"><small>Maçonnerie &nbsp; / &nbsp; Formation en binôme</small>
    <h1>Déclic <span>Chantier VR</span></h1>
    <p>Observez le chantier à deux. Comparez vos mesures au plan, puis expliquez ce que vous feriez vérifier.</p>
    <div class="actions"><a class="button" href="#mission-01">Commencer par les EPI ${arrow}</a><a class="button alt" href="visite-simple.html?v=11">${vr} Visite en VR</a></div></div>
    <figure><img src="baie.webp" fetchpriority="high" alt="Baie du séjour en construction, bétonnière et palettes côté jardin"></figure>
  </section>
  <section id="missions"><div class="row"><h2>Choisir une <span>mission</span></h2><span>Des indices pour avancer à votre rythme</span></div>
  <div class="tiles">${titles.slice(1).map((text,i)=>{
    const id=i+1
    return `<a class="tile" href="#mission-${code(id)}">${symbol(id)}<span class="unit">MISSION ${code(id)}</span><h3>${text}</h3><span class="mode">${id===3||id===2?vr:screen}${modes[id]}</span>${arrow}</a>`
  }).join('')}</div></section>`
}
function practice(){
  root.innerHTML=`<div class="page">${back}${entry('Prise en main','Découvrir le','chantier','Choisis ton support pour te familiariser avec les commandes avant la première mission.')}
    <div class="pair"><article class="box"><img src="portail.webp" alt="Accès du chantier depuis la rue">
    <h2>Se déplacer et observer</h2><p>Sur écran, fais glisser la vue et utilise le disque pour avancer. Dans le casque, pousse le joystick gauche, vise le sol et relâche sur le cercle vert. Le joystick droit te fait tourner par pas de 30°.</p>
    <div class="actions"><a class="button" href="visite.html?v=11">${screen} Sur écran</a><a class="button alt" href="visite-simple.html?v=11">${vr} Dans le casque</a></div></article>
    <article class="box"><img src="joints.webp" alt="Bloc et niveau contre un mur en construction"><h2>Manipuler un bloc</h2><p>Saisis le bloc sur la palette, tourne-le puis relâche-le sur le muret. Recommence librement pour trouver une position stable.</p>
    <div class="actions"><a class="button" href="pc.html?v=10">${screen} Sur écran</a><a class="button alt" href="vr.html?v=11">${vr} Dans le casque</a></div></article></div></div>`
}
function measure(){
  root.innerHTML=`<div class="page">${back}${entry('Mission 03   /   Écran ou VR','Contrôler les','dimensions','Le chef d’équipe vous demande de vérifier si les ouvertures correspondent au plan. Commencez côté jardin et échangez les rôles pour le garage côté rue.')}
    <div class="pair"><article class="panel"><h2>Sur le chantier</h2><p>Choisis les contrôles utiles avec ton collègue. En autonomie, les cibles disparaissent. Annonce les deux points choisis et la mesure, puis explique ce que tu as vérifié.</p>
    <p>Sur écran, clique sur le mur. Dans le casque, pousse le joystick gauche vers l’avant, vise le sol et relâche pour te déplacer. Valide les mesures à la gâchette. Pour découvrir le mètre avec les cibles, commence par l’essai guidé.</p>
    <details class="clue"><summary>Un indice pour avancer</summary><p>Une largeur se prend entre deux bords. Pour savoir où se trouve la baie, il faut aussi un point fixe extérieur à l’ouverture. Repère la mire rouge et blanche.</p></details><div class="actions"><a class="button" href="mesure.html?v=11">Contrôle autonome ${arrow}</a><a class="button alt" href="mesure.html?v=11&amp;mode=guide">Essai guidé</a></div></article>
    <article class="box"><h2>Avec le plan</h2><p>Sur ta tablette, scanne ce code. Guide ton collègue sans annoncer les cotes, puis saisis ses relevés. Les deux appareils fonctionnent indépendamment.</p>
    <a class="button alt" href="#binome">Ouvrir l’espace binôme ${arrow}</a><img class="qr" src="binome.png" alt="Accès direct à l’espace binôme sur tablette"></article></div></div>`
}

function task(id,step=0){
  const list=scenarios[id],q=list[step],last=step===list.length-1
  const support=methodes[id][step]
  const prefix=`Mission ${code(id)} &nbsp; / &nbsp; ${id===1?'Équipements de protection individuelle':modes[id]}`
  const movable=id===7&&step===1
  const split=titles[id].indexOf(' ')
  const extra=id===2?`<a class="button alt" href="visite.html?v=11&amp;depuis=02&amp;etape=${step}#rue">Rue sur écran</a><a href="visite-simple.html?v=11&amp;depuis=02&amp;etape=${step}" class="button alt">${vr} Rue en VR</a>`:id===7?'<a class="button alt" href="#prise">Manipuler le bloc</a>':''
  const note=id===1?`<section class="draft"><label>Quelle information faut-il vérifier ?<textarea rows="2" maxlength="350" placeholder="Note ton hypothèse ou explique-la à ton binôme."></textarea></label>
    <p>Ton collègue demande une justification. Comparez ensuite les trois propositions.</p>
    <button class="button" type="button" id="compare">Examiner les propositions ${arrow}</button></section>`:id===8?`<section class="draft"><label>Ton message au chef d’équipe<textarea rows="3" maxlength="510" placeholder="Formule d’abord ton propre constat."></textarea></label><p>Tu peux aussi le dire à ton collègue. Après la comparaison, reprends ton message si nécessaire.</p>
    <button class="button" type="button" id="compare">Comparer les formulations ${arrow}</button></section>`:''
  const question=movable?`<div class="align">
    <div id="trace">${layout(9)}</div>
    <div class="position"><button class="button soft" type="button" id="left">− 1 cm</button><input id="place" type="range" min="-10" max="10" step="1" value="9" aria-label="Déplacer le rang vers la gauche ou la droite"><button class="button soft" type="button" id="right">+ 1 cm</button></div>
    <p>Déplace le rang avec le curseur. Les deux boutons permettent d’affiner la position.</p></div>`:
    q.values?`<div class="calc">${q.values.map(([label])=>`<label>${label}<input required autocomplete="off" inputmode="decimal" maxlength="7" pattern="[0-9]+([.,][0-9]+)?"></label>`).join('')}</div>`:
    q.choices.map((s,i)=>`<button class="option" type="button" aria-pressed="false"><span>${'ABC'[i]}</span>${s}</button>`).join('')
  root.innerHTML=`<div class="quiz">${back}${entry(prefix,titles[id].slice(0,split),titles[id].slice(split+1))}
    <form class="panel"><div class="tasktitle">${symbol(id)}<div><small>${list.length>1?`Situation ${step+1} sur ${list.length}`:'Situation de chantier'}</small><h2>${q.title}</h2></div></div>
    <div class="goal">${support.but}</div>
    ${id===2?'<div class="actions">'+extra+'</div>':''}<p>${q.ask}</p>${q.extra||''}${note}
    <div class="workarea" ${note?'hidden':''}>
    ${id===8?'<p>Quelle formulation est la plus utile au chef d’équipe ?</p>':''}${question}
    <details class="clue"><summary>Un indice pour avancer</summary><p>${support.piste}</p></details>
    <div class="feedback" aria-live="polite" tabindex="-1" hidden></div>
    <div class="actions"><button type="submit" class="button" ${q.values||movable?'':'disabled'}>${movable?'Contrôler la position':'Vérifier mon raisonnement'}</button>${id===2?'':extra}</div>
    </div></form><div class="ref">${refs[id]}</div></div>`
  let selected=-1,done=false
  const options=[...root.querySelectorAll('.option')],inputs=[...root.querySelectorAll('.workarea input')]
  const feedback=$('.feedback'),submit=$('[type=submit]')
  const reveal=()=>{
    $('.workarea').hidden=false
    $('#compare').hidden=true
    $('.workarea').scrollIntoView({block:'nearest'})
  }
  if(note)$('#compare').onclick=reveal
  function reset(){
    if(done)return
    feedback.hidden=true
    submit.disabled=false
  }
  for(const [i,opt] of options.entries())opt.onclick=()=>{
    selected=i
    options.forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
    reset()
  }
  function move(x){
    $('#place').value=x
    $('#trace').innerHTML=layout(Number($('#place').value))
    $('#left').disabled=done||x<=-10
    $('#right').disabled=done||x>=10
    reset()
  }
  if(movable){
    $('#left').onclick=()=>move(Number($('#place').value)-1)
    $('#right').onclick=()=>move(Number($('#place').value)+1)
    $('#place').oninput=e=>move(Number(e.target.value))
  }else for(const el of inputs)el.oninput=reset
  function finish(guided){
    done=true
    if(movable)move(0)
    if(q.choices){
      options.forEach((b,i)=>{
        b.setAttribute('aria-pressed',i===q.index)
        if(i===q.index)b.classList.add('model')
      })
    }
    for(const element of [...inputs,...options])element.disabled=true
    $('.clue').hidden=true
    feedback.hidden=false
    const solution=q.choices?`<p>${q.choices[q.index]}</p>`:''
    feedback.innerHTML=`<b>${guided?'Démarche proposée':'Ce que montre ton essai'}</b>${solution}${q.why}${id===7&&step===0?layout(0):''}
      <div class="oral"><b>À expliquer au binôme</b>${support.oral}${id===1&&step===1?' Inversez les rôles pour les deux situations suivantes.':''}</div>`
    const again=`<button class="button alt" id="again" type="button">${guided?'Refaire cet essai':'Reprendre la mission'}</button>`
    $('.quiz .actions').innerHTML=last?
      `<a class="button" href="${id===8?'#missions':'#mission-'+code(id+1)}">${id===8?'Toutes les missions':'Mission '+code(id+1)} ${arrow}</a>${id===2?'':extra}${again}`:
      `<button type="button" class="button" id="next">Situation suivante ${arrow}</button>${guided?again:''}`
    const go=k=>{task(id,k);window.scrollTo(0,0);root.focus({preventScroll:true})}
    if($('#next'))$('#next').onclick=()=>go(step+1)
    if($('#again'))$('#again').onclick=()=>go(guided?step:0)
    feedback.focus({preventScroll:true})
    feedback.scrollIntoView({block:'nearest'})
    $('.quiz .actions').scrollIntoView({block:'nearest'})
  }
  $('form').onsubmit=e=>{
    e.preventDefault()
    if(done||$('.workarea').hidden||submit.disabled)return
    const readings=inputs.map(v=>Number(v.value.replace(',','.')))
    const right=movable?readings[0]===0:q.values?q.values.every((v,i)=>readings[i]===v[1]):selected===q.index
    if(right){finish(false);return}
    const prompt=typeof support.relances==='function'?support.relances(readings):support.relances[selected]
    feedback.hidden=false
    feedback.innerHTML=`<b>Un point à vérifier</b>${prompt}<div class="actions">
      <button type="button" id="retry" class="button soft">Modifier mon essai</button>
      <button type="button" id="show" class="back">Voir la démarche</button>
    </div>`
    submit.disabled=true
    $('#show').onclick=()=>finish(true)
    $('#retry').onclick=()=>{
      const first=inputs.find((el,i)=>!q.values||readings[i]!==q.values[i][1])||options[selected]
      first.focus()
      if(q.values)first.select()
      first.scrollIntoView({block:'center'})
    }
    feedback.focus({preventScroll:true})
    feedback.scrollIntoView({block:'nearest'})
  }
}
function enlarge(){
  const d=document.createElement('dialog')
  d.className='enlarge'
  d.setAttribute('aria-label','Plan du rez-de-chaussée')
  d.innerHTML=`<div class="row"><button class="button soft" aria-pressed="false">Agrandir les cotes</button><button class="button alt">Fermer</button></div><div class="scroller"><img src="plan-rdc.webp" alt="Rez-de-chaussée, cotes en centimètres"></div>`
  root.append(d)
  const [toggle,close]=d.querySelectorAll('button')
  close.onclick=()=>d.close()
  d.onclose=()=>d.remove()
  toggle.onclick=()=>{
    const large=d.querySelector('.scroller').classList.toggle('big')
    toggle.setAttribute('aria-pressed',large)
    toggle.textContent=large?'Voir tout le plan':'Agrandir les cotes'
  }
  d.showModal()
}
root.addEventListener('click',event=>{if(event.target.closest('.zoom'))enlarge()})

// Relevés éphémères, communiqués oralement en binôme. Aucun service distant.
const key='df.declic.v9.releves'
let book={}
try{book=JSON.parse(sessionStorage.getItem(key))||{}}catch{}
function notebook(side=book.side===1?1:0){
  const rows=['Largeur en bas','Largeur en haut','Depuis l’angle'],names=['Jardin · Séjour','Rue · Garage']
  root.innerHTML=`<div class="page workspace">${back}${entry('Mission 03   /   Contrôle des dimensions','Espace','binôme','Guide ton collègue sans lui donner les cotes. Note les mesures qu’il annonce à voix haute. Le casque et la tablette ne sont pas synchronisés.')}
    <div class="pair"><div class="box plan"><div class="row"><h2>Plan du rez-de-chaussée</h2>${link(plan,'PDF A3 · 1/50')}</div>${planImage}<span>Touche le plan pour agrandir les cotes.</span></div>
    <section class="panel log"><div class="tabs">${names.map((n,i)=>`<button aria-pressed="${side===i}">${n}</button>`).join('')}</div>
    <p class="sub">${side?'Échangez les rôles. Partez de l’angle avant gauche du plan.':'Partez de l’angle supérieur droit du plan, côté jardin.'} Toutes les valeurs sont en cm.</p>
    <table><thead><tr><th>Mesure</th><th>Plan</th><th>Relevé</th><th>Écart</th></tr></thead>
    <tbody>${rows.map((n,i)=>`<tr><td>${n}</td>${['Plan','Relevé'].map((t,j)=>`<td><input inputmode="decimal" maxlength="6" autocomplete="off" name="f${side}${i}${j}" aria-label="${t} · ${n} en cm"></td>`).join('')}<td><output>—</output></td></tr>`).join('')}</tbody></table>
    <p class="sub">Pour calculer l’écart, retire la cote du plan de la valeur relevée. Par exemple, 121 − 120 donne +1 cm.</p>
    <details class="clue discuss"><summary>Interpréter nos mesures</summary>
      <p class="deduce"></p><div class="drill"></div>
    </details><label>Message au chef d’équipe<textarea name="note${side}" rows="2" maxlength="500" placeholder="Baie, écart constaté, contrôle demandé…"></textarea></label>
    <div class="actions"><button class="button" id="swap">${side?'Revoir le jardin':'Passer au garage'} ${arrow}</button><button id="empty">Effacer les deux relevés</button></div>
    <div id="follow" hidden><div class="oral"><b>Avant de changer de mission</b><p>Quelle mesure a modifié votre hypothèse ? Inversez les rôles et expliquez votre contrôle.</p><a class="back" href="#mission-04">Lire et interpréter un plan ${arrow}</a></div></div>
    </section></div><p class="ref" id="save">Les relevés restent dans cet onglet. Efface-les avant le binôme suivant.</p>
    <dialog aria-label="Effacer les relevés" id="erase"><p>Effacer les mesures et les messages des deux façades pour le prochain binôme ?</p><form method="dialog" class="actions"><button class="button alt" value="cancel">Annuler</button><button class="button" value="reset">Tout effacer</button></form></dialog></div>`
  book.side=side
  function save(){
    try{sessionStorage.setItem(key,JSON.stringify(book))}catch{$('#save').textContent='Garde cette page ouverte pour conserver les valeurs.'}
  }
  function update(){
    const readings=[]
    for(const tr of root.querySelectorAll('tbody tr')){
      const values=[...tr.querySelectorAll('input')].map(el=>{
        const text=el.value.trim().replace(',','.')
        const valid=/^[0-9]+([.][0-9]{1,2})?$/.test(text)
        el.setAttribute('aria-invalid',!!text&&!valid)
        return valid?Number(text):NaN
      })
      readings.push(values)
      const d=Math.round((values[1]-values[0])*100)/100
      tr.querySelector('output').textContent=Number.isFinite(d)?(d>0?'+':'')+String(d).replace('.',','):'—'
    }
    $('#follow').hidden=![0,1].every(f=>[0,1,2].every(i=>[0,1].every(j=>Number(String(book['f'+f+i+j]||'').replace(',','.'))>0)))
    const reference=side?[250,250,60]:[300,300,80]
    const observed=side?[250,247,60]:[300,300,84]
    const bad=readings.findIndex(([p])=>!Number.isFinite(p))
    const entry=readings.findIndex(([,m])=>!Number.isFinite(m))
    const wrongPlan=readings.findIndex(([p],i)=>p!==reference[i])
    const check=readings.findIndex(([,m],i)=>m!==observed[i])
    const ask=side?'Les largeurs du haut et du bas racontent-elles la même chose ?':'Si les deux largeurs sont égales, quelle autre mesure permet de situer l’ouverture ?'
    const target=$('.deduce')
    const row=i=>'« '+rows[i]+' »'
    $('.drill').replaceChildren()
    if(bad!==-1)target.textContent='Commence par la colonne Plan. Pour '+row(bad)+', suis les deux traits de cote depuis les points choisis. Le dessin donne la même largeur de référence pour le bas et le haut.'
    else if(wrongPlan!==-1)target.textContent='Revois la cote du plan pour '+row(wrongPlan)+'. '+(wrongPlan===2?'Pars de l’angle de la dalle jusqu’au premier bord de l’ouverture.':'Suis les deux traits qui encadrent la baie. Les cotes sont en centimètres.')
    else if(entry!==-1)target.textContent='Demande au collègue de préciser ses repères pour '+row(entry)+' et note la mesure annoncée. '+ask
    else if(check!==-1)target.textContent='À reprendre ensemble pour '+row(check)+' sur cette maquette. '+(check===2?'Vérifiez que le ruban part de la mire et s’arrête au premier bord.':'Vérifiez la façade et la hauteur des deux points. Une diagonale ne donne pas la largeur.')+' Répétez la mesure avant de modifier la fiche.'
    else {
      target.textContent=ask+' Expliquez votre hypothèse, puis comparez-la à la démarche proposée.'
      $('.drill').innerHTML='<details><summary>Voir la démarche</summary><p>'+(side?'En bas, 250 − 250 = 0 cm. En haut, 247 − 250 = −3 cm. Les deux largeurs diffèrent. On ne peut pas dire quel bord est en cause avec ces seules mesures. Quels contrôles demander ?':'Les deux largeurs correspondent aux 300 cm du plan. Depuis l’angle, 84 − 80 = +4 cm. Le bord proche est donc 4 cm plus loin de la mire que prévu. Quelle erreur aurait-on manquée en ne mesurant que la largeur ?')+'</p></details>'
    }
    save()
  }
  for(const field of root.querySelectorAll('input,textarea')){
    field.value=book[field.name]||''
    field.oninput=()=>{book[field.name]=field.value;update()}
  }
  root.querySelectorAll('.tabs button').forEach((b,i)=>b.onclick=()=>notebook(i))
  $('#swap').onclick=()=>notebook(1-side)
  const dialog=$('#erase')
  $('#empty').onclick=()=>dialog.showModal()
  dialog.onclose=()=>{if(dialog.returnValue==='reset'){book={};notebook(0)}}
  update()
}
function render(){
  const route=location.hash.slice(1)
  if(route==='rue'){location.replace('visite.html?v=11#rue');return}
  const id=/^mission-0[1-8]$/.test(route)?Number(route.slice(-1)):0
  if(route==='prise')practice()
  else if(route==='binome')notebook()
  else if(id===3)measure()
  else if(id)task(id,id===2&&new URLSearchParams(location.search).get("etape")==="1"?1:0)
  else home()
  const section=['binome','prise'].includes(route)?route:'missions'
  document.querySelectorAll('.mast a').forEach(a=>{
    if(a.hash==='#'+section)a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  })
  document.title=(titles[id]||({prise:'Prise en main',binome:'Espace binôme'})[section]||'Missions')+' · Déclic Chantier VR'
  root.focus({preventScroll:true})
  if(route==='missions')$('#missions').scrollIntoView()
  else window.scrollTo(0,0)
}
window.onhashchange=render
render()

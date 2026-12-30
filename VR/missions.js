import {methodes} from './demarche.js?v=10'
import {jobs,sites} from './ordre.js?v=31'
import {calculBlocs} from './calcul-blocs.js?v=31'
import {dessins} from './pictogrammes.js?v=31'
import {pageHorsLigne,tenirAJour} from './hors-ligne.js?v=29'
const $ = s=>document.querySelector(s)
const root = $('#app')
const icon = path=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`
const arrow = icon('M4 12h16m-7-7 7 7-7 7')
const vr = icon('M3 6h18l1 10-1 2h-5l-3-3h-2l-3 3H3l-1-2zM7 11h1m8 0h1')
const screen = icon('M3 4h18v13H3zM8 21h8m-4-4v4')
const back = `<a class="back" href="#missions">${icon('M20 12H4m7-7-7 7 7 7')}Toutes les missions</a>`
const plan = 'Declic-Chantier-VR-RDC.pdf?v=12'
const link = (url,txt)=>`<a href="${url}" target="_blank" rel="noopener">${txt}</a>`
const code = id=>String(id).padStart(2,'0')
const titles = ['','S’équiper avant d’intervenir','Du plan au chantier','Combien de blocs ?','','Réceptionner les matériaux','Préparer le mortier','Préparer l’implantation d’un mur','Contrôler la qualité du travail']
const modes = ['','Choix des EPI','Observation en VR ou sur écran','Règle de trois','Plan coté','Bon de livraison','Calcul de volume','Calcul du rang','Compte rendu']
const symbol = (id,size=54)=>`<img src="pictos/${code(id)}.svg" alt="" width="${size}" height="${size}">`
const entry = (kicker,part,accent,intro='')=>`<header><small>${kicker}</small><h1>${part} <span>${accent}</span></h1>${intro?`<p>${intro}</p>`:''}</header>`
const planImage = `<button type="button" class="zoom" aria-label="Agrandir le plan du rez-de-chaussée"><img src="plan-rdc.webp?v=12" alt="Plan coté du rez-de-chaussée. Jardin en haut, rue en bas. Les cotes extérieures sont en centimètres."></button>`
const refs = {
  5:'Livraison fictive. Voir Holcim Belgique, Guide du Maçon, juin 2018, p. 32 et 33.',
  6:'Holcim Belgique, Guide du Maçon, juin 2018, p. 22. Exemple de conversion pour la formation, sans valeur de prescription.',
  7:'Hypothèses propres à cet exercice. Les dimensions et les joints sont fixés pour le calcul.',
  8:'Cas fictif indépendant des façades de la mission 02. Aucune tolérance de chantier n’est fixée ici.'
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
 root.innerHTML=`<header class="overview"><div><small>Maçonnerie &nbsp; / &nbsp; Parcours en binôme &nbsp; / &nbsp; V16</small>
 <h1>Déclic <span>Chantier VR</span></h1>
 <p>Un casque, une tablette. Prenez les décisions à deux, puis échangez les rôles.</p></div>
 <a class="button" href="#mission-01">Commencer le parcours ${arrow}</a></header>
 <section id="missions" class="journey"><div class="row"><h2>Choisir une <span>mission</span></h2>
 <a class="back" href="#prise">Découvrir les commandes ${arrow}</a></div>
 <div class="feature-list">
 ${[
 ['vestiaire.webp?v=29','Le vestiaire et le mannequin','Inspectez les équipements et préparez le mannequin pour le mortier et la découpe d’un bloc.','Fiches de prévention'],
 ['baie.webp?v=17','Le séjour côté jardin','Retrouvez deux cotes manquantes, guidez votre collègue sur le chantier et expliquez les écarts.','Plan et relevés'],
 ['blocs.webp?v=1','Un mur en blocs en train de se monter dans la maison','Mesurez un mur, calculez le nombre de blocs et commandez-les. Trois murs, de plus en plus difficiles.','Page de calcul']
 ].map(([src,alt,body,tools],i)=>`<a class="feature" href="#mission-0${i+1}">
 <div class="photo"><img src="${src}" alt="${alt}"><small>Mission 0${i+1}</small></div>
 <div class="story"><h3>${titles[i+1]}</h3><p>${body}</p><div class="equipment"><span>${vr} Casque VR</span><span>${screen} ${tools}</span><b>${arrow}</b></div></div></a>`).join('')}
 </div>
 <section class="raccourcis" aria-labelledby="raccourcis"><h2 id="raccourcis">Les outils de l’atelier</h2>
 <div>${[
  [10,'Casque et écran','Prise en main','Apprendre les gestes avant la première mission.','Voir les gestes','#prise'],
  [2,'Casque','Visite libre','Faire le tour du chantier, sans consigne.','Visiter le chantier','visite-simple.html?v=16'],
  [8,'Tablette','Espace binôme','Les fiches, le plan et la page de calcul de celui qui guide.','Ouvrir l’espace','#binome'],
  [4,'À imprimer','Plan de la maison','Le rez-de-chaussée et ses cotes, au format A3.','Ouvrir le PDF',plan],
  [11,'Tous les appareils','Sans Internet','Garder toute l’activité dans l’appareil avant l’atelier.','Préparer l’appareil','#sans-internet']
 ].map(([picto,ou,titre,texte,geste,url])=>`<a href="${url}"${url===plan?' target="_blank" rel="noopener"':''}>
 <div>${symbol(picto,42)}<small>${ou}</small></div>
 <h3>${titre}</h3><p>${texte}</p><span>${geste} ${arrow}</span></a>`).join('')}</div>
 </section>
 </section>`
}
function companion(){
 root.innerHTML=`<div class="page">${back}${entry('Tablette ou ordinateur','Espace','binôme','Ouvrez la même mission que votre collègue. Échangez les informations à voix haute. Les deux appareils restent indépendants.')}
 <div class="pair equal trois">${[
  [1,'Consultez les consignes et les documents professionnels pendant que votre collègue examine les équipements.','documents','Fiches de prévention'],
  [4,'Retrouvez les cotes A et B et consignez les mesures annoncées depuis le chantier.','plan','Plan et relevés'],
  [9,'Dessinez le mur que votre collègue décrit, puis trouvez le nombre de blocs avec la règle de trois.','blocs','Page de calcul']
 ].map(([picto,texte,route,nom],i)=>`<article class="panel">
 ${symbol(picto)}<small>Mission 0${i+1}</small><h2>${titles[i+1]}</h2>
 <p>${texte}</p>
 <a href="#${route}" class="button">${nom} ${arrow}</a></article>`).join('')}</div></div>`
}
const briefs={
 1:{titre:['S’équiper','avant d’intervenir'],intro:'Le chef d’équipe vous demande de préparer les équipements de protection individuelle (EPI).',
  etapes:jobs.map(j=>[j.title,j.tablette.mission]),aide:['Comment examiner un EPI ?','Saisis un équipement et tourne-le pour contrôler les deux faces. Lis sa fiche à ton collègue. Dépose-le sur le mannequin puis justifie ce choix.'],
  casque:'Ouvre le vestiaire, puis choisis « Entrer en VR ». Tu peux aussi faire l’exercice sur écran.',page:'vestiaire.html?v=16',ouvrir:'Ouvrir le vestiaire',
  route:'documents',label:'Fiches de prévention',code:'docs-epi.png?v=12',
  ref:'Exercice de préparation. Le binôme ne met aucune machine en route.'},
 2:{titre:['Du plan','au chantier'],intro:'Le chef d’équipe vous demande de contrôler deux baies avant de poursuivre les travaux. Lisez la même consigne et convenez des repères à utiliser.',
  etapes:sites.map(s=>[s.name,s.brief]),aide:['Vocabulaire de chantier','Une baie est une ouverture. Ses tableaux sont les faces latérales qui l’encadrent. Une cote hors tout donne la longueur totale. Sur la maquette, la mire rouge et blanche matérialise l’angle de la dalle.'],
  casque:'Ouvre le chantier, puis choisis « Entrer en VR ». Tu démarres dans la rue. Suis les indications de ton collègue.',page:'mesure.html?v=16&amp;depart=rue',ouvrir:'Ouvrir le chantier',
  route:'plan',label:'Plan et relevés',code:'binome.png?v=12',
  ref:'<b>Source :</b> Forem Formation / Construform, Lecture de plans bâtiments, p. 3 à 9, 16 et 20. Les écarts de la maquette sont pédagogiques.'},
 3:{titre:['Combien','de blocs ?'],intro:'Il reste trois murs à monter. Le chef d’équipe vous demande combien de blocs il faut.',
  etapes:[
   ['Mesurer','Au mur 1, relie les repères deux par deux. Aux autres murs, choisis ce qu’il faut mesurer. Annonce chaque mesure.'],
   ['Calculer','Sur la tablette, dessine le mur que ton collègue décrit. Note les mesures. Trouve le nombre de blocs avec la règle de trois.'],
   ['Monter','Dans le casque, entre le nombre annoncé. Le panneau dit si le mur est fini, pas fini, ou s’il y a trop de blocs.'],
   ['Expliquer','Cherchez ensemble d’où vient l’écart et recommencez. Échangez les rôles pour le mur suivant.']],
  aide:['Pourquoi la règle de trois ?','Chaque mètre carré (m²) de mur demande le même nombre de blocs. Si tu sais combien il en faut pour une surface, tu peux le trouver pour une autre.'],
  casque:'Ouvre le chantier, puis choisis « Entrer en VR ». Tu arrives face au premier mur. Le panneau à sa droite te guide.',page:'blocs.html?v=16',ouvrir:'Ouvrir le chantier',
  route:'blocs',label:'Page de calcul',code:'blocs.png?v=1',
  ref:'Exercice de calcul. Les dimensions comprennent les joints. Pas de réserve pour la casse et les coupes.'}
}
function brief(id){
 const m=briefs[id]
 root.innerHTML=`<div class="page">${back}${entry('Mission 0'+id+'   /   En binôme',...m.titre,m.intro)}
 <div class="pair briefing"><article class="panel"><h2>Consigne commune</h2>
 ${m.etapes.map(([titre,texte],i)=>`<div class="step"><b>${i+1}</b><div><h3>${titre}</h3><p>${texte}</p></div></div>`).join('')}
 <details class="clue"><summary>${m.aide[0]}</summary><p>${m.aide[1]}</p></details>
 </article><aside><div class="box roles"><h2>${vr} Dans le casque</h2>
 <p>${m.casque}</p>
 <a class="button" href="${m.page}">${m.ouvrir} ${arrow}</a>
 </div><div class="panel partner"><div><h2>${screen} Sur la tablette</h2><p>Scanne le code ou ouvre le lien. Guide ton collègue à voix haute.</p>
 <a class="back" href="#${m.route}">${m.label} ${arrow}</a></div>
 <img src="${m.code}" alt="Code QR vers la fiche du binôme"></div></aside></div>
 <p class="ref lisible">${m.ref}</p></div>`
}
const SPF='https://emploi.belgique.be/fr/themes/bien-etre-au-travail/protection-collective-et-individuelle/equipements-de-protection'
const duo=icon('M8.500 4.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7ZM2 20v-1a6.500 6 0 0 1 13 0v1M16.500 5.500a3 3 0 0 1 0 6M17 14a5 5 0 0 1 5 5v1')
const feuille=icon('M6 3h8l5 5v13H6ZM14 3v5h5M9 13h7M9 17h5')
const bas=icon('M12 5v14m-6-6 6 6 6-6')
const signes={ecran:screen,casque:vr,duo,feuille}
const aDeux=[['ecran','Lis les protections à ton collègue.'],['casque','Il les cherche et décrit leur état.'],['duo','Décidez ensemble et dites pourquoi.']]
function documents(index=0){
 const job=jobs[index],t=job.tablette
 const pieces=[['Fiche du poste '+job.fiche.id,job.fiche.tache+' · '+job.fiche.matiere,job.fiche.consigne],...job.docs.map(([titre,a,b,source,url],i)=>[t.documents[i],a,b,source,url])]
 const liens=job.docs.filter(x=>x[4]).map((x,i)=>link(x[4],t.sources[i])).concat(link(SPF,'SPF Emploi, équipements de protection'))
 root.innerHTML=`<div class="page fiche"><div class="tete"><h1>${t.titre[0]} <span>${t.titre[1]}</span></h1>
 <div class="pas" role="group" aria-label="Fiche à lire">${['Accès','Mortier','Découpe'].map((txt,i)=>`<button type="button" aria-pressed="${i===index}"><b>${i+1}</b>${txt}</button>`).join('')}</div></div>
 <section class="consigne"><small>La consigne</small><ol class="l${t.consigne.length}">${t.consigne.map((c,i)=>`<li><b>${i+1}</b>${c}</li>`).join('')}</ol></section>
 <div class="dangers n${t.dangers.length}">${t.dangers.map(([a,nom,note,b,epi,modele],i)=>`<div><div class="risque">${dessins[a]}<p><b>${nom}</b>${note?`<span>${note}</span>`:''}</p></div>${b?`<div class="epi"><i>${bas}</i>${dessins[b]}<p><b>${epi}</b><span>${modele}</span></p></div>`:`<div class="epi vide"><i>${bas}</i><em aria-hidden="true">?</em><p><b>Quelle protection ?</b>${t.chercher[i]?`<span>${t.chercher[i]}</span>`:''}</p></div>`}</div>`).join('')}</div>
 <div class="duo"><div class="box">${(t.aDeux||aDeux).map(([signe,txt])=>`<p>${signes[signe]}${txt}</p>`).join('')}</div>
 <div class="discuter"><small>À discuter ensemble</small><p>${t.question[0]}</p><div class="choix2"><button type="button">Oui</button><button type="button">Non</button></div><p class="reponse" aria-live="polite" hidden>${t.question[1]}</p></div></div>
 <div class="pieces"><small>Les documents</small>${pieces.map(([nom],i)=>`<button type="button" data-piece="${i}">${feuille}${nom}</button>`).join('')}</div>
 <p class="ref lisible"><b>Sources :</b> ${liens.join(' · ')}. Exercice fictif. Sur un vrai chantier, demandez au responsable de la prévention.</p>
 <dialog class="piece"></dialog></div>`
 root.querySelectorAll('.pas button').forEach((el,i)=>el.onclick=()=>{documents(i);scrollTo(0,0)})
 const [oui,non]=root.querySelectorAll('.choix2 button')
 for(const b of[oui,non])b.onclick=()=>{oui.setAttribute('aria-pressed',b===oui);non.setAttribute('aria-pressed',b===non);$('.reponse').hidden=false}
 const d=$('.piece')
 root.querySelectorAll('[data-piece]').forEach(b=>b.onclick=()=>{
  const [nom,a,c,source,url]=pieces[b.dataset.piece]
  d.innerHTML=`<h2>${nom}</h2><p>${a}</p>${c?`<p>${c}</p>`:''}${url?`<p class="ref">Adapté de ${link(url,source)} ↗</p>`:''}<div class="actions"><button type="button" class="button">Fermer</button></div>`
  d.querySelector('button').onclick=()=>d.close();d.showModal()
 })
}
function practice(){
  root.innerHTML=`<div class="page">${back}${entry('Prise en main','Découvrir le','chantier','Choisis ton support pour te familiariser avec les commandes avant la première mission.')}
    <div class="pair"><article class="box"><img src="portail.webp?v=17" alt="Accès du chantier depuis la rue">
    <h2>Se déplacer et observer</h2><p>Sur écran, fais glisser la vue et utilise le disque pour avancer. Dans le casque, pousse le joystick gauche, vise le sol et relâche sur le cercle vert. Le joystick droit te fait tourner par pas de 30°. Pour sortir, regarde la montre à ton poignet gauche, vise « Quitter la VR » et valide avec la gâchette.</p>
    <div class="actions"><a class="button" href="visite.html?v=16">${screen} Sur écran</a><a class="button alt" href="visite-simple.html?v=16">${vr} Dans le casque</a></div></article>
    <article class="box"><img src="joints.webp?v=17" alt="Bloc creux sur la palette, à gauche du muret"><h2>Manipuler un bloc</h2><p>Saisis le bloc sur la palette, tourne-le puis relâche-le sur le muret. Recommence librement pour trouver une position stable.</p>
    <div class="actions"><a class="button" href="pc.html?v=16">${screen} Sur écran</a><a class="button alt" href="vr.html?v=16">${vr} Dans le casque</a></div></article></div></div>`
}
function task(id,step=0){
  const list=scenarios[id],q=list[step],last=step===list.length-1
  const support=methodes[id][step]
  const prefix=`Atelier ${code(id-4)} &nbsp; / &nbsp; ${modes[id]}`
  const movable=id===7&&step===1
  const split=titles[id].indexOf(' ')
  const extra=id===7?'<a class="button alt" href="vr.html?v=16">Manipuler un bloc</a>':''
  const note=id===8?`<section class="draft"><label>Ton message au chef d’équipe<textarea rows="3" maxlength="510" placeholder="Formule d’abord ton propre constat."></textarea></label><p>Tu peux aussi le dire à ton collègue. Après la comparaison, reprends ton message si nécessaire.</p>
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
    <p>${q.ask}</p>${q.extra||''}${note}
    <div class="workarea" ${note?'hidden':''}>
    ${id===8?'<p>Quelle formulation est la plus utile au chef d’équipe ?</p>':''}${question}
    <details class="clue"><summary>Un indice pour avancer</summary><p>${support.piste}</p></details>
    <div class="feedback" aria-live="polite" tabindex="-1" hidden></div>
    <div class="actions"><button type="submit" class="button" ${q.values||movable?'':'disabled'}>${movable?'Contrôler la position':'Vérifier mon raisonnement'}</button>${extra}</div>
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
      <div class="oral"><b>À expliquer au binôme</b>${support.oral}</div>`
    const again=`<button class="button alt" id="again" type="button">${guided?'Refaire cet essai':'Reprendre l’atelier'}</button>`
    $('.quiz .actions').innerHTML=last?
      `<a class="button" href="${id===8?'#missions':'#atelier-'+code(id-3)}">${id===8?'Toutes les missions':'Atelier '+code(id-3)} ${arrow}</a>${extra}${again}`:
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
  d.innerHTML=`<div class="row"><button class="button soft" aria-pressed="false">Agrandir les cotes</button><button class="button alt">Fermer</button></div><div class="scroller"><img src="plan-rdc.webp?v=12" alt="Rez-de-chaussée, cotes en centimètres"></div>`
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
const key='df.declic.v12.releves'
let book={}
try{book=JSON.parse(sessionStorage.getItem(key))||{}}catch{}
function notebook(side=book.side===1?1:0){
  const job=sites[side], n='dim'+side
  const rows=['Entre tableaux · bas','Entre tableaux · haut','Angle → tableau'], names=sites.map(site=>site.name)
  const unlocked=()=>book[n+'ok']===true
  root.innerHTML=`<div class="page workspace"><a class="back" href="#binome">‹ &nbsp; Espace binôme</a>
    ${entry('Mission 02   /   Tablette','Du plan','au chantier',job.brief)}
    <div class="pair"><div class="box plan"><div class="row"><h2>Plan du rez-de-chaussée</h2>${link(plan,'PDF A3 · 1/50')}</div>${planImage}<span>Touche le plan pour agrandir les cotes.</span>
    <details class="clue"><summary>Repères et vocabulaire</summary><p>Un tableau est une face latérale de l’ouverture. La mire rouge et blanche matérialise l’angle de dalle. Sur le plan, la rue est en bas. Face à la façade jardin, la gauche et la droite sont inversées par rapport au plan.</p></details></div>
    <section class="panel log"><div class="tabs">${names.map((name,i)=>`<button aria-pressed="${side===i}">${name}</button>`).join('')}</div>
    <form id="calculate">
      <small>1 · Préparer le contrôle</small><h2>Retrouver la cote ${job.letter}</h2>
      <p class="sub">Expliquez votre calcul au collègue dans le casque. Demandez-lui de reformuler les points de départ et d’arrivée avant de vérifier sur place.</p>
      <label>Calcul ou raisonnement (facultatif)<textarea name="reason${side}" maxlength="260" rows="2" placeholder="Longueur hors tout, segments connus…"></textarea></label>
      <div class="answer"><label>Cote ${job.letter} <input required inputmode="decimal" maxlength="7" name="${n}" autocomplete="off"> cm</label><button class="button">Vérifier</button></div>
      <div id="advice" class="feedback" aria-live="polite" hidden></div>
      <details class="clue"><summary>Un indice</summary><p>${job.clue}</p>
      <details><summary>Décomposer le calcul</summary><p>${job.chain} Identifiez chaque terme sur le dessin et expliquez votre démarche avant de continuer.</p></details></details>
    </form>
    <div id="report" hidden>
      <p class="sub"><strong>Cote ${job.letter} prévue au plan · ${job.value} cm</strong> &nbsp; <button id="review" class="back">Revoir le calcul</button></p>
      <small>2 · Confronter au terrain</small><p class="sub">Faites préciser chaque point de mesure. Le collègue annonce ses relevés à voix haute. Toutes les valeurs sont en cm.</p>
      <table><thead><tr><th>Mesure</th><th>Plan</th><th>Relevé</th><th>Écart</th></tr></thead>
      <tbody>${rows.map((name,i)=>`<tr><td>${name}</td>${['Plan','Relevé'].map((t,j)=>`<td><input inputmode="decimal" maxlength="6" autocomplete="off" name="f${side}${i}${j}" aria-label="${t} · ${name} en cm"></td>`).join('')}<td><output>—</output></td></tr>`).join('')}</tbody></table>
      <p class="sub">Écart = relevé − cote prévue. ${job.debrief}</p>
      <details class="clue discuss"><summary>Interpréter nos mesures</summary><p class="deduce"></p><div class="drill"></div></details>
      <label>Message au chef d’équipe<textarea name="note${side}" rows="2" maxlength="500" placeholder="Baie, écart constaté, contrôle demandé…"></textarea></label>
      <div id="follow" hidden><div class="oral"><b>Bilan des deux façades</b><p>Comparez les anomalies. Expliquez ce que vos mesures permettent de conclure et ce qui reste à vérifier.</p><a class="back" href="#mission-03">Passer à la mission 03 ${arrow}</a></div></div>
    </div>
    <div class="actions"><button class="button soft" id="swap">${side?'Revoir le jardin':'Passer au garage'} ${arrow}</button><button id="empty">Effacer les deux relevés</button></div>
    </section></div><p class="ref" id="save">Le casque et la tablette sont indépendants. Les calculs et relevés restent dans cet onglet. Efface-les avant le binôme suivant.</p>
    <dialog aria-label="Effacer les relevés" id="erase"><p>Effacer les calculs, les mesures et les messages des deux façades pour le prochain binôme ?</p><form method="dialog" class="actions"><button class="button alt" value="cancel">Annuler</button><button class="button" value="reset">Tout effacer</button></form></dialog></div>`
  function stage(){
    $('#report').hidden=!unlocked()
    $('#calculate').hidden=unlocked()
  }
  $('#calculate').onsubmit=e=>{
    e.preventDefault()
    const field=e.target.elements[n], raw=field.value.trim().replace(',','.')
    if(!/^\d+(\.\d+)?$/.test(raw)||Number(raw)!==job.value){
      $('#advice').hidden=false
      $('#advice').textContent=Number(raw)===job.value/100?'La valeur demandée est en centimètres. Comment convertir des mètres en centimètres ?':'En ajoutant votre cote aux segments connus, retrouvez-vous exactement les 1 100 cm de la façade ? Vérifiez aussi les ouvertures.'
      field.select()
      return
    }
    book[n]=field.value
    book[n+'ok']=true
    stage();update()
  }
  $('#review').onclick=()=>{book[n+'ok']=false;stage();$('#advice').hidden=true;save()}
  stage()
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

    const reference=side?[250,250,60]:[300,300,80]
    const observed=side?[250,247,60]:[300,300,84]
    const bad=readings.findIndex(([p])=>!Number.isFinite(p))
    const entry=readings.findIndex(([,m])=>!Number.isFinite(m))
    const wrongPlan=readings.findIndex(([p],i)=>p!==reference[i])
    const check=readings.findIndex(([,m],i)=>m!==observed[i])
    const ask=side?'Les largeurs du haut et du bas racontent-elles la même chose ?':'Si les deux largeurs sont égales, quelle autre mesure permet de situer l’ouverture ?'
    book['ok'+side]=check===-1&&wrongPlan===-1
    $('#follow').hidden=!(book.ok0&&book.ok1&&book.dim0ok&&book.dim1ok)
    const target=$('.deduce')
    const row=i=>'« '+rows[i]+' »'
    $('.drill').replaceChildren()
    if(bad!==-1)target.textContent='Commence par la colonne Plan. Pour '+row(bad)+', suis les deux traits de cote depuis les points choisis. Le dessin donne la même largeur de référence pour le bas et le haut.'
    else if(wrongPlan!==-1)target.textContent='Reprends la cote lue ou calculée pour '+row(wrongPlan)+'. '+(wrongPlan===2?'Pars de l’angle de la dalle jusqu’au premier bord de l’ouverture.':'Suis les deux traits qui encadrent la baie. Les cotes sont en centimètres.')
    else if(entry!==-1)target.textContent='Demande au collègue de préciser ses repères pour '+row(entry)+' et note la mesure annoncée. '+ask
    else if(check!==-1)target.textContent='À reprendre ensemble pour '+row(check)+' sur cette maquette. '+(check===2?'Vérifiez que le ruban part du trait jaune de la mire et s’arrête au bord le plus proche. Notez la distance affichée par le ruban.':'Vérifiez la façade et la hauteur des deux points. Une diagonale ne donne pas la largeur.')+' Répétez la mesure avant de modifier la fiche.'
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
  $('#empty').onclick=()=>{dialog.returnValue='';dialog.showModal()}
  dialog.onclose=()=>{if(dialog.returnValue==='reset'){book={};notebook(0)}}
  update()
}
function render(){
  const route=location.hash.slice(1)
  if(route==='rue'){location.replace('visite.html?v=16#rue');return}
  const atelier=/^atelier-0[1-4]$/.test(route)
  const id=atelier?Number(route.slice(-1))+4:/^mission-0[1-8]$/.test(route)?Number(route.slice(-1)):0
  if(route==='prise')practice()
  else if(route==='binome')companion()
  else if(route==='sans-internet')pageHorsLigne(root,{entry,back})
  else if(route==='documents')documents()
  else if(route==='plan')notebook()
  else if(route==='blocs')calculBlocs(root,{entry,arrow})
  else if(id&&id<5)brief(briefs[id]?id:2)
  else if(id)task(id)
  else home()
  const section=route==='prise'||route==='sans-internet'?route:['plan','documents','blocs','binome'].includes(route)?'binome':'missions'
  document.querySelectorAll('.mast a').forEach(a=>{
    if(a.hash==='#'+section)a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  })
  document.title=(titles[id]||({prise:'Prise en main',binome:'Espace binôme','sans-internet':'Sans Internet'})[section]||'Missions')+' · Déclic Chantier VR'
  root.focus({preventScroll:true})
  if(route==='missions')$('#missions').scrollIntoView()
  else window.scrollTo(0,0)
}
window.onhashchange=render
render()
tenirAJour().catch(e=>console.warn('Copie sans Internet non mise à jour',e))

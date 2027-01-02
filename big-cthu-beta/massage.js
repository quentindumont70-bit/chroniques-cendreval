'use strict';
const $=id=>document.getElementById(id);
const lessons=[
 ['ask','Poser le cadre',4,'Définir une limite avant de commencer.',
 ['Lave et sèche tes mains. Retire bagues et montre, garde les ongles courts.','Propose une seule zone, par exemple la main, et une durée. Demande quelles zones resteront exclues.','Choisissez un mot et un geste d’arrêt. Répète la limite avec tes mots. Attends un oui explicite.'],
 'Le mot « bras » ne précise pas si la main est incluse. Demande séparément.','Prendre le silence pour un accord ou négocier un refus.','Répète la conversation sans toucher.','Je peux accueillir un non et interrompre le geste immédiatement.'],
 ['posture','Installer deux personnes',5,'Trouver une position stable qui ne tire ni sur le dos ni sur le poignet.',
 ['Asseyez-vous face à une table stable, pieds au sol. Pose une serviette pliée sous le bras reçu.','Rapproche la chaise et relâche les épaules. Vérifie que le bras repose sans effort.','Fais le mouvement dans l’air. Si ton poignet casse, ajuste ta hauteur ou rapproche le support.'],
 'Les doigts, le poignet et l’avant-bras restent dans le même prolongement.','Se pencher depuis les épaules, laisser la main reçue pendre.','Travaille avec un coussin à la place du bras.','Je peux déplacer mes mains sans crisper les épaules.'],
 ['breath','Respirer sans diriger',3,'Observer le souffle sans imposer de cadence.',
 ['Pose tes mains sur tes propres cuisses. Observe trois respirations ordinaires.','À chaque expiration, remarque si tes doigts se serrent et desserre-les.','Demande si le silence convient ou si quelques mots aident à se repérer.'],
 'La poitrine et le ventre bougent naturellement. On les observe sur soi, sans y poser les mains sur autrui.','Chercher à synchroniser les souffles ou retenir sa respiration.','Observe une seule expiration.','Je peux garder un souffle libre même quand mon attention change.'],
 ['palm','Accueillir la main',4,'Faire sentir une présence stable sans saisir.',
 ['Propose de laisser la main ouverte sur la serviette. Ne retourne pas le poignet toi-même.','Après accord, pose le milieu de ta paume sur la paume reçue. Laisse tes doigts souples.','Demande « Plus léger, pareil ou pause ? ». Pour alléger, commence par retirer la main.'],
 'La paume est la surface entre les doigts et le pli du poignet. Ne pousse pas sur les articulations.','Enfermer la main, écarter ou tirer les doigts.','Teste d’abord sur ta propre paume.','Je sais établir et retirer le contact sans agripper.'],
 ['weight','Doser une pression légère',4,'Distinguer effleurement et contact posé.',
 ['Sur ton propre avant-bras vêtu, effleure le tissu avec toute la paume.','Pose la main sans incliner ton buste. Compare les deux sensations et reviens au plus léger.','À deux, demande avant de modifier le contact. À la moindre gêne, retire la main.'],
 'Le plat de la main répartit le contact sur une zone plus large que la pointe du pouce.','Enfoncer le pouce, chercher un point sensible ou dépasser le confort demandé.','Alterne main en l’air et simple contact.','Je distingue deux contacts doux et sais alléger immédiatement.'],
 ['glide','Tracer un glissé court',5,'Déplacer une paume sans tirer le tissu.',
 ['Demande un accord pour le milieu de l’avant-bras couvert et soutenu.','Glisse de quelques centimètres vers la main, puis soulève ta paume. Arrête avant le poignet.','Demande si le tissu accroche. Si oui, choisis un contact immobile.'],
 'Repère le milieu entre le coude et le poignet. Reste sur la partie souple, loin des reliefs osseux.','Frotter en va-et-vient ou traverser un pli articulaire.','Trace le chemin sur une manche posée à plat.','Je sais terminer le trajet avant l’articulation sans friction.'],
 ['shoulders','Suivre la ligne des épaules',5,'Accompagner une épaule sans comprimer le cou.',
 ['La personne reste assise, avant-bras soutenus. Place-toi de biais pour pouvoir lui parler.','Avec son accord, effleure le vêtement au milieu du dessus de l’épaule, loin du cou.','Avance un peu vers l’extérieur et lève la main avant la pointe de l’épaule. Redemande avant de changer de côté.'],
 'Reste entre la base du cou et la pointe osseuse, sans toucher ces deux extrémités.','Pincer, pétrir ou passer sur le devant du cou.','Montre le trajet à distance et fais-le valider.','Je peux situer les deux limites du trajet sans palper.'],
 ['back','Se repérer dans le dos',5,'Garder un trajet latéral très court et confortable.',
 ['Propose une position assise, bras soutenus et dos vêtu. Demande quelle zone est acceptée.','Montre le trajet dans l’air, d’un seul côté du dos. En cas de doute sur le repère, reste sans contact.','Après un oui, effleure une petite surface souple sous l’omoplate, vers le haut. Termine avant le bord osseux.'],
 'La colonne reste hors trajet. Les omoplates forment des reliefs au haut du dos. Évite aussi les côtes saillantes et les lombaires.','Appuyer de part et d’autre de la colonne ou chercher à défaire un nœud.','Dessine le trajet sur le schéma avec le doigt.','Je sais nommer les zones exclues et renoncer si le trajet est incertain.'],
 ['legs','Jambes et pieds au repos',5,'Proposer deux contacts distincts sans mobiliser la jambe.',
 ['Vérifie les précautions. En présence de douleur, gonflement, inflammation ou varices sur le trajet, renonce.','La jambe est posée sur un support. Propose une main immobile très légère sur le côté vêtu, loin du genou et de la cheville.','Retire la main. Demande séparément pour le pied. Si oui, effleure la chaussette au milieu du bord externe.'],
 'Évite le creux derrière le genou, la crête du tibia, la cheville et le tendon derrière le talon.','Pétrir le mollet, serrer la jambe ou tirer les orteils.','Reste sur la chaussette ou mime le geste sans toucher.','Je peux expliquer quand renoncer au massage de la jambe.'],
 ['forearm','Présence tantrique',6,'Porter attention à une sensation à la fois, sans objectif de résultat.',
 ['Choisissez une pratique sans contact ou sur la manche. Convenez de la distance qui vous convient.','Observe tour à tour la chaleur de tes propres mains, le poids de tes pieds puis le son de ton souffle.','Avec accord, pose la paume sur le milieu de la manche ou reste à distance. Après deux souffles, demande si vous continuez.'],
 'Le bras reste soutenu. Le contact éventuel se limite à la partie large de l’avant-bras couvert.','Imposer le regard, demander une sensation précise ou confondre immobilité et accord.','Garde les mains sur tes propres genoux pendant tout l’exercice.','Je sais proposer une expérience sensorielle complète sans toucher.'],
 ['lift','Relier deux gestes',4,'Introduire une pause et obtenir un nouvel accord à chaque transition.',
 ['Annonce la fin du geste et ralentis sur les derniers centimètres.','Lève la main. Laisse une respiration libre avant de proposer une autre zone.','Nomme précisément le prochain geste. Si la réponse est hésitante, termine ici.'],
 'La main se déplace dans l’air pour franchir une articulation.','Maintenir une main en appui pendant la question ou accélérer pour finir à temps.','Répète deux transitions sur une serviette.','Je peux changer de rythme en laissant un vrai temps de réponse.'],
 ['close','Conclure et écouter',3,'Faire une place au retour sans chercher de validation.',
 ['Préviens que le geste se termine. Relève les deux mains et recule légèrement.','Demande « Comment te sens-tu ? » puis « Que changerais-tu ? ». Accueille aussi le choix de ne pas répondre.','Remercie la personne. En cas de douleur ou engourdissement, ne reprends pas et demande un avis de santé.'],
 'Laisse chacun replacer ses bras et ses mains à son rythme, sans manipuler les articulations.','Recommencer pour corriger une gêne ou demander de justifier un arrêt.','Répète une fin de séance en deux phrases.','Je sais terminer sans reprendre le contact et écouter le retour.']
];
const levels=['Installer la confiance','Affiner le toucher','Pratique tantrique et écoute'];
const plans=[
 ['Mains et avant-bras','Une première pratique assise, sur une serviette pliée.',[
  [2,'ask','Avant le contact','Mains propres, avant-bras soutenus, poignets confortables. Demande un oui pour la paume et convenez du mot « stop ».'],
  [3,'palm','Poser la paume','Sans serrer, pose doucement ta paume sur la main ouverte. Demande « Plus léger, pareil ou pause ? ». Alterne repos et contact si souhaité.'],
  [3,'glide','Changer de zone','Lève la main. Demande un nouvel accord pour l’avant-bras vêtu. Si oui, glisse de quelques centimètres puis relève la paume.'],
  [2,'close','Refermer la séance','Garde les mains levées puis en retrait. Demande si tout est confortable et écoute le retour, sans reprendre le contact.']
 ]],
 ['Épaules et haut du dos','Une pratique sur vêtements, en position assise. Le dos reste facultatif.',[
  [4,'posture','Préparer les appuis','Installe les avant-bras sur un support. Convenez du mot arrêt et des zones permises. Respirez librement.'],
  [6,'shoulders','Une épaule à la fois','Avec accord, effleure du milieu de l’épaule vers l’extérieur. Lève la main, marque des pauses et renouvelle l’accord avant de changer de côté.'],
  [6,'back','Un trajet latéral','Demande si le dos est souhaité. Si oui, effleure le vêtement sur un court trajet latéral. Au moindre doute sur les repères, reste dans l’air.'],
  [4,'close','Revenir au repos','Retire tes mains. Laisse chacun se réinstaller et demande ce qui serait à ajuster.']
 ]],
 ['Présence tantrique','Au choix, entièrement sans contact ou sur une manche. Chacun garde son propre rythme.',[
  [5,'ask','Choisir la distance','Fixez vos limites, la distance, le signal d’arrêt et le choix de parler ou de rester en silence. Chacun garde les mains sur soi.'],
  [8,'breath','Observer le souffle','Remarque le poids de tes pieds et la chaleur des mains. Laisse passer quelques respirations ordinaires, puis demande si la suite convient.'],
  [12,'forearm','Alterner présence et repos','Sans contact, remarque un son puis une sensation dans tes mains. Ou, après un oui explicite, pose brièvement la paume sur la manche. Reviens au repos. Demande avant chaque reprise.'],
  [5,'close','Écouter le retour','Garde les mains à distance. Laisse un moment calme, puis propose un échange sans obligation de parler.']
 ]]
];

const key='big-cthu-massage-skills-v1';
const ticks=[];
function readSkills(){
 const raw=localStorage.getItem(key);
 const saved=raw===null?[]:JSON.parse(raw);
 if(!Array.isArray(saved)||saved.some(i=>!Number.isInteger(i)||i<0||i>=lessons.length))throw Error();
 return new Set(saved);
}
function syncSkills(){
 try{
  const saved=readSkills();
  ticks.forEach((box,i)=>box.checked=saved.has(i));
  $('storage').textContent='';
 }catch{
  $('storage').textContent='Progression indisponible. Les leçons restent accessibles et les coches sont temporaires.';
 }
 score();
}
function score(){
 const n=ticks.filter(t=>t.checked).length;
 $('progress').value=n;
 $('score').textContent=n+' / '+lessons.length;
 ticks.forEach(t=>t.closest('details').querySelector('summary span').textContent=t.checked?'✓':t.dataset.number);
}
lessons.forEach(([art,title,min,goal,steps,anatomy,error,simple,skill],i)=>{
 if([0,4,9].includes(i)){
  const heading=document.createElement('h3');
  const level=[0,4,9].indexOf(i);
  heading.textContent=(level+1)+' · '+levels[level];
  $('lessons').append(heading);
 }
 const el=document.createElement('details');
 el.innerHTML=`<summary><span></span>${title}<small>${min} min</small></summary>
 <div class="sheet"><div>${massageFigure(art)}<p><b>Repère.</b> ${anatomy}</p></div>
 <div><p><b>Objectif.</b> ${goal}</p><ol>${steps.map(s=>'<li>'+s+'</li>').join('')}</ol>
 <p><b>À éviter.</b> ${error}</p><p><b>Pour débuter.</b> ${simple}</p></div>
 <label><input type="checkbox" data-number="${String(i+1).padStart(2,'0')}">${skill}</label></div>`;
 $('lessons').append(el);
 const box=el.querySelector('input');
 ticks.push(box);
 box.addEventListener('change',()=>{
  score();
  try{
   const saved=readSkills();
   if(box.checked)saved.add(i);else saved.delete(i);
   localStorage.setItem(key,JSON.stringify([...saved]));
   syncSkills();
  }catch{$('storage').textContent='Coche temporaire, enregistrement impossible.'}
 });
});
syncSkills();
window.addEventListener('storage',event=>{if(event.key===key||event.key===null)syncSkills()});
window.addEventListener('pageshow',event=>{if(event.persisted)syncSkills()});
$('reset').onclick=()=>{
 if(!confirm('Effacer les coches de l’École Massage sur ce navigateur ?'))return;
 try{localStorage.removeItem(key);syncSkills()}catch{$('storage').textContent='Impossible de réinitialiser la progression.'}
};

const guide=$('guide');
let selected,phase,remaining,deadline,interval;
function choose(i){
 selected=plans[i];
 const [title,intro,steps]=selected;
 [...$('lengths').children].forEach((btn,n)=>btn.setAttribute('aria-pressed',String(n===i)));
 $('planTitle').textContent=title;
 $('planIntro').textContent=intro;
 $('start').textContent='Commencer · '+steps.reduce((n,s)=>n+s[0],0)+' min';
 $('preview').innerHTML=steps.map(([m,art,label,copy],j)=>`<article class="step"><h4>${j+1}. ${label} · ${m} min</h4>${massageFigure(art)}<p>${copy}</p></article>`).join('');
}
for(const btn of $('lengths').children)btn.onclick=()=>choose(Number(btn.dataset.plan));
choose(0);
function cancelTick(){
 clearInterval(interval);
 interval=null;
}
function tick(){
 remaining=Math.max(0,deadline-performance.now());
 const secs=Math.ceil(remaining/1000);
 $('clock').textContent=[Math.floor(secs/60),secs%60].map(n=>String(n).padStart(2,'0')).join(':');
 if(!remaining){
  cancelTick();
  $('pause').disabled=true;
  $('notice').textContent=phase===3?'Fin de séance. Retire les mains et reste à l’écoute.':'Temps écoulé. Retire tes mains et redemande l’accord avant de continuer.';
 }
}
function resume(){
 deadline=performance.now()+remaining;
 $('pause').textContent='Pause';
 $('notice').textContent='Stop, silence ou gêne → retire les mains et arrête.';
 interval=setInterval(tick,250);
 tick();
}
function pause(){
 if(!interval)return;
 tick();
 cancelTick();
 if(remaining){
  $('pause').textContent='Reprendre';
  $('notice').textContent='En pause. Lève les mains. Demande l’accord avant de reprendre.';
 }
}
$('pause').onclick=()=>interval?pause():resume();
function focusTitle(){
 guide.scrollTop=0;
 $('phase').focus({preventScroll:true});
}
$('start').onclick=()=>{
 phase=-1;
 $('clock').textContent='';
 $('pause').hidden=true;
 $('phaseCount').textContent=selected[0];
 $('phase').textContent='Avant de commencer';
 $('instruction').innerHTML='<p>Vérifiez ensemble les précautions. Chacun peut refuser, faire une pause ou arrêter à tout moment.</p>'+'<p>'+$('limits').innerHTML+'</p><p>'+$('urgent').innerHTML+'</p>';
 $('notice').textContent='Réservé aux adultes sobres, éveillés et librement volontaires. Confirmez vos limites et votre signal d’arrêt.';
 $('next').textContent='Accord confirmé · Démarrer';
 guide.showModal();
 focusTitle();
};
$('next').onclick=()=>{
 cancelTick();
 if(phase===3){guide.close();return}
 const [minutes,art,title,copy]=selected[2][++phase];
 $('phaseCount').textContent='Étape '+(phase+1)+' sur 4 · '+minutes+' min';
 $('phase').textContent=title;
 $('instruction').innerHTML=massageFigure(art)+'<p>'+copy+'</p>';
 $('next').textContent=phase===3?'Terminer':'Accord renouvelé · Étape suivante';
 $('pause').hidden=false;
 $('pause').disabled=false;
 remaining=minutes*60000;
 resume();
 focusTitle();
};
$('stop').onclick=()=>guide.close();
guide.addEventListener('close',()=>{cancelTick();$('start').focus({preventScroll:true})});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('pagehide',()=>{cancelTick();if(guide.open)guide.close()});

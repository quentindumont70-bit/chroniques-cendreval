/* La Binch · terrain Forever. Des spots conseillés, pas des records de rendement. */
(() => {
'use strict';
const db = 'https://azeroth.wiki/fr/forever/';
const mats = {
 'leger':['Cuir léger','Tarides · Trotteurs des plaines fugitifs','52,8 / 26,1 · niv. 12–13 · Dépeçage 10 à 15. Autour de La Croisée, bêtes neutres ; prends aussi les peaux légères.','carte/les-tarides/trotteur-des-plaines-fugitif'],
 'moyen':['Cuir moyen','Mille pointes · Traqueurs des combes','42,0 / 44,2 · niv. 25–26 · Dépeçage 125 à 130. Boucle au nord-ouest de Librevent. Dès 140–145, Haut-perchoir donne davantage de cuir moyen par dépeçage sur la fiche.','#page-mille-pointes'],
 'lourd':['Cuir lourd','Strangleronce · Panthères Ombregueule','40,5 / 35,7 · niv. 37–38 · Dépeçage 185 à 190. Combine avec Maîtrise de la chasse à la panthère.','carte/vallee-de-strangleronce/panthere-ombregueule'],
 'epais':['Cuir épais','Tanaris · Pétrificateurs Peau-de-verre','33,7 / 69,0 · niv. 48–49 · Dépeçage 240 à 245. Les basilics de Gadgetzan sont une option plus tôt.','creatures/petrificateur-peau-de-verre'],
 'robuste':['Cuir robuste','Un’Goro · Ravasaure et ravasaure coureur','Commence vers 60,8 / 74,3 · niv. 48–49 pour le ravasaure · Dépeçage 240 à 245. Boucle au sud-est, avec du cuir épais en prime.','carte/cratere-d-un-goro/ravasaure'],
 'peau-legere':['Peau légère','Tarides · Trotteurs des plaines fugitifs','52,8 / 26,1 · niv. 12–13 · Dépeçage 10 à 15. Même boucle que le cuir léger ; la peau est moins fréquente.','carte/les-tarides/trotteur-des-plaines-fugitif'],
 'peau-moyenne':['Peau moyenne','Mille pointes · Wyvernes de Haut-perchoir','12,8 / 36,8 · niv. 28–29 · Dépeçage 140 à 145. Prends le cuir moyen au passage ; évite d’en attirer plusieurs.','carte/mille-pointes/wyverne-de-haut-perchoir'],
 'peau-lourde':['Peau lourde','Strangleronce · Panthères, puis Ombregueule','La panthère ordinaire est le premier arrêt. Plus tard, la boucle Ombregueule (40,5 / 35,7) rapporte aussi cuir lourd et peau de félin des ombres.','carte/vallee-de-strangleronce/panthere'],
 'peau-epaisse':['Peau épaisse','Gangrebois · Ours de la griffe colérique','47,5 / 80,5 · niv. 47–48 · Dépeçage 235 à 240. Les mêmes ours peuvent donner une peau robuste.','carte/gangrebois/ours-de-la-griffe-colerique'],
 'peau-robuste':['Peau robuste','Gangrebois · Ours de la griffe colérique','47,5 / 80,5 · niv. 47–48 · Dépeçage 235 à 240. C’est un bonus de la boucle, pas un butin garanti.','carte/gangrebois/ours-de-la-griffe-colerique'],
 'immacule':['Cuir immaculé','Serres-Rocheuses · Aile-fière','Wyvernes Aile-fière niv. 21–22, près du val calciné. La fiche du composant distingue les sources de butin et de dépeçage.','objets/cuir-immacule'],
 'loup':['Peau de loup épaisse','Hinterlands · Crins-d’argent','Commence par les galeux niv. 41–42 · Dépeçage 205 à 210. C’est rare : garde les deux premières peaux pour le casque.','objets/peau-de-loup-epaisse'],
 'ours':['Cuir d’ours de guerre','Gangrebois · Grizzlys de la griffe colérique','Niv. 51–52 · Dépeçage 255 à 260. Plus tard, les Anciens Crocs acérés du Berceau-de-l’Hiver sont une autre source.','carte/gangrebois/grizzly-de-la-griffe-colerique'],
 'diablo':['Cuir de diablosaure','Un’Goro · Diablosaures','Élites patrouilleurs niv. 54–56 · Dépeçage 270 à 280. Prévois un groupe si nécessaire ; garde 22 cuirs pour le duo.','carte/cratere-d-un-goro/devilsaur'],
 'felin':['Peau de félin des ombres','Strangleronce · Panthères Ombregueule','40,5 / 35,7 · niv. 37–38 · Dépeçage 185 à 190. Même boucle que le cuir lourd.','carte/vallee-de-strangleronce/panthere-ombregueule'],
 'deviant':['Écailles de déviant et écailles parfaites','Tarides · Cavernes des Lamentations','Fais les bêtes déviantes en donjon. Les écailles parfaites sont le composant rare, pas de raison d’y retourner pour une ceinture déjà remplacée.','donjons/cavernes-des-lamentations'],
 'tortue':['Écaille de tortue','Tanaris · Côte à l’est de Gadgetzan','Dépece les tortues sur la côte ; combine avec cuir épais plutôt que de ne viser que les écailles.','carte/tanaris'],
 'sel':['Sel','Marchand de fournitures de métier','Achète le sel simple pour les peaux légère, moyenne et lourde. Pas de détour de farm.','metiers/travail-du-cuir/peau-moyenne-traitee'],
 'fonderoc':['Sel de Fonderoc','Terres ingrates · Golems de pierre','Niv. 38–39. Butin de combat, pas du dépeçage. Sert au tannage épais et, raffiné, au tannage robuste.','objets/sel-de-fonderoc'],
 'fil':['Fils : raffiné, soie lourde, runique','Marchand de fournitures de métier','Achète le fil indiqué par la recette, pas de farm.','metiers/travail-du-cuir'],
 'elixir':['Élixir de Robustesse mineure','Alchimie 50','2 Terrestrines, 1 Pacifique et 1 fiole vide par élixir. Demande à un alchimiste ou compare avec le prix de l’élixir fini.','metiers/alchimie/elixir-de-robustesse-mineure'],
 'oeil':['Œil ténébreux','Serres-Rocheuses · Petites chimères','Butin rare. Compare avec l’HV avant d’en farmer six pour la tunique de bagarreur.','carte/les-serres-rocheuses/fledgling-chimaera'],
 'serre':['Serre cruelle','Gangrebois · Ours de la griffe colérique','47,5 / 80,5 · niv. 47–48. Butin de combat ; ajoute le dépeçage pour les autres composants.','carte/gangrebois/ours-de-la-griffe-colerique']
};
const patterns = [
 ['tunique','Tunique de défenseur en cuir','TdC 110 · niveau 22 · Félin / ours','Pawani, La Croisée (49,6 / 29,7) · 30 faveurs marchandes. +6 force, +6 agilité, +8 endurance et +51 armure en bonus. Patron et pièce liés quand ramassés. Premier choix si tu alternes félin et ours.','objets/patron-tunique-de-defenseur-en-cuir',[['moyen','10 cuirs moyens'],['peau-moyenne','3 peaux moyennes traitées'],['immacule','6 cuirs immaculés'],['fil','3 fils raffinés'],['elixir','6 élixirs de Robustesse mineure']]],
 ['bagarreur','Tunique de bagarreur en cuir','TdC 110 · niveau 22 · Félin','Alternative chez Pawani, 30 faveurs. +6 force, +8 agilité et +6 endurance : choisis-la pour le DPS pur si les yeux ne sont pas trop chers. Pas besoin des deux tuniques.','metiers/travail-du-cuir/tunique-de-bagarreur-en-cuir',[['moyen','10 cuirs moyens'],['peau-moyenne','3 peaux moyennes traitées'],['immacule','6 cuirs immaculés'],['fil','3 fils raffinés'],['oeil','6 yeux ténébreux']]],
 ['casque','Casque de défenseur en cuir','TdC 125 · niveau 25 · Ours','+13 endurance. À Brassenoire, fais le Vieux Serra’kis si ton groupe passe : ~1,2 % observé. Plusieurs autres boss du donjon et du Kraal peuvent le lâcher. À guetter, pas à farmer en boucle.','objets/patron-casque-de-defenseur-en-cuir',[['moyen','Cuir moyen'],['peau-moyenne','Peau moyenne traitée'],['elixir','Élixir de Robustesse mineure']]],
 ['loup','Casque tête-de-loup','TdC tribal 225 · niveau 40 · Félin','Appris chez Se’Jib, Strangleronce (36,5 / 34,1), après la chaîne du cuir sauvage et le choix tribal. Sur Forever, il ajoute 5 énergie à Puissance fluctuante et 5 rage à Enrager ; pas le vieil effet de changement de forme de Classic.','objets/casque-tete-de-loup',[['epais','18 cuirs épais'],['loup','2 peaux de loup épaisses'],['serre','8 serres cruelles'],['fil','4 fils de soie lourde'],['peau-epaisse','2 peaux épaisses traitées']]],
 ['harnais','Harnais de l’ours de guerre','TdC tribal 250 · niveau 50 · Ours','Patron achetable à Amical chez les Grumegueules. Ne cherche pas à le faire tomber sur un mob.','reputation/les-grumegueules',[['robuste','28 cuirs robustes'],['ours','12 cuirs d’ours de guerre'],['fil','1 fil runique']]],
 ['diablo','Gantelets et jambières diablosaures','TdC tribal 265 / 290 · niveaux 53 / 55 · Félin','Gantelets : Nergal, aux fosses de goudron de Lakkari. Jambières : butin des limons d’Un’Goro. Le duo donne +2 % de chances de toucher.','objets/patron-gantelets-diablosaures',[['diablo','22 cuirs de diablosaure pour les deux'],['robuste','Cuir robuste'],['peau-robuste','Peau robuste traitée pour les jambes'],['fil','Fil runique']]]
];
const anchor = (hash,label) => '<a href="'+hash+'">'+label+'</a>';
const source = (path,label) => anchor(path.startsWith('#')?path:db+path,label);
const root = document.getElementById('binch-leather-guide');
const selected = target => target?.closest('[data-tdc-panel]')?.dataset.tdcPanel||'skinning';
function select(which){
 for(const panel of document.querySelectorAll('[data-tdc-panel]'))panel.hidden=panel.dataset.tdcPanel!==which;
 for(const link of document.querySelectorAll('[data-tdc-tab]')){
  if(link.dataset.tdcTab===which)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
 }
}
if(root){
 select('skinning');
 root.innerHTML='<header><div class="eyebrow">Atelier farouche · Forever</div><h3>Travail du cuir</h3><p>Une tunique pour le niveau 25, un casque à guetter en donjon, puis le cuir tribal.</p><div class="binch-tdc-links">'+anchor('#tdc-tunique','Priorité : tunique')+anchor('#tdc-materiaux','Index des matériaux')+anchor('#tdc-mat-moyen','Spot actuel')+'</div></header>'+
 '<ol class="binch-tdc-patterns">'+patterns.map(([id,name,meta,note,path,parts])=>'<li><details id="tdc-'+id+'"><summary><strong>'+name+'</strong><small>'+meta+'</small></summary><p>'+note+'</p><ul class="binch-tdc-links">'+parts.map(([slug,label])=>'<li>'+anchor('#tdc-mat-'+slug,label)+'</li>').join('')+'</ul><div class="binch-tdc-links">'+source(path,'Fiche Forever')+(id==='diablo'?source('objets/patron-jambieres-diablosaures','Patron des jambières'):'')+(id==='loup'?source('quetes/tribal-leatherworking-5148','Chaîne du cuir tribal'):'')+'</div></details></li>').join('')+'</ol>'+
 '<section id="tdc-materiaux"><h3>Où trouver les matériaux</h3><p>Des spots conseillés par palier, pas un classement mesuré à l’heure. Les peaux traitées se fabriquent : pars de la peau brute, puis ajoute '+anchor('#tdc-mat-sel','du sel')+' ou '+anchor('#tdc-mat-fonderoc','du sel de Fonderoc')+' selon la fiche.</p><div class="binch-tdc-jump">'+Object.entries(mats).map(([id,[label]])=>anchor('#tdc-mat-'+id,label)).join('')+'</div><div class="binch-tdc-index">'+Object.entries(mats).map(([id,[label,place,note,path]])=>'<details id="tdc-mat-'+id+'"><summary><strong>'+label+'</strong><small>'+place+'</small></summary><p>'+note+'</p>'+source(path,path.startsWith('#')?'Trajet et carte dans La Binch':'Carte / fiche Forever')+'</details>').join('')+'</div><p>'+source('guides/depecage-materiaux','Catalogue Forever des autres cuirs, peaux et écailles')+'</p></section>';
}
window.BinchLeather = {
 route(hash){
  if(hash==='#tdc')return root;
  if(hash==='#binch-skinning')return document.getElementById('binch-skinning');
  if(!/^#tdc-[a-z-]+$/.test(hash))return null;
  const target=document.getElementById(hash.slice(1));return root?.contains(target)?target:null;
 },
 reveal(target){
  if(!target)return null;
  select(selected(target));
  if(target.tagName==='DETAILS')target.open=true;
  const heading=target.querySelector('summary,h3')||target;heading.tabIndex=-1;return heading;
 }
};
})();

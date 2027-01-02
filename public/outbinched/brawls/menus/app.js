import {gestion} from './gestion.js';
import {UNITES,CHEF,RANGS,EMBLEMES,REGLES,ARRIVEES_M1} from './donnees.js';
import {LIEUX,MISSIONS,CHEFS_A_VENIR} from './campagne.js';
import {CLE,unites,emblemes,niveau,seuil,rang,possede,lireProfil,stats,primes,contrats,victoires,faits,suite,succes} from './profil.js';
import {PLANS,VOIES,adapter,situation,corriger,usage} from './plans.js';
import {HISTOIRES} from './histoires.js';
import {figurine,silhouette} from './figurines.js';
import {decor,atlas} from './decors.js';

const $=q=>document.querySelector(q),vue=$('#vue'),feuille=$('#feuille');
// Défini ici et non importé : un figurines.js resté en cache d’une version précédente n’empêche pas les menus de s’ouvrir.
const buste=id=>figurine(id,'',true);
const ech=v=>String(v).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const nb=(v,d=0)=>new Intl.NumberFormat('fr-FR',{maximumFractionDigits:d}).format(v),nn=n=>String(n).padStart(2,'0');
const ROLES={tank:'Tank',dps_physical:'DPS physique',dps_magical:'DPS magique',healer:'Soin',support:'Support'};
const RARETES={common:'Commun',rare:'Rare',epic:'Épique',legendary:'Légendaire',mythic:'Mythique'},ORDRE=Object.keys(RARETES);
const court=id=>id===CHEF.id?'Ranulf':unites[id].name.split(/,| le | l'/)[0];
const nomDe=id=>id===CHEF.id?CHEF.name:unites[id].name;
const ICONES={
 accueil:'M3 11h2V9h2V7h2V5h2V3h2v2h2v2h2v2h2v2h2v2h-3v8h-5v-6H9v6H4v-8H1v-2h2z',campagne:'M3 3h2v18H3zM7 4h12v2h-2v2h2v3H7z M7 13h6v2H7z',
 collection:'M9 2h6v2h2v6h-2v2H9v-2H7V4h2zM6 14h12v2h2v2H4v-2h2zM3 19h18v3H3z',armees:'M4 3h16v9h-2v4h-2v3h-3v2h-2v-2H8v-3H6v-4H4zM11 6v3H8v2h3v5h2v-5h3V9h-3V6z',
 intendance:'M3 6h9V4h7v2h2v5h-6v2h-3v3h4v4H5v-4h4v-3H6v-2H3z',
 or:'M8 3h8v2h3v3h2v8h-2v3h-3v2H8v-2H5v-3H3V8h2V5h3zM10 7v10h4V7z',eclat:'M11 1h2v3h2v4h2v3h2v3h-2v3h-2v4h-2v2h-2v-2H9v-4H7v-3H5v-3h2V8h2V4h2z',rang:'M4 4h4v4h2V3h4v5h2V4h4v11H4zM4 17h16v3H4z'};
const icone=n=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" shape-rendering="crispEdges"><path fill-rule="evenodd" d="${ICONES[n]}"/></svg>`;
const SECTIONS=[['accueil','Accueil',''],['campagne','Campagne','campagne'],['collection','Collection','collection'],['armees','Armées','armees'],['intendance','Intendance','progression']];
const SOUS={collection:[['collection','Figurines'],['chefs','Chefs']],intendance:[['progression','Rangs'],['contrats','Contrats'],['forge','Forge'],['butin','Butin'],['succes','Succès']]};
// Les anciennes adresses restent valables.
const PAGES={'':'accueil',campagne:'campagne',preparer:'campagne',collection:'collection',chefs:'collection',armees:'armees',progression:'intendance',contrats:'intendance',forge:'intendance',bazar:'intendance',butin:'intendance',succes:'intendance'};
const filtresInitiaux=()=>({texte:'',role:'',rarete:'',groupe:'toutes',tri:'roster'});
const etat={page:'',arg:'',mission:0,unite:'gorlok',filtre:filtresInitiaux(),equipe:-1,plan:0};
let profil=lireProfil(),carteImage;

const enJeu=(ancre,texte,classe='')=>`<a class="bouton ${classe}" href="./play.html${ancre}">${texte}</a>`;
const gerer=(ancre,texte,cible='')=>profil.bataille?`<p class="note">Bataille en cours : le jeu rouvre la gestion une fois celle-ci terminée.</p>${enJeu('#m'+profil.bataille.mission,'Reprendre la bataille')}`:`<a class="bouton" href="./play.html" data-gestion="${ancre.slice(1)}" data-cible="${ech(cible)}">${texte}</a>`;
const barre=(v,max,texte)=>`<div class="barre" role="progressbar" aria-label="${ech(texte)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(Math.max(0,Math.min(1,max?v/max:1))*100)}"><i style="width:${Math.max(0,Math.min(100,max?v/max*100:100))}%"></i></div>`;
const socle=(id,classe='')=>{const u=unites[id];return `<span class="socle r-${u?u.rarity:'legendary'} ${classe}">${figurine(id)}</span>`};
const libelleFait=f=>f.check==='hpAbove'?`Finir avec plus de ${nb(f.val*100)} % de vie`:f.check==='timeUnder'?`Gagner en moins de ${f.val} secondes`:'Aucune figurine perdue';
const libelleBut=(n)=>{const m=REGLES[n-1];return m.but.type==='survive'?`Tenir ${m.but.duration} secondes`:m.but.type==='checkpoints'?`Mener le convoi à ses ${m.but.count} carrefours, un toutes les ${m.but.interval} s`:`Détruire le Totem ennemi · ${m.totem} PV`};
const avisProfil=()=>profil.etat==='neuf'?'<p class="avis">Aucune partie enregistrée ici. Voici la compagnie avec laquelle tu commences.</p>':profil.etat==='secours'?'<p class="avis">Sauvegarde principale illisible : ces chiffres viennent de la copie de secours du jeu.</p>':'';
const illisible=()=>'<section class="cadre vide"><h2>Sauvegarde illisible</h2><p>Le jeu ne peut pas la relire non plus. Rien n’a été modifié, et aucun chiffre n’est supposé.</p>'+enJeu('','Ouvrir le jeu')+'</section>';
const onglets=()=>SOUS[etat.page]?`<div class="onglets" role="navigation" aria-label="Rubriques">${SOUS[etat.page].map(([h,t])=>`<a href="#${h}" ${etat.route===h?'aria-current="page"':''}>${t}${h==='progression'&&profil.p&&primes(profil.p).some(x=>x.ouverte&&!x.recue)?'<i class="pastille" title="Prime de rang disponible"></i>':''}</a>`).join('')}</div>`:'';
const titre=(t,s='')=>`<div class="titre"><div><h1>${t}</h1>${s?`<p>${s}</p>`:''}</div>${onglets()}</div>`;

/* ---------- Accueil ---------- */
function accueil(){
 const p=profil.p,c=suite(profil),m=MISSIONS[c.n-1],eq=p?p.army:null;
 const manque=p&&c.type==='defi'?faits(p,c.n).filter(f=>!f.acquis).map(libelleFait)[0]:'';
 const sous=p&&!profil.bataille&&!p.latest&&!profil.defaites&&!Object.values(p.wins).some(Boolean)?'Première bataille · ton armée est prête':{reprise:`Bataille en cours${profil.bataille?.temps!=null?' · '+profil.bataille.temps+' s':''}`,neuf:'Première bataille',nouvelle:'Prochaine mission',defi:'Haut fait à décrocher : '+manque,rejouer:'Tout est gagné, rejoue pour l’expérience'}[c.type];
 const ligne=eq?[...eq.ids.slice(0,4),eq.leader,...eq.ids.slice(4)]:[];
 const r=p?rang(p):1,s=RANGS.xpThresholdsCumulative,q=p?contrats(p):[],d=p?.latest;
 vue.innerHTML=`<section class="accueil">
 <div class="appel"><div class="devise"><i></i>Chroniques d’Aethelgard<i></i></div><h1>Brawls</h1><p class="sous">${ech(sous)}</p>
 ${enJeu('#m'+c.n,`${c.type==='reprise'?'Reprendre':'Jouer'}<small>${nn(c.n)} · ${ech(m.titre)}</small>`,'rouge grand')}
 <div class="raccourcis"><a href="#campagne">${icone('campagne')} Carte</a>${p&&!profil.bataille?'<a href="#preparer">'+(profil.etat==='neuf'?'Guide M1':'Préparer M1')+'</a>':''}<a href="#forge">${icone('intendance')} Forge</a></div></div>
 ${eq?`<a class="parade" href="#armees" aria-label="Voir mon armée">${ligne.map((id,i)=>`<span class="pas" style="--i:${i}">${figurine(id)}</span>`).join('')}</a>`:''}
 ${p?`<div class="apercus">
 <a class="cadre apercu" href="#progression"><h2>${ech(RANGS.rankNames[r-1])}</h2><p>${nb(p.xp)} XP · Rang ${r}/13${s[r]?` · encore ${nb(s[r]-p.xp)} XP`:''}</p>${barre(p.xp-s[r-1],(s[r]??p.xp)-s[r-1],'Vers le rang suivant')}${primes(p).some(x=>x.ouverte&&!x.recue)?'<strong class="or">Prime à réclamer</strong>':''}</a>
 <a class="cadre apercu" href="#contrats"><h2>Contrats du jour</h2>${q.map(x=>`<p class="mini ${x.paye?'fait':''}"><span>${ech(x.label)}</span><b>${x.paye?'✓':x.impossible?'Indisponible':x.fait+'/'+x.target}</b></p>`).join('')}</a>
 <a class="cadre apercu" href="#butin"><h2>Dernière bataille</h2>${d&&objetBilan(d)?`<p>${d.abandon?'Retraite':d.won?'Victoire':'Défaite'} · ${ech(MISSIONS[+String(d.mission).slice(1)-1]?.titre||'')}</p><p class="gains">${gains(d)}</p>${gainsUnites(d).length?'<strong class="or">+'+nb(gainsUnites(d).reduce((s,[,x])=>s+x,0))+' XP de figurines · Détails ›</strong>':''}`:'<p>Le premier butin t’attend sur le Sentier.</p>'}</a></div>`:illisible()}
 </section>`
}
const gainsUnites=d=>Object.entries(d?.training||{}).filter(([id,x])=>(Object.hasOwn(unites,id)||id===CHEF.id)&&Number.isFinite(x)&&x>0);
const objetBilan=d=>['xp','gold','shards'].every(k=>Number.isFinite(d[k]))&&/^m[1-4]$/.test(d.mission);
const gains=d=>`<span class="ec">+${nb(d.shards,1)} ${icone('eclat')}</span><span class="or">+${nb(d.gold)} ${icone('or')}</span><span>+${nb(d.xp)} XP</span>`;

function recitSentier(gagne){
 return gagne
  ? 'La route est libre. Les guildes rejouent la bataille pour s’entraîner et gagner de l’XP.'
  : 'Les maraudeurs barrent la route marchande. Leurs pas battent la mesure. Un peu trop bien pour des pillards.'
}

// Deux plans rejoués sur le moteur par outils/contrat.test.mjs. Ils s'adaptent à l'armée active et n'imposent rien.
const GARDIENS={raider:'Maraudeur',brute:'Brute',archer:'Archer'};
const ETATS={pret:'✓ Prêt',variante:'Avec remplaçants',arevoir:'À préparer'};
const problemes=etapes=>etapes.flatMap(x=>!x.id?[`${ROLES[unites[x.voulue].role]} manquant : ${ech(court(x.voulue))} n’est pas dans ton armée.`]:x.enMain?[]:[`${ech(court(x.id))} (${ROLES[unites[x.id].role]}) n’arrive pas en main à temps.`]);
// Le temps de référence ne vaut que pour la formation rejouée par les tests. Sinon : ce qui manque et le geste pour y remédier.
function etatFormation(plan,etapes,p){
 const s=situation(etapes),c=corriger(plan,p.army.ids,Object.keys(p.training)),g=c.pret?c.gestes:[];
 const geste=x=>x.type==='integrer'?`Intègre ${ech(court(x.id))} à la place ${x.place+1}. ${ech(court(x.contre))} quitte l’armée.`:`Échange ${ech(court(x.id))} (place ${x.depuis+1}) avec ${ech(court(x.contre))} (place ${x.place+1}).`;
 const corrections=g.length?`<ol>${g.map(x=>`<li>${geste(x)}</li>`).join('')}</ol>${profil.bataille?'<p>La formation se règle une fois la bataille en cours terminée.</p>':`<a class="bouton" href="./play.html" data-gestion="equipe" data-cible="${g[0].id}" data-place="${g[0].place}">${g.length>1?'Faire le premier geste':g[0].type==='integrer'?'Ouvrir la fiche':'Préparer l’échange'}</a><p>La place est déjà choisie. Confirme avec « ${g[0].type==='integrer'?'Intégrer':'Permuter'} », puis reviens ici.</p>`}`:'';
 if(s==='pret')return `<div class="etat-plan pret"><b>✓ Ta formation est prête</b><p>Temps de référence : ${plan.secondes} s, en simulation, avec des figurines de niveau 1. Un repère à adapter, pas une garantie.</p></div>`;
 if(s==='variante')return `<div class="etat-plan variante"><b>Jouable avec tes remplaçants</b><p>Cette version n’a pas de temps de référence.</p>${corrections?`<details><summary>Retrouver la formation de référence ›</summary>${corrections}</details>`:''}</div>`;
 const absentes=etapes.filter(x=>x.voulue!==CHEF.id&&!p.army.ids.includes(x.voulue)&&!possede(p,x.voulue));
 return `<div class="etat-plan arevoir"><b>Ce plan n’est pas prêt</b><ul>${problemes(etapes).map(x=>`<li>${x}</li>`).join('')}</ul>${corrections||`<p>${absentes.length?'Pas encore dans ta collection : '+ech(absentes.map(x=>court(x.voulue)).join(', ').replace(/\.$/,''))+'. ':''}Joue une autre figurine du même rôle, ou essaie l’autre plan.</p><a class="bouton" href="#armees/active">Voir mon armée</a>`}</div>`
}
function planSentier(p){
 const plan=PLANS[etat.plan],etapes=adapter(plan,p.army.ids);
 const pose=x=>x.id?`<button class="pose ${!x.enMain?'hors':x.id!==x.voulue?'autre':''}" data-unite="${x.id}"><em>${x.t?x.t+' s':'Départ'}</em>${buste(x.id)}<b>${ech(court(x.id))}</b><small>${!x.enMain?'Hors main':x.chef?'Chef':ROLES[unites[x.id].role]}</small></button>`
  :`<a class="pose vide" href="#armees/active"><em>${x.t?x.t+' s':'Départ'}</em><b>À choisir</b><small>${ROLES[unites[x.voulue].role]}</small></a>`;
 const notes=etapes.filter(x=>x.id&&x.id!==x.voulue).map(x=>`${ech(court(x.id))} prend la place de ${ech(court(x.voulue))} : même rôle, même portée.`);
 return `<div class="choix-plan" role="group" aria-label="Plans indicatifs">${PLANS.map((x,i)=>`<button data-plan="${i}" aria-pressed="${i===etat.plan}">${x.nom}<small>${ETATS[situation(adapter(x,p.army.ids))]}</small></button>`).join('')}</div>
 <p>${plan.resume}</p>
 ${etatFormation(plan,etapes,p)}
 <div class="plan">${VOIES.map((v,k)=>`<div class="voie"><h4>${v}</h4><p class="arrivees"><span class="lecteur">Gardiens ennemis : </span>${ARRIVEES_M1.filter(a=>a.voie===k).map(a=>`<i class="${a.type}">${GARDIENS[a.type]} ${nb(a.t)} s</i>`).join('')}</p><div class="poses">${etapes.filter(x=>x.voie===k).map(pose).join('')||'<small>Aucune pose prévue</small>'}</div></div>`).join('')}</div>
 ${notes.length?`<ul class="adaptations">${notes.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}
 <ul class="raisons">${plan.raisons.map(x=>`<li>${x}</li>`).join('')}</ul>`
}

// Briefing M1 : les objectifs et récompenses viennent du même contrat que l'atlas.
function preparer(){
 const p=profil.p;
 if(!p){vue.innerHTML=titre('Le Sentier')+illisible();return}
 const m=MISSIONS[0],r=REGLES[0],v=victoires(p,1),s=stats(p,CHEF.id),f=faits(p,1);
 const reste=(v?0:r.prime)+f.reduce((total,x)=>total+(x.acquis?0:x.reward),0);
 const carte=(id,i)=>{
  const u=unites[id],role=ROLES[u.role],place=i<4?'Main':'Réserve';
  return `<button class="carte-main" data-unite="${id}" aria-label="${ech(nomDe(id))} · ${place} ${i+1} · ${role} · ${u.cost} mana">
   ${i<4?socle(id):buste(id)}<b>${ech(court(id))}</b><small class="role">${role}</small><small>${u.cost} mana</small></button>`;
 };
 const cartes=p.army.ids.map(carte);
 vue.innerHTML=`<div class="titre"><div><h3>${v?'Entraînement':'Campagne'} · Mission 01</h3><h1>${ech(m.titre)}</h1></div><a class="bouton" href="#campagne/1">‹ Carte</a></div>
 ${avisProfil()}<section class="preparation">
 <article class="cadre briefing">
 <div class="panorama" style="background-image:url(${decor('route')})"><span>Route marchande</span>${figurine(CHEF.id)}</div>
 <h2>${libelleBut(1)}</h2>
 <p>${recitSentier(v)}</p>
 ${profil.bataille?enJeu('#m'+profil.bataille.mission,'Reprendre la mission '+nn(profil.bataille.mission),'rouge'):enJeu('#m1',v?'Rejouer le Sentier':'Partir en bataille','rouge')}
 ${!profil.bataille?'<p class="note loi-totem"><b>Sceau du Totem</b> Tant qu’un gardien ennemi est en vie, sur n’importe quelle voie, le Totem ne subit aucun dégât. Abats les gardiens présents, puis frappe avant l’arrivée suivante.</p>':''}
 ${!v&&!profil.bataille?'<p class="conseil"><b>Premier geste</b> Touche une figurine, puis la voie centrale. Le chiffre violet indique son coût en mana. La première carte de réserve rejoint ta main.</p>':''}
 <div class="relais"><h3>Trois voies · trois relais</h3>
 <div>${VOIES.map(t=>`<span><i aria-hidden="true"></i>${t}</span>`).join('')}</div>
 <p>Tiens un relais neutre 2,4 s sans ennemi sur place. Tes renforts partiront juste derrière lui sur cette voie. Ranulf part toujours de la base.</p></div>
 <h3>Victoire · +${v?8:25} XP de campagne</h3>
 <ul class="primes">${[{acquis:v,label:'Première victoire',reward:r.prime},...f].map(x=>`<li class="${x.acquis?'acquis':''}"><span>${x.label||libelleFait(x)}</span><b class="ec">${x.reward} ${icone('eclat')}</b></li>`).join('')}</ul>
 <p class="ec">${reste?'Encore '+reste+' éclats à obtenir':'Tous les éclats de cette mission sont acquis'}</p>
 </article>
 <article class="cadre briefing plans">
 <section class="strategies" id="plans"><h2>Deux façons de gagner</h2><div id="plan">${planSentier(p)}</div>
 ${profil.bataille?'':enJeu('#m1',v?'Rejouer le Sentier':'Essayer en bataille')}</section></article>
 <article class="cadre briefing">
 <h3>Chef de mission</h3>
 <button class="capitaine" data-unite="${CHEF.id}">${socle(CHEF.id)}<span><b>Ranulf</b> · Niv. ${s.level}<small>${nb(s.hp)} PV · ${nb(s.atk,1)} dégâts</small><small>+8 % de PV aux Humains</small></span><strong>›</strong></button>
 <h3>Main de départ</h3><div class="main-depart">${cartes.slice(0,4).join('')}</div>
 <h3>Réserve</h3><div class="reserve"><div class="rangee">${cartes.slice(4).join('')}</div></div>
 <div class="liens"><a href="#armees">Armées</a><a href="#chefs">Chefs</a><a href="#forge">Forge</a></div>
 
 </article></section>`;
}

/* ---------- Campagne ---------- */
function campagne(){
 const n=etat.mission||suite(profil).n;etat.mission=n;carteImage??=atlas(LIEUX,MISSIONS);
 vue.innerHTML=titre('Campagne',profil.p?REGLES.filter((_,i)=>victoires(profil.p,i+1)).length+' / 4 missions jouables gagnées · 7 lieux':'7 lieux · 9 missions · 4 jouables')+`<section class="campagne">
 <div class="carte cadre" id="carte" tabindex="0" role="region" aria-label="Carte de campagne"><div class="bande-carte"><strong></strong><button data-zoom aria-pressed="false">Agrandir</button></div><div class="monde" style="background-image:url(${carteImage})">
 ${LIEUX.map((l,i)=>{const ms=MISSIONS.filter(m=>m.loc===l.id),ouvert=ms.some(m=>m.jouable),g=ms.filter(m=>m.jouable&&profil.p&&victoires(profil.p,m.n)).length;
  return `${ouvert?'':`<span class="brume" style="left:${l.x}%;top:${l.y}%;--i:${i}"></span>`}<button class="lieu ${ouvert?'ouvert':''} ${g?'gagne':''}" data-lieu="${l.id}" style="left:${l.x}%;top:${l.y}%" aria-label="${ech(l.nom)}, ${ms.map(m=>'mission '+m.n+(m.jouable?' jouable':' à venir')).join(', ')}"><b>${ms.map(m=>m.n).join('·')}</b><span>${ech(l.nom)}</span></button>`}).join('')}</div></div>
 <div class="rail" role="group" aria-label="Missions">${MISSIONS.map(m=>{const v=profil.p&&m.jouable?victoires(profil.p,m.n):0;return `<button data-mission="${m.n}" class="${m.jouable?'ouvert':''}"><b>${nn(m.n)}</b><span>${ech(m.titre)}<small>${m.genre} · ${m.jouable?(v?nb(v)+(v>1?' victoires':' victoire'):'Jouable'):'À venir'}</small></span></button>`}).join('')}</div>
 <article class="cadre ordre" id="ordre" aria-live="polite"></article></section>`;
 choisirMission(n,true)
}
function choisirMission(n,centrer){
 etat.mission=n;const m=MISSIONS[n-1],l=LIEUX.find(x=>x.id===m.loc),r=REGLES[n-1],p=profil.p,v=p&&m.jouable?victoires(p,n):0,autre=profil.bataille&&profil.bataille.mission!==n;
 for(const b of vue.querySelectorAll('[data-mission]'))b.setAttribute('aria-pressed',b.dataset.mission==n);
 $('.bande-carte strong').textContent=l.nom;
 for(const b of vue.querySelectorAll('[data-lieu]')){
  b.classList.toggle('choisi',b.dataset.lieu===m.loc);
  b.setAttribute('aria-pressed',b.dataset.lieu===m.loc);
 }
 const voisines=MISSIONS.filter(x=>x.loc===m.loc&&x.n!==n);
 $('#ordre').innerHTML=`${n===1&&p&&!profil.bataille?'<a class="bouton vers-brief" href="#preparer">Préparer la mission ›</a>':''}<div class="vignette ${m.jouable?'':'fermee'}" style="background-image:url(${decor(m.loc)})"><span>${ech(l.nom)}</span></div>
 <h2>${ech(m.titre)}</h2><p class="etiquettes"><i>Mission ${nn(n)}</i><i>${m.genre}</i><i class="${m.jouable?'vert':''}">${m.jouable?(v?'Gagnée':'Jouable'):'À venir'}</i></p>
 ${m.jouable?`<p>${n===1?recitSentier(v):m.texte}</p><p class="but">${libelleBut(n)}</p>
 <ul class="primes"><li class="${v?'acquis':''}"><span>Première victoire</span><b class="ec">${r.prime} ${icone('eclat')}</b></li>${(p?faits(p,n):r.faits).map(f=>`<li class="${f.acquis?'acquis':''}"><span>${libelleFait(f)}</span><b class="ec">${f.reward} ${icone('eclat')}</b></li>`).join('')}</ul>
 ${autre?`<p class="note">Une bataille est en cours en mission ${nn(profil.bataille.mission)}. Termine-la d’abord.</p>${enJeu('#m'+profil.bataille.mission,'Reprendre la bataille','rouge')}`:enJeu('#m'+n,profil.bataille?'Reprendre la bataille':v?'Rejouer':'Partir en bataille','rouge')}`:'<p>Cette mission n’existe pas encore dans le jeu.</p>'}
 ${voisines.map(x=>`<button class="bouton discret" data-mission="${x.n}">Même lieu : ${ech(x.titre)}</button>`).join('')}`;
 $('#annonce').textContent=m.titre+(m.jouable?', jouable':', à venir');
 const c=$('#carte');if(c)c.scrollTo({left:c.scrollWidth*l.x/100-c.clientWidth/2,behavior:centrer?'instant':'smooth'});
 const rb=vue.querySelector(`.rail [data-mission="${n}"]`),ra=rb?.parentElement;if(ra)ra.scrollTo({left:rb.offsetLeft-ra.offsetLeft-20,top:rb.offsetTop-ra.offsetTop-60,behavior:centrer?'instant':'smooth'})
}

/* ---------- Collection ---------- */
const plat=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function listeUnites(){
 const f=etat.filtre,p=profil.p,q=plat(f.texte);
 const l=UNITES.filter(u=>(!f.role||u.role===f.role)&&(!f.rarete||u.rarity===f.rarete)&&(f.groupe==='toutes'||p&&(
 f.groupe==='armee'?p.army.ids.includes(u.id):f.groupe==='acquises'?possede(p,u.id):
 !possede(p,u.id)&&p.shards>=u.unlockCost))&&(!q||plat([u.name,u.race,ROLES[u.role],RARETES[u.rarity]].join(' ')).includes(q)));
 if(p&&f.groupe==='armee'&&f.tri==='roster')l.sort((a,b)=>p.army.ids.indexOf(a.id)-p.army.ids.indexOf(b.id));
 if(f.tri==='niveau')l.sort((a,b)=>(p?.training[b.id]??-1)-(p?.training[a.id]??-1));
 if(f.tri==='mana')l.sort((a,b)=>a.cost-b.cost);if(f.tri==='rarete')l.sort((a,b)=>ORDRE.indexOf(b.rarity)-ORDRE.indexOf(a.rarity));
 return l
}
function carteUnite(u){
 const p=profil.p,o=p&&possede(p,u.id),x=o?p.training[u.id]:0,n=niveau(x);
 return `<button class="piece r-${u.rarity} ${o||!p?'':'absente'}" data-unite="${u.id}" aria-pressed="${etat.unite===u.id}" aria-label="${ech(u.name)}, ${ROLES[u.role]}, ${RARETES[u.rarity]}, ${u.cost} mana, ${o?'niveau '+n:p?'recrutement '+nb(u.unlockCost)+' éclats':'catalogue'}${p&&p.army.ids.includes(u.id)?', place '+(p.army.ids.indexOf(u.id)+1):''}"><em>${u.cost}</em>${p&&p.army.ids.includes(u.id)?`<u title="Place de la figurine dans l’armée">${p.army.ids.indexOf(u.id)+1}</u>`:''}${socle(u.id)}<strong>${ech(court(u.id))}</strong><span class="metier">${ROLES[u.role]}</span>${o?`<small>Niv. ${n}</small>${barre(x-seuil(n),seuil(n+1)-seuil(n),'Vers le niveau suivant')}`:`<small class="ec ${p&&p.shards>=u.unlockCost?'financable':''}">${p&&u.unlockCost?nb(u.unlockCost)+' '+icone('eclat'):RARETES[u.rarity]}</small>`}</button>`
}
function collection(){
 const cible=Object.hasOwn(unites,etat.arg)?etat.arg:null;
 // Conserver les filtres compatibles avec le lien et rendre la grille une seule fois.
 if(cible&&!listeUnites().some(u=>u.id===cible))etat.filtre=filtresInitiaux();
 const p=profil.p,k=p?UNITES.filter(u=>possede(p,u.id)).length:0,f=etat.filtre;
 const libres=p?UNITES.filter(u=>!possede(p,u.id)):[];
 const accessibles=libres.filter(u=>p.shards>=u.unlockCost).length;
 const bilan=!libres.length?'Collection complète':accessibles?accessibles+' à ta portée':'Encore '+nb(Math.min(...libres.map(u=>u.unlockCost))-p.shards,1)+' éclats pour recruter';
 vue.innerHTML=titre('Collection',p?`${k} / 27 figurines · ${bilan}`:'27 figurines à rassembler.')+(profil.etat==='neuf'?'<p class="legende"><span>Aucune partie enregistrée. <br><b>● Mana</b> · <strong>⚑ Place dans l’armée</strong></span><a href="#butin">Gagner des éclats ›</a></p>':avisProfil())+`<section class="collection"><div>
 <div class="filtres"><input id="cherche" type="search" placeholder="Nom, race, rôle…" aria-label="Chercher une figurine" value="${ech(f.texte)}">
 <button class="affiner" aria-expanded="false" aria-controls="criteres">Filtres</button>
 <div id="criteres"><select data-f="role" aria-label="Rôle"><option value="">Tous les rôles</option>${Object.entries(ROLES).map(([v,t])=>`<option value="${v}" ${f.role===v?'selected':''}>${t}</option>`).join('')}</select>
 <select data-f="rarete" aria-label="Rareté"><option value="">Toutes les raretés</option>${ORDRE.slice(0,4).map(v=>`<option value="${v}" ${f.rarete===v?'selected':''}>${RARETES[v]}</option>`).join('')}</select>
 <select data-f="tri" aria-label="Trier">${[['roster','Ordre du jeu'],['niveau','Par niveau'],['mana','Par mana'],['rarete','Par rareté']].map(([v,t])=>`<option value="${v}" ${f.tri===v?'selected':''}>${t}</option>`).join('')}</select>
 </div></div>
 <div class="groupes" role="group" aria-label="Voir les figurines">${[['toutes','Toutes'],['armee','Armée'],['acquises','Mes unités'],['abordables','À ma portée']].map(([id,t])=>`<button data-groupe="${id}" aria-pressed="${f.groupe===id}" ${id!=='toutes'&&!p?'disabled':''}>${t}</button>`).join('')}</div>
 <div class="resultats"><span></span><button data-effacer>Réinitialiser</button></div>
 <div class="etagere" id="etagere"></div></div><aside class="cadre fiche" id="fiche"></aside></section>`;
 etagere();
 if(cible)ouvrirFiche(cible)
}
function etagere(){
 const l=listeUnites(),f=etat.filtre;
 const filtres=[f.role,f.rarete,f.tri==='roster'?'':f.tri].filter(Boolean).length;
 $('.affiner').textContent='Filtres'+(filtres?' · '+filtres:'');
 $('.resultats').hidden=!l.length||!(filtres||f.texte||f.groupe!=='toutes');
 $('.resultats span').textContent=(f.groupe==='armee'&&f.tri==='roster'?'Ordre de jeu · ':'')+l.length+(l.length===1?' figurine':' figurines');
 if(l.length&&!l.some(u=>u.id===etat.unite))etat.unite=l[0].id;
 const libres=etat.filtre.groupe==='abordables'&&profil.p?UNITES.filter(u=>!possede(profil.p,u.id)):[];
 const manque=libres.length&&!libres.some(u=>u.unlockCost<=profil.p.shards);
 $('#etagere').innerHTML=l.map(carteUnite).join('')||(manque?'<div class="vide-recrues"><p>Il te manque des éclats. Les premières victoires et les hauts faits en rapportent.</p><a class="bouton" href="#butin">Voir les récompenses</a></div>':'<p class="note">Aucune figurine ne correspond.</p>')+'<button class="bouton" data-effacer>Effacer les filtres</button>';
 $('#fiche').hidden=!l.length;
 if(l.length){$('#fiche').innerHTML=fiche(etat.unite);$('#fiche').scrollTop=0}
 $('#annonce').textContent=l.length+' figurines'
}
const MAX={hp:220,atk:32,atkSpd:1.8,range:140,spd:60};
function capacites(u,s){
 const c=[];
 if(s.thorns)c.push(['Renvoi',`Renvoie ${nb(s.thorns*100,1)} % des dégâts qui passent le bouclier.`]);
 if(u.taunt)c.push(['Provocation','Les ennemis à sa portée la visent en priorité.']);
 if(u.heal)c.push(['Soin',`Rend ${nb(s.heal,1)} PV à un allié blessé à portée. Elle n’attaque que si personne n’a besoin d’elle.`]);
 if(u.critChance||s.critChance)c.push(['Critique',`${nb(s.critChance*100)} % de chance de doubler ses dégâts.`]);
 if(u.splash)c.push(['Zone','Les ennemis proches de la cible prennent 65 % des dégâts.']);
 if(u.dot)c.push(['Poison','5 PV par seconde pendant 3 secondes.']);
 if(u.slow)c.push(['Ralentissement','Cible 35 % plus lente pendant 2 secondes.']);
 if(u.atkBuffAura)c.push(['Aura',`+${nb(u.atkBuffAura*100)} % de dégâts pour les alliés proches.`]);
 if(u.shield)c.push(['Voile',`Absorbe ${u.shield} dégâts avant d’entamer ses PV.`]);
 return c
}
function lignesStats(s,base){
 return `<dl class="stats">${[['PV','hp',0],['Dégâts','atk',1],['Coups/s','atkSpd',2],['Portée','range',0],['Vitesse','spd',1]].map(([t,k,d])=>{const bonus=s[k]-base[k];return `<div><dt>${t}</dt><dd><span class="jauge"><i style="width:${Math.min(100,s[k]/MAX[k]*100)}%"></i><b style="width:${Math.min(100,base[k]/MAX[k]*100)}%"></b></span><strong>${nb(s[k],d)}</strong><small>${bonus>.049?'+'+nb(bonus,k==='atkSpd'?2:1):''}</small></dd></div>`}).join('')}</dl>`
}
function xpBloc(x){const n=niveau(x),a=seuil(n),b=seuil(n+1);return `<div class="xp"><b>Niveau ${nb(n)}</b><span>${nb(x)} XP · niveau ${n+1} dans ${nb(b-x)}</span>${barre(x-a,b-a,'Vers le niveau suivant')}</div>`}
const rubriques=[['stats','Stats'],['pouvoirs','Capacités'],['evolution','Progrès'],['histoire','Histoire']];
function voletFiche(blocs){
 return `<div class="reperes" role="group" aria-label="Dans la fiche">${rubriques.map(([k,t],i)=>`<button data-partie=".${k}" aria-pressed="${i===0}">${t}</button>`).join('')}</div>
 ${blocs.map((contenu,i)=>`<section class="volet" data-volet=".${rubriques[i][0]}" ${i?'hidden':''}>${contenu}</section>`).join('')}`;
}
// Fonds illustratifs par rôle.
const ambiances={tank:'forge',healer:'bois',dps_physical:'route',dps_magical:'ruines',support:'bazar'};
function enteteFiche(id,u,rarete,role){
 const p=profil.p,o=p&&possede(p,id),chef=id===CHEF.id;
 const place=p?.army.ids.indexOf(id)??-1;
 const liste=etat.route==='collection'&&!chef?listeUnites():[];
 const navigation=liste.length>1&&liste.some(x=>x.id===id);
 const fleche=(d,t)=>navigation?`<button data-pas="${d}" aria-label="Figurine ${t}">${d<0?'‹':'›'}</button>`:'';
 const apercu=etat.route==='armees'&&p?.presets[etat.equipe];
 const statut=!p?'Catalogue':chef?'Chef de mission':place<0?(o?'Compagnie':'À recruter'):(apercu?'Active · ':'')+(place<4?'Main · ':'Réserve · ')+(place+1);
 return `<div class="portrait vitrine r-${rarete}" data-personnage="${id}" style="--paysage:url(${decor(chef?'fleches':ambiances[u.role])})">
 ${p&&!chef&&etat.route!=='armees'?'<a class="position" href="#armees/active">'+statut+' · Armée ›</a>':'<span class="position">'+statut+'</span>'}<span class="cartouche">${RARETES[rarete]}</span>${fleche(-1,'précédente')}${socle(id,'geant')}${fleche(1,'suivante')}</div>
 <div class="identite r-${rarete}"><h2>${ech(u.name)}</h2>${!chef&&['butin','forge'].includes(etat.route)?`<a class="vers-collection" href="#collection/${id}">Collection ›</a>`:''}<p class="etiquettes"><i>${role}</i><i>${ech(u.race)}</i>${chef?'':'<i class="cout">'+u.cost+' mana</i>'}</p></div>
 ${o?xpBloc(p.training[id]):p?`<p class="ligne"><span>Recrutement</span><b class="ec">${nb(u.unlockCost)} ${icone('eclat')}</b></p>
 ${barre(p.shards,u.unlockCost,'Éclats réunis')}<p class="note">${p.shards>=u.unlockCost?'Éclats suffisants':`Encore ${nb(u.unlockCost-p.shards,1)} éclats`}</p>`:''}`;
}
function prochain(p,id,s){
 if(!p)return '<p class="note">Progression indisponible.</p>';
 if(!possede(p,id))return '<p>Recrute cette figurine pour lui faire gagner de l’expérience en bataille.</p><a class="bouton" href="#butin">Sources d’éclats</a>';
 const n=s.level+1,x=seuil(n),suivant=stats({...p,training:{...p.training,[id]:x}},id);
 const gains=[['hp','PV'],['atk','Dégâts'],['heal','Soin']].filter(([k])=>s[k]>0);
 return `<h3>Niveau ${n} · ${nb(x)} XP</h3><p class="note">À équipement égal, après ${nb(x-p.training[id])} XP de plus</p>
 ${gains.map(([k,t])=>`<p class="ligne"><span>${t}</span><b>${nb(s[k],2)} → ${nb(suivant[k],2)}</b></p>`).join('')}
 <p>${id===CHEF.id?'Ranulf gagne 1 XP s’il a été déployé.':'Chaque déploiement rapporte 1 XP à cette figurine.'} Termine la bataille pour conserver ces gains.</p>`;
}
function surLeSentier(id){
 const poses=PLANS.flatMap(x=>x.etapes.filter(e=>e[1]===id).map(([t,,v])=>`<li><b>${x.nom}</b> ${VOIES[v]}, ${t?'vers '+t+' s':'au départ'}</li>`));
 return `<div class="usage"><h3>Sur le Sentier</h3><p>${usage(id)}</p>${poses.length?`<ul>${poses.join('')}</ul>`:''}<a href="#preparer">Voir les deux plans ›</a></div>`
}
function fiche(id){
 const u=unites[id],p=profil.p,o=p&&possede(p,id),s=o?stats(p,id):{...u,critChance:u.critChance||0,heal:u.heal||0},e=o&&emblemes[p.equipped[id]],c=capacites(u,s);
 const ornement=e?ech(e.name)+' · '+ech(e.desc):'Aucun emblème équipé';
 const profilStats=lignesStats(s,u)+(o&&etat.route!=='forge'?`<a class="inscription" href="#forge/${id}">${ornement} <span>Comparer ›</span></a>`:o?`<p class="note">${ornement}</p>`:'<p class="note">Valeurs de base, sans équipement.</p>');
 const talents=`<div class="signature"><h3>${ech(HISTOIRES[id][0])}</h3><p>${ech(u.signature)}</p></div>${c.length?`<ul class="capacites">${c.map(([t,x])=>`<li><b>${t}</b> ${x}</li>`).join('')}</ul>`:''}${surLeSentier(id)}`;
 const actions=!p?'':profil.bataille?enJeu('#m'+profil.bataille.mission,'Reprendre la bataille'):
 o?gerer('#equipe',p.army.ids.includes(id)?'Permuter':'Intégrer',id)+gerer('#intendance','Forge',id):
 p.shards>=u.unlockCost?gerer('#equipe','Recruter · '+nb(u.unlockCost)+' ◆',id):'<a class="bouton" href="#butin">Trouver des éclats</a>';
 const comparaison=o&&etat.route!=='forge'?`<a class="bouton discret" href="#forge/${id}">Comparer les emblèmes ›</a>`:'';
 return enteteFiche(id,u,u.rarity,ROLES[u.role])+voletFiche([profilStats,talents,prochain(p,id,s)+comparaison,histoire(id)])+`<div class="choix-fiche">${actions}</div>`;
}
const histoire=id=>{const[,t,q]=HISTOIRES[id];return `<section class="histoire"><h3>Histoire</h3><p>${ech(t)}</p><blockquote>${ech(q)}</blockquote></section>`};
const large=()=>matchMedia('(min-width:900px)').matches;
function montrer(html,id){
 feuille.setAttribute('aria-label','Fiche de '+nomDe(id));
 feuille.innerHTML=`<button class="fermer" data-fermer aria-label="Fermer">✕</button>${html}`;if(!feuille.open)feuille.showModal();feuille.scrollTop=0}
function ouvrirFiche(id){
 if(id!==CHEF.id)etat.unite=id;for(const b of vue.querySelectorAll('[data-unite]'))b.setAttribute('aria-pressed',b.dataset.unite===id);
 if(etat.route==='collection'&&large()){$('#fiche').innerHTML=fiche(id);$('#fiche').scrollTop=0;$('#annonce').textContent=nomDe(id)}else montrer(id===CHEF.id?ficheChef():fiche(id),id)
}
function ficheChef(){
 const p=profil.p,s=p?stats(p,CHEF.id):{...CHEF},allies=p?p.army.ids.filter(i=>unites[i].race===CHEF.race):[];
 const pouvoirs=`<ul class="capacites pouvoirs"><li><b>Passif</b> +8 % de PV pour les Humains de l’armée${p?` (${allies.length?allies.map(court).join(', '):'aucun aligné pour l’instant'})`:''}.</li><li><b>Au combat</b> Déploie Ranulf une seule fois, puis touche sa carte pour le contrôler.</li>
 <li><b>Corde d’assurage · recharge 6 s</b> Attire un ennemi et l’étourdit pendant 0,75 s.</li>
 <li><b>Prise ferme (Défi) · recharge 9 s</b> Provoque les adversaires pendant 4 s.</li>
 <li><b>Corde tendue (Lien) · recharge 22 s</b> Lie un allié pendant 8 s. Sous 10 % de PV, il rejoint Ranulf et récupère 30 % de ses PV max si le chef est encore en vie.</li></ul>${surLeSentier(CHEF.id)}`;
 // Rareté et rôle du registre Godot GameData.HEROES.ranulf.
 return enteteFiche(CHEF.id,CHEF,'rare','Chef · Tank')+voletFiche([
  lignesStats(s,CHEF)+'<p class="note">Les unités humaines gagnent 8 % de PV avec Ranulf.</p>',
  pouvoirs,prochain(p,CHEF.id,s),histoire(CHEF.id)
 ])+`<div class="choix-fiche">${p?(etat.route==='armees'?'':'<a class="bouton" href="#armees/active">Armée active</a>')+gerer('#equipe','Formation',CHEF.id):''}</div>`;
}
function synergie(p){
 const lignes=p.army.ids.map((id,i)=>{
  const aide=unites[id].race===CHEF.effet.race;
  return `<button data-unite="${id}" class="${aide?'aide':''}">${buste(id)}<strong>${ech(court(id))}</strong><small>${i<4?'Main':'Réserve'} · ${i+1}</small>${aide?'<b>+8 % PV</b>':''}</button>`
 });
 return `<section class="cadre compagnie"><a href="#armees/active">Armée active ›</a><h3>Synergie humaine</h3>
 <p>Les figurines marquées reçoivent le bonus de Ranulf. Leurs PV affichés en tiennent déjà compte.</p><div>${lignes.join('')}</div></section>`
}
function chefs(){
 vue.innerHTML=titre('Chefs','Une armée part toujours avec un chef. Un seul est jouable sur les douze prévus.')+avisProfil()+`<section class="chefs"><article class="cadre fiche">${ficheChef()}</article>
 <div>${profil.p?synergie(profil.p):''}<h2 class="attente">Chefs à venir</h2><div class="galerie">${CHEFS_A_VENIR.map(c=>`<div class="piece inconnu"><span class="socle"><img class="fig" src="${silhouette(c.race)}" alt="" width="56" height="60"></span><small>Indisponible</small></div>`).join('')}</div></div></section>`
}

/* ---------- Armées ---------- */
const AIDE_ROLES={tank:'Ouvre la voie et encaisse devant.',dps_physical:'Abat les gardiens. De loin derrière un tank, ou au contact avec un allié.',dps_magical:'Frappe de loin. Fragile si rien ne le protège.',healer:'Soigne les alliés de sa propre voie.',support:'Renforce, ralentit ou absorbe selon la figurine.'};
function bilanArmee(p,g){
 const us=g.ids.map(i=>unites[i]),r={};for(const u of us)r[u.role]=(r[u.role]||0)+1;
 const h=us.filter(u=>u.race===CHEF.race);
 return `<div class="bilan"><p class="ligne"><span>Mana moyen</span><b>${nb(us.reduce((a,u)=>a+u.cost,0)/8,1)}</b></p><p class="ligne"><span>PV cumulés</span><b>${nb(g.ids.reduce((a,i)=>a+stats(p,i).hp,0))}</b></p>
 <p class="ligne"><span>Rôles</span><b>${Object.entries(ROLES).filter(([k])=>r[k]).map(([k,t])=>r[k]+' '+t).join(' · ')}</b></p><p class="ligne"><span>Passif de Ranulf</span><b>${h.length?'+8 % PV : '+h.map(u=>court(u.id)).join(', '):'Aucun Humain aligné'}</b></p>
 ${PLANS.map((x,i)=>{const l=adapter(x,g.ids),s=situation(l),n=problemes(l),texte=s==='pret'?`✓ Prêt · ${x.secondes} s en simulation`:s==='variante'?'Jouable avec remplaçants, non chronométré':n[0].replace(/\.$/,'')+(n.length>1?` (+${n.length-1})`:'');
  return `<p class="ligne sentier ${s}"><span>Sentier · ${x.nom}</span><b>${texte}${g===p.army?`<a href="#preparer/plan-${i+1}">${s==='arevoir'?'Corriger':'Voir le plan'} ›</a>`:''}</b></p>`}).join('')}</div>`
}
const memes=(a,b)=>a&&b&&a.leader===b.leader&&a.ids.every((x,i)=>x===b.ids[i]);
function armees(){
 const p=profil.p;if(!p){vue.innerHTML=titre('Armées')+illisible();return}
 const i=p.presets[etat.equipe]?etat.equipe:-1,g=i>=0&&p.presets[i]||p.army,place=(id,t)=>`<button class="poste" data-unite="${id}" aria-label="${ech(nomDe(id))}, niveau ${niveau(p.training[id])}">${id!==CHEF.id?`<em>${unites[id].cost}</em>`:''}${socle(id)}<strong>${ech(court(id))}</strong>${id===CHEF.id?'':'<small class="fonction">'+ROLES[unites[id].role]+'</small>'}<small>Niv. ${niveau(p.training[id])}</small></button>`;
 vue.innerHTML=titre('Armées','Un chef et huit figurines. Les quatre premières ouvrent la bataille.')+avisProfil()+`<section class="armees">
 <article class="cadre terrain">
 <div class="ordres"><div class="actions">${gerer('#equipe',g===p.army?'Modifier la formation':'Ouvrir l’équipe '+(i+1),i<0?'':i)}</div>${!profil.bataille&&(g===p.army||memes(g,p.army))?'<a class="bouton" href="#preparer">Préparer M1</a>':''}</div><div class="scene" style="background-image:url(${decor('route')})"><h2>${g===p.army?'Armée actuelle':'Équipe '+(i+1)}</h2>
 ${g!==p.army&&!memes(g,p.army)?'<p class="conseil">Aperçu uniquement. '+(profil.bataille?'La formation reste fixe pendant la bataille.':'Pour jouer avec ces figurines, ouvre cette équipe puis charge-la dans le jeu.')+'</p>':''}
 <div class="rangee chef">${place(g.leader)}</div><h3>En main · 1 à 4</h3><div class="rangee">${g.ids.slice(0,4).map(place).join('')}</div><h3>En réserve · 5 à 8</h3><div class="rangee">${g.ids.slice(4).map(place).join('')}</div></div>
 <details class="conseil"><summary>Comment composer mon armée ?</summary>
 <p>Place un tank dans les quatre premières cases pour protéger tes attaquants. Garde une carte peu coûteuse en main pour réagir vite. Chaque figurine jouée retourne en fin de réserve. La première de la file rejoint ta main.</p>
 <ul class="roles">${Object.entries(AIDE_ROLES).map(([k,x])=>`<li><b>${ROLES[k]}</b> ${x}</li>`).join('')}</ul>
 <p>Aucune armée n’est obligatoire.</p><a class="vers-plans" href="#preparer/plans">Deux plans à adapter pour le Sentier ›</a>
 <p>Touche une figurine de l’armée active, puis « Permuter ». Choisis sa nouvelle place et confirme dans le jeu. Pour ajouter une recrue, ouvre sa fiche dans la collection et choisis « Intégrer ».</p>
 <a class="bouton" href="#collection">Choisir mes figurines</a></details>
 ${bilanArmee(p,g)}</article>
 <div class="presets"><h2>Dix équipes</h2><button class="preset ${g===p.army?'choisi':''}" data-equipe="-1" aria-pressed="${g===p.army}"><b>Actuelle</b><span>${[p.army.leader,...p.army.ids].map(buste).join('')}</span></button>
 ${p.presets.map((a,k)=>a?`<button class="preset ${g===a?'choisi':''}" data-equipe="${k}" aria-pressed="${g===a}"><b>Équipe ${k+1}${memes(a,p.army)?' · alignée':''}</b><span>${[a.leader,...a.ids].map(buste).join('')}</span></button>`:profil.bataille?`<div class="preset libre">Équipe ${k+1} · libre</div>`:`<a class="preset libre" href="./play.html" data-gestion="equipe" data-cible="${k}"><b>Équipe ${k+1}</b><small>Mémoriser ici ›</small></a>`).join('')}</div></section>`
}

/* ---------- Intendance ---------- */
function progression(){
 const p=profil.p;if(!p){vue.innerHTML=titre('Rangs')+illisible();return}
 const r=rang(p),s=RANGS.xpThresholdsCumulative,t=primes(p),du=t.filter(x=>x.ouverte&&!x.recue);
 vue.innerHTML=titre('Rangs')+avisProfil()+`<section class="deux"><article class="cadre bloc"><div class="blason">${icone('rang')}<b>${r}</b></div><h2>${ech(RANGS.rankNames[r-1])}</h2><p>${nb(p.xp)} XP${s[r]?` · ${ech(RANGS.rankNames[r])} dans ${nb(s[r]-p.xp)}`:' · dernier rang'}</p>${barre(p.xp-s[r-1],(s[r]??p.xp)-s[r-1],'Vers le rang suivant')}
 <p class="note">Première victoire d’une mission : 25 XP. Les suivantes : 8 XP. Une défaite ou un abandon n’en donne pas.</p>
 <h3>Campagne</h3>${MISSIONS.filter(m=>m.jouable).map(m=>`<p class="ligne"><span>${ech(m.titre)}</span><b>${nb(victoires(p,m.n))} ${victoires(p,m.n)>1?'victoires':'victoire'} · ${faits(p,m.n).filter(f=>f.acquis).length}/2 hauts faits</b></p>`).join('')}<p class="ligne"><span>Défaites</span><b>${nb(profil.defaites)}</b></p></article>
 <article class="cadre bloc"><h2>Primes de rang</h2>${du.length?`<p class="or">${du.length>1?du.length+' primes t’attendent':'Une prime t’attend'} dans l’Intendance du jeu.</p>${gerer('#intendance','Voir les primes disponibles','primes')}`:'<p class="note">Toutes tes primes ouvertes sont encaissées.</p>'}
 <ol class="echelle">${t.map(x=>`<li class="${x.recue?'acquis':x.ouverte?'due':''}" ${x.rang===r?'aria-current="step"':''}><i>${x.rang}</i><span>${ech(RANGS.rankNames[x.rang-1])}<small>${nb(s[x.rang-1])} XP</small></span><b class="${x.currency==='gold'?'or':'ec'}">${x.recue?'✓ ':''}${x.amount} ${icone(x.currency==='gold'?'or':'eclat')}</b></li>`).join('')}</ol></article></section>`
}
function pageContrats(){
 const p=profil.p;if(!p){vue.innerHTML=titre('Contrats')+illisible();return}
 vue.innerHTML=titre('Contrats','Trois par jour. L’or tombe tout seul à la fin de la bataille.')+avisProfil()+`<section class="contrats">${contrats(p).map(q=>`<article class="cadre bloc ${q.paye?'acquis':''}"><h2>${ech(q.label)}</h2><p class="ligne"><span>${q.paye?'Payé':q.fait+' sur '+q.target}</span><b class="or">${q.reward} ${icone('or')}</b></p>${barre(q.fait,q.target,'Avancement')}${q.impossible?'<p class="note">Irréalisable pour l’instant : le jeu n’a qu’une seule difficulté.</p>':''}</article>`).join('')}</section>`
}
// Comparer l'équipement sans modifier le profil, y compris pour un emblème non acquis.
function essaiForge(p,id){
 const actif=p.equipped[id],avant=stats(p,id);
 const valeurs=[['hp','PV'],['atk','Dégâts'],['spd','Vitesse'],['atkSpd','Coups/s'],['critChance','Critique',100],['thorns','Renvoi',100]];
 const affiche=(v,m)=>nb((v||0)*(m||1),2)+(m?' %':'');
 for(const ligne of vue.querySelectorAll('[data-essai]')){
  const sceau=ligne.dataset.essai,e=emblemes[sceau],porte=actif===sceau,acquis=p.forge.includes(sceau);
  const apres=stats({...p,equipped:{...p.equipped,[id]:porte?null:sceau}},id);
  const carte=ligne.closest('article');
  carte.classList.toggle('porte',porte);
  const action=actif?'Si remplacé sur ':'Si équipé sur ';
  ligne.innerHTML='<b>'+(porte?'Équipé sur '+ech(court(id))+' · Si retiré':action+ech(court(id)))+'</b>'+
    valeurs.filter(([k])=>(avant[k]||0)!==(apres[k]||0)).map(([k,label,m])=>
    `<span><i>${label}</i>${affiche(avant[k],m)} → <strong class="${(avant[k]||0)<(apres[k]||0)?'hausse':'baisse'}">${affiche(apres[k],m)}</strong></span>`).join('');
  const cible=carte.querySelector('.viser');
  if(cible){
   cible.dataset.cible=id;
   cible.textContent=porte?'Voir le retrait gratuit ›':acquis?'Équiper gratuitement ›':'Voir l’achat · '+nb(e.cost)+' or ›';
   cible.setAttribute('aria-label',cible.textContent+' · '+e.name+' · '+nomDe(id));
  }
 }
 $('#actuel').textContent='Niv. '+avant.level+' · '+(actif?emblemes[actif].name:'Aucun emblème');
 $('#modele').innerHTML=`<button data-unite="${id}" aria-label="Fiche de ${ech(nomDe(id))}">${figurine(id)}<small>Fiche ›</small></button>`;
 $('#commande').innerHTML=gerer('#intendance','Ouvrir la forge du jeu',id);
}
function forge(){
 const p=profil.p;if(!p){vue.innerHTML=titre('Forge')+illisible();return}
 const id=Object.hasOwn(unites,etat.arg)&&possede(p,etat.arg)?etat.arg:possede(p,etat.unite)?etat.unite:p.army.ids[0];
 etat.unite=id;
 const orDu=primes(p).filter(x=>x.ouverte&&!x.recue&&x.currency==='gold').reduce((s,x)=>s+x.amount,0);
 vue.innerHTML=titre('Forge','Un achat débloque l’emblème pour toute la compagnie. Équipe-le ensuite gratuitement sur chaque figurine, un seul à la fois.')+avisProfil()+`<div class="cadre essai"><div id="modele"></div><label>Comparer sur
 <select id="comparer">${UNITES.filter(u=>possede(p,u.id)).map(u=>`<option value="${u.id}" ${u.id===id?'selected':''}>${ech(u.name)}</option>`).join('')}</select>
 <small id="actuel"></small></label><div id="commande"></div></div>
 <div class="solde"><span class="or">${nb(p.gold)} or en poche</span>${orDu?'<a href="#progression">'+nb(orDu)+' or à réclamer ›</a>':'<a href="#contrats">Contrats du jour ›</a>'}</div>
 <section class="forge">${EMBLEMES.map((e,i)=>{
  const a=p.forge.includes(e.id),qui=Object.keys(p.equipped).filter(u=>p.equipped[u]===e.id);
  return `<article class="cadre bloc embleme ${a?'acquis':''}" style="--t:${['#becde0','#ff885e','#8fe6c8','#ffd66a','#abd961','#b3a4ff'][i]}">
   <div class="insigne"><span class="sceau" aria-hidden="true">${['⬢','♦','≋','✦','✹','»'][i]}</span><div><h2>${ech(e.name)}</h2><p>${ech(e.desc)}</p></div></div>
   <div class="simulation" data-essai="${e.id}"></div>
   ${a?`<p class="note">Acquis · ${qui.length?'Porté par '+ech(qui.map(court).join(', ')):'Non porté'}</p>`:`<p class="ligne"><span>Prix · ${e.cost} or</span><b class="or">${p.gold>=e.cost?'Après achat · '+nb(p.gold-e.cost)+' or':'Manque '+nb(e.cost-p.gold)+' or'}</b></p>${barre(p.gold,e.cost,'Or réuni')}`}
   ${profil.bataille?'':a||p.gold>=e.cost?`<a href="./play.html" class="bouton viser" data-gestion="intendance" data-sceau="${e.id}"></a>`:'<a class="obtenir" href="'+(orDu?'#progression':'#contrats')+'">'+(orDu?'Voir les primes':'Voir les contrats')+' ›</a>'}
  </article>`}).join('')}</section>`;
 essaiForge(p,id);
 $('#comparer').onchange=e=>{
  etat.unite=e.target.value;
  if(location.protocol!=='file:')history.replaceState(history.state,'','#forge/'+etat.unite);
  essaiForge(p,etat.unite);
 }
}
function ligneGain(p,id,gain){
 const x=p.training[id],n=niveau(x),reste=seuil(n+1)-x;
 const equipement=emblemes[p.equipped[id]];
 return `<div class="gain-unite"><button data-unite="${id}">${socle(id)}
 <span><b>${ech(court(id))} · Niv. ${n}</b><small>Encore ${nb(reste)} XP pour le niveau ${n+1}</small>${barre(x-seuil(n),seuil(n+1)-seuil(n),'Progression de '+court(id))}</span>
 <strong class="or">+${nb(gain)} XP ›</strong></button>
 ${id===CHEF.id?'':`<a href="#forge/${id}"><span>${equipement?ech(equipement.name):'Sans emblème'}</span>Comparer à la forge ›</a>`}</div>`
}
function contratsVerses(p,d){
 if(!d||d.abandon||!Array.isArray(d.quests)||!d.quests.length||typeof d.day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d.day))return '';
 // La partie peut dater d’hier. Ne jamais déduire les gains du solde actuel.
 const payes=contrats(p,d.day).filter(q=>d.quests.includes(q.id));
 if(new Set(d.quests).size!==d.quests.length||payes.length!==d.quests.length)return '';
 if(payes.reduce((s,q)=>s+q.reward,0)!==d.gold)return '';
 return `<div class="versements"><h3>Contrats inclus dans le gain d’or</h3>
 ${payes.map(q=>`<p class="ligne"><span>${ech(q.label)}</span><b class="or">+${nb(q.reward)} or</b></p>`).join('')}</div>`;
}
function butin(){
 const p=profil.p;if(!p){vue.innerHTML=titre('Butin')+illisible();return}
 const d=p.latest&&objetBilan(p.latest)?p.latest:null,m=d&&MISSIONS[+d.mission.slice(1)-1];
 const xp=gainsUnites(d).filter(([id])=>possede(p,id));
 vue.innerHTML=titre('Butin','Tout est annoncé d’avance. Aucun tirage au sort.')+avisProfil()+`<section class="deux"><article class="cadre bloc">${d?`<div class="vignette" style="background-image:url(${decor(m.loc)})"><span>${d.abandon?'Retraite':d.won?'Victoire':'Défaite'}</span></div><h2>${ech(m.titre)}</h2><p>${Number.isFinite(d.seconds)?nb(d.seconds)+' secondes':''}${Number.isFinite(d.kills)?` · ${nb(d.kills)} ${d.kills>1?'ennemis abattus':'ennemi abattu'}`:''}${Number.isFinite(d.lost)?` · ${nb(d.lost)} ${d.lost>1?'pertes':'perte'}`:''}</p><p class="gains gros">${gains(d)}</p>${contratsVerses(p,d)}${d.first?'<p class="or">Première victoire</p>':''}${xp.length?`<h3>Expérience des figurines</h3><div class="petite bilan-xp">${xp.map(([i,x])=>ligneGain(p,i,x)).join('')}</div>`:''}`:'<h2>Pas encore de butin</h2><p>Termine une bataille pour lire son bilan ici.</p>'}</article>
 <article class="cadre bloc"><h2>Ce qui rapporte</h2>${MISSIONS.filter(x=>x.jouable).map(x=>{const r=REGLES[x.n-1],f=faits(p,x.n),tot=r.prime+r.faits.reduce((a,b)=>a+b.reward,0),eu=(victoires(p,x.n)?r.prime:0)+f.filter(y=>y.acquis).reduce((a,b)=>a+b.reward,0);return `<a class="gisement" href="#campagne/${x.n}"><span>${ech(x.titre)}<small>${eu===tot?'Tout est pris':`Encore ${tot-eu} éclats`}</small></span><b class="ec">${eu}/${tot} ${icone('eclat')}</b>${barre(eu,tot,'Éclats obtenus')}</a>`}).join('')}
 <p class="ligne"><span>Or</span><b>Contrats du jour et primes de rang</b></p><p class="ligne"><span>XP de figurine</span><b>1 par déploiement, bataille terminée</b></p></article></section>`
}

function pageSucces(){
 const p=profil.p;if(!p){vue.innerHTML=titre('Succès')+illisible();return}
 const l=succes(p),k=l.filter(x=>x.acquis).length;
 vue.innerHTML=titre('Succès',`${k} sur ${l.length}. Pour la gloire, sans récompense.`)+avisProfil()+`<section class="succes">${l.map(x=>`<article class="cadre bloc ${x.acquis?'acquis':''}"><span class="medaille" aria-hidden="true">${icone(x.icone)}</span><div><h2>${ech(x.nom)}</h2><p>${ech(x.texte)}</p>${x.acquis?'<p class="obtenu">Obtenu</p>':`${barre(x.fait,x.but,x.nom)}<p class="note">${nb(x.fait)} sur ${nb(x.but)}${x.attente?' · '+x.attente:''}</p>`}</div></article>`).join('')}</section>`
}

/* ---------- Navigation ---------- */
const RENDU={collection,chefs,progression,contrats:pageContrats,forge,bazar:forge,butin,succes:pageSucces};
const FOND={preparer:'route',campagne:'fleches',collection:'bazar',chefs:'ruines',armees:'route',progression:'ile',contrats:'bois',forge:'forge',butin:'bazar',succes:'fleches'};
function entete(){
 $('#nav').innerHTML=SECTIONS.map(([id,t,h])=>`<a href="#${h}" ${etat.page===id?'aria-current="page"':''}>${icone(id)}<span>${t}</span></a>`).join('');
 const p=profil.p;$('#bourse').innerHTML=p?`<span class="or" title="Or">${icone('or')}<b>${nb(p.gold)}</b></span><span class="ec" title="Éclats d’âme">${icone('eclat')}<b>${nb(p.shards,1)}</b></span><span class="rg" title="Expérience du compte">${icone('rang')}<b>${rang(p)}</b></span>`:''
}
function aller(rafraichir){
 const[r,arg='']=location.hash.slice(1).split('/'),brut=Object.hasOwn(PAGES,r)?r:'';
 etat.route=brut==='bazar'?'forge':brut;etat.page=PAGES[brut];etat.arg=rafraichir?'':arg;
 if(brut==='armees'&&arg==='active'&&!rafraichir)etat.equipe=-1;
 if(etat.page==='campagne'&&!rafraichir&&+arg>=1&&+arg<=9)etat.mission=Math.floor(+arg);
 const versPlan=brut==='preparer'&&!rafraichir&&/^plan/.test(arg);if(versPlan&&/^plan-[12]$/.test(arg))etat.plan=arg.at(-1)-1;
 if(feuille.open)feuille.close();
 document.body.dataset.page=etat.page;$('#fond').style.backgroundImage=`url(${decor(etat.page==='accueil'?'accueil':FOND[etat.route])})`;
 document.title=(etat.page==='accueil'?'':(SOUS[etat.page]?.find(x=>x[0]===etat.route)?.[1]||SECTIONS.find(x=>x[0]===etat.page)[1])+' · ')+'Outbinched Brawls';
 entete();(etat.route==='preparer'?preparer:({accueil,campagne,armees}[etat.page]||RENDU[etat.route]))();
 if(!rafraichir)scrollTo({top:0,behavior:'instant'});
 if(versPlan)$('#plans')?.scrollIntoView({behavior:'instant'})
}
function effacerFiltres(){
 etat.filtre=filtresInitiaux();
 etat.arg='';collection()
}
function relire(){profil=lireProfil();aller(true)}
document.addEventListener('click',e=>{
 const zoom=e.target.closest('[data-zoom]');
 if(zoom){
  const grand=$('#carte').classList.toggle('grand');
  zoom.setAttribute('aria-pressed',grand);
  zoom.textContent=grand?'Vue entière':'Agrandir';
  choisirMission(etat.mission,true);return
 }
 const affiner=e.target.closest('.affiner');
 if(affiner){
  affiner.setAttribute('aria-expanded',affiner.getAttribute('aria-expanded')!=='true');return
 }
 const groupe=e.target.closest('[data-groupe]');
 if(groupe){
  etat.filtre.groupe=groupe.dataset.groupe;
  vue.querySelectorAll('[data-groupe]').forEach(b=>b.setAttribute('aria-pressed',b===groupe));
  etagere();return
 }
 if(e.target.closest('[data-effacer]')){effacerFiltres();$('#cherche').focus();return}
 const choixPlan=e.target.closest('[data-plan]');
 if(choixPlan){
  etat.plan=+choixPlan.dataset.plan;$('#plan').innerHTML=planSentier(profil.p);
  $('#plan [data-plan="'+etat.plan+'"]').focus({preventScroll:true});$('#annonce').textContent=PLANS[etat.plan].nom+'. '+PLANS[etat.plan].resume;return
 }
 const pas=e.target.closest('[data-pas]');
 if(pas){
  const onglet=(feuille.open?feuille:$('#fiche')).querySelector('[data-partie][aria-pressed=true]')?.dataset.partie;
  const l=listeUnites(),i=l.findIndex(u=>u.id===etat.unite);
  if(i>=0){
   ouvrirFiche(l[(i+Number(pas.dataset.pas)+l.length)%l.length].id);
   const panneau=feuille.open?feuille:$('#fiche');
   if(onglet)panneau.querySelector('[data-partie="'+onglet+'"]')?.click();
   panneau.querySelector('[data-pas="'+pas.dataset.pas+'"]')?.focus({preventScroll:true})
  }
  return
 }
 const repere=e.target.closest('[data-partie]');
 if(repere){
  const panneau=repere.closest('.fiche,dialog');
  panneau.querySelectorAll('[data-partie]').forEach(b=>b.setAttribute('aria-pressed',b===repere));
  panneau.querySelectorAll('[data-volet]').forEach(zone=>zone.hidden=zone.dataset.volet!==repere.dataset.partie);
  // Garder l’onglet et le début du texte au-dessus des actions, même en paysage.
  if(panneau===feuille||panneau.id==='fiche'){
   const bas=panneau.querySelector('.choix-fiche')?.getBoundingClientRect().top??Infinity;
   const haut=panneau.getBoundingClientRect().top;
   const y=repere.getBoundingClientRect();
   if(y.bottom+70>bas||y.top<haut+54)panneau.scrollTop+=y.top-haut-60;
  }
  return
 }
 const lien=e.target.closest('[data-gestion]');
 if(lien&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&location.protocol!=='file:'){
  e.preventDefault();
  const y=scrollY;
  const retour=feuille.open?feuille.querySelector('[data-personnage]')?.dataset.personnage:null;
  gestion(lien,()=>{
   relire();
   if(retour&&etat.route==='collection'&&!listeUnites().some(u=>u.id===retour))effacerFiltres();
   // relire() reconstruit la vue. Rétablir le déclencheur avant showModal
   // pour que la fermeture native rende le focus à la bonne figurine.
   scrollTo({top:y,behavior:'instant'});
   if(retour){
    const source=[...vue.querySelectorAll('[data-unite]')].find(b=>b.dataset.unite===retour);
    (source||vue).focus({preventScroll:true});
    ouvrirFiche(retour);
   }else{
    const action=[...vue.querySelectorAll('[data-gestion]')].find(b=>
     ['gestion','cible','sceau'].every(k=>b.dataset[k]===lien.dataset[k]));
    (action||vue).focus({preventScroll:true});
   }
  });
  return
 }
 const b=e.target.closest('[data-unite],[data-mission],[data-lieu],[data-equipe],[data-fermer]');
 if(!b){if(e.target===feuille)feuille.close();return}
 const d=b.dataset;
 if('fermer'in d)feuille.close();
 else if(d.unite){
  ouvrirFiche(d.unite);
  if(e.detail===0&&b.matches('.piece')&&!feuille.open)$('#fiche [data-partie]')?.focus()
 }
 else if(d.mission)choisirMission(+d.mission);
 else if(d.lieu){const ms=MISSIONS.filter(m=>m.loc===d.lieu),i=ms.findIndex(m=>m.n===etat.mission);choisirMission(ms[(i+1)%ms.length].n)}
 else if(d.equipe){etat.equipe=+d.equipe;const y=scrollY;armees();scrollTo({top:large()?y:0,behavior:'instant'});(large()?vue.querySelector(`[data-equipe="${d.equipe}"]`):vue.querySelector('.ordres a'))?.focus({preventScroll:true})}
});
document.addEventListener('input',e=>{const t=e.target;if(t.id==='cherche')etat.filtre.texte=t.value;else if(t.dataset.f)etat.filtre[t.dataset.f]=t.type==='checkbox'?t.checked:t.value;else return;etagere()});
// Flèches du clavier dans les grilles.
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!feuille.open&&document.activeElement?.closest('#fiche')){
  vue.querySelector('.piece[aria-pressed=true]')?.focus();return
 }
 const g=document.activeElement?.closest?.('.etagere,.rail,.presets,.terrain');if(!g||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
 const l=[...g.querySelectorAll('button')],i=l.indexOf(document.activeElement);if(i<0)return;
 const y=l[0].offsetTop,col=Math.max(1,l.findIndex(x=>x.offsetTop!==y));
 const k=i+({ArrowLeft:-1,ArrowRight:1,ArrowUp:-col,ArrowDown:col})[e.key];if(l[k]){e.preventDefault();l[k].focus();if(g.classList.contains('etagere')&&large())ouvrirFiche(l[k].dataset.unite)}
});
addEventListener('hashchange',()=>aller());
addEventListener('pageshow',e=>{if(e.persisted)relire()});
addEventListener('storage',e=>{if(!$('.gestion')&&(e.key===null||e.key===CLE||e.key===CLE+'.bak'))relire()});
if(location.hash.startsWith('#mission'))location.replace('./play.html'+location.hash);
aller();

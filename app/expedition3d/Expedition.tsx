import {AtlasPanel} from './ExplorationPanels';
import {chapterGuide,findPlace} from './navigation';
import {CampaignPanel,DisciplinePanel,type CampaignPanelId} from './CampaignPanels';
import {WEAPONS} from './arsenal';
import React,{useCallback,useEffect,useRef,useState} from 'react';
import {Expedition,loadProgress,type Snapshot} from './game';
import {CLASSES,skillCooldown,type ClassId} from '../rpg';
import {RECIPES,canBrew,type Preparation} from '../alchemy';
import {CONTRACTS,contractProgress,contractReady} from '../contracts';
import {TALENT_BRANCHES,canLearnTalent} from '../talents';
import {GEAR,SAVE_KEY} from './progress';
import {places,solids} from './world';
import './expedition.css';
type Panel=CampaignPanelId|'pause'|'bag'|'atlas'|'talents'|'contracts'|'help';
export default function ExpeditionPage(){
 const canvas=useRef<HTMLCanvasElement>(null),game=useRef<Expedition|null>(null);const [snap,setSnap]=useState<Snapshot|null>(null),[started,setStarted]=useState(false),[panel,setPanel]=useState<Panel|null>(null),[classChoice,setClass]=useState<ClassId>('blade'),[error,setError]=useState(''),[hasSave,setHasSave]=useState(false),[confirmNew,setConfirmNew]=useState(false);
 useEffect(()=>{
  try{setHasSave(!!localStorage.getItem(SAVE_KEY));const g=new Expedition(canvas.current!,loadProgress(),setSnap,()=>setPanel(game.current?.dialogue?'talk':'pause'));game.current=g;g.emit();return()=>{g.dispose();game.current=null}}
  catch(e){setError('Le rendu 3D n’a pas pu démarrer sur ce navigateur. La version classique reste disponible.');console.error(e)}
 },[]);
 useEffect(()=>{const onKey=(e:KeyboardEvent)=>{if(e.code==='Escape'&&panel&&game.current&&game.current.p.hp>0){game.current.dialogue=null;setPanel(null);game.current.resume()}};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[panel]);
 const p=snap?.p,g=game.current;
 const guide=p?chapterGuide(p):null;
 const openChapterAtlas=useCallback(()=>{
  const gameNow=game.current;
  if(!gameNow||gameNow.paused||gameNow.p.hp<=0)return;
  const step=chapterGuide(gameNow.p);
  if(!step)return;
  gameNow.trackPlace(step.id);
  gameNow.dialogue=null;
  gameNow.pause();
  setPanel('atlas');
 },[]);
 useEffect(()=>{
  if(!started||panel)return;
  const onAtlasKey=(event:KeyboardEvent)=>{
   if(event.code==='KeyM'&&!event.repeat){event.preventDefault();openChapterAtlas()}
  };
  window.addEventListener('keydown',onAtlasKey);
  return()=>window.removeEventListener('keydown',onAtlasKey);
 },[started,panel,openChapterAtlas]);
 const begin=(resume:boolean)=>{if(!g)return;if(!resume&&hasSave&&!confirmNew){setConfirmNew(true);return}setStarted(true);setPanel(null);setConfirmNew(false);if(resume){if(g.p.hp<=0)g.respawn();else g.resume()}else g.newGame(classChoice);setHasSave(true)};
 const open=(v:Panel)=>{if(g)g.dialogue=null;g?.pause();setPanel(v)};
 const resume=()=>{if(g)g.dialogue=null;setPanel(null);g?.resume()};
 return <main className="expedition-app">
  <canvas ref={canvas} className="expedition-canvas" aria-label="Monde 3D d’Outbinched : déplacement au clavier ou avec deux pouces"/>
  {!started&&<div className="expedition-title">
   <div className="edition">LES CHRONIQUES DU SERMENT · CHAPITRE I</div>
   <h1>OUTBINCHED<span>La vallée des Veilleurs</span></h1>
   <p className="title-story">Les cloches se sont tues.<br/>Quelque chose veille encore, au-delà du pont.</p>
   <div className="class-label">CHOISISSEZ VOTRE SERMENT</div>
   <div className="class-grid">{(Object.entries(CLASSES) as [ClassId,typeof CLASSES.blade][]).map(([id,c])=><button key={id} className={classChoice===id?'chosen':''} onClick={()=>setClass(id)} aria-pressed={classChoice===id}><span>{c.icon}</span>{c.name}</button>)}</div>
   <p className="class-lore">{CLASSES[classChoice].lore}</p>
   {error?<p role="alert">{error}</p>:<div className="title-actions">{hasSave&&<button className="primary" onClick={()=>begin(true)}>Continuer l’expédition <span>→</span></button>}<button className={hasSave?'secondary':'primary'} onClick={()=>begin(false)}>{confirmNew?'Confirmer la nouvelle expédition':hasSave?'Nouvelle expédition':'Entrer dans la vallée'} <span>→</span></button>{confirmNew&&<><p>Remplace uniquement votre expédition 3D. Votre partie classique est conservée.</p><button onClick={()=>setConfirmNew(false)}>Annuler</button></>}</div>}
   <div className="title-footer"><a href="?classic=1">Version classique & sauvegarde précédente ↗</a><span>EXPLORATION · COMBAT · SECRETS</span></div>
  </div>}
  {started&&snap&&p&&<>
   <header className="expedition-top"><div><span className="eyebrow">{p.zone==='valley'?'VALBRUME & SES CONFINS':p.zone==='cistern'?'LA CITERNE DES PASSEURS':'LE DONJON DU SERMENT'}</span><p>{snap.objective}</p>{guide&&!panel&&p.hp>0&&<button className="chapter-guide" onClick={openChapterAtlas} aria-keyshortcuts="M"><span aria-hidden="true">⌖</span> {guide.label} <kbd aria-hidden="true">M</kbd></button>}</div><button onClick={()=>open('pause')} aria-label="Ouvrir le menu">☰ <span>Menu</span></button></header>
   <div className="expedition-compass">{['N','NE','E','SE','S','SO','O','NO'][Math.round((((-p.yaw*180/Math.PI)%360+360)%360)/45)%8]} <span>◆</span> {p.zone==='valley'?'Vallée des Veilleurs':p.zone==='cistern'?'Citerne des passeurs':'Crypte du gardien'}</div>
   <div className={'crosshair '+(snap.locked?'locked ':'')+(snap.feedback>0?snap.feedbackKind:'')}>{snap.locked?'◇':'·'}</div>
   {snap.target&&<div className={'enemy-health '+(snap.target.wind?'warning':'')}><span>{snap.target.name}</span><div><i style={{width:`${Math.max(0,snap.target.hp/snap.target.max)*100}%`}}/></div><div className="posture-bar"><i style={{width:`${Math.min(100,snap.target.poise/(snap.target.max>=400?120:60)*100)}%`}}/></div><small>{snap.target.wind?(snap.target.move||'Attaque imminente · parez ou esquivez'):' '}</small></div>}
   {snap.combatFeed.length>0&&<div className="combat-feed" aria-label="Retours de combat">{snap.combatFeed.map(entry=><div key={entry.id} className={entry.kind}>{entry.text}</div>)}</div>}
   {snap.notice&&<div className="expedition-notice" role="status">{snap.notice}</div>}
   {p.trackedPlace&&!panel&&<div className="tracked-destination">◇ {findPlace(p.trackedPlace)?.place.name}{findPlace(p.trackedPlace)?.zone===p.zone?' · '+Math.round(Math.hypot((findPlace(p.trackedPlace)?.place.x||0)-p.x,(findPlace(p.trackedPlace)?.place.z||0)-p.z))+' m':' · autre zone'}</div>}
   {snap.hint&&!panel&&<button className="interact-prompt" onClick={()=>g?.interact()}><kbd>E</kbd> {snap.hint} <span>↗</span></button>}
   <div className="expedition-bottom">
    <div className="vitals"><span>{CLASSES[p.classId].icon} {CLASSES[p.classId].name} <b>Niv. {p.level}</b></span>{(['hp','mana','stamina'] as const).map((k,i)=><div className={'vital '+k} key={k}><label>{['Vie','Mana','Endurance'][i]}</label><div role="meter" aria-label={['Vie','Mana','Endurance'][i]} aria-valuenow={Math.round(p[k])} aria-valuemin={0} aria-valuemax={100}><i style={{width:`${p[k]}%`}}/></div><small>{Math.round(p[k])}</small></div>)}</div>
    <div className="skillbar">{CLASSES[p.classId].skills.map((sk,i)=><button key={sk.name} onClick={()=>g?.skill(i)} disabled={snap.cooldowns[i]>0||p.mana<sk.cost*(p.mastery==='well'?.9:1)} title={`${sk.name} — ${sk.description}`}><span className="cooldown-dial" aria-hidden="true" style={{background:`conic-gradient(#081410c9 ${Math.min(1,snap.cooldowns[i]/Math.max(.1,g?skillCooldown(sk,g.stats()):sk.cooldown))*360}deg,transparent 0)`}}/><kbd>{i+1}</kbd><span>{sk.icon}</span><small>{snap.cooldowns[i]>0?Math.ceil(snap.cooldowns[i])+'s':Math.ceil(sk.cost*(p.mastery==='well'?.9:1))+' ✦'}</small><label>{sk.name}</label></button>)}<button onClick={()=>g?.heal()} disabled={p.potions===0||p.hp>=100} title="Potion de soin"><kbd>H</kbd><span>✚</span><small>×{p.potions}</small><label>Soin</label></button><button onClick={()=>g?.prepare()} disabled={p.alchemyCooldown>0||p[p.prepared as Preparation]===0} title="Préparation équipée"><kbd>X</kbd><span>◕</span><small>{p.alchemyCooldown>0?Math.ceil(p.alchemyCooldown)+'s':'×'+p[p.prepared as Preparation]}</small><label>{RECIPES.find(r=>r.id===p.prepared)?.name}</label></button></div>
    <div className="travel-tools"><button onClick={()=>g?.toggleLock()} className={snap.locked?'active':''}>◇ <span>Verrouiller · F</span></button><button onClick={()=>open('atlas')}>⌖ <span>Atlas</span></button><button onClick={()=>open('bag')}>▣ <span>Sac</span></button></div>
   </div>
   <div className="touch-hints"><span>Pouce gauche : marcher · tap : sauter</span><span>Pouce droit : viser · tap : attaquer · maintien : parer</span></div>
   {!panel&&<div className="weapon-action"><span>{WEAPONS[p.weapon].name} {p.flight?'· Souffle acquis':''}</span><button onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);g?.startCharge()}} onPointerUp={()=>g?.releaseCharge()} onPointerCancel={()=>{if(g){g.charging=false;g.charge=0}}}>Maintenir : charge · R</button>{snap.charge>0&&<progress aria-label="Puissance de charge" max={.75} value={snap.charge}/>} {snap.riposte&&<b>OUVERTURE DE RIPOSTE</b>}</div>}
   {snap.guard&&<div className="guard-indicator">◇ GARDE</div>}
   {snap.saveError&&<div role="alert" className="save-error">{snap.saveError}</div>}
   {snap.feedback>0&&snap.feedbackKind==='hurt'&&<div className="damage-vignette"/>}
   <span className="performance">{snap.fps} FPS · {snap.calls} appels · {snap.quality}</span>
  </>}
  {started&&panel&&snap&&p&&<div className="expedition-modal-backdrop"><section className="expedition-menu" role="dialog" aria-modal="true" aria-label="Menu de l’expédition">
   <header><div><span className="eyebrow">OUTBINCHED · EXPÉDITION EN PAUSE</span><h2>{p.hp<=0?'Le serment demeure':{pause:'Au bord du chemin',bag:'Les provisions du voyage',atlas:'Atlas des Veilleurs',talents:'Les voies du serment',contracts:'Le panneau de Valbrume',help:'Les gestes du voyageur',arsenal:'Les armes du serment',forge:'L’atelier de Rune',story:'Les voix de Valbrume',talk:'Une voix sur le chemin',bestiary:'Les créatures du serment',villageworks:'Rebâtir Valbrume'}[panel]}</h2></div>{p.hp>0&&<button onClick={resume} aria-label="Reprendre le jeu">✕</button>}</header>
   <nav>{(['pause','atlas','bag','arsenal','talents','story','bestiary','villageworks','contracts','help'] as Panel[]).map((v,i)=><button key={v} className={panel===v?'active':''} onClick={()=>setPanel(v)}>{['Pause','Atlas','Sac','Arsenal','Talents','Journal','Bestiaire','Village','Contrats','Commandes'][i]}</button>)}</nav>
   {p.hp<=0?<div className="menu-content"><p>Vous revenez au dernier feu. Les découvertes et le butin restent acquis ; vous perdez 10 % de votre or.</p><button className="primary" onClick={()=>{setPanel(null);g?.respawn()}}>Revenir au feu</button></div>:<div className="menu-content">
    {(['arsenal','forge','story','talk','bestiary','villageworks'] as string[]).includes(panel)&&<CampaignPanel panel={panel as CampaignPanelId} p={p} g={g} open={setPanel}/>}
    {panel==='pause'&&<><p className="menu-objective">{snap.objective}</p><div className="pause-actions"><button className="primary" onClick={resume}>Reprendre l’expédition →</button><button onClick={()=>g?.toggleSound()}>{snap.sound?'♫ Couper':'♫ Activer'} le son</button></div><h3>Musique, ambiance et effets</h3><div className="control-settings audio-settings">{(['music','ambience','effects'] as const).map((key,i)=><label key={key}>{['Musique','Ambiance','Effets'][i]} · {Math.round(snap.audioSettings[key]*100)} %<input type="range" min="0" max="1" step="0.05" value={snap.audioSettings[key]} onChange={e=>g?.setAudio(key,Number(e.target.value))}/></label>)}</div><button disabled={!snap.sound} onClick={()=>g?.previewAudio()}>Écouter une parade</button>{snap.audioError&&<p role="status">{snap.audioError}</p>}<p className="muted">Le son démarre après votre entrée dans la vallée. Les volumes sont mémorisés séparément de la partie.</p><h3>Qualité du rendu</h3><div className="quality-options">{['Fluide','Équilibré','Détaillé'].map(q=><button key={q} className={snap.quality===q?'active':''} onClick={()=>g?.setQuality(q)}>{q}</button>)}</div><h3>Caméra & confort</h3><div className="control-settings"><label>Sensibilité · {snap.preferences.sensitivity.toFixed(2)}<input type="range" min="0.35" max="2.5" step="0.05" value={snap.preferences.sensitivity} onChange={e=>g?.setPreference('sensitivity',Number(e.target.value))}/></label>{([['invertY','Inverser la caméra verticale'],['gestures','Raccourcis par balayage du pouce droit'],['motion','Mouvements de caméra'],['autoQuality','Adapter automatiquement la qualité']] as const).map(([key,label])=><label key={key}><input type="checkbox" checked={snap.preferences[key]} onChange={e=>g?.setPreference(key,e.target.checked)}/>{label}</label>)}</div><p className="muted">{snap.fps} FPS · {snap.frameMs} ms/image · {snap.calls} appels de rendu. Le mode automatique réduit la qualité après quatre mesures lentes consécutives. Résolution de rendu plafonnée à environ 2 mégapixels.</p><p className="muted">Sauvegarde automatique aux découvertes, aux feux et pendant le voyage. La partie classique reste séparée.</p><a href="?classic=1">Rejoindre la version classique ↗</a><button className="text-button" onClick={()=>{setStarted(false);setPanel(null)}}>Retour au choix du personnage</button></>}
    {panel==='atlas'&&<AtlasPanel p={p} g={g} snap={snap}/>}
    {panel==='bag'&&<><div className="bag-summary"><b>{p.gold} or</b><span>{p.potions} potions de soin</span><span>Niveau {p.level} · {p.xp}/{p.level*35} XP</span></div><h3>Équipement</h3><div className="gear-list">{GEAR.filter(v=>p.gear.includes(v.id)).map(v=><article key={v.id}><div><b>{v.name}</b><p>+{v.power} puissance · +{v.armor} armure</p></div><button disabled={p.equipped===v.id} onClick={()=>g?.equip(v.id)}>{p.equipped===v.id?'Équipé':'Équiper'}</button></article>)}</div><h3>Dernières trouvailles</h3>{p.lootLog.length?<ul className="loot-history">{p.lootLog.map((line,i)=><li key={i}>{line}</li>)}</ul>:<p>Vos récompenses apparaîtront ici.</p>}<h3>Alchimie</h3><p>Achillées : {p.herb} · Morilles : {p.mushroom} · Résines : {p.resin}</p><div className="recipe-list">{RECIPES.map(r=><article key={r.id}><div><b>{r.icon} {r.name} ×{p[r.id]}</b><p>{r.description}</p><small>{r.cost.herb?'1 achillée ':''}{r.cost.mushroom?'1 morille ':''}{r.cost.resin?'1 résine':''}</small></div><div><button disabled={!canBrew(p,r.id)} onClick={()=>g?.craft(r.id)}>Préparer</button><button disabled={p.prepared===r.id} onClick={()=>{if(g){g.p.prepared=r.id;g.save();g.emit()}}}>{p.prepared===r.id?'Sélectionné':'Sélectionner'}</button></div></article>)}</div></>}
    {panel==='talents'&&<><DisciplinePanel p={p} g={g}/><h3>Talents communs</h3><p>{p.talent} point{p.talent!==1?'s':''} disponible{p.talent!==1?'s':''}. Un point par niveau ; les rangs demandent les niveaux 2, 3 et 4.</p><div className="talent-list">{TALENT_BRANCHES.map(b=><article key={b.key}><h3>{b.icon} {b.name}</h3>{b.steps.map((s,i)=><p key={s} className={(p[b.key]||0)>i?'learned':''}>{(p[b.key]||0)>i?'◆':'◇'} {s}</p>)}<button disabled={!canLearnTalent(p,b.key,p.talent,p.level)} onClick={()=>g?.learn(b.key)}>Apprendre · {(p[b.key]||0)}/3</button></article>)}</div></>}
    {panel==='contracts'&&<div className="contract-list">{CONTRACTS.filter(c=>c.id!==4).map(c=><article key={c.id}><span className="eyebrow">{c.issuer}</span><h3>{c.title}</h3><p>{c.text}</p>{c.objectives.map(o=><div key={o.key} className="contract-progress"><span>{o.label}</span><b>{Math.min(o.target,contractProgress(p,o.key))}/{o.target}</b></div>)}<p>{c.gold} or · {c.ashes} XP · {c.potions} potion(s)</p><button disabled={!!(p.contractClaimed&(1<<c.id))||!!(p.contractAccepted&(1<<c.id))&&!contractReady(p,c.id)} onClick={()=>g?.contract(c.id,!!(p.contractAccepted&(1<<c.id)))}>{p.contractClaimed&(1<<c.id)?'Récompense reçue':p.contractAccepted&(1<<c.id)?contractReady(p,c.id)?'Recevoir la récompense':'En cours':'Accepter le contrat'}</button></article>)}</div>}
    {panel==='help'&&<><h3>Clavier & souris</h3><p>ZQSD / WASD : marcher · souris : viser · clic gauche : attaquer (maintenir puis relâcher pour charger) · clic droit : parer · Espace : sauter / souffle aérien acquis · Maj : esquiver · F : verrouiller · E : interagir · 1 / 2 / 3 : compétences · H : soin · X : préparation · M : tracer la route du chapitre · Échap / Tab : pause.</p><h3>Deux pouces</h3><p>Gauche : déplacer, tap bref pour sauter. Droite : déplacer la vue, tap bref pour attaquer, maintien immobile pour parer. Glissement rapide vers le bas : esquiver ; vers le haut : compétence 1 ; vers la gauche : compétence 2 ; vers la droite : compétence 3. Le bouton de charge permet de maintenir puis relâcher une attaque puissante. Après avoir obtenu le souffle, un nouveau tap du pouce gauche en l’air déclenche l’impulsion. Les icônes permettent aussi d’utiliser les compétences et de verrouiller une cible.</p><h3>Le gardien</h3><p>Sa frappe au sol se saute ; son balayage peut être paré ou évité. En phase de foudre, quittez les cercles bleus avant leur explosion. Les lames annoncent une attaque frontale : contournez-le pendant la préparation.</p><h3>Lire le combat</h3><p>Un ennemi lève son arme avant de frapper. Parez dans les premières 0,24 seconde de votre garde pour l’interrompre. Les compétences offensives appliquent la marque de votre classe ; une attaque normale la consomme. Les projectiles rencontrent les murs et le terrain.</p><h3>Retrouver son chemin</h3><p>Le donjon est au nord. Son sceau est sur la galerie est : empruntez sa rampe depuis le vestibule. Après le gardien, prenez son cœur puis revenez auprès d’Elenn au village.</p></>}
   </div>}
  </section></div>}
 </main>
}

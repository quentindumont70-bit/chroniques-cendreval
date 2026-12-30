import { Stage } from './stage.js';
import { Sound } from './audio.js';
import { UI, NAMES, icon } from './ui.js';
import { play, HEROES } from './story.js';
import { tournoi } from './tournoi.js';
import { nom } from './nom.js';
import { course } from './course.js';
import { conclave } from './conclave.js';
import { phare } from './phare.js';
import { scenes as PHARE_SCENES, END as PHARE_END } from './phare-data.js';
import { resumeFacts, replayFacts, storePhare } from './phare-session.js';
import { mountPhareFallback } from './phare-fallback.js';
import {tonneau} from './tonneau.js';
import {scenes as TONNEAU_SCENES,END as TONNEAU_END} from './tonneau-data.js';
import {resumeFacts as resumeTonneau,replayFacts as replayTonneau,storeTonneau} from './tonneau-session.js';
import {mountTonneauFallback} from './tonneau-fallback.js';
import {mallette} from './mallette.js';
import {scenes as MALLETTE_SCENES,END as MALLETTE_END} from './mallette-data.js';
import {resumeFacts as resumeMallette,replayFacts as replayMallette,storeMallette} from './mallette-session.js';
import {mountMalletteFallback} from './mallette-fallback.js';
import {piece} from './piece.js';
import {scenes as PIECE_SCENES,END as PIECE_END} from './piece-data.js';
import {resumeFacts as resumePiece,replayFacts as replayPiece,storePiece} from './piece-session.js';
import {mountPieceFallback} from './piece-fallback.js';
import { reveal } from './kit.js';
import { Moteur } from './libre.js';
import { COMPAGNONS, ROLES, placer, valide } from './tablee.js';

const $ = s => document.querySelector(s), KEY = 'outbinched-role-critique';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, store = o => { try { localStorage.setItem(KEY, JSON.stringify({ ...load(), ...o })); } catch { } };
let S;
try {
  S = new Stage($('#c'));
} catch (e) { // sans WebGL 2 : on le dit, et on laisse une sortie au lieu d'un chargement sans fin
  $('#bar').hidden = true;
  $('#lt').textContent = 'Ce navigateur refuse la 3D (WebGL 2), la table ne peut pas s’éclairer. Une version récente de Chrome, Safari ou Firefox devrait suffire.';
  const b = document.createElement('button');
  b.className = 'big';
  b.textContent = 'Remonter';
  b.onclick = () => parent !== window ? parent.postMessage({ type: 'outbinched:quitter' }, '*') : location.assign('../../index.html');
  $('#load').append(b);
  mountPhareFallback($('#load'));
  mountTonneauFallback($('#load'));
  mountMalletteFallback($('#load'));
  mountPieceFallback($('#load'));
  b.focus();
  throw e;
}
const A = new Sound(), ui = new UI(S, A);
S.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const nextFrame = () => new Promise(r => { let d = 0; const f = () => { if (!d) { d = 1; r(); } }; requestAnimationFrame(() => setTimeout(f)); setTimeout(f, 120); });

const bulle = (b, t) => { b.title = t; b.setAttribute('aria-label', t); }, presse = (b, v) => b.setAttribute('aria-pressed', !!v);
// réglages gardés d'une partie à l'autre
const REG = { vol: 1, mus: 1, cps: 46, auto: false, calm: null, fin: 360, ...(load().reg || {}) }; let pause = false, enJeu = false;
function regle(o = {}) { Object.assign(REG, o); store({ reg: REG }); A.volume(REG.vol); A.musique(REG.mus); ui.cps = REG.cps; ui.auto = REG.auto; if (REG.calm !== null) S.calm = REG.calm; S.finesse(REG.fin); peindreReg(); }
function peindreReg() { $('#rVol').value = REG.vol * 100; $('#rMus').value = REG.mus * 100; for (const r of [$('#rVol'), $('#rMus')]) r.style.setProperty('--v', r.value + '%'); for (const [id, k] of [['#rVit', 'cps'], ['#rFin', 'fin']]) for (const b of document.querySelectorAll(id + ' button')) presse(b, +b.dataset.v === REG[k]); presse($('#bAuto'), REG.auto); presse($('#bCalm'), S.calm); }
function menu(on) { const m = $('#menu'); m.hidden = !on; pause = ui.gele = !!on; if (on) { S.mx = S.my = 0; $('#log').hidden = true; $('#mGo').textContent = enJeu ? 'Reprendre' : 'Fermer'; m.querySelector('h2').textContent = enJeu ? 'Pause' : 'Réglages'; const q = $('#mQuit'); q.hidden = !enJeu; q.textContent = 'Quitter la partie'; q.dataset.sur = ''; peindreReg(); $('#mGo').focus({ preventScroll: true }); A.play('page'); } }
function carnet(on, quel) { const l = $('#log'); l.hidden = !on; ui.gele = !!on || pause; if (!on) return; $('#bLog').classList.remove('neuf'); const c = quel ? quel === 'C' : ui.carnet.length > 0 || !ui.log.length, b = $('#logb'); $('#tC').setAttribute('aria-selected', c); $('#tJ').setAttribute('aria-selected', !c); b.innerHTML = '';
  const p = (cl, t, i) => { const e = document.createElement('p'); e.className = cl; if (i) e.append(icon(i)); const s = document.createElement('span'); s.textContent = t; e.append(s); b.append(e); }; if (c) { if (!ui.carnet.length) p('vide', 'Rien encore. Ce que vous comprendrez sera noté ici, et pèsera dans les derniers jets.'); for (const i of ui.carnet) p('ind', i.t, i.allie ? 'main' : 'oeil'); b.scrollTop = 0; } else { for (const [n, t] of ui.log.slice(-160)) { const e = document.createElement('p'), q = document.createElement('b'); q.textContent = n; e.append(q, ' ' + t); b.append(e); } b.scrollTop = 1e6; } }
function controls() {
  for (const b of document.querySelectorAll('#hud button')) b.append(icon(b.dataset.i)); bulle($('#bLog'), 'Carnet (J)'); bulle($('#bMenu'), 'Pause et réglages (Échap)');
  const v = () => { const l = window.__fight ? ['carte', 'dessus', 'siege'] : ['siege', 'dessus']; S.setView(l[(l.indexOf(S.view) + 1) % l.length]); A.play('page'); }; $('#bView').onclick = v; S.onView = x => bulle($('#bView'), (x === 'siege' ? window.__fight ? 'Vue du cercle' : 'Vue de dessus' : x === 'carte' ? 'Vue de dessus' : 'Vue du siège') + ' (V)'); S.onView('siege');
  const snd = $('#bSnd'), dirSon = () => { snd.replaceChildren(icon(A.on ? 'son' : 'muet')); bulle(snd, A.on ? 'Couper le son (M)' : 'Remettre le son (M)'); presse(snd, !A.on); }; snd.onclick = () => { A.toggle(); dirSon(); }; dirSon();
  $('#bFull').onclick = () => { const d = document; d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen?.().catch(() => { }); }; if (!document.fullscreenEnabled) $('#bFull').hidden = true;
  $('#bCalm').onclick = () => regle({ calm: !S.calm }); $('#bAuto').onclick = () => regle({ auto: !REG.auto }); $('#rVol').oninput = e => regle({ vol: e.target.value / 100 }); $('#rMus').oninput = e => regle({ mus: e.target.value / 100 }); for (const [id, k] of [['#rVit', 'cps'], ['#rFin', 'fin']]) for (const b of document.querySelectorAll(id + ' button')) b.onclick = () => { regle({ [k]: +b.dataset.v }); A.play('tic'); };
  $('#bMenu').onclick = $('#bOpt').onclick = () => menu(true); $('#mGo').onclick = () => menu(false); $('#menu').onclick = e => { if (e.target.id === 'menu') menu(false); };
  $('#mQuit').onclick = e => { const b = e.currentTarget; if (!b.dataset.sur) { b.dataset.sur = 1; b.textContent = 'Sûr ? L’acte en cours sera perdu'; return; } menu(false); quitter?.(); };
  $('#bLog').onclick = () => carnet($('#log').hidden); $('#logx').onclick = () => carnet(false); $('#tC').onclick = () => carnet(true, 'C'); $('#tJ').onclick = () => carnet(true, 'J');
  addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey || e.target.closest?.('textarea,input')) return; const k = e.key.toLowerCase(); if (pause && k !== 'escape') return; if (k === 'v') v(); if (k === 'm') $('#bSnd').click(); if (k === 'j' && enJeu) $('#bLog').click(); if (k === 'a' && enJeu) regle({ auto: !REG.auto }); if (k === 'escape') { if (!$('#log').hidden) carnet(false); else if (!$('#menu').hidden) menu(false); else if (enJeu && !window.__fight?.sel) menu(true); } });
  let d = null; const g = $('#game'); g.addEventListener('pointerdown', e => { d = [e.clientX, e.clientY, S.mx, S.my]; ui.dragged = false; });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !d) { S.mx = (e.clientX / innerWidth - .5) * .9; S.my = (e.clientY / innerHeight - .5) * .7; } else if (d && S.view === 'carte') { if (Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 9) ui.dragged = true; } else if (d) { const x = e.clientX - d[0], y = e.clientY - d[1]; if (Math.hypot(x, y) > 9) ui.dragged = true; S.mx = Math.max(-1.3, Math.min(1.3, d[2] - x / innerWidth * 2.4)); S.my = Math.max(-1, Math.min(1, d[3] - y / innerHeight * 2)); } });
  const up = () => { d = null; setTimeout(() => ui.dragged = false); }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  addEventListener('wheel', e => { if (S.view === 'dessus' && !e.target.closest?.('#log')) S.zoom = Math.max(.5, Math.min(1.15, S.zoom * (1 + Math.sign(e.deltaY) * .08))); }, { passive: true });
  addEventListener('resize', () => S.resize());
}
let paused = false, last = 0, slow = 0, shrunk = 0; function loop(now) { requestAnimationFrame(loop); if (window.__hold || paused || pause) { last = now; return; } const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now; S.update(dt); S.render(); ui.frame();
  slow = slow * .97 + (raw > .03 ? .03 : 0); if (slow > .8 && shrunk < 2 && now > 9000) { shrunk++; slow = 0; S.px.targetH = Math.min(S.px.targetH, shrunk === 1 ? 300 : 240); S.pasOmbre = shrunk + 2; S.resize(); } }

async function pickHero() {
  const p = $('#pick'), r = $('#heroes'); r.innerHTML = ''; p.hidden = false; return new Promise(res => { for (const id in HEROES) { const h = HEROES[id], b = document.createElement('button'); b.className = 'hero'; b.dataset.v = id; b.innerHTML = `<img src="${S.faces[id]}" alt=""><b>${NAMES[id]}</b><em>${h.cl}</em><span class="race">${h.race}</span><span class="st">${Object.entries(h.st).map(([k, v]) => { const m = Math.floor((v - 10) / 2); return `<i class="${k === h.adv ? 'a' : ''}"><u>${k}</u>${m >= 0 ? '+' : '−'}${Math.abs(m)}</i>`; }).join('')}</span><span class="ln">${h.line}</span>`; b.onclick = () => { A.play('carte'); p.hidden = true; res(id); }; r.append(b); } });
}
// les quatre autres chaises : six héros possibles, la dernière tablée est déjà proposée
async function pickTable(me, avant) {
  const p = $('#crew'), r = $('#mates'), go = $('#crewGo'), msg = $('#crewN'); r.innerHTML = ''; const pris = new Set(valide(me, avant) ? avant : ROLES); p.hidden = false;
  return new Promise(res => {
    const peindre = plein => { for (const b of r.children) b.setAttribute('aria-pressed', pris.has(b.dataset.m)); const n = 4 - pris.size; go.disabled = n > 0; msg.textContent = plein ? 'Quatre chaises, pas une de plus. Touchez d’abord quelqu’un pour qu’il se lève.' : n ? `Il reste ${n === 1 ? 'une chaise' : n + ' chaises'}.` : pris.has('sanchez') ? 'La tablée est complète.' : 'La tablée est complète. Sans Sanchez, personne ne lancera un dé « en rythme ».'; };
    for (const id in COMPAGNONS) { if (id === me) continue; const c = COMPAGNONS[id], b = document.createElement('button'); b.className = 'mate'; b.dataset.m = id; b.innerHTML = `<img src="${S.faces[id]}" alt=""><b>${NAMES[id]}</b><em>${c.cl}</em><span>${c.table}</span><span class="ar">${c.arene}</span>`; b.onclick = () => { if (pris.has(id)) pris.delete(id); else if (pris.size === 4) { A.play('page'); return peindre(1); } else pris.add(id); A.play('carte'); peindre(); }; r.append(b); }
    go.onclick = () => { A.play('page'); p.hidden = true; res([...pris]); }; peindre();
  });
}
const ENDS = { brise: ['Les archives brisées', 'Mireval dort, vieillit, oublie. Un chat est revenu.'], laisse: ['Le village immortel', 'Mireval vous salue, exactement en même temps.'], nego: ['Le troisième chemin', 'Fiole par fiole. Celui que Verrou n’annonce jamais.'],
  seule: ['La course est finie', 'Personne n’a gagné. Tout le monde trouve ça normal.'], force: ['Payés double', 'Quelque chose a été réparé qui ne voulait pas l’être.'], score: ['Le dernier tour', 'Dix. Il fallait juste le dire à voix haute.'],
  exil: ['La fin propre', 'Un vote, aucune question. Elle laisse un goût.'], contre: ['Une voix en session', 'On ne peut pas la faire taire. Ils l’ont écrit eux-mêmes.'], vacant: ['Le siège contesté', 'Cent ans de silence, et une minute de plus.'],
  ...Object.fromEntries(Object.entries(PHARE_END).map(([k,v])=>[v,[PHARE_SCENES[k].title,'La décision écrite de la table est consignée.']])),
  ...Object.fromEntries(Object.entries(TONNEAU_END).map(([k,v])=>[v,[TONNEAU_SCENES[k].title,'La décision écrite de la table est consignée.']])),
  malletteEpilogue: [MALLETTE_SCENES.epilogue.title,'Un seul épilogue écrit, quelle que soit votre réponse non engageante.'],
  ...Object.fromEntries(Object.entries(PIECE_END).map(([k,v])=>[v,[PIECE_SCENES[k].title,'La décision écrite de la table est consignée.']])),
  porte: ['La parole tenue', 'La légende est tombée. La rivière, non.'], meurt: ['Onze chansons intactes', 'Skarvold n’a jamais perdu. La rivière, si.'], revele: ['Une vérité sans personne', 'Tout est dit. Personne ne l’a porté.'] };
// les aventures à la table. v : où en est la partie, r : de quoi rejouer le dernier choix (l'aventure I garde ses anciennes clés)
const AV = {
  I: { t: 'Le village qui n’oublie rien', s: 'Enquête', fins: ['brise', 'laisse', 'nego'], r: 'r1' },
  II: { t: 'La grande course de Madame Fulmine', s: 'Comédie, moteurs', fins: ['seule', 'force', 'score'], v: 'v2', r: 'r2', jeu: course, batir: () => [S.course ? null : S.buildFonderies(), 6] },
  III: { t: 'Les sept voix du Conclave', s: 'Intrigue, aucun combat', fins: ['exil', 'contre', 'vacant'], v: 'v3', r: 'r3', jeu: conclave, batir: () => [S.fleche ? null : S.buildConclave(), 8] },
  IV: { t: 'Le Phare des Terres Sèches', s: 'Exploration, enquête et décision', fins: Object.values(PHARE_END), v: 'v4', r: 'r4', jeu: phare, batir: () => [S.phare ? null : S.buildPhare(), 4] },
  V: {t:'La dernière tournée du Tonneau Percé',s:'Enquête, mémoire et décision',fins:Object.values(TONNEAU_END),v:'v5',r:'r5',jeu:tonneau,batir:()=>[S.tonneau?null:S.buildTonneau(),4]},
  VI: {t:'La Mallette Ouverte',s:'Une histoire, trois réponses non engageantes',fins:Object.values(MALLETTE_END),v:'v6',r:'r6',jeu:mallette,batir:()=>[S.mallette?null:S.buildMallette(),4]},
  VII: { t: 'Le nom qui refuse', s: 'Tournoi, serment', fins: ['porte', 'meurt', 'revele'], v: 'v7', r: 'r7' },
  VIII: {t:'La Pièce sans Fin',s:'Théâtre, enquête, décision',fins:Object.values(PIECE_END),v:'v8',r:'r8',jeu:piece,batir:()=>[S.piece?null:S.buildPiece(),4]},
}, ROM = ['', 'I', 'II', 'III', 'IV'], NUM = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V', 6: 'VI', 7: 'VII', 8: 'VIII' };
// ce qu'on garde d'une partie pour la reprendre : jamais de minuteur ni d'objet, que des faits
const faits = F => JSON.parse(JSON.stringify(F));
// --- le cockpit, quand la table tourne dedans (contrat : BRANCHER-UN-MODE.md)
const dedans = parent !== window, dire = m => { if (dedans) parent.postMessage(m, '*'); }; let ctx = null; const bienvenu = new Promise(r => { if (!dedans) return r(); setTimeout(r, 700); addEventListener('message', e => { if (e.source !== parent || !e.data) return; const { type, contexte: c } = e.data; if (type === 'outbinched:bienvenue' && c) { ctx = c; if (c.mouvementReduit) { S.calm = true; REG.calm = REG.calm ?? true; } if (typeof c.volume === 'number') { REG.vol = c.volume; A.volume(c.volume); } peindreReg(); r(); } if (type === 'outbinched:pause') { paused = true; A.ctx?.suspend(); } if (type === 'outbinched:reprise') { paused = false; A.ctx?.resume(); } }); });
// --- le meneur : Conteur partout, Libre seulement si le moteur local répond. Rien n'est jamais envoyé ailleurs que sur cette machine.
const moteur = new Moteur(window.__test?.moteur); let libre = false; async function meneur() {
  const n = $('#mjn'), r = [...document.querySelectorAll('[name=mj]')], pose = v => r.forEach(x => x.checked = x.value === v); const essaie = async () => { n.textContent = 'On cherche la voix de Verrou sur cette machine…'; libre = await moteur.pret(); if ($('[name=mj]:checked').value !== 'libre') { n.textContent = ''; return libre = false; } n.textContent = libre ? 'Moteur local trouvé. Rien de ce que vous écrivez ne quitte cette machine.' : 'Le pack MJ Libre n’est pas lancé sur cette machine. En attendant, le Conteur tient la table.'; };
  r.forEach(x => x.onchange = () => { store({ meneur: x.value }); if (x.value === 'libre') essaie(); else { libre = false; n.textContent = ''; } }); pose(load().meneur === 'libre' ? 'libre' : 'conteur'); if (load().meneur === 'libre') essaie();
}
let vus = 0; async function title() {
  const s = load(); $('#title').hidden = false; $('#game').classList.add('t'); S.setView('siege'); S.setMood('crepuscule'); S.mireval.windows(1); S.fogOn = .3; A.music('salon'); meneur(); S.show(S.mireval, 3).then(() => { if (!enJeu) S.place(0, .16, true); }); S.focus(null);
  const f = s.ends || [], ou = k => k === 'I' ? { act: s.act, F: s.f1 } : k === 'IV' ? (resumeFacts(s) ? s.v4 : {}) : k === 'V' ? (resumeTonneau(s)?s.v5:{}) : k === 'VI' ? (resumeMallette(s)?s.v6:{}) : k === 'VIII' ? (resumePiece(s)?s.v8:{}) : s[AV[k].v] || (k === 'VII' && s.tournoi ? { act: 2, F: { win: !!s.tournoi.gagne } } : {}), n = f.filter(e => ENDS[e]).length, tot = Object.keys(ENDS).length, box = $('#avs'); box.innerHTML = '';
  $('#ends').textContent = n === tot ? `Les ${tot} fins sont trouvées. Verrou fait semblant de ne pas être ému.` : n ? `Fins trouvées : ${n} sur ${tot}` : 'Un meneur, cinq chaises, et des dés qui vous connaissent déjà.'; const voulu = +(ctx?.atelier && ctx.options?.aventure || 0); if (voulu && !NUM[voulu]) $('#ends').textContent = `L’aventure ${voulu} n’est pas encore à la table.`;
  const go = await new Promise(r => {
    for (const k in AV) { const a = AV[k], o = ou(k), d = document.createElement('div'); d.className = 'av'; d.innerHTML = `<button class="adv" data-av="${k}"><em>Aventure ${k}</em><b>${a.t}</b><span>${a.s}</span><i class="fins" role="img" aria-label="${a.fins.filter(e => f.includes(e)).length} fin(s) trouvée(s) sur ${a.fins.length}">${a.fins.map(e => `<u class="${f.includes(e) ? 'on' : ''}"></u>`).join('')}</i></button>`; d.firstChild.onclick = () => r({ adv: k, act: 0 }); if (o.act > 1 || (k === 'IV' && o.act === 1 && o.F?.phare?.node !== 'intro' || k === 'V' && o.act === 1 && o.F?.tonneau?.node !== 'intro' || k === 'VI' && o.act === 1 && o.F?.mallette?.node !== 'intro' || k === 'VIII' && o.act === 1 && o.F?.piece?.node !== 'intro')) { const b = document.createElement('button'); b.className = 'big alt rep'; b.dataset.rep = k; b.textContent = `Reprendre à l’acte ${ROM[o.act]}`; b.onclick = () => r({ adv: k, act: o.act, F: o.F }); d.append(b); } box.append(d); }
    if (voulu > 1 && NUM[voulu] && !vus++) r({ adv: NUM[voulu], act: 0 });
  }); A.start(); regle(); A.music(A.theme); A.play('page'); $('#title').hidden = true;
  let hero = HEROES[s.hero] ? s.hero : 'ranulf', table = s.table; if (!go.act) { hero = await pickHero(); table = await pickTable(hero, table); } if (!valide(hero, table)) table = ROLES; S.setHero(hero); S.setTable(placer(table)); store({ hero, table }); $('#game').classList.remove('t'); return go;
}
// remet la pièce en ordre, qu'on sorte par la fin ou par le menu
function ranger(garde) {
  ui.stop(); window.__fight?.close(); window.__fight = null; $('#game').classList.remove('fight'); S.tw = []; S.onFrame = null; S.focus(null); S.setView('siege'); S.over = null; S.drop = 0; S.dice.clear(); S.fogOn = 0; for (const o of [...S.scene.children]) if (!garde.has(o) && ![S.arena?.g, S.tente?.g, S.riviere?.g, S.course?.g, S.hangar?.g, S.fleche?.g, S.salle?.g, ...Object.values(S.phare || {}).map(d=>d.g), ...Object.values(S.tonneau || {}).map(d=>d.g), ...Object.values(S.mallette || {}).map(d=>d.g), ...Object.values(S.piece || {}).map(d=>d.g), S.add.pts, S.mist.pts].includes(o) && !Object.values(S.actors).some(a => a.root === o)) S.scene.remove(o); S.waves.l = [];
  if (S.dio) { S.dio.g.visible = false; S.dio = null; } reveal.y.value = 0; for (const k in S.tokens) S.tokens[k].o.visible = false; for (const id in S.actors) { const a = S.actors[id]; a.mood = a.leanT = 0; a.speed = 1; a.rest(); } const M = S.mireval, K = S.crypt; M.lid.position.set(0, 0, 0); M.lid.rotation.z = 0; M.beamT = 0; M.faceAll = null; M.cat.visible = false; M.V.voyageur.visible = false; { const p = M.V.prosper, [x, z] = p.userData.home; p.userData.to = null; p.position.set(x, .026, z); } K.restore(); K.nameGlow = -1; K.powerT = 1; if (S.course) { S.course.apres = null; S.course.sept.lache = 0; for (const o of S.course.equipage || []) S.course.T.g.remove(o); }
}
async function monter(it, n) { if (!it) return; $('#load').hidden = false; let i = 0; for (const m of it) { $('#lt').textContent = m + '…'; $('#bar i').style.width = ++i / n * 100 + '%'; await nextFrame(); } $('#load').hidden = true; last = performance.now(); }
// une partie : de l'acte demandé jusqu'à la fin
async function partie(go) {
  const T = window.__test || {}, base = { fast: T.fast, reac: T.reac, force: T.force, F: go.F }, fini = (e, F) => store({ ends: [...new Set([...(load().ends || []), e])], ...(go.adv === 'I' ? { act: 0, f1: null } : { [AV[go.adv].v]: { act: 0 } }) }), a = AV[go.adv];
  if (go.adv === 'I') { return play(S, A, ui, { ...base, act: go.act, libre: libre && moteur, save: (a, F) => store({ act: a, f1: faits(F), ...(a === 3 ? { r1: faits(F) } : {}) }), ending: fini }); }
  if (go.adv === 'IV') { const [it,n]=a.batir(); await monter(it,n); const local=()=>{try{return localStorage}catch{return null}}; return a.jeu(S,A,ui,{...base,act:go.act,save:(act,F,o)=>storePhare(local(),faits(F),o),ending:(e,F)=>storePhare(local(),faits(F),{ending:e})}); }
  if (go.adv === 'V') {const [it,n]=a.batir();await monter(it,n);const local=()=>{try{return localStorage}catch{return null}};return a.jeu(S,A,ui,{...base,act:go.act,save:(act,F,o)=>storeTonneau(local(),faits(F),o),ending:(e,F)=>storeTonneau(local(),faits(F),{ending:e})});}
  if (go.adv === 'VI') {const [it,n]=a.batir();await monter(it,n);const local=()=>{try{return localStorage}catch{return null}};return a.jeu(S,A,ui,{...base,act:go.act,save:(act,F,o)=>storeMallette(local(),faits(F),o),ending:(e,F)=>storeMallette(local(),faits(F),{ending:e})});}
  if (go.adv === 'VIII') {const [it,n]=a.batir();await monter(it,n);const local=()=>{try{return localStorage}catch{return null}};return a.jeu(S,A,ui,{...base,act:go.act,save:(act,F,o)=>storePiece(local(),faits(F),o),ending:(e,F)=>storePiece(local(),faits(F),{ending:e}),suspended:F=>storePiece(local(),faits(F),{suspended:true})});}
  if (a.jeu) { const [it, n] = a.batir(); await monter(it, n); return a.jeu(S, A, ui, { ...base, act: go.act, save: (act, F) => store({ [a.v]: { act, F: faits(F) }, ...(act === 3 ? { [a.r]: faits(F) } : {}) }), ending: fini }); }
  let F = go.F; if (!go.act) { if (!S.arena) await monter(S.buildArena(), 7); const t = await tournoi(S, A, ui, { ...base, auto: T.auto, onTurn: T.onTurn, rng: T.rng, first: !load().triche }), k = load().tournoi || {}; store({ triche: 1, tournoi: { ...k, [t.end]: (k[t.end] || 0) + 1 }, v7: { act: 2, F: faits(t.F) } }); F = faits(t.F); window.__rc.ended7 = t.end; }
  if (!S.tente) await monter(S.buildNom(), S.arena ? 5 : 11); return nom(S, A, ui, { ...base, F, act: go.act === 3 ? 3 : 2, save: (a, F) => store({ v7: { act: a, F: faits(F) }, r7: faits(F) }), ending: fini });
}
function bilan(o, go) {
  const e = o.suspended?['Arrêt de maquette','Cette suspension ne compte pas comme une fin canonique.']:ENDS[o.end], F = o.F, l = AV[go.adv].fins, f = load().ends || []; $('#ea').textContent = `Aventure ${go.adv}. ${AV[go.adv].t}`; $('#et').textContent = e[0]; $('#es').textContent = o.end === 'porte' ? F.prix ? `${o.porteur} porte le nom. La rivière tient. Personne ne lui dit bonjour.` : `${o.porteur} porte le nom. Les haches sont restées plantées dans la terre.` : o.end === 'revele' && F.prix ? 'Vous aviez raison. Le cor a sonné quand même.' : e[1];
  const ind = F.ind.filter(i => !i.allie), r = [[ind.length, ind.length > 1 ? 'indices notés' : 'indice noté'], [`${F.ok}/${F.jets}`, 'jets réussis'], [F.vingt, F.vingt > 1 ? 'vingts naturels' : 'vingt naturel']]; if (F.el) r.push([F.el + '/10', 'élégance']); if (F.stats) r.push([F.stats.round, F.win ? 'manches pour le cercle' : 'manches dans le cercle']); $('#er').innerHTML = r.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('');
  const mot = { VIII:o.suspended?'Arrêt non canonique : aucune fin ni récompense consignée.':'Cette issue est arrêtée au choix écrit. Aucune suite n’a été inventée.', VI:'Votre réponse reste non engageante. Un seul épilogue est écrit.', V:'Cette issue est arrêtée au choix écrit. Aucune suite n’a été inventée.', IV: 'Cette issue est arrêtée au choix écrit. Aucune suite n’a été inventée.', II: o.end === 'score' ? 'Article deux : une note ne vaut rien tant qu’elle n’a pas été lue à voix haute.' : 'Personne n’a cherché la poignée de la n°7.', III: F.accuse === 'perrine' ? 'Vous aviez désigné la bonne voix.' : o.end === 'vacant' ? 'Le nom de la huitième voix n’a pas été prononcé. Quelqu’un le garde.' : 'Quelqu’un avait donné une heure que personne ne connaissait.' }[go.adv]; $('#ef').textContent = mot || (go.adv === 'I' ? F.noDie ? 'Vous avez touché ce que Verrou n’avait pas montré.' : 'Quelque chose, dans la crypte, ne vous a pas été montré.' : F.toi ? 'Vous saviez, pour Marguk, avant qu’il ouvre la main.' : 'Marguk aurait pu être deviné. Il compte en crues.');
  $('#el').innerHTML = l.map(k => `<span class="${f.includes(k) ? 'on' : ''}${k === o.end ? ' ici' : ''}">${f.includes(k) ? ENDS[k][0] : '…'}</span>`).join('');
}
let quitter = null; async function main() {
  $('#game').classList.toggle('dedans', dedans); controls(); peindreReg(); dire({ type: 'outbinched:pret' }); const it = S.build(), bar = $('#bar i'); let n = 0; await document.fonts.ready.catch(() => { }); await Promise.all(['24px "Jersey 20"', '40px "Jacquard 24"'].map(f => document.fonts.load(f).catch(() => { })));
  for (const m of it) { $('#lt').textContent = m + '…'; bar.style.width = ++n / 14 * 100 + '%'; await nextFrame(); }
  S.onStep = () => A.play('pas'); S.resize(); S.update(.01); S.px.gl.compile(S.scene, S.cam); S.lx = S.mx = 0; last = performance.now(); requestAnimationFrame(loop); $('#load').hidden = true; window.__rc = { S, A, ui, ready: 1 }; const garde = new Set(S.scene.children);
  await bienvenu; let go = null; for (; ;) {
    go ||= await title(); if (S.dio) await S.hide(.8); S.fogOn = 0; enJeu = true; ui.log = []; $('#hud').hidden = false; ui.fast = !!window.__test?.fast; ui.auto = REG.auto; const o = await Promise.race([partie(go), new Promise(r => quitter = () => r(null))]); quitter = null; if (!o) { ranger(garde); enJeu = false; $('#hud').hidden = true; go = null; continue; }
    bilan(o, go); const e = o.suspended?['Arrêt de maquette','Cette suspension ne compte pas comme une fin canonique.']:ENDS[o.end], s = load(), rejeu = go.adv === 'IV' ? replayFacts(s) : go.adv === 'V' ? replayTonneau(s) : go.adv === 'VI' ? replayMallette(s) : go.adv === 'VIII' ? replayPiece(s) : s[AV[go.adv].r]; $('#end').hidden = false; window.__rc.ended = o.end; $('#bUp').hidden = !dedans; $('#bUp').onclick = () => dire(o.suspended?{type:'outbinched:quitter'}:{ type: 'outbinched:quitter', resultat: { titre: e[0], texte: $('#es').textContent } }); $('#bAct').hidden = !rejeu; const re = await new Promise(r => { $('#bRe').onclick = () => r(null); $('#bAct').onclick = () => r({ adv: go.adv, act: go.adv === 'VI' ? 4 : 3, F: rejeu }); }); window.__rc.ended = window.__rc.ended7 = 0; $('#end').hidden = true; ranger(garde); enJeu = false; $('#hud').hidden = true; go = re;
  }
}
main().catch(e => { console.error(e); $('#load').hidden = false; $('#lt').textContent = 'La table refuse de s’ouvrir : ' + e.message + '. Il faut un navigateur avec WebGL 2.'; });

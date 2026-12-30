// Écrans, entrées, boucle. La bataille vit dans sim/, l'image dans vue/ : ici on ne fait que les relier.
import { UNITES, HEROS, RARETES, ROLES, ADVERSAIRES, PAIRES, TEINTES } from './data/roster.js';
import { CARTES, carte } from './sim/cartes.js';
import * as M from './sim/moteur.js';
import * as P from './sim/progression.js';
import { creerIA, penser } from './sim/ia.js';
import { R, DT, KITS, GESTES, TALENTS, PALIERS, PROPRE, DIFFICULTES, famille, multNiveau, xpPourNiveau, niveauDepuisXp, CALAGE } from './sim/regles.js';
import { OBJECTIFS, OBJECTIF_DE, FIGURANTS, MENACES, POIDS, styleDe } from './sim/styles.js';
import { picto } from './vue/pictos.js';
import { creerRendu } from './vue/rendu.js';
import { TONS } from './vue/figurines.js';
import { creerSon } from './son.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], E = $('#ecran');
const ech = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const stock = (() => { try { const s = window.localStorage; s.getItem('x'); return s; } catch { const m = {}; return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; } })();
const params = new URLSearchParams(location.search), qui = (id) => UNITES[id] || HEROS[id] || FIGURANTS[id], court = (id) => qui(id).name.split(/,| le | l'| l’/)[0];
let Pr = P.lire(stock), S = null, ia = null, mode = 'accueil', pause = false, sel = null, vise = null, tactile = matchMedia('(pointer:coarse)').matches, partie = null, dernierSauve = 0, graineUI = (Date.now() ^ 0x5f3a) | 0, accu = 0, fini = 0, hero2 = null;
let choix = { carteId: 'sentiers', difficulte: 'normal', adv: 0, objectif: 'carte' };
const objectifDe = (c = choix) => (c.objectif === 'assaut' ? 'assaut' : OBJECTIF_DE[c.carteId]);
const has = () => { graineUI = Math.imul(graineUI ^ (graineUI >>> 15), 0x2c1b3c6d) + 0x9e3779b9 | 0; return ((graineUI ^ (graineUI >>> 13)) >>> 0) / 4294967296; };
const son = creerSon(), Rn = creerRendu($('#scene'), $('#sur')); son.volume(Pr.reglages);
const sauver = () => P.ecrire(stock, Pr);
const cockpit = (type, x) => { if (parent !== window) parent.postMessage({ type: 'outbinched:' + type, ...x }, '*'); };

// ---------- portraits (rendus une fois, puis copiés) ----------
const cache = new Map();
function portrait(id, buste = true, fond) { const t = Pr.teintes[id]?.mis ?? -1, k = id + buste + t + (fond || ''); if (!cache.has(k)) { const c = document.createElement('canvas'); c.width = c.height = 168; Rn.vitrine(c.getContext('2d'), id, 168, 168, { buste, net: 112, dir: 0.42, ton: t >= 0 ? TONS[UNITES[id]?.race]?.[t] : null, fond: fond || (KITS[id] ? '#6a5420' : '#33415f') }); cache.set(k, c); } return cache.get(k); }
function peindre(r = E) { $$('canvas[data-p]', r).forEach((c) => { const s = portrait(c.dataset.p, true, c.dataset.f); c.width = s.width; c.height = s.height; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(s, 0, 0); }); }
const img = (id, f) => `<canvas data-p="${id}"${f ? ` data-f="${f}"` : ''} aria-hidden="true"></canvas>`;
const miniCarte = (c, clair) => `<svg viewBox="-15 -23 30 46" aria-hidden="true">${c.routes.map((r) => `<path d="M${r.pts.map((p) => -p[0] + ' ' + -p[1]).join('L')}" fill="none" stroke="${r.brume ? '#8b7fd0' : r.haut ? '#e8b04a' : 'currentColor'}" stroke-width="${r.w < 1.5 ? 1.6 : 2.6}"/>`).join('')}${c.noeuds.map((n) => { const x = -n.x, y = -n.z; return n.type === 'totem' ? `<rect x="${x - 2.6}" y="${y - 2.6}" width="5.2" height="5.2" fill="${n.id === 'T0' ? '#2ba8e0' : '#e8503c'}"/>` : n.type === 'veine' ? `<path d="M${x} ${y - 3}l2.4 3-2.4 3-2.4-3z" fill="#a25cff"/>` : n.type === 'tambour' ? `<circle cx="${x}" cy="${y}" r="4.4" fill="#e8b04a"/>` : `<circle cx="${x}" cy="${y}" r="${n.type === 'tour' ? 3 : 2.3}" fill="currentColor"/>`; }).join('')}</svg>`;
const jetons = () => `<div class="jetons pan"><span class="ec" title="Éclats d'Âme"><b>${Pr.eclats}</b></span><span class="pi" title="Or"><b>${Pr.or}</b></span></div>`;
const annoncer = (t) => { $('#annonce').textContent = t; };

// ---------- accueil ----------
function accueil() {
  mode = 'accueil'; S = null; son.musique(false); if (document.pointerLockElement) document.exitPointerLock(); if (Rn.V.C?.id !== choix.carteId) Rn.charger(choix.carteId); decorVide();
  const c = carte(choix.carteId), A = ADVERSAIRES[choix.adv], r = P.rang(Pr), rep = Pr.combat;
  E.innerHTML = `<div class="acc"><header class="tete"><h1>Brawls</h1><div class="rang"><span>Rang ${r.i + 1} · ${r.nom}</span><div class="jauge"><i style="width:${r.haut ? (Pr.xp - r.bas) / (r.haut - r.bas) * 100 : 100}%"></i></div></div>${jetons()}<button class="bt" data-a="reglages">Réglages</button></header>
  <section class="info pan"><div><h2>${c.nom}</h2><p class="sous">${c.lieu}</p></div>${OBJECTIF_DE[c.id] === "assaut" ? "" : `<div class="seg" role="group" aria-label="Objectif">${[["carte", OBJECTIFS[OBJECTIF_DE[c.id]].nom], ["assaut", "Assaut"]].map(([k, n]) => `<button data-o="${k}" aria-pressed="${k === choix.objectif}">${n}</button>`).join("")}</div>`}<p class="dec">${objectifDe() === "assaut" ? c.decision : OBJECTIFS[objectifDe()].but}</p><p class="corps regle">${objectifDe() === "assaut" ? c.regle : OBJECTIFS[objectifDe()].regle}</p><div class="adv">${img(advChef(A), '#5a2630')}<div><strong>${ech(A.nom)}</strong><p class="corps">${ech(A.bio)}</p></div></div><div class="seg" role="group" aria-label="Difficulté">${Object.entries(DIFFICULTES).map(([k, d]) => `<button data-d="${k}" aria-pressed="${k === choix.difficulte}">${d.nom}</button>`).join('')}</div></section>
  <nav class="cartes" aria-label="Cartes">${CARTES.map((x) => `<button data-c="${x.id}" aria-pressed="${x.id === c.id}">${miniCarte(x)}<span>${x.nom}<small>${victoires(x.id)}</small></span></button>`).join('')}</nav>
  <footer class="pied"><div class="troupe pan"><button class="chef" data-a="equipe" aria-label="Héros ${ech(HEROS[Pr.chef].name)}">${img(Pr.chef)}<span>${court(Pr.chef)}</span><span class="niv">${P.niveau(Pr, Pr.chef)}</span></button>${Pr.equipe.map((id) => `<button data-a="equipe" data-u="${id}">${img(id)}<span>${court(id)}</span><span class="niv">${P.niveau(Pr, id)}</span></button>`).join('')}</div>
  <div class="lancer">${rep ? '<button class="bt" data-a="reprendre">Reprendre la bataille</button>' : `<button class="bt" data-a="autre">Autre adversaire</button>`}<button class="bt or gros" data-a="jouer">Au combat</button></div></footer></div>`;
  peindre();
}
const victoires = (id) => { const n = Object.entries(Pr.victoires).reduce((a, [k, v]) => a + (k.startsWith(id + ':') ? v : 0), 0); return n ? n + (n > 1 ? ' victoires' : ' victoire') : 'À découvrir'; };
const advChef = (A) => Object.keys(KITS).find((k) => HEROS[k].race === A.race) || Object.values(UNITES).find((u) => u.race === A.race).id;
let vide = null; function decorVide() { vide = M.creer({ carteId: choix.carteId, graine: 1, camps: [P.equipeDe(Pr), P.equipeDe(Pr)] }); vide.unites = []; Rn.V.anim.clear(); Rn.V.options = null; Rn.V.fx = []; }

// ---------- équipe ----------
let fiche = null, place = null, onglet = 'equipe';
function equipe(id) {
  mode = 'equipe'; fiche = id || fiche || Pr.equipe[0]; const pc = (u, x = '') => { const o = Pr.unites[u] || Pr.heros[u], q = qui(u), c = q.cost; return `<button class="pc ${o ? '' : 'ferme'} ${fiche === u ? 'sel' : ''} ${Pr.equipe.includes(u) || Pr.chef === u ? 'dans' : ''}" style="--rar:${RARETES[q.rarity || 'legendary'].color}" data-f="${u}" ${x}>${img(u)}${c ? `<span class="cout">${c}</span>` : ''}${o ? `<span class="niv">${P.niveau(Pr, u)}</span>` : ''}<span>${court(u)}</span></button>`; };
  const toutes = Object.values(UNITES).sort((a, b) => (Pr.unites[b.id] ? 1 : 0) - (Pr.unites[a.id] ? 1 : 0) || a.cost - b.cost);
  E.innerHTML = `<div class="plein"><div class="large"><div class="barre"><h2>${onglet === 'equipe' ? 'Ta troupe' : 'Carnet des conversations'}</h2>${jetons()}<button class="bt" data-a="onglet">${onglet === 'equipe' ? `Carnet ${Pr.carnet.length}/${CONV.length}` : 'Troupe'}</button><button class="bt or" data-a="accueil">Retour</button></div>${onglet === 'equipe' ? `
  <div class="eq"><div><h3 class="titre">${place !== null ? 'Choisis qui prend la place' : 'Au front'}</h3><div class="slots">${pc(Pr.chef)}${Pr.equipe.map((u) => pc(u)).join('')}</div><h3 class="titre">Héros</h3><div class="grille">${Object.keys(KITS).map((u) => pc(u)).join('')}</div><h3 class="titre" style="margin-top:18px">Figurines · ${Object.keys(Pr.unites).length}/${Object.keys(UNITES).length}</h3><div class="grille">${toutes.map((u) => pc(u.id)).join('')}</div></div>${ficheHTML(fiche)}</div>` : `<p class="corps sous" style="margin-bottom:14px">Déploie ensemble des figurines qui se connaissent : leurs échanges s'écrivent ici.</p><div class="carnet">${CONV.map((c, i) => Pr.carnet.includes(i) ? `<div>${c.l.map(([q, t]) => `<p><b>${ech(q)}</b> ${ech(t)}</p>`).join('')}</div>` : `<div><p><b>${ech(c.a)} et ${ech(c.b)}</b></p><p class="sous">Pas encore entendus.</p></div>`).join('')}</div>`}</div></div>`;
  peindre(); vitrineT = 0;
}
function ficheHTML(id) {
  const q = qui(id), h = !!KITS[id], o = Pr.unites[id] || Pr.heros[id], n = o ? P.niveau(Pr, id) : 1, m = multNiveau(n), a = xpPourNiveau(n), b = xpPourNiveau(n + 1), K = KITS[id], cal = CALAGE.unites[id] || {}, r = RARETES[q.rarity || 'legendary'];
  const st = h ? [['PV', Math.round(K.pv * 1.55 * m)], ['Dégâts', Math.round(K.atk * m)], ['Vitesse', K.vit.toFixed(2)]] : [['PV', Math.round(q.hp * m * (cal.pv || 1) * (q.role === 'tank' ? CALAGE.tankPv : 1))], [q.heal ? 'Soin' : 'Dégâts', q.heal ? Math.round(q.heal * CALAGE.soin * m) : Math.round(q.atk * m * (cal.atk || 1))], ['Coups/s', q.atkSpd], ['Portée', (Math.max(28, q.range) / 16).toFixed(1)], ['Vitesse', (q.spd / 16).toFixed(1)], ['Mana', q.cost]];
  return `<aside class="fiche pan"><canvas class="vit" data-v="${id}" aria-hidden="true"></canvas><div><h3>${ech(q.name)}</h3><p class="sous">${q.race} · <span style="color:${r.color}">${r.name}</span>${h ? ' · Héros' : ' · ' + ROLES[q.role].name}</p></div>
  ${o ? `<div><div style="display:flex;justify-content:space-between"><span>Niveau ${n}</span><span class="sous">${Math.floor(o.xp - a)} / ${Math.ceil(b - a)} XP</span></div><div class="jauge"><i style="width:${(o.xp - a) / (b - a) * 100}%"></i></div></div>` : ''}
  ${h ? `<p class="propre">${ech(q.passiveLabel)}</p><div class="tal">${['q', 'e', 'r'].map((t) => `<p><span style="color:var(--or)">${K[t][0]}.</span> ${K[t][1]}</p>`).join('')}</div>` : `<p class="propre">${PROPRE[id]}</p>`}<div class="stats">${st.map(([k, v]) => `<div><b>${v}</b><small>${k}</small></div>`).join('')}</div>
  ${o && !h ? PALIERS.map((p, i) => `<div class="tal"><span>Talent du niveau ${p}${n < p ? ` · encore ${p - n}` : ''}</span><div class="ch">${TALENTS[famille(q.role)][i].map((t) => `<button data-t="${i}:${t.id}" aria-pressed="${o.tal[i] === t.id}" ${n < p ? 'disabled' : ''}>${t.nom}<small>${t.texte}</small></button>`).join('')}</div></div>`).join('') : ''}
  ${o && !h ? `<div class="tal"><span>Teintes · 150 Or chacune</span><div class="tt"><button data-n="-1" aria-label="Teinte d'origine" title="Origine" aria-pressed="${(Pr.teintes[id]?.mis ?? -1) < 0}" style="background:${q.color}"></button>${TONS[q.race].map((c, i) => `<button data-n="${i}" title="${ech(TEINTES[q.race][i])}" aria-label="${ech(TEINTES[q.race][i])}" aria-pressed="${Pr.teintes[id]?.mis === i}" class="${Pr.teintes[id]?.ont.includes(i) ? '' : 'ko'}" style="background:${c}"></button>`).join('')}</div></div>` : ''}
  ${!o ? `<button class="bt or gros" data-a="debloquer" ${Pr.eclats < q.unlockCost ? 'disabled' : ''}>Recruter · ${q.unlockCost} éclats</button>${Pr.eclats < q.unlockCost ? `<p class="sous">Encore ${q.unlockCost - Pr.eclats} éclats.</p>` : ''}` : h ? (Pr.chef === id ? '' : '<button class="bt or" data-a="chef">Mener la troupe</button>') : Pr.equipe.includes(id) ? '' : `<button class="bt or" data-a="placer">Mettre au front</button>`}
  <p class="corps">${ech(q.lore || q.desc || '')}</p>${q.replique ? `<p class="sous">« ${ech(q.replique)} »</p>` : ''}</aside>`;
}
let vitrineT = 0, vitT = 0;
function tournerVitrine(dt) { const c = $('canvas[data-v]'); if (!c) return; vitT += dt; vitrineT -= dt; if (vitrineT > 0) return; vitrineT = 0.066; const w = Math.min(560, Math.round(c.clientWidth * 1.4)), h = Math.round(w * c.clientHeight / Math.max(1, c.clientWidth)); if (w < 9 || h < 9) return; if (c.width !== w) { c.width = w; c.height = h; } const cy = vitT % 3.4, id = c.dataset.v, t = Pr.teintes[id]?.mis ?? -1; Rn.vitrine(c.getContext('2d'), id, w, h, { t: vitT, dir: 0.35 + Math.sin(vitT * 0.55) * 0.9, net: 210, arme: cy > 2.5 && cy < 2.8 ? (cy - 2.5) / 0.3 : 0, coup: cy >= 2.8 && cy < 3.15 ? (cy - 2.8) / 0.35 : 0, ton: t >= 0 ? TONS[UNITES[id]?.race]?.[t] : null, fond: KITS[id] ? '#6a5420' : '#33415f' }); }

// ---------- réglages ----------
function reglages() {
  const r = Pr.reglages, av = mode; mode = 'reglages'; const jeu = !!S && !S.fini; pause = jeu;
  E.innerHTML = `<div class="plein"><div class="regl"><div class="barre"><h2>${jeu ? 'Pause' : 'Réglages'}</h2><button class="bt or" data-a="${jeu ? 'continuer' : 'accueil'}">${jeu ? 'Continuer' : 'Retour'}</button></div>
  ${[['son', 'Effets sonores', 0, 1], ['musique', 'Musique', 0, 1], ['secousse', 'Secousses de caméra', 0, 1], ['texte', 'Taille du texte', 0.9, 1.3]].map(([k, n, a, b]) => `<label>${n}<input type="range" min="${a}" max="${b}" step="0.05" value="${r[k]}" data-r="${k}"></label>`).join('')}
  <div><p>Finesse de l'image</p><div class="seg">${[['basse', 'Rapide'], ['auto', 'Auto'], ['haute', 'Fine']].map(([k, n]) => `<button data-q="${k}" aria-pressed="${r.qualite === k}">${n}</button>`).join('')}</div></div><div><p>Commandes en possession</p><div class="seg"><button data-tac="0" aria-pressed="${!tactile}">Clavier et souris</button><button data-tac="1" aria-pressed="${tactile}">Tactile</button></div></div>
  ${jeu ? '<button class="bt" data-a="abandon">Quitter la bataille (elle sera reprise plus tard)</button>' : `<div class="tal"><label>Copie de ta progression<textarea id="code" spellcheck="false">${ech(P.exporter(Pr))}</textarea></label><div class="suite"><button class="bt" data-a="copier">Copier</button><button class="bt" data-a="importer">Restaurer ce texte</button></div></div>${parent !== window ? '<button class="bt" data-a="cockpit">Revenir au cockpit</button>' : ''}`}</div></div>`;
}
const appliquer = () => { const r = Pr.reglages; document.documentElement.style.setProperty('--taille', r.texte); son.volume(r); if (Rn.V.qualite !== r.qualite) { Rn.V.qualite = r.qualite; Rn.taille(); } document.body.classList.toggle('tactile', tactile); };

// ---------- bataille ----------
function lancer(reprise) {
  son.ouvrir(); const A = ADVERSAIRES[choix.adv];
  if (reprise) { try { const c = Pr.combat; S = M.restaurer(c.etat); ia = c.ia; partie = c.partie; choix = { ...choix, ...partie }; } catch { Pr.combat = null; sauver(); return accueil(); } }
  else { const g = (has() * 2 ** 31) | 0; partie = { carteId: choix.carteId, difficulte: choix.difficulte, adv: choix.adv, objectif: choix.objectif }; S = M.creer({ carteId: choix.carteId, graine: g, objectif: objectifDe(), camps: [P.equipeDe(Pr), { ...P.equipeAdverse(Pr, A.race, has), regen: DIFFICULTES[choix.difficulte].regen }] }); ia = creerIA(1, A.archetype, choix.difficulte); }
  Rn.V.tons = Object.fromEntries(Object.entries(Pr.teintes).filter(([, t]) => t.mis >= 0).map(([id, t]) => [id, TONS[UNITES[id].race][t.mis]])); Rn.charger(S.carteId); mode = 'bataille'; pause = false; sel = vise = null; accu = fini = 0; bulles.forEach((b) => b.el.remove()); bulles.length = 0; hudBataille(); son.musique(true); etape = Pr.vus.tuto ? 9 : 0; conseil(); tenir = false; if (!reprise) grand(S.obj.k === 'assaut' ? 'À toi' : OBJECTIFS[S.obj.k].nom); Rn.avantPas(S);
}
const HUD = {};
function hudBataille() {
  const u = M.herosDe(S, 0), p = S.unites.find((x) => x.poss && x.camp === 0); HUD.cle = ''; Rn.V.options = null;
  if (p) return hudPossession(p); $('#bulles').style.display = '';
  E.innerHTML = `<div class="hud haut"><div class="but"><div class="temps" id="tps"></div>${bandeau()}</div><button class="bt coin" data-a="pause">Pause</button></div><div class="hud bas"><div class="hero pan"><canvas data-p="${Pr.chef}" aria-hidden="true"></canvas><div><div class="act"><button class="bt" data-a="route" id="broute">Diriger</button><button class="bt or" data-a="posseder" id="bposs">Posséder</button></div><div class="jauge"><i id="hpv" style="background:var(--bleu)"></i></div></div></div>
  <div class="pioche"><div class="mana" id="mana">${'<i></i>'.repeat(10)}<b></b></div><div class="main" id="main"></div></div><div class="suiv" id="suiv"></div></div>`;
  E.append(consEl); peindre(); majMain(); majHud(); mesurer();
}
function mesurer() { requestAnimationFrame(() => { const b = $('.bas'); if (!b || mode !== 'bataille') return; const h = b.getBoundingClientRect(), port = innerHeight > innerWidth; Rn.V.marge = { h: port ? (consEl.style.display === 'none' ? 0.085 : 0.14) : 0.045, b: Math.min(0.36, (innerHeight - h.top) / innerHeight * (port ? 1 : 0.86)) }; }); }
const consEl = Object.assign(document.createElement('p'), { className: 'conseil hud' }); let etape = 0;
function conseil(t) { const T = ['Choisis une figurine en bas', 'Pose-la sur un anneau bleu', 'Tes figurines prennent les camps : tu pourras y déployer', 'Possède ton héros quand ça chauffe']; const s = t || T[etape] || ''; consEl.textContent = s; consEl.style.display = s ? '' : 'none'; mesurer(); }
const avancer = (n) => { if (etape === n) { etape++; if (etape >= 4) { etape = 9; Pr.vus.tuto = 1; sauver(); } conseil(); } };
function majMain() {
  const K = S.camps[0], cle = K.main.join() + sel + K.main.map((i) => UNITES[K.unites[i].id].cost <= K.mana).join(); if (HUD.cle === cle) return; HUD.cle = cle; const el = $('#main'); if (!el) return;
  const ids = K.main.map((i) => K.unites[i].id).join(); if (HUD.ids !== ids || !el.children.length) { HUD.ids = ids; el.innerHTML = K.main.map((i, k) => { const u = UNITES[K.unites[i].id]; return `<button class="fig" data-k="${k}" style="--rar:${RARETES[u.rarity].color}" aria-label="${ech(u.name)}, ${u.cost} mana">${img(u.id)}<span class="cout">${u.cost}</span><span>${court(u.id)}</span></button>`; }).join(''); peindre(el); const n = K.pile[0]; $('#suiv').innerHTML = n === undefined ? '' : `<span>Ensuite</span>${img(K.unites[n].id)}`; peindre($('#suiv')); }
  $$('.fig', el).forEach((b, k) => { b.classList.toggle('cher', UNITES[K.unites[K.main[k]].id].cost > K.mana); b.classList.toggle('sel', sel === k); });
}
// ---------- objectif ----------
const bandeau = () => (S.obj.k === 'assaut' ? '' : `<div class="obj" id="obj"><span></span><div class="jauge"><i></i></div></div>`);
function majObjectif() {
  const el = $('#obj'); if (!el) return; const o = S.obj, u = o.n && M.unite(S, o.n); let t = '', f = 0, c = 'or';
  if (o.k === 'veillee') { t = `Tiens jusqu'à l'aube`; f = 1 - o.reste / OBJECTIFS.veillee.duree; } if (o.k === 'tambour') { t = `Souffle du tambour : ${o.souffle}`; f = o.souffle / OBJECTIFS.tambour.souffle; }
  if (o.k === 'convoi') { t = `Carrefour ${Math.min(3, o.passes + 1)} sur 3${{ ennemi: ' · voie bloquée', seul: ' · escorte-le', carrefour: ' · tiens le cercle' }[o.bloque] || ''}`; f = u ? u.pv / u.pvM : 0; } if (o.k === 'dechu') { t = u ? 'Le Chevalier Déchu' : 'Son Totem est à nu'; f = u ? u.pv / u.pvM : S.camps[1].pv / S.camps[1].pvMax; c = 'rouge'; }
  if (HUD.o !== t) { HUD.o = t; el.firstChild.textContent = t; } el.className = 'obj ' + c; el.querySelector('i').style.width = f * 100 + '%';
}
function majTemps() {
  const T = $('#tps'); if (!T) return; const a = S.obj.k === 'assaut', t = a ? (S.t > R.finNormale ? R.finMax - S.t : R.finNormale - S.t) : S.obj.k === 'tambour' ? S.pulse : S.obj.reste, s = Math.max(0, Math.ceil(t)), x = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, sur = a ? S.t > R.finNormale : t < 15;
  if (HUD.t !== x || !T.firstChild) { HUD.t = x; T.innerHTML = `${x}${a && sur ? '<small>Surtension</small>' : ''}`; T.classList.toggle('sur', sur); } majObjectif();
}
function majHud() {
  const K = S.camps[0]; if (!$('#tps')) return; majTemps();
  const c = $('#mana'); [...c.children].slice(0, 10).forEach((e, i) => { const f = Math.max(0, Math.min(1, K.mana - i)); e.style.setProperty('--f', f.toFixed(2)); e.classList.toggle('plein', f >= 1); }); c.lastChild.textContent = Math.floor(K.mana);
  const h = M.herosDe(S, 0), b = $('#bposs'), r = $('#broute'); $('#hpv').style.width = h ? h.pv / h.pvM * 100 + '%' : '0'; const tx = !h ? `Retour ${Math.ceil(K.retourHeros)}` : K.posseder > 0 ? `Repos ${Math.ceil(K.posseder)}` : 'Posséder'; if (b.textContent !== tx) b.textContent = tx; b.disabled = tx !== 'Posséder'; r.disabled = !h; r.classList.toggle('on', sel === 'route'); majMain();
}
function choisir(k) { if (sel === k) return annuler(); const K = S.camps[0]; if (k !== 'route' && K.main[k] === undefined) return; if (k !== 'route' && UNITES[K.unites[K.main[k]].id].cost > K.mana) refus(k); sel = k; Rn.V.options = M.optionsOuvertes(S, 0); Rn.V.fantome = k === 'route' ? Pr.chef : K.unites[K.main[k]].id; vise = Rn.V.vise = Rn.V.options.reduce((a, o) => (!a || o.z > a.z ? o : a), null); son.jouer('choisir'); fermerPrise(); HUD.cle = ''; avancer(0); if (k === 'route') conseil('Quelle route pour ton héros ?'); }
function annuler() { sel = vise = null; Rn.V.options = Rn.V.vise = Rn.V.fantome = null; HUD.cle = ''; conseil(); }
function refus(k) { const b = $(`.fig[data-k="${k}"]`); if (b) { b.classList.remove('non'); void b.offsetWidth; b.classList.add('non'); } son.jouer('refuser'); }
function viser(x, y) { const O = Rn.V.options; if (!O) return null; const p = Rn.pointer(x, y); if (!p) return null; let b = null, bd = 7; for (const o of O) { const q = o.pts[Math.min(o.debut + 2, o.pts.length - 1)], d = Math.min(Math.hypot(o.x - p.x, o.z - p.z), Math.hypot(q[0] - p.x, q[1] - p.z) + 0.3); if (d < bd) { bd = d; b = o; } } if (b && b !== vise) { vise = Rn.V.vise = b; } return b; }
function poser() {
  if (sel === null || !vise) return; const k = sel, o = Rn.V.options.find((x) => x.cle === vise.cle); if (!o) return annuler(); if (k === 'route') { M.router(S, 0, o.cle); son.jouer('capture'); return annuler(); }
  const r = M.deployer(S, 0, k, o.cle); if (typeof r === 'string') { refus(k); if (r === 'mana') conseil('Pas encore assez de mana'); else if (r === 'plafond') conseil('Le front est plein'); setTimeout(conseil, 1300); return; } annuler(); avancer(1);
}
let prise = null; function fermerPrise() { $('.prise')?.remove(); prise = null; }
function toucherUnite(x, y) { // toucher une figurine alliée Rare ou plus : la posséder
  fermerPrise(); const r = $('#scene').getBoundingClientRect(); let b = null, bd = 44; for (const u of S.unites) { if (u.camp !== 0 || u.figurant) continue; const p = Rn.ecran(u.x, 1.2, u.z); if (!p) continue; const d = Math.hypot(p[0] - x + r.left, p[1] - y + r.top); if (d < bd) { bd = d; b = u; } } if (!b) return; const e = M.peutPosseder(S, 0, b), K = S.camps[0];
  const d = document.createElement('div'); d.className = 'prise pan'; d.innerHTML = `<span>${court(b.id)}</span>${e === 'oui' ? `<button class="bt or" data-pos="${b.n}">Posséder</button>${b.heros ? '' : `<small class="sous">${K.fenetre > 0 ? Math.ceil(K.fenetre) + ' s restantes' : `30 s · encore ${K.fenetres}`}</small>`}` : `<small class="sous">${{ commun: 'Trop commun pour être possédé', epuise: 'Plus de fenêtre pour cette partie', attente: `Repos ${Math.ceil(K.posseder)} s` }[e] || ''}</small>`}`; E.append(d); prise = b.n;
}

// ---------- possession ----------
const touches = new Set(), pulse = {}; let souris = { b: 0 }, verrou = 0, espace = 0, tenir = false, cleB = '';
const AZ = (navigator.language || 'fr').startsWith('fr'), TQ = AZ ? 'A' : 'Q', DEP = AZ ? 'ZQSD' : 'WASD';
function entrer(n) { if (!M.posseder(S, 0, n)) return refus(0); annuler(); fermerPrise(); const u = M.unite(S, n); Rn.V.yaw = u.dir; Rn.V.pitch = 0.3; verrou = 0; espace = 0; son.jouer('possede'); Rn.V.camP = null; hudPossession(u); etape = 9; if (!Pr.vus.tuto) { Pr.vus.tuto = 1; } if (!tactile) $('#scene').requestPointerLock?.()?.catch?.(() => {}); annoncer('Possession : ' + court(u.id)); }
function sortir() { M.relacher(S, 0); son.jouer('relache'); if (document.pointerLockElement) document.exitPointerLock(); touches.clear(); souris.b = 0; hudBataille(); }
const PIC = { tank: 'ecu', dps: 'coup', healer: 'soin', support: 'tambour' };
function capacites(u) { return u.heros ? ['q', 'e', 'r'].map((t) => { const k = KITS[u.id][t]; return [t, k[0], k[2], k[6]]; }) : [['q', GESTES[famille(u.role)][0], GESTES[famille(u.role)][2], PIC[famille(u.role)]]]; }
function hudPossession(u) {
  HUD.poss = u.n; HUD.o = HUD.t = HUD.ren = HUD.m = ''; cleB = ''; $('#bulles').style.display = 'none'; const C = capacites(u), W = POIDS[styleDe(u).poids];
  E.innerHTML = `<div class="poss"><div class="etat"><span>${ech(court(u.id))}<span id="fen" class="sous"></span></span><div class="jauge pv"><b></b><i></i></div><div class="jauge en"><i></i></div></div><div class="but"><div class="temps" id="tps"></div>${bandeau()}</div><div class="mire"></div><button class="bt quitter" data-a="sortir">Vue tactique${tactile ? '' : ' (F)'}</button>
  <div class="menace" id="menace" hidden><span class="fl"></span><div><b></b><span class="vb"></span></div><div class="fen"><u></u><i></i></div></div><div class="cib" id="cib" hidden><span></span><div class="jauge"><b></b><i></i></div></div>
  <div class="sorts">${C.map(([t, n, , p]) => `<div class="sort" data-s="${t}"><kbd>${t === 'q' ? TQ : t.toUpperCase()}</kbd>${picto(p)}<span>${n}</span><i></i><b></b></div>`).join('')}</div><p class="aide"><kbd>${DEP}</kbd> bouger · <kbd>Clic</kbd> frapper · <kbd>Clic droit</kbd> garde, parade au dernier moment<br><kbd>Espace</kbd> ${W.nom.toLowerCase()}, maintenu : course · <kbd>Tab</kbd> cible · <kbd>1-4</kbd> renfort</p>
  <div class="ren" id="ren" aria-label="Renforts"></div><div class="bif" id="bif"></div><div class="pouces"><div class="co"><button class="tn" data-b="tenir" aria-pressed="${tenir}">${picto('tenir')}<span>Tenir</span></button><button class="es" data-b="esquive">${picto('esquive')}<span>Esquive</span></button><button class="gp" data-b="garde">${picto('ecu')}<span>Parade</span></button></div><div class="cs">${[...C].reverse().map(([t, n, , p]) => `<button class="c3 c${t}" data-b="${t}">${picto(p)}<span>${n}</span><i></i><b></b></button>`).join('')}</div></div></div>`; majTemps();
}
/** Renfort depuis la possession : la figurine part du point ouvert le plus proche, sur une route qui passe par le héros. */
function renfort(u, k) {
  const O = M.optionsOuvertes(S, 0).map((o) => ({ o, v: Math.min(...o.pts.slice(o.debut).map((p) => Math.hypot(p[0] - u.x, p[1] - u.z))) * 1.4 + Math.hypot(o.x - u.x, o.z - u.z) * 0.35 })).sort((a, b) => a.v - b.v); if (!O.length) return;
  const r = M.deployer(S, 0, k, O[0].o.cle); if (typeof r === 'string') { son.jouer('refuser'); const b = $(`.ren button[data-k2="${k}"]`); if (b) { b.classList.remove('non'); void b.offsetWidth; b.classList.add('non'); } } else HUD.ren = '';
}
function majRenfort() {
  const el = $('#ren'), K = S.camps[0]; if (!el) return; const ids = K.main.map((i) => K.unites[i].id), c = ids.join() + ids.map((id) => UNITES[id].cost <= K.mana).join() + Math.floor(K.mana); if (HUD.ren === c) return; HUD.ren = c;
  if (el.dataset.i !== ids.join()) { el.dataset.i = ids.join(); el.innerHTML = `<span class="mn"></span>${ids.map((id, k) => `<button data-k2="${k}" aria-label="Renfort : ${ech(court(id))}">${img(id)}<span class="cout">${UNITES[id].cost}</span>${tactile ? '' : `<kbd>${k + 1}</kbd>`}</button>`).join('')}`; peindre(el); }
  el.firstChild.textContent = Math.floor(K.mana); $$('button', el).forEach((b, k) => b.classList.toggle('cher', UNITES[ids[k]].cost > K.mana));
}
/** La menace la plus proche dans le temps : qui, d'où, et la bonne réponse. */
function menaceSur(u) {
  let b = null; for (const o of S.unites) { if (o.camp === u.camp || o.etat !== 'arme' || !o.men) continue; if (!o.boss && o.cible !== u.n) continue; if (o.boss && Math.hypot(o.coupB.x - u.x, o.coupB.z - u.z) > o.coupB.r + 1.5) continue; const T = o.boss ? o.coupB.T : o.teT || 0.55, rouge = o.boss ? !!o.coupB.rouge : !!MENACES[o.men]?.rouge; if (!b || o.te < b.te) b = { o, te: o.te, T, rouge, nom: court(o.id) }; }
  for (const q of S.tirs) if (q.vers === u.n && q.camp !== u.camp && q.id !== 'tour') { const te = Math.hypot(q.vx - q.x, q.vz - q.z) / q.v; if (te < 0.8 && (!b || te < b.te)) b = { o: q, te, T: 0.8, rouge: !!q.imp, nom: q.de ? court(q.id) : 'Totem' }; } return b;
}
function majMenace(u) {
  const el = $('#menace'); if (!el) return; const m = menaceSur(u), ouv = S.unites.find((o) => o.camp !== u.camp && o.ouvert > 0 && Math.hypot(o.x - u.x, o.z - u.z) < 4); el.hidden = !m && !ouv; if (el.hidden) return; const W = POIDS[styleDe(u).poids];
  const c = m ? (m.rouge ? 'rouge' : 'jaune') : 'vert', nom = m ? m.nom : 'Ouverture', vb = m ? (m.rouge ? 'ESQUIVE' : tactile ? 'PARADE' : 'PARE') : 'FRAPPE'; if (HUD.m !== c + nom) { HUD.m = c + nom; el.className = 'menace ' + c; el.querySelector('b').textContent = nom; el.querySelector('.vb').textContent = vb; }
  const f = m ? 1 - Math.max(0, m.te) / m.T : ouv.ouvert / R.etourdi, z = el.querySelector('.fen u'); el.querySelector('.fen i').style.left = `${f * 100}%`; if (m) { const a = m.rouge ? W.monte + W.inv * 0.92 : R.parade, b = m.rouge ? W.monte : 0; z.style.left = `${Math.max(0, 1 - a / m.T) * 100}%`; z.style.right = `${b / m.T * 100}%`; } else { z.style.left = 0; z.style.right = `${(1 - f) * 100}%`; }
  const s = m ? Rn.cote(u, m.o) : 0; el.querySelector('.fl').textContent = s === -1 ? '◀' : s === 1 ? '▶' : s === 2 ? '▼' : ''; el.querySelector('.fl').className = 'fl ' + (s === 1 ? 'd' : '');
}
function majPossession(u) {
  const pv = $('.etat .pv i'); if (!pv) return; const f = u.pv / u.pvM * 100; pv.style.width = f + '%'; pv.previousElementSibling.style.width = f + '%'; $('.etat .en i').style.width = u.end + '%'; $('.etat .en').classList.toggle('vide', u.end < 16); const K = S.camps[0]; $('#fen').textContent = u.heros ? (u.id === 'flo_mythic' ? ` · Ébriété ${u.ivre || 0}` : u.id === 'grimjaw_leader' ? ` · ${u.recus.filter((t) => S.t - t < 10).length} coups` : u.horizon ? ` · Horizon ${u.horizon}` : '') : ` · ${Math.ceil(K.fenetre)} s`;
  for (const [t, , cd] of capacites(u)) { const v = Math.max(0, u['c' + t] || 0), pris = t === 'e' && u.id === 'sevan_mythic' && u.sautPris; for (const e of [$(`.sort[data-s="${t}"]`), $(`.c3[data-b="${t}"]`)]) if (e) { e.style.setProperty('--c', pris ? 1 : Math.min(1, v / cd).toFixed(3)); e.classList.toggle('pret', v <= 0 && !pris); const n = e.querySelector('b'), x = pris ? '' : v > 0 ? String(Math.ceil(v)) : ''; if (n.textContent !== x) n.textContent = x; } }
  majTemps(); majMenace(u); majRenfort(); document.body.style.setProperty('--blesse', (Rn.V.blesse || 0).toFixed(2));
  const c = $('#cib'), e = verrou && M.unite(S, verrou); c.hidden = !e; if (e) { c.firstChild.textContent = court(e.id); const w = Math.max(0, e.pv / e.pvM * 100) + '%'; c.querySelector('i').style.width = w; c.querySelector('b').style.width = w; }
  if (tactile) { const b = M.bifurcation(S, u), k = b ? b.n + b.actuelle : ''; if (k !== cleB) { cleB = k; $('#bif').innerHTML = b ? b.options.map((o) => { const N = carte(S.carteId).noeuds[b.n], p = o.pts[Math.min(5, o.pts.length - 1)]; return `<button data-w="${o.cle}" aria-pressed="${o.cle === b.actuelle}" aria-label="Prendre cette route" data-x="${p[0] - N.x}" data-y="${p[1] - N.z}">${picto('avance')}</button>`; }).join('') : ''; } for (const q of $$('#bif button')) { const a = Math.atan2(+q.dataset.x, +q.dataset.y) - Rn.V.yaw; q.firstChild.style.transform = `rotate(${(-a * 180 / Math.PI).toFixed(0)}deg)`; } }
}
function commande(u) {
  const c = { mx: 0, mz: 0 }; for (const k of ['frappe', 'pare', 'esquive', 'q', 'e', 'r']) if (pulse[k]) { c[k] = true; pulse[k] = false; } c.garde = !!souris.garde; c.verrou = verrou; c.course = touches.has('Space') && performance.now() - espace > 230; c.tenir = tenir;
  const f = [Math.sin(Rn.V.yaw), Math.cos(Rn.V.yaw)], d = [-f[1], f[0]]; const av = (touches.has('KeyW') || touches.has('ArrowUp') ? 1 : 0) - (touches.has('KeyS') || touches.has('ArrowDown') ? 1 : 0), la = (touches.has('KeyD') || touches.has('ArrowRight') ? 1 : 0) - (touches.has('KeyA') || touches.has('ArrowLeft') ? 1 : 0);
  c.mx = f[0] * av + d[0] * la; c.mz = f[1] * av + d[1] * la; if (tactile) { c.auto = true; if (c.esquive) { const e = menace(u); if (e) { const x = u.x - e.x, z = u.z - e.z, l = Math.hypot(x, z) || 1; c.mx = x / l; c.mz = z / l; } } return c; }
  if (verrou) { const e = M.unite(S, verrou); if (e) { c.dir = c.course ? (av || la ? Math.atan2(c.mx, c.mz) : u.dir) : Math.atan2(e.x - u.x, e.z - u.z); return c; } }
  if (c.frappe || c.garde || u.etat === 'coup' || c.q || c.e || c.r) c.dir = Rn.V.yaw; else if (av || la) c.dir = Math.atan2(c.mx, c.mz); return c;
}
const menace = (u) => S.unites.filter((o) => o.camp !== u.camp && Math.hypot(o.x - u.x, o.z - u.z) < 9).sort((a, b) => Math.hypot(a.x - u.x, a.z - u.z) - Math.hypot(b.x - u.x, b.z - u.z))[0];
function camera(u, dt) { let but = null; Rn.V.verrou = verrou; if (tactile && verrou && !M.unite(S, verrou)) verrou = 0; if (!tactile && bordX && !verrou) Rn.V.yaw += bordX * dt * 2.4; if (tactile) { const e = (verrou && M.unite(S, verrou)) || menace(u); but = e && Math.hypot(e.x - u.x, e.z - u.z) < 7 ? Math.atan2(e.x - u.x, e.z - u.z) : u.dir; } else if (verrou) { const e = M.unite(S, verrou); if (!e || Math.hypot(e.x - u.x, e.z - u.z) > 13) { const n = !e && menace(u); verrou = n && Math.hypot(n.x - u.x, n.z - u.z) < 7 ? n.n : 0; } else but = Math.atan2(e.x - u.x, e.z - u.z); } if (but !== null) { let d = but - Rn.V.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); Rn.V.yaw += d * Math.min(1, dt * (tactile ? 3.2 : 8)); } }

// ---------- bulles et conversations ----------
const parNom = (n) => Object.keys(UNITES).find((k) => court(k) === n || UNITES[k].name === n || UNITES[k].name.replace('MC ', '') === n) || Object.keys(KITS).find((k) => court(k) === n);
const CONV = PAIRES.map((p) => ({ ...p, ia: parNom(p.a), ib: parNom(p.b) })).filter((p) => p.ia && p.ib && !(KITS[p.ia] && KITS[p.ib])), bulles = [], dits = new Set();
function bulle(n, t, d = 3.4, dans = 0) { const el = document.createElement('div'); el.className = 'bul'; el.textContent = t; el.style.visibility = 'hidden'; $('#bulles').append(el); bulles.push({ n, el, t: d, dans }); }
function majBulles(dt) { for (let i = bulles.length - 1; i >= 0; i--) { const b = bulles[i]; if (b.dans > 0) { b.dans -= dt; continue; } b.t -= dt; const u = M.unite(S, b.n), p = u && Rn.ecran(u.x, 4.1, u.z); if (!u || b.t <= 0) { b.el.remove(); bulles.splice(i, 1); continue; } if (p) { b.el.style.visibility = ''; const w = b.el.offsetWidth; b.el.style.transform = `translate(${Math.round(Math.max(6, Math.min(innerWidth - w - 6, p[0] - w / 2)))}px,${Math.round(Math.max(60, p[1] - b.el.offsetHeight - 14))}px)`; } } }
function parler(e) {
  const u = M.unite(S, e.u); if (!u) return; for (const [i, c] of CONV.entries()) { const o = c.ia === u.id ? c.ib : c.ib === u.id ? c.ia : null, v = o && S.unites.find((x) => x.camp === 0 && x.id === o && Math.hypot(x.x - u.x, x.z - u.z) < 16); if (!v || dits.has(i) || has() > 0.45) continue; dits.add(i); let t = 0; for (const [q, l] of c.l) { bulle(parNom(q) === u.id ? u.n : v.n, l, 3.8, t); t += 2.3; } if (!Pr.carnet.includes(i)) { Pr.carnet.push(i); sauver(); } return; }
  if (has() < 0.3 && bulles.length < 2) { const B = UNITES[u.id].barks.deploy; bulle(u.n, B[has() * B.length | 0], 2.3); }
}
function grand(t) { const d = document.createElement('p'); d.className = 'grand'; d.textContent = t; E.append(d); setTimeout(() => d.remove(), 1750); annoncer(t); }

// ---------- fin ----------
function terminer() {
  const g = S.fini.gagnant === 0, une = laUne(), X = P.conclure(Pr, S, partie, has); sauver(); mode = 'fin'; son.musique(false); son.jouer(g ? 'gagne' : 'doux'); if (document.pointerLockElement) document.exitPointerLock(); $('#bulles').style.display = 'none';
  const titre = g ? ({ totem: 'Totem abattu', veillee: 'L’aube se lève', convoi: 'Le convoi est passé', tambour: 'Le tambour se tait' }[S.fini.par] || 'Le front est à toi') : S.fini.gagnant < 0 ? 'Égalité' : S.fini.par === 'convoi' ? 'Le convoi s’arrête là' : S.fini.par === 'temps' && S.obj.k !== 'assaut' ? 'Le jour décline' : 'Le Totem plie';
  E.innerHTML = `<div class="plein"><div class="fin ${g ? '' : 'doux'}"><div><h2>${titre}</h2><p class="une">${une}</p></div><p class="jetons"><span class="ec">+${X.eclats}</span><span class="pi">+${X.or}</span><span>${X.premier ? 'Première victoire ici' : ''}</span>${X.faits.map((f) => `<span style="color:var(--vert)">${P.FAITS.find((x) => x.id === f).nom}</span>`).join('')}</p>${X.rang.apres > X.rang.avant ? `<p class="propre">Nouveau rang : ${P.rang(Pr).nom}</p>` : ''}
  <div class="xps">${Object.entries(X.unites).map(([id, u]) => { const x = (Pr.unites[id] || Pr.heros[id]).xp, n = u.apres, f = (v, n) => Math.max(0, Math.min(1, (v - xpPourNiveau(n)) / (xpPourNiveau(n + 1) - xpPourNiveau(n)))) * 100; return `<div>${img(id)}<span class="${u.apres > u.avant ? 'up' : ''}">Niv. ${n}${u.apres > u.avant ? ' +' + (u.apres - u.avant) : ''}</span><div class="jauge"><i data-w="${f(x, n)}" style="width:${u.apres > u.avant ? 0 : f(x - u.xp, n)}%"></i></div></div>`; }).join('')}</div>
  <div><h3 class="titre">Prends un butin</h3>${butinsHTML()}</div><div class="suite"><button class="bt or gros" data-a="rejouer">${g ? 'Encore une' : 'On y retourne'}</button><button class="bt gros" data-a="equipe">Troupe</button><button class="bt gros" data-a="accueil">Autre carte</button></div></div></div>`;
  peindre(); requestAnimationFrame(() => requestAnimationFrame(() => $$('[data-w]').forEach((e) => { e.style.width = e.dataset.w + '%'; }))); if (Object.values(X.unites).some((u) => u.apres > u.avant)) setTimeout(() => son.jouer('niveau'), 700); $('[data-a=rejouer]').focus({ preventScroll: true });
}
const butinsHTML = () => `<div class="butins">${Pr.butin.map((b, i) => `<button data-g="${i}"><b>${b.t === 'xp' ? `+${b.v} XP` : b.t === 'or' ? `+${b.v} or` : `+${b.v} éclats`}</b><span>${b.titre}${b.pour ? ` · ${ech(b.pour.split(',')[0])}` : ''}</span>${b.vers ? `<span class="sous">${court(b.vers)} à ${UNITES[b.vers].unlockCost}</span>` : ''}</button>`).join('')}</div>`;
function laUne() { // fait marquant, jamais un reproche
  const K = S.camps[0], s = K.stats, top = Object.entries(s.parUnite).sort((a, b) => b[1].degats - a[1].degats)[0], g = S.fini.gagnant === 0, m = (t) => `${Math.floor(t / 60)} min ${String(Math.floor(t % 60)).padStart(2, '0')}`;
  if (g && K.pv < K.pvMax * 0.2) return `Ton Totem tenait encore debout avec ${Math.ceil(K.pv)} PV.`; if (s.parades >= 3) return `${s.parades} parades. ${court(Pr.chef)} s'en souviendra.`; if (g && S.fini.t < 90) return `Plié en ${m(S.fini.t)}.`; if (s.captures >= 6) return `${s.captures} positions prises : la carte t'appartenait.`; if (top && top[1].degats > 300) return `${court(top[0])} : ${Math.round(top[1].degats)} dégâts dans la bataille.`; return `${s.eliminations} adversaires tombés en ${m(S.fini.t)}.`;
}

// ---------- actions ----------
const ACT = {
  jouer: () => lancer(false), rejouer: () => { if (Pr.butin) { P.choisirButin(Pr, 1); sauver(); } lancer(false); }, reprendre: () => lancer(true), accueil: () => { place = null; if (Pr.butin) { P.choisirButin(Pr, 1); sauver(); } accueil(); }, equipe: () => { if (Pr.butin) { P.choisirButin(Pr, 1); sauver(); } onglet = 'equipe'; equipe(); }, reglages, pause: reglages,
  autre: () => { choix.adv = (choix.adv + 1 + (has() * (ADVERSAIRES.length - 1) | 0)) % ADVERSAIRES.length; accueil(); }, onglet: () => { onglet = onglet === 'equipe' ? 'carnet' : 'equipe'; equipe(); }, continuer: () => { mode = 'bataille'; pause = false; hudBataille(); }, abandon: () => { sauverCombat(); accueil(); },
  route: () => choisir('route'), posseder: () => { const h = M.herosDe(S, 0); if (h) entrer(h.n); }, sortir, debloquer: () => { if (P.debloquer(Pr, fiche)) { son.jouer('gagne'); sauver(); equipe(); grand(court(fiche) + ' vous rejoint'); } }, chef: () => { Pr.chef = fiche; sauver(); equipe(); }, placer: () => { place = fiche; equipe(); $('.slots').scrollIntoView({ block: 'center' }); },
  copier: () => { const t = $('#code'); t.select(); navigator.clipboard?.writeText(t.value).catch(() => {}); }, importer: () => { const p = P.importer($('#code').value); if (p) { Pr = p; sauver(); appliquer(); cache.clear(); accueil(); } else { $('#code').value = ''; $('#code').placeholder = 'Ce texte est incomplet ou modifié. Ta progression actuelle est intacte.'; } }, cockpit: () => cockpit('quitter', { resultat: { titre: 'Brawls', texte: `Rang ${P.rang(Pr).nom}`, score: Pr.xp } }),
};
E.addEventListener('click', (e) => {
  son.ouvrir(); const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.c) { choix.carteId = d.c; son.jouer('choisir'); return accueil(); } if (d.d) { choix.difficulte = d.d; return accueil(); } if (d.o) { choix.objectif = d.o; son.jouer('choisir'); return accueil(); } if (d.pos) return entrer(+d.pos);
  if (d.g !== undefined) { const q = P.choisirButin(Pr, +d.g); if (q) { sauver(); son.jouer('butin'); $$('.butins button').forEach((x) => { x.disabled = true; x.classList.toggle('pris', x === b); }); } return; }
  if (d.t) { const [i, t] = d.t.split(':'); if (P.talent(Pr, fiche, +i, t)) { son.jouer('niveau'); sauver(); garderDefil(equipe); } return; } if (d.n !== undefined) { if (P.teindre(Pr, fiche, +d.n)) { son.jouer('butin'); sauver(); garderDefil(equipe); } else son.jouer('refuser'); return; } if (d.q) { Pr.reglages.qualite = d.q; sauver(); appliquer(); return reglages(); } if (d.tac) { tactile = d.tac === '1'; appliquer(); return reglages(); }
  if (d.f) { if (place !== null && Pr.equipe.includes(d.f)) { P.placer(Pr, Pr.equipe.indexOf(d.f), place); fiche = place; place = null; sauver(); son.jouer('deploie'); } else { fiche = d.f; son.jouer('choisir'); } return garderDefil(equipe); }
  if (d.w) { const u = S?.unites.find((x) => x.poss && x.camp === 0); if (u && M.bifurquer(S, u, d.w)) { son.jouer('capture'); cleB = ''; } return; } if (d.b) return; if (d.k2 !== undefined) { const u = S?.unites.find((x) => x.poss && x.camp === 0); if (u) renfort(u, +d.k2); return; } if (d.u) fiche = d.u; if (d.a) ACT[d.a]?.();
});
const garderDefil = (f) => { const y = $('.plein')?.scrollTop || 0; f(); if ($('.plein')) $('.plein').scrollTop = y; };
E.addEventListener('input', (e) => { const k = e.target.dataset.r; if (k) { Pr.reglages[k] = +e.target.value; appliquer(); sauver(); } });

// Main : toucher pour choisir, ou glisser la figurine jusqu'au terrain.
let glisse = null, bordX = 0; // sans capture de souris (cadre intégré), le bord de l'écran continue la rotation
E.addEventListener('pointerdown', (e) => { const f = e.target.closest('.fig'); if (f && S && mode === 'bataille') { e.preventDefault(); son.ouvrir(); const k = +f.dataset.k; glisse = { k, x: e.clientX, y: e.clientY, bouge: false, deja: sel === k }; if (sel !== k) choisir(k); return; } const b = e.target.closest('[data-b]'); if (b) { e.preventDefault(); b.setPointerCapture?.(e.pointerId); const t = b.dataset.b; if (t === 'tenir') { tenir = !tenir; b.setAttribute('aria-pressed', tenir); son.jouer('choisir'); return; } if (t === 'garde') { souris.garde = true; pulse.pare = true; b.classList.add('ap'); } else pulse[t] = true; } });
for (const n of ['pointerup', 'pointercancel']) E.addEventListener(n, (e) => { const b = e.target.closest?.('[data-b=garde]'); if (b) { souris.garde = false; b.classList.remove('ap'); } });
addEventListener('pointermove', (e) => { if (mode !== 'bataille' || !S) return; if (e.pointerType === 'mouse') bordX = document.pointerLockElement ? 0 : e.clientX < innerWidth * 0.07 ? 1 : e.clientX > innerWidth * 0.93 ? -1 : 0; if (document.pointerLockElement || (!tactile && S.unites.some((x) => x.poss && x.camp === 0))) { Rn.V.yaw -= e.movementX * 0.0026; Rn.V.pitch = Math.max(-0.1, Math.min(0.95, Rn.V.pitch + e.movementY * 0.0021)); return; } if (glisse && Math.hypot(e.clientX - glisse.x, e.clientY - glisse.y) > 12) glisse.bouge = true; if (sel !== null && (e.pointerType === 'mouse' || glisse?.bouge || e.buttons)) { const h = $('.bas')?.getBoundingClientRect(); if (!h || e.clientY < h.top || !glisse) viser(e.clientX, e.clientY); } });
addEventListener('pointerup', (e) => { if (!glisse) return; const g = glisse; glisse = null; if (g.bouge) { const h = $('#main')?.getBoundingClientRect(); if (h && e.clientY < h.top - 12 && viser(e.clientX, e.clientY)) poser(); else if (h && e.clientY >= h.top) annuler(); } else if (g.deja) annuler(); });
const scene = $('#scene');
scene.addEventListener('pointerdown', (e) => { if (mode !== 'bataille' || !S || S.fini) return; son.ouvrir(); const u = S.unites.find((x) => x.poss && x.camp === 0); if (u) { if (tactile) { const q = $('#scene').getBoundingClientRect(); let b = null, bd = 70; for (const o of S.unites) { if (o.camp === 0) continue; const p = Rn.ecran(o.x, 1.2, o.z); if (!p) continue; const d = Math.hypot(p[0] - e.clientX + q.left, p[1] - e.clientY + q.top); if (d < bd) { bd = d; b = o; } } verrou = b ? (b.n === verrou ? 0 : b.n) : 0; if (b) son.jouer('choisir'); return; } if (!document.pointerLockElement && e.button === 0) scene.requestPointerLock?.()?.catch?.(() => {}); if (e.button === 0) pulse.frappe = true; if (e.button === 2) { souris.garde = true; pulse.pare = true; } if (e.button === 1) { e.preventDefault(); basculerVerrou(u, verrou); } return; } if (sel !== null) { if (e.button === 2) return annuler(); if (viser(e.clientX, e.clientY) && e.pointerType === 'mouse') poser(); else if (e.pointerType !== 'mouse') scene.dataset.t = 1; } else toucherUnite(e.clientX, e.clientY); });
scene.addEventListener('pointerup', (e) => { if (e.button === 2) souris.garde = false; if (scene.dataset.t) { delete scene.dataset.t; if (sel !== null && viser(e.clientX, e.clientY)) poser(); } }); scene.addEventListener('contextmenu', (e) => e.preventDefault()); addEventListener('mouseup', (e) => { if (e.button === 2) souris.garde = false; });
function basculerVerrou(u, lache) { if (lache) { verrou = 0; return; } const L = S.unites.filter((o) => o.camp !== u.camp && Math.hypot(o.x - u.x, o.z - u.z) < 12).map((o) => { let d = Math.atan2(o.x - u.x, o.z - u.z) - Rn.V.yaw; d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); return { o, s: d * 4 + Math.hypot(o.x - u.x, o.z - u.z) * 0.4 }; }).sort((a, b) => a.s - b.s); const n = L.find(({ o }) => o.n !== verrou); son.jouer('choisir'); verrou = n ? n.o.n : 0; }
addEventListener('keydown', (e) => {
  if (mode !== 'bataille' || !S || S.fini) { if (e.code === 'Escape' && mode === 'reglages') { if (S && !S.fini) ACT.continuer(); else accueil(); } return; } const u = S.unites.find((x) => x.poss && x.camp === 0), c = e.code;
  if (u) { if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(c)) e.preventDefault(); if (e.repeat) return; touches.add(c); if (c === 'Space') { pulse.esquive = true; espace = performance.now(); } { const n = /^(Digit|Numpad)([1-4])$/.exec(c); if (n) return renfort(u, +n[2] - 1); } if (c === 'KeyQ') pulse.q = true; if (c === 'KeyE') pulse.e = true; if (c === 'KeyR') pulse.r = true; if (c === 'KeyJ') pulse.frappe = true; if (c === 'ShiftLeft' || c === 'KeyK') { souris.garde = true; pulse.pare = true; } if (c === 'KeyF') sortir(); if (c === 'Tab') basculerVerrou(u); if (c === 'Escape') reglages(); return; }
  if (e.repeat) return; const n = /^(Digit|Numpad)([1-4])$/.exec(c); if (n) { const k = +n[2] - 1; return choisir(k); } if (c === 'KeyH') return choisir('route'); if (c === 'KeyF') return ACT.posseder(); if (c === 'Escape') return sel !== null ? annuler() : reglages();
  if (sel !== null && c.startsWith('Arrow')) { e.preventDefault(); const O = Rn.V.options, i = O.findIndex((o) => o.cle === vise?.cle), s = c === 'ArrowRight' || c === 'ArrowDown' ? 1 : -1; vise = Rn.V.vise = O[(i + s + O.length) % O.length]; } if (sel !== null && (c === 'Enter' || c === 'Space')) { e.preventDefault(); poser(); }
});
addEventListener('keyup', (e) => { touches.delete(e.code); if (e.code === 'ShiftLeft' || e.code === 'KeyK') souris.garde = false; });
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) { souris.garde = false; touches.clear(); } });
function sauverCombat() { if (!S || S.fini) return; Pr.combat = { carteId: S.carteId, etat: M.serialiser(S), ia, partie }; sauver(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'bataille') { sauverCombat(); if (!S.fini) reglages(); } son.pause(true); } else son.pause(false); }); addEventListener('pagehide', () => { if (S && !S.fini) sauverCombat(); });
addEventListener('message', (e) => { if (e.source !== parent || parent === window) return; const t = e.data?.type; if (t === 'outbinched:bienvenue') { const c = e.data.contexte || {}; if (Number.isFinite(c.volume)) { Pr.reglages.son = Math.min(Pr.reglages.son, c.volume); son.volume(Pr.reglages); } if (c.mouvementReduit) Pr.reglages.secousse = 0; } if (t === 'outbinched:pause' && mode === 'bataille' && S && !S.fini) reglages(); });
addEventListener('resize', () => { if (mode === 'bataille') mesurer(); }); scene.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (S && !S.fini) sauverCombat(); }); scene.addEventListener('webglcontextrestored', () => location.reload());

// ---------- boucle ----------
const SONS = { coup: (e) => (e.pur ? null : e.crit || e.fort ? 'fort' : 'coup'), tir: () => 'tir', tirTotem: () => 'tir', eclat: () => 'eclat', soin: () => 'soin', mort: () => 'mort', deploie: () => 'deploie', parade: () => 'parade', garde: () => 'garde', elan: () => 'elan', roulade: () => 'roulade', bronche: () => 'brise', interrompu: () => 'fort', riposte: () => 'fort', refus: () => 'refuser', effet: () => 'effet', provoque: () => 'cri', cri: () => 'cri', seisme: () => 'eclat', choc: () => 'fort', pulse: () => 'soin', sauve: () => 'capture', invention: () => 'eclat', envol: () => 'elan', pique: () => 'seisme', souffle: () => 'roulade', battement: () => 'battement', vague: () => 'pulsation', phase: () => 'sursaut', descelle: () => 'sursaut', carrefour: () => 'capture', frappeBoss: () => 'seisme', horizon: () => 'choisir', capacite: () => 'capacite', sursaut: () => 'sursaut', pulsation: () => 'pulsation', brise: () => 'brise', capture: (e) => (e.camp ? 'perdu' : 'capture'), arme: (e) => (e.poss ? (e.rouge ? 'armeRouge' : 'arme') : null) };
function unPas() {
  penser(S, ia, DT); const u = S.unites.find((x) => x.poss && x.camp === 0); Rn.avantPas(S); M.pas(S, u ? { 0: commande(u) } : {}); Rn.apresPas(S);
  for (const e of S.ev) { const n = SONS[e.k]?.(e); if (n) son.jouer(n); if (e.k === 'deploie' && e.camp === 0) parler(e); if (e.k === 'capture' && e.camp === 0) { if (etape === 2) avancer(2); if (sel !== null) Rn.V.options = M.optionsOuvertes(S, 0); } if (e.k === 'capture' && e.camp === 1 && sel !== null) Rn.V.options = M.optionsOuvertes(S, 0); if (e.k === 'surtension') grand('Surtension'); if (e.k === 'sursaut') grand(e.camp ? 'Leur Totem se cabre' : 'Ton Totem se cabre'); if (e.k === 'crepuscule' && !e.camp) grand('Crépuscule'); if (e.k === 'vague') grand(e.mot); if (e.k === 'carrefour' && e.n < 3) grand(`Carrefour ${e.n} tenu`); if (e.k === 'phase') grand(['', 'Il se relève', 'Dernier serment'][e.n]); if (e.k === 'descelle') grand('Son Totem est à nu'); if (e.k === 'souffleTambour' && e.n === 2) grand('Tambour étouffé'); if (e.k === 'refus') { const b = $(tactile ? `.c3[data-b="${e.t}"]` : `.sort[data-s="${e.t}"]`); if (b) { b.classList.remove('non'); void b.offsetWidth; b.classList.add('non'); } } if (e.k === 'brise' || e.k === 'parade') navigator.vibrate?.(e.k === 'parade' ? 18 : 60); if (e.k === 'fin') { fini = 1.6; annuler(); conseil(); grand(e.gagnant === 0 ? 'Victoire' : e.gagnant === 1 ? (e.par === 'totem' ? 'Le Totem tombe' : 'Pas cette fois') : 'Égalité'); } }
  if (HUD.poss && !S.unites.some((x) => x.poss && x.camp === 0) && !S.fini) { HUD.poss = 0; if (document.pointerLockElement) document.exitPointerLock(); hudBataille(); }
}
let avant = performance.now(); const perf = { n: 0, t: 0, ips: 0 };
function boucle(now) {
  requestAnimationFrame(boucle); const brut = (now - avant) / 1000, dt = Math.min(0.1, brut); avant = now; perf.n++; perf.t += brut; if (perf.t > 1) { perf.ips = perf.n / perf.t; perf.n = perf.t = 0; if (Pr.reglages.qualite === 'auto' && mode === 'bataille' && S && S.t > 4) { if (perf.ips < 38 && Rn.V.qualite !== 'basse') { Rn.V.qualite = 'basse'; Rn.taille(); } } }
  if (mode === 'equipe') return tournerVitrine(dt); if (Rn.G.perdu()) return;
  if (S && mode === 'bataille') {
    if (!pause) { accu += dt; let n = 0; while (accu >= DT && n < 6) { accu -= DT; n++; if (!S.fini) unPas(); } if (n >= 6) accu = 0; } const u = S.unites.find((x) => x.poss && x.camp === 0); if (u) { camera(u, dt); majPossession(u); } else if (!S.fini) majHud(); majBulles(dt);
    if (prise) { const q = M.unite(S, prise), p = q && Rn.ecran(q.x, 3.2, q.z), d = $('.prise'); if (!p || !d) fermerPrise(); else { d.style.left = Math.max(70, Math.min(innerWidth - 70, p[0])) + 'px'; d.style.top = Math.max(120, p[1]) + 'px'; } }
    if (S.t - dernierSauve > 2.5 || S.t < dernierSauve) { dernierSauve = S.t; sauverCombat(); } son.intensite(M.intensite(S)); const mt = M.intensite(S); if (!u && Rn.V.verrou) Rn.V.verrou = 0; Rn.image(S, dt, S.fini ? 1 : accu / DT, { mobile: tactile, tension: mt === 'CLIMAX' ? 1 : 0,  secousse: Pr.reglages.secousse, haut: 62 }); if (S.fini) { fini -= dt; if (fini <= 0) terminer(); }
  } else if (mode === 'accueil') Rn.image(vide, dt, 1, { survol: true, secousse: 0 }); else if (S && mode === 'reglages') { /* image figée */ }
}
if (!Rn) { E.innerHTML = '<div class="plein"><p class="une">Ce navigateur ne sait pas afficher la 3D (WebGL 2). Essaie Chrome, Edge, Firefox ou Safari à jour.</p></div>'; } else {
  appliquer(); choix.adv = has() * ADVERSAIRES.length | 0; if (params.has('carte')) choix.carteId = carte(params.get('carte')).id; accueil(); requestAnimationFrame(boucle); cockpit('pret');
  document.fonts?.ready.then(() => { if (mode === 'accueil') accueil(); });
  if (params.has('essai')) window.__brawls = { get S() { return S; }, get P() { return Pr; }, get mode() { return mode; }, get ips() { return perf.ips; }, Rn, M, set vitesse(n) { for (let i = 0; i < n && S && !S.fini; i++) unPas(); } };
}

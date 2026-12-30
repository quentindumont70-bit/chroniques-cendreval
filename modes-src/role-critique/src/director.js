// Le metteur en scène : gestes de Verrou, effets, répliques et jets, partagés par toutes les aventures.
import * as THREE from 'three';
import { NAMES } from './ui.js';
import { SPECS } from './cast.js';
import { tablee, ROLES } from './tablee.js';

export const HEROES = {
  ranulf: { cl: 'Rôdeur', race: 'Humain, Éclaireur des Cimes', st: { For: 12, Dex: 16, Con: 14, Int: 10, Sag: 15, Cha: 8 }, adv: 'Sag', advT: 'il écoute tout', line: 'Parle en dernier, retient chaque nom, cherche toujours le troisième chemin.' },
  kestrel: { cl: 'Roublarde', race: 'Plainsfolk, Éclaireuse du Bout du Monde', st: { For: 11, Dex: 18, Con: 12, Int: 12, Sag: 14, Cha: 10 }, adv: 'Dex', advT: 'jamais surprise dehors', line: 'A déjà vu un endroit pareil. Ne dit jamais d’où elle vient.' },
  isolde: { cl: 'Ensorceleuse', race: 'Haut-Elfe, Isolde Ver-Solane', st: { For: 9, Dex: 13, Con: 11, Int: 17, Sag: 12, Cha: 15 }, adv: 'Cha', advT: 'elle ne peut pas mentir, et ça s’entend', line: 'Trois coups d’avance. Physiquement incapable d’un mensonge frontal.' },
};
const STAT = { For: 'Force', Dex: 'Dextérité', Int: 'Intelligence', Sag: 'Sagesse', Cha: 'Charisme' };
const DIE = ['Celui-ci a servi de presse-papier à un roi. Il en garde un certain maintien.', 'Trouvé dans une poche. Pas la mienne.', 'Celui-là a déjà fait vingt. Une fois. Il en parle encore.', 'Usé sur les coins. Comme les bonnes tables et les vieux amis.', 'Il a passé cent ans au fond d’un puits. Il n’a pas vu le temps passer.', 'On me l’a rendu, celui-là. C’est rarement bon signe.', 'Celui-ci a fait pleurer un roi.', 'Celui-là me doit encore de l’argent.', 'Celui-ci a survécu à trois propriétaires. Aucun de vieillesse.', 'Taillé un soir de deuil. Il est un peu lourd, vous m’excuserez.', 'Il ne porte pas chance. Il porte attention. C’est mieux.', 'Ce dé a déjà répondu à cette question. Voyons s’il a changé d’avis.', 'Gagné contre quelqu’un qui trichait mieux que moi. Mon préféré.', 'Celui-là préfère les débutants. Ne le prenez pas personnellement.'];
// la façon dont le dé arrive, jamais deux fois la même d'affilée
const GESTE = ['(Il fouille la mallette, en sort un dé.)', '(Il en choisit un au bruit.)', '(Il en prend un, hésite, en prend un autre.)', '(Il souffle dessus. La poussière s’en va, pas toute.)', '(Le dé est déjà sur la table. Personne ne l’a vu sortir.)', '(Il le fait tourner une fois dans sa paume.)'], LANCE = ['Lancez.', 'À vous.', 'Allez-y.', 'La table vous regarde.'];
// ce que la table dit d'un vingt ou d'un un : une seule fois de chaque par partie
const REAC = { 20: { grimjaw: 'Celui-là, je l’ai entendu arriver.', halgrim: 'Bien équilibré, ce dé. Je retire ce que j’en pensais.', elowen: 'Il était content. Tu l’avais réchauffé.', sanchez: 'Pile sur le temps.', ranulf: 'Noté.', kestrel: 'J’ai vu un homme gagner un bateau comme ça. Il ne savait pas nager.', isolde: 'Une chance sur vingt. C’est exactement ce que j’espérais.' }, 1: { grimjaw: 'C’est petit, un.', halgrim: 'La table est droite. J’ai vérifié. C’est donc vous.', elowen: 'Il a eu peur. Ça arrive aux dés aussi.', sanchez: 'Grand silence dans la salle. Je déteste ça.', ranulf: 'Ça arrive. On continue.', kestrel: 'Je n’ai rien vu. C’est ce qu’on dit, dans ces cas-là.', isolde: 'Je ne peux pas dire que c’était bien.' } };
const SKINS = ['ambre', 'nuit', 'jade', 'os', 'prune'];
export const V3 = (...a) => new THREE.Vector3(...a);

export function director(S, A, ui, opt = {}) {
  const F = { drop: true, clues: 0, die: Math.floor(Math.random() * DIE.length), noDie: false, sav: 0, ind: [], jets: 0, ok: 0, vingt: 0, un: 0, ...(opt.F || {}) }, H = HEROES[S.hero], me = S.hero, M = S.mireval, K = S.crypt, moi = NAMES[me];
  const T = tablee(S.table), act = id => { const q = T.qui(id); return S.actors[q === me ? 'joueur' : q]; }, ver = act('verrou'), comps = ROLES; F.die = Math.floor(Math.random() * DIE.length); ui.carnet = F.ind; // les compagnons sont désignés par leur rôle, T dit qui tient le siège
  const spd = opt.fast ? .02 : 1, wait = s => S.wait(s * spd);
  const allLook = (p, but) => { for (const id of ['verrou', ...comps]) if (id !== but) act(id).lookAt(p); };
  const lookTable = () => allLook(V3(0, .12, 0));

  // Verrou, metteur en scène : ses gestes déclenchent les effets, et il en est fier.
  const G = {
    repos() { ver.rest(); ver.leanT = 0; ver.mood = 0; },
    ouvre() { ver.hand(0, [.42, .4, .32], [-.3, .4, 1], [.5, .7, .4]); ver.hand(1, [-.42, .4, .32], [.3, .4, 1], [-.5, .7, .4]); ver.mood = .8; ver.leanT = -.05; },
    leve() { ver.hand(0, [.3, .56, .34], [0, -.2, 1], [.1, 1, .15]); ver.hand(1, [-.3, .56, .34], [0, -.2, 1], [-.1, 1, .15]); ver.mood = 1; ver.leanT = -.08; },
    doigt() { ver.hand(1, [-.24, .5, .34], [0, 0, 1], [0, 1, .1], true); ver.hand(0, [.2, .035, .4], [.2, 1, 0], [-.35, -.05, 1]); ver.mood = .5; },
    paume() { ver.hand(1, [-.05, .02, .5], [0, 1, 0], [.1, -.05, 1]); ver.leanT = .16; ver.mood = -.2; },
    penche() { ver.hand(0, [.12, .12, .44], [.8, .6, 0], [-.8, .3, .6]); ver.hand(1, [-.12, .12, .44], [-.8, .6, 0], [.8, .3, .6]); ver.leanT = .2; ver.mood = -.5; },
    fier() { ver.hand(0, [.16, .16, .22], [.2, .3, 1], [-1, .1, .1]); ver.hand(1, [-.14, .11, .24], [-.2, .3, 1], [1, .1, .1]); ver.leanT = -.1; ver.mood = 1; ver.roll = .08; },
    montre() { ver.hand(0, [.2, .22, .52], [-.2, 1, 0], [-.4, .1, 1]); ver.leanT = .08; ver.mood = .4; },
    de() { ver.hand(1, [-.16, .3, .42], [0, 1, .1], [.15, .5, 1]); ver.leanT = .06; ver.mood = .3; },
  };
  const g = n => { ver.roll = 0; G[n]?.(); };
  const fx = async (n) => { // un effet = un geste + un son + une image
    ver.speed = 1.7; const c = V3(0, .1, 0);
    if (n === 'cloche') { g('leve'); await wait(.35); A.play('cloche'); S.stagePulse = 1.6; for (let i = 0; i < 3; i++) { S.waves.ring([0, .05 + i * .02, 0], '#ffc070', .62 + i * .25, 1.7); await wait(.25); } }
    if (n === 'tonnerre') { g('leve'); await wait(.4); g('paume'); await wait(.12); A.play('tonnerre'); S.flash(1.6); S.shake = 1; S.waves.bolt([.1, 1.0, -.3], [-.03, .42, -.48]); await wait(.16); S.waves.bolt([-.35, 1.0, -.1], [-.33, .2, -.3]); S.flash(1.2); comps.forEach(id => { act(id).mood = 1; act(id).leanT = -.12; }); await wait(.9); comps.forEach(id => { act(id).mood = 0; act(id).leanT = 0; }); }
    if (n === 'noir') { g('doigt'); await wait(.4); A.play('claque'); ver.hand(1, [-.2, .44, .38], [0, .3, 1], [.1, .9, .3]); S.setMood('noir'); A.play('souffle'); S.room.candles.forEach(c => S.mist.emit({ n: 3, p: c.f.position.toArray(), vel: [0, .12, 0], jit: [.03, .04, .03], col: [[.35, .35, .42]], life: 1.6, size: .018, grow: 1.5, a: .7 })); M.windows(0); for (const l of [S.L.c1, S.L.c2]) l.userData.i = 0; await wait(.9); }
    if (n === 'eveil') { g('paume'); await wait(.4); A.play('paume'); S.shake = .5; S.waves.ring([0, .02, 0], '#ffb050', 1.0, 1.1); await wait(.7); A.play('eveil'); }
    if (n === 'claque') { g('doigt'); await wait(.35); A.play('claque'); S.stagePulse = 1; ver.hand(1, [-.2, .44, .38], [0, .3, 1], [.1, .9, .3]); await wait(.15); }
    ver.speed = 1;
  };
  let libre = 0; const say = async (id, text, o = {}) => {
    const npc = o.npc, role = id; if (!npc) { if (!libre) text = T.ligne(id, text); libre = 0; id = T.qui(id); if (o.to) o = { ...o, to: T.qui(o.to) }; } const a = npc ? null : act(id); if (o.g) g(o.g); if (id === 'verrou' && !o.g && !o.keep) { if (Math.random() < .5) g(['montre', 'repos', 'ouvre'][Math.floor(Math.random() * 3)]); }
    if (npc) { const hy = Math.max(0, npc.position.y - .026); S.focus({ p: V3(npc.position.x, .09 + hy, npc.position.z), w: .5, fov: 34 }, 1); if ((!S.plan || S.plan.auto) && o.pres !== 0) S.gros(V3(npc.position.x, .115 + hy, npc.position.z + .015), { auto: 1, ...(S.dio.plan ? S.dio.plan : S.dio === M ? { d: .56, el: .8 } : S.dio === S.arena ? { d: .64, el: .6 } : { d: .62 }), az: S.dio.plan?.face && Math.hypot(npc.position.x, npc.position.z) > .1 ? Math.atan2(-npc.position.x, -npc.position.z) * .58 : S.dio.plan?.fuite ? (npc.position.x > 0 ? .3 : -.3) : id === 'bruska' && S.dio === S.arena ? .75 : npc.position.x > 0 ? -.22 : .22 }); allLook(npc.position.clone()); } else if (id === me) { S.focus(null); allLook(V3(0, .8, 1.5)); } else { const p = S.headOf(id); S.focus({ p: p.clone().add(V3(0, -.1, 0)), w: o.w ?? (id === 'verrou' ? (S.dio ? .07 : .5) : S.dio ? .42 : .62), fov: o.fov ?? (S.dio ? 39 : 35) }, id === 'verrou' && !o.to && !S.plan?.auto && !['fier', 'leve'].includes(o.g)); allLook(p, role); a.lookAt(o.to ? S.headOf(o.to) : o.down ? V3(0, .1, 0) : V3(0, .84, 1.6)); if (id !== 'verrou' && o.m !== undefined) a.mood = o.m; }
    await ui.say(npc ? o.face || '' : id, o.name || NAMES[id] || id, text, npc ? o.v || 150 : SPECS[id].voice, () => { if (a) a.talk = .22; else if (npc === K.arch) K.archSpeak = .25; }); if (o.m !== undefined && a && id !== 'verrou') a.mood = 0;
  };
  const dit = (id, t) => { const r = ROLES.find(r => T.qui(r) === id) || id; libre = 1; return say(r, t, { m: .3 }); }; // réplique improvisée : pas de texte d'origine à remplacer
  const N = (t, o) => say('verrou', t, { down: 1, ...o });
  const free = () => { S.focus(null); ui.hide(); lookTable(); };
  const ask = async (q, cards, votes, extra, alt) => { free(); g('repos'); allLook(V3(0, .8, 1.5)); return ui.choose(q, cards, T.votes(votes, alt), extra); };
  // le carnet : ce que la table a compris, et ceux qu'elle a gagnés. Tout compte plus tard.
  const indice = (id, t, allie) => { if (F.ind.some(i => i.id === id)) return; F.ind.push({ id, t, ...(allie ? { allie: 1 } : {}) }); if (!allie) F.clues = F.ind.filter(i => !i.allie).length; ui.noter?.(t, allie); }, allie = (id, t) => indice('a-' + id, t, 1);
  const vus = {}, reagir = async nat => { if ((nat !== 20 && nat !== 1) || vus[nat] || opt.fast && !opt.reac) return; vus[nat] = 1; const l = ROLES.map(T.qui), id = l[Math.floor(Math.random() * l.length)]; await dit(id, REAC[nat][id]); };
  let geste = -1; const mod = s => Math.floor((H.st[s] - 10) / 2);
  const roll = async (stat, dc, label, o = {}) => {
    const line = o.die || DIE[F.die++ % DIE.length], skin = o.skin || SKINS[F.die % 5]; g('de'); await say('verrou', o.raw ? line : `${GESTE[geste = (geste + 1 + Math.floor(Math.random() * (GESTE.length - 1))) % GESTE.length]} ${line} ${LANCE[F.die % LANCE.length]}`, { keep: 1 }); ui.hide(); S.focus(null);
    let adv = o.adv || (H.adv === stat ? H.advT : ''); const c = await ui.roll({ label, dc, statName: STAT[stat], mod: mod(stat) + (o.bonus || 0), bonus: o.bonus || 0, why: o.why, adv, canDrop: F.drop && !T.pris('sanchez') && !adv && !o.noDrop });
    if (c === 'drop') { F.drop = false; adv = 'dans le rythme'; await say('sanchez', 'Verrou. Mon reuf. Si je le fais EN RYTHME, ça vaut un avantage, non ?', { to: 'verrou', m: 1 }); await say('verrou', 'Je n’ai jamais su refuser un tempo. Allez-y.', { g: 'fier', to: 'sanchez' }); ui.hide(); S.focus(null); const sz = act('sanchez'); sz.hand(0, [.32, .52, .25], [0, 0, 1], [.1, 1, .2], true); sz.hand(1, [-.3, .5, .25], [0, 0, 1], [-.1, 1, .2]); A.drop(); S.drop = 5.6 * spd; await wait(5.6); sz.rest(); }
    S.dieCam(true); act('joueur').hand(0, [.1, .16, .5], [0, 1, 0], [0, .1, 1]); await wait(.75); act('joueur').hand(0, [.2, .05, .68], [0, 1, 0], [-.3, 0, 1]);
    const d = () => 1 + Math.floor(Math.random() * 20), vals = opt.force ? [opt.force] : adv ? [d(), d()] : [d()]; if (opt.fast) S.dice.clear(); else await S.dice.throw(vals, skin, V3(0, .62, 1.22), (v, p) => { A.play('de', v); if (v > .3) S.waves.ring([p.x, .02, p.z], '#ffb050', .09 * v + .03, .35); S.add.emit({ n: 5, p: p.toArray(), vel: [0, .15, 0], jit: [.2, .1, .2], col: [[1.4, 1, .5]], life: .4, size: .005, grav: 1 }); });
    act('joueur').rest(); const nat = Math.max(...vals), mm = mod(stat) + (o.bonus || 0), total = nat + mm, ok = nat === 20 || (nat !== 1 && total >= dc); F.jets++; F.ok += ok; F.vingt += nat === 20; F.un += nat === 1; await wait(.25); A.play(nat === 20 ? 'vingt' : ok ? 'bon' : 'mauvais'); if (nat === 20) { S.waves.ring([0, .03, .83], '#ffe07a', .5, 1); S.add.emit({ n: 60, p: [0, .06, .83], vel: [0, .7, 0], jit: [.5, .4, .5], col: [[2, 1.5, .5], [2, .9, .2]], life: 1.1, size: .008, grav: 1.4 }); } if (nat === 1) { S.shake = .7; S.flash(.6, [1, .1, .1]); }
    await ui.result({ ok, nat, vals, total, dc, mod: mm }); S.dieCam(false); S.dice.clear(); g('repos'); await reagir(nat); return { ok, nat, total };
  };
  const walk = async (x, z, r) => { S.place(x, z, false, r); await wait(1.5); };
  return { T, V3, dit, F, H, me, M, K, moi, act, ver, comps, spd, wait, allLook, lookTable, G, g, fx, say, N, free, ask, mod, roll, walk, indice, allie };
}

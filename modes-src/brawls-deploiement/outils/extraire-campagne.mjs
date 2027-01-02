// Régénère src/data/campagne.js depuis l'archive de conception. node outils/extraire-campagne.mjs <dossier originaux>
// Aucune valeur n'est inventée ici : missions, ennemis, difficultés, économie, quêtes et rotations sont recopiés tels quels.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const D = process.argv[2], lis = (f) => readFileSync(resolve(D, f), 'utf8'), js = (f) => JSON.parse(lis(f));
const M = js('Aethelgard_Brawls_Missions_Progression.json'), R = js('aethelgard_brawls_roster_pack_v2.json'), E = js('Aethelgard_Brawls_Economie_pack.json'), Q = js('Aethelgard_Brawls_Rotations_v2.json');
const poli = JSON.parse(/```json\s*([\s\S]*?)```/.exec(lis('Aethelgard_Brawls_Missions_Lore_Polish.md'))[1]).lorePatch; // confirmé le 21/07/2026
const missions = M.missions.map((m) => ({ id: m.id, nom: m.name, genre: m.kind, x: m.mapX, y: m.mapY, diff: m.difficulty, boss: m.isBoss, lore: poli[m.id], buts: m.objectives, faits: m.feats, exige: m.nightmareRequirement, totem: m.enemyTotemHp, eclats: m.baseShardReward, vagues: m.spawns.map((s) => [s.t, s.type, s.lane]) }));
const difficultes = Object.fromEntries(Object.entries(R.difficulties.tiers).map(([k, d]) => [k, { pv: d.hpMult, atk: d.atkMult, rythme: d.spawnRateMult, butin: d.shardMult, mana: d.manaMaxBonus, texte: d.desc, rang: d.requiresRank || 0 }]));
const obj = (o, f) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v, k)]));
const ennemis = obj(R.enemyTypes, (e, id) => ({ id, name: e.name, hp: e.hp, atk: e.atk, spd: e.spd, range: e.range, atkSpd: e.atkSpd, color: e.color }));
const emblemes = obj(E.emblems.list, (e) => ({ nom: e.name, prix: e.cost, texte: e.desc, stat: e.stat, val: e.val }));
const bazar = obj(E.bazaar.items, (b) => ({ nom: b.name, prix: [b.cost, ...b.upgradeCost.slice(1)], texte: b.desc, mot: b.flavor, niveaux: b.levels }));
const montant = (t) => ({ t: t.currency === 'gold' ? 'or' : 'eclats', v: t.amount ?? +/\d+/.exec(t.reward)[0] });
const passe = { nom: E.seasonPass.seasonName, paliers: Object.values(E.seasonPass.standard.tiers).map(montant), cauchemar: E.seasonPass.hardcore.tiers.map((t) => ({ id: t.id, si: t.condition, ...montant(t), titre: t.grantsTitle || null })) };
const quetes = Q.dailyQuestPool.quests.map((q) => ({ id: q.id, nom: q.label, n: q.target, or: q.reward }));
const mods = obj(Q.rotationModifiers.modifiers, (m) => ({ nom: m.name, texte: m.desc, pv: m.hpMult, rythme: m.spawnRateMult, atkAmi: m.atkMult, pvAmi: m.hpMultAlly, sansObjets: m.banConsumables, double: m.rewardMult, elite: m.eliteOnly }));
const out = { missions, ennemis, difficultes, emblemes, bazar, passe, quetes, mods, bassins: Q.rotationModifiers.poolByTier, prix: E.cosmeticGoldPrices };
writeFileSync(resolve(import.meta.dirname, '../src/data/campagne.js'), `// Fichier généré par outils/extraire-campagne.mjs. Ne pas éditer à la main.\n// SOURCES : Missions_Progression.json, Missions_Lore_Polish.md, aethelgard_brawls_roster_pack_v2.json, Economie_pack.json, Rotations_v2.json (archive Claude du 25/12/2026).\n`
  + Object.entries({ MISSIONS: out.missions, ENNEMIS: out.ennemis, PALIERS_DIFF: out.difficultes, EMBLEMES: out.emblemes, BAZAR: out.bazar, PASSE: out.passe, QUETES: out.quetes, MODS: out.mods, BASSINS: out.bassins, PRIX: { teinte: out.prix.teinte, effet: out.prix.effetElimination, cadre: out.prix.cadrePortrait } }).map(([k, v]) => `export const ${k} = ${JSON.stringify(v)};`).join('\n') + '\n');

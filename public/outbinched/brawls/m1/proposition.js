// PROPOSITION NON VALIDÉE de vagues pour le M1. Éteinte par défaut : ne s'active qu'avec ?m1=propose dans l'adresse.
// Les valeurs du jeu restent dans play.html. Pour l'enlever : supprimer ce fichier, sa balise <script> et la ligne M1_PROPOSITION de start().
// Seuls changent le calendrier des vagues et le Totem rouge (340 PV, la valeur déjà utilisée au M3). Aucune figurine ni ennemi n'est modifié.
window.M1_PROPOSITION = (() => { 'use strict';
  const active = /[?&]m1=propose\b/.test(location.search), TOTEM = 340, TYPE = { m: 'raider', b: 'brute', a: 'archer' };
  // [temps, voie (0 Crête, 1 Chaussée, 2 Racines), groupe] ; dans un groupe, un ennemi tous les 0,9.
  const VAGUES = [[2, 1, 'm'], [5, 0, 'ma'], [8, 2, 'ma'], [11, 1, 'bma'], [15, 1, 'bb'], [20, 0, 'ba'], [25, 1, 'mm'], [30, 2, 'ma'], [34, 0, 'ma'], [38, 1, 'ba'], [43, 0, 'bm'], [47, 2, 'ma'], [51, 1, 'bma']];
  return { active, appliquer(run, ennemis, palier) {
    if (!active || run.mission !== 'm1') return;
    run.enemyTotemHp = TOTEM;
    run.waves = VAGUES.flatMap(([t, lane, g]) => [...g].map((c, i) => ({ t: Math.round((t + i * 0.9) * 10) / 10, lane, type: TYPE[c] }))).sort((a, b) => a.t - b.t)
      .map(({ t, lane, type }, i) => { const e = ennemis[type]; return { i, type, lane, at: t / palier.spawnRateMult, baseTime: t, enemy: { ...e, hp: e.hp * palier.hpMult, atk: e.atk * palier.atkMult } }; });
  } };
})();

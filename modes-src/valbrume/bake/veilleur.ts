import * as T from 'three';
import {Forge, lerp, smooth, type Section, type Skin, type V3} from './forge.ts';
import {COUCHE as C} from '../src/matiere.ts';
import {INDEX as J, OS} from '../src/squelette.ts';
const PI = Math.PI, P = Object.fromEntries(OS.map(o => [o[0], o])) as Record<string, (typeof OS)[number]>;
const gs = (x: number, c: number, w: number) => Math.exp(-(((x - c) / w) ** 2)), da = (a: number, c: number) => Math.atan2(Math.sin(a - c), Math.cos(a - c));
export function veilleur() {
  const f = new Forge(101); f.densite = .62; f.uvk = {[C.maille]: 2.6, [C.etoffe]: 1.7, [C.gravure]: 1.6, [C.bronze]: 1.5}; const sig = new Forge(5), r = f.r, AV = -PI / 2;
  const rig = (j: string) => { const s: Skin = [[J[j], 1]]; f.skin = () => s; sig.skin = () => s; };
  /** Pondération verticale : mélange de `haut` (y ≥ y1) à `bas` (y ≤ y0). */
  const pente = (haut: string, bas: string, y0: number, y1: number) => { f.skin = p => { const t = smooth(y0, y1, p.y); return t >= 1 ? [[J[haut], 1]] : t <= 0 ? [[J[bas], 1]] : [[J[haut], t], [J[bas], 1 - t]]; }; };
  const S = (...a: number[][]): Section[] => a.map(([y, rx, rz, cz, n, cx]) => ({y, rx, rz, cz, n, cx}));

  /* ——— dessous : maille continue, aucune fente aux articulations */
  f.couche = C.maille; f.teinte = .7;
  f.skin = p => p.y > 1.62 ? [[J.chest, 1]] : p.y > 1.4 ? (t => [[J.chest, t], [J.spine, 1 - t]] as Skin)(smooth(1.4, 1.62, p.y)) : (t => [[J.spine, t], [J.hips, 1 - t]] as Skin)(smooth(1.16, 1.32, p.y));
  f.fut(S([1.02, .19, .15], [1.16, .175, .14], [1.34, .145, .12], [1.5, .16, .13], [1.72, .21, .15], [1.86, .2, .13], [1.95, .085, .085]), 20, {sub: 2});
  for (const [s, L] of [[-1, 'L'], [1, 'R']] as const) {
    const x = s * .3306, lx = s * .1368;
    f.skin = p => p.y > 1.62 ? [[J['arm' + L], 1]] : p.y > 1.46 ? (t => [[J['arm' + L], t], [J['fore' + L], 1 - t]] as Skin)(smooth(1.46, 1.62, p.y)) : [[J['fore' + L], 1]];
    f.at(x, 0, 0, 0, 0, 0, 1, () => f.fut(S([1.24, .04, .042], [1.4, .052, .054], [1.54, .05, .052], [1.7, .064, .066], [1.86, .075, .08], [1.93, .03, .04]), 12, {sub: 2}));
    f.skin = p => p.y > .64 ? (t => [[J['leg' + L], 1 - t * .5], [J.hips, t * .5]] as Skin)(smooth(.98, 1.12, p.y)) : p.y > .48 ? (t => [[J['leg' + L], t], [J['shin' + L], 1 - t]] as Skin)(smooth(.48, .64, p.y)) : [[J['shin' + L], 1]];
    f.at(lx, 0, 0, 0, 0, 0, 1, () => f.fut(S([.08, .05, .055], [.3, .062, .068, .01], [.56, .06, .064], [.8, .085, .09], [1.08, .1, .11]), 14, {sub: 2}));
  }
  // jupe de maille
  f.skin = p => { const t = smooth(1.06, .72, p.y) * .55, k = smooth(-.12, .12, p.x); return [[J.hips, 1 - t], [J.legR, t * k + 1e-4], [J.legL, t * (1 - k) + 1e-4]]; };
  f.teinte = .8; f.fut(S([1.1, .2, .165], [.94, .235, .2], [.72, .27, .24, .01]), 30, {ep: .008, sub: 2, mod: (a, t) => 1 + .035 * t * Math.sin(a * 11) });

  /* ——— torse : cuirasse à arête, cannelée ; lames d'abdomen ; braconnière */
  rig('chest'); f.couche = C.gravure; f.teinte = 1.05;
  const arete = (k: number, w: number) => (a: number) => 1 + k * gs(da(a, AV), 0, w) + .01 * Math.max(0, Math.cos(da(a, AV) * 14)) * gs(da(a, AV), 0, 1);
  f.fut(S([1.5, .168, .14, -.005, 2.3], [1.55, .182, .155, -.008, 2.3], [1.66, .232, .188, -.014, 2.5], [1.77, .26, .2, -.014, 2.6], [1.86, .245, .18, -.004, 2.6], [1.93, .17, .135, .005, 2.3]), 44, {ep: .012, sub: 3, mod: arete(.13, .16)});
  f.couche = C.bronze; f.teinte = 1.15; f.fut(S([1.485, .178, .15, -.005, 2.3], [1.5, .186, .157, -.006, 2.3], [1.525, .182, .153, -.006, 2.3]), 36, {ep: .012, mod: arete(.13, .16)}); f.fut(S([1.905, .205, .162, .003, 2.4], [1.925, .205, .162, .004, 2.4], [1.95, .175, .14, .006, 2.3]), 32, {ep: .012});
  // gorgerin : quatre lames qui montent vers le heaume
  for (let i = 0; i < 4; i++) { rig(i > 1 ? 'neck' : 'chest'); f.couche = i % 2 ? C.bronze : C.gravure; f.teinte = 1.1 - i * .06; const y = 1.915 + i * .036; f.fut(S([y, .152 - i * .012, .14 - i * .008, .004], [y + .052, .134 - i * .012, .124 - i * .008, .002]), 26, {ep: .008, mod: a => 1 + .08 * gs(da(a, AV), 0, .3)}); }
  rig('spine'); for (let i = 0; i < 3; i++) { f.couche = i === 1 ? C.bronze : C.gravure; f.teinte = 1; const y = 1.27 + i * .078; f.fut(S([y, .182 - i * .004, .15 - i * .002, -.005, 2.3], [y + .05, .17 - i * .004, .138, -.004, 2.3], [y + .095, .158, .128, -.003, 2.3]), 34, {ep: .008, mod: arete(.09, .14)}); }
  rig('hips'); for (let i = 0; i < 4; i++) { f.couche = i % 2 ? C.bronze : C.gravure; f.teinte = 1.05 - i * .05; const y = 1.245 - i * .062, k = i * .021; f.fut(S([y - .075, .205 + k, .172 + k, 0, 2.3], [y - .03, .198 + k, .165 + k, 0, 2.3], [y + .02, .184 + k, .15 + k, 0, 2.3]), 34, {a0: AV + .12, a1: AV + 2 * PI - .12, ep: .009, sub: 2}); }
  f.couche = C.maille; f.teinte = .55; f.fut(S([1.2, .2, .168], [1.245, .198, .166]), 28, {ep: .014}); f.couche = C.gravure; f.teinte = 1.4; f.at(0, 1.222, -.187, 0, 0, 0, 1, () => f.anneau(.05, .02, .02, 1.3, .6 + 2 * PI, 20)); // boucle : l'anneau, encore

  /* ——— heaume creux, fendu du front au menton ; la fente s'ouvre à hauteur d'yeux */
  rig('head'); const casque = S([1.975, .1, .122, -.012, 2.2], [2.03, .118, .148, -.014, 2.2], [2.11, .131, .163, -.012, 2.2], [2.2, .133, .162, -.004, 2.1], [2.29, .124, .15, .006], [2.38, .098, .124, .02], [2.46, .058, .08, .043], [2.53, .014, .026, .075]);
  f.couche = C.gravure; f.teinte = 1.12; f.fut(casque, 60, {a0: AV, a1: AV + 2 * PI, ep: .011, sub: 3, creux: true, ouv: t => .055 + .3 * gs(t, .455, .07) + .13 * gs(t, .2, .13) - .035 * smooth(.62, .95, t), mod: a => 1 + .075 * gs(da(a, AV), 0, .55) + .05 * gs(da(a, PI / 2), 0, .16)});
  f.couche = C.fer; f.teinte = .08; f.fut(S([1.99, .08, .1], [2.12, .1, .125], [2.3, .1, .12], [2.44, .03, .05, .03]), 18, {sub: 2}); // le vide
  f.couche = C.bronze; f.teinte = 1.25; for (const s of [-1, 1]) { f.at(s * .058, 2.262, -.158, -.12, s * -.42, s * .2, 1, () => f.bloc(.112, .024, .034, .008)); f.at(s * .078, 2.09, -.147, .05, s * -.55, s * -.08, 1, () => f.bloc(.02, .17, .016, .006)); f.at(s * .134, 2.2, 0, 0, 0, PI / 2 * s, 1, () => f.fut([{y: -.01, rx: .036, rz: .036}, {y: -.022, rx: .03, rz: .03}, {y: -.036, rx: .006, rz: .006}], 12)); }
  // cimier : lame dorsale brisée net
  f.couche = C.bronze; for (let i = 0; i < 6; i++) { const t = i / 5; f.at(0, 2.33 + .2 * Math.sin(t * 1.4) * (1 - t * .3), -.075 + t * .235, t * 1.3 - .5, 0, 0, 1, () => f.bloc(.014, .085 - Math.abs(t - .45) * .05 - (i === 4 ? .04 : 0), .058, .004, .004)); }
  sig.teinte = 1; for (const s of [-1, 1]) sig.at(s * .037, 2.2, -.128, 0, 0, s * .34, 1, () => sig.bloc(.044, .017, .016, .005));

  /* ——— reliquaire annulaire brisé, porté dans le dos : même brèche que la porte et que l'horizon */
  rig('chest'); const RX = 0, RY = 2.1, RZ = .235, b0 = PI - 1.4, b1 = PI - .72;
  f.at(RX, RY, RZ, .1, 0, 0, 1, () => { f.couche = C.gravure; f.teinte = 1.25; f.anneau(.5, .078, .05, b1, b0 + 2 * PI, 76, {bevel: .013}); f.couche = C.bronze; f.teinte = 1.35; f.anneau(.545, .016, .062, b1 + .02, b0 - .02 + 2 * PI, 76, {bevel: .005}); f.anneau(.452, .014, .062, b1 + .02, b0 - .02 + 2 * PI, 70, {bevel: .005}); f.anneau(.39, .012, .012, b1 + .5, b0 - .7 + 2 * PI, 56, {bevel: .004});
    for (let i = 0; i < 12; i++) { const a = b1 + .2 + i * (2 * PI - (b1 - b0) - .4) / 11, L = [.1, .05, .13, .06, .1, .045, .08, .05, .12, .05, .1, .06][i]; if (a > PI * 1.3 && a < PI * 1.7) continue; f.at(Math.cos(a) * .55, Math.sin(a) * .55, 0, 0, 0, a - PI / 2, 1, () => f.fut([{y: 0, rx: .016, rz: .013, n: 4}, {y: L * .3, rx: .021, rz: .012, n: 3}, {y: L, rx: .001, rz: .001}], 6)); }
    for (let i = 0; i < 3; i++) { const a = lerp(b0, b1, (i + .6) / 3.2), R = .5 + i * .035; f.couche = C.gravure; f.teinte = 1.3; f.at(Math.cos(a) * R, Math.sin(a) * R, 0, .3 * i, .4, a - PI / 2 + (i - 1) * .35, 1, () => f.bloc(.085 - i * .015, .07 - i * .012, .045, .01, .012)); }
    // trois clochettes : le halo « sonnait quand ils marchaient »
    for (const a of [PI + .35, PI * 1.5 + 1.05, 2 * PI - .3]) f.at(Math.cos(a) * .45, Math.sin(a) * .45, .0, 0, 0, 0, 1, () => { f.couche = C.bronze; f.teinte = 1.5; f.tube([[0, 0, 0], [0, -.03, 0], [0, -.05, 0]], () => .004, 4); f.fut([{y: -.115, rx: .03, rz: .03}, {y: -.1, rx: .024, rz: .024}, {y: -.07, rx: .017, rz: .017}, {y: -.05, rx: .004, rz: .004}], 10); }); });
  f.couche = C.fer; f.teinte = 1.1; for (const s of [-1, 1]) f.tube([[s * .1, 1.72, .14], [s * .16, 1.8, .24], [s * .3, 1.76, .215]], () => .014, 6);
  // bras, jambes
  for (const [s, L] of [[-1, 'L'], [1, 'R']] as const) {
    const x = s * .3306, lx = s * .1368, ex = s > 0 ? 0 : PI; // ex : angle « extérieur »
    rig('arm' + L);
    // épaulières : cinq lames à droite, deux à gauche (le manteau couvre l'autre)
    const nb = s > 0 ? 5 : 2, g = s > 0 ? 1.18 : .92;
    f.at(x + s * .012, 1.888, 0, 0, 0, -s * .62, 1, () => { f.couche = C.gravure; f.teinte = 1.12; f.fut([{y: .125 * g, rx: .012, rz: .014}, {y: .112 * g, rx: .062 * g, rz: .075 * g}, {y: .06 * g, rx: .112 * g, rz: .138 * g}, {y: -.01, rx: .13 * g, rz: .16 * g}, {y: -.045, rx: .138 * g, rz: .168 * g}].reverse(), 26, {ep: .01, sub: 2, mod: a => 1 + .05 * gs(da(a, ex), 0, .25)}); f.couche = C.bronze; f.teinte = 1.35; f.fut([{y: -.055, rx: .142 * g, rz: .172 * g}, {y: -.035, rx: .144 * g, rz: .174 * g}], 26, {ep: .012}); });
    for (let i = 1; i < nb; i++) { f.couche = i % 2 ? C.bronze : C.gravure; f.teinte = 1.1 - i * .05; const w = .128 - i * .009; f.at(x + s * .02, 1.86 - i * .052, 0, 0, 0, -s * (.42 - i * .09), 1, () => f.fut([{y: -.05, rx: w * g + .012, rz: w * g * 1.12 + .012}, {y: .025, rx: w * g, rz: w * g * 1.12}], 22, {a0: ex - 2, a1: ex + 2, ep: .008, mod: a => 1 + .05 * gs(da(a, ex), 0, .25)})); }
    if (s > 0) { f.couche = C.bronze; f.teinte = 1.4; f.at(x + .1, 2.02, 0, 0, 0, -.3, 1, () => { for (let i = 0; i < 4; i++) f.at(0, (i % 2) * .01, -.09 + i * .06, .5 - i * .33, 0, 0, 1, () => f.fut([{y: -.05, rx: .015, rz: .022, n: 3}, {y: .02, rx: .013, rz: .02, n: 3}, {y: [.1, .15, .075, .11][i], rx: .001, rz: .001}], 6)); }); }
    f.couche = C.gravure; f.teinte = .95; f.at(x, 0, 0, 0, 0, 0, 1, () => f.fut(S([1.585, .066, .068], [1.66, .073, .075], [1.74, .078, .08]), 18, {ep: .008, sub: 2}));
    rig('fore' + L); f.couche = C.bronze; f.teinte = 1.15; // cubitière et son aileron
    f.at(x, 1.542, .012, 0, 0, 0, 1, () => { f.fut(S([-.055, .06, .062], [-.02, .076, .08], [.02, .076, .08], [.055, .058, .06]), 18, {ep: .008, sub: 2}); f.at(s * .06, 0, .01, 0, 0, -s * PI / 2, 1, () => f.fut([{y: 0, rx: .055, rz: .075}, {y: .022, rx: .035, rz: .05}, {y: .035, rx: .003, rz: .004}], 14)); f.at(0, 0, .09, PI / 2 + .3, 0, 0, 1, () => f.fut([{y: -.02, rx: .02, rz: .02}, {y: .06, rx: .001, rz: .001}], 6)); });
    f.couche = C.gravure; f.teinte = 1.1; f.at(x, 0, 0, 0, 0, 0, 1, () => { f.fut(S([1.255, .05, .054], [1.32, .054, .058], [1.42, .064, .07], [1.485, .072, .077]), 20, {ep: .008, sub: 2, mod: a => 1 + .06 * gs(da(a, ex), 0, .3)}); f.couche = C.bronze; f.teinte = 1.35; for (const y of [1.262, 1.478]) f.fut(S([y - .01, .056 + (y > 1.4 ? .021 : 0), .06 + (y > 1.4 ? .021 : 0)], [y + .01, .057 + (y > 1.4 ? .021 : 0), .061 + (y > 1.4 ? .021 : 0)]), 18, {ep: .008}); });
    rig('hand' + L); f.at(x, 1.2315, 0, 0, 0, 0, 1, () => { f.couche = C.bronze; f.teinte = 1.05; f.fut([{y: .01, rx: .055, rz: .06}, {y: .05, rx: .07, rz: .078}], 16, {ep: .008}); f.at(s * .008, -.035, -.004, 0, 0, 0, 1, () => f.bloc(.062, .085, .092, .018)); f.couche = C.fer; f.teinte = 1.2; for (let i = 0; i < 4; i++) { const z = -.036 + i * .025; f.at(0, -.088, z, 0, 0, 0, 1, () => { f.at(s * .022, 0, 0, 0, 0, s * .35, 1, () => f.bloc(.024, .05, .023, .007)); f.at(-s * .004, -.03, 0, 0, 0, s * 1.35, 1, () => f.bloc(.023, .045, .022, .007)); f.at(-s * .034, -.012, 0, 0, 0, s * 2.7, 1, () => f.bloc(.021, .038, .021, .006)); }); } f.at(-s * .036, -.04, -.05, .5, 0, -s * .3, 1, () => f.bloc(.024, .07, .026, .008)); });
    // jambe : cuissot, tassette, genouillère, grève, soleret
    f.skin = p => { const t = smooth(.98, 1.14, p.y) * .5; return [[J['leg' + L], 1 - t], [J.hips, t + 1e-4]]; };
    f.couche = C.gravure; f.teinte = 1.08; f.at(lx + s * .035, 0, 0, 0, 0, 0, 1, () => { for (let i = 0; i < 3; i++) { const y = 1.03 - i * .085; f.couche = i % 2 ? C.bronze : C.gravure; f.fut(S([y - .1, .152 - i * .006, .172 - i * .006], [y, .142 - i * .006, .158 - i * .006]), 20, {a0: ex - 1.35 * (s > 0 ? 1 : .8) - (s < 0 ? 0 : .3), a1: ex + 1.35 * (s > 0 ? .8 : 1) + (s < 0 ? .3 : 0), ep: .009}); } });
    rig('leg' + L); f.couche = C.gravure; f.teinte = 1; f.at(lx, 0, 0, 0, 0, 0, 1, () => f.fut(S([.625, .076, .082], [.75, .09, .098], [.9, .102, .112]), 22, {ep: .009, sub: 2, mod: a => 1 + .06 * gs(da(a, AV), 0, .3)}));
    rig('shin' + L); f.at(lx, .565, -.006, 0, 0, 0, 1, () => { f.couche = C.bronze; f.teinte = 1.25; f.fut(S([-.075, .07, .08], [-.03, .086, .1, -.006], [.025, .088, .104, -.008], [.075, .072, .084]), 22, {ep: .009, sub: 2, mod: a => 1 + .16 * gs(da(a, AV), 0, .28)}); f.at(s * .078, 0, .0, 0, 0, -s * PI / 2, 1, () => f.fut([{y: 0, rx: .06, rz: .06}, {y: .02, rx: .04, rz: .045}, {y: .034, rx: .003, rz: .003}], 14)); });
    f.couche = C.gravure; f.teinte = 1.06; f.at(lx, 0, 0, 0, 0, 0, 1, () => { f.fut(S([.1, .062, .07, .004], [.2, .064, .074, .006], [.36, .08, .094, .012], [.48, .078, .088, .004]), 24, {ep: .009, sub: 2, mod: a => 1 + .13 * gs(da(a, AV), 0, .22)}); f.couche = C.bronze; f.teinte = 1.3; f.fut(S([.092, .068, .077, .004], [.115, .067, .076, .004]), 20, {ep: .009}); });
    rig('foot' + L); f.at(lx, 0, 0, 0, 0, 0, 1, () => { for (let i = 0; i < 5; i++) { const t = i / 4; f.couche = i % 2 ? C.bronze : C.gravure; f.teinte = 1.05; f.at(0, .052 - t * .012, .045 - t * .2, .1 + t * .1, 0, 0, 1, () => f.bloc(.118 - t * t * .062, .092 - t * .042, .075, .02)); } f.couche = C.fer; f.teinte = .6; f.at(0, .012, -.05, 0, 0, 0, 1, () => f.bloc(.1, .024, .27, .008)); });
  }

  f.densite = 1; /* ——— manteau asymétrique : il couvre l'épaule gauche et le dos, ourlet mangé */
  const pans = (p: T.Vector3): Skin => { // 2 chaînes voisines × 2 segments
    const X = [-.42, -.06, .3], i = p.x < X[1] ? 0 : 1, u = Math.min(1, Math.max(0, (p.x - X[i]) / (X[i + 1] - X[i]))), h = (1.6 - p.y) / .34 + .5; if (h <= 0) { const b = smooth(-.12, -.34, p.x) * .55; return [[J.chest, 1 - b], [J.armL, b + 1e-4]]; }
    const j = Math.min(3, Math.floor(h)), t = Math.min(1, h - j), k = ['A', 'B', 'C'], q = Math.max(0, j - 1), w = j === 0 ? 1 : smooth(0, 1, t); // t : passage de l'os j-1 à j
    if (j === 0) return [[J.chest, 1 - smooth(0, 1, t)], [J[`pan${k[i]}0`], (1 - u) * smooth(0, 1, t) + 1e-4], [J[`pan${k[i + 1]}0`], u * smooth(0, 1, t) + 1e-4]];
    return [[J[`pan${k[i]}${j}`], (1 - u) * w + 1e-4], [J[`pan${k[i + 1]}${j}`], u * w + 1e-4], [J[`pan${k[i]}${q}`], (1 - u) * (1 - w) + 1e-4], [J[`pan${k[i + 1]}${q}`], u * (1 - w) + 1e-4]]; };
  f.skin = pans; f.couche = C.etoffe; f.teinte = 1.15;
  const A0 = .62, A1 = 4.02, NU = 56, NV = 22, dech = (u: number) => .1 * Math.abs(Math.sin(u * 23)) + .13 * Math.max(0, Math.sin(u * 9 + 1)) ** 2 + .06 * Math.abs(Math.sin(u * 61));
  const manteau = (off: number) => (u: number, v: number): V3 => { const a = lerp(A0, A1, u), hem = .3 + dech(u) + .55 * smooth(.32, 0, u) + .1 * smooth(.8, 1, u), y = v < .16 ? lerp(1.985, 1.86, (v / .16) ** 1.6) : lerp(1.86, hem, (v - .16) / .84), t = Math.max(0, (v - .16) / .84), ep = smooth(0, .16, v), g = Math.max(0, -Math.cos(a));
    const rx = lerp(.15, .335 + g * .16, ep) + t * (.09 + g * .02), rz = lerp(.14, .225, ep) + t * .14, pli = 1 + (.012 + .085 * t) * Math.sin(a * 12 + Math.sin(a * 3) * 1.4) + .035 * t * Math.sin(a * 27 + 2);
    return [Math.cos(a) * (rx * pli - off), y - (1 - ep) * 0, Math.sin(a) * (rz * pli - off) + .03 + t * .05]; };
  f.grille(NU, NV, manteau(0), {uv: [1.1, .85]}); f.teinte = .55; f.grille(NU, NV, manteau(.011), {flip: true, uv: [1.1, .85]}); f.teinte = 1.15; f.grille(NU, 1, (u, v) => manteau(v ? .011 : 0)(u, 1), {uv: [1.1, .01], flat: true});
  // col roulé et agrafe
  f.skin = p => [[J.chest, 1]]; f.teinte = 1.3; f.tube(Array.from({length: 11}, (_, i) => { const a = lerp(A0 - .25, A1 + .2, i / 10), k = i / 10; return [Math.cos(a) * (.185 + .03 * Math.sin(k * 9)), 1.965 - .03 * Math.sin(k * 7) - .05 * smooth(.75, 1, k), Math.sin(a) * .17 + .02] as V3; }), t => .043 + .01 * Math.sin(t * 25), 9);
  f.couche = C.gravure; f.teinte = 1.45; f.at(-.15, 1.89, -.192, -.15, .5, 0, 1, () => { f.anneau(.05, .02, .022, 1.2, .4 + 2 * PI, 22); });
  // tabard : bande étroite, déchirée, frappée de l'anneau
  f.skin = p => { const h = (1.1 - p.y) / .26 + .5, j = Math.min(2, Math.max(0, Math.floor(h))), t = Math.min(1, Math.max(0, h - j)); return j === 0 ? [[J.hips, 1 - t + 1e-4], [J.tab0, t]] : [[J[`tab${j}`], t], [J[`tab${j - 1}`], 1 - t + 1e-4]]; };
  f.couche = C.etoffe; f.teinte = 1.55; const tab = (o: number) => (u: number, v: number): V3 => { const w = .125 - .035 * v, y = lerp(1.15, .36 + .11 * Math.abs(Math.sin(u * 8)) + .06 * Math.sin(u * 21), v); return [(u - .5) * 2 * w, y, -.215 - v * .05 - .012 * Math.sin(u * 13 + v * 3) * v - .015 * Math.cos((u - .5) * 3) + o]; };
  f.grille(12, 14, tab(0), {uv: [.12, .4]}); f.teinte = .7; f.grille(12, 14, tab(.007), {flip: true, uv: [.12, .4]});
  f.couche = C.gravure; f.teinte = 1.3; f.skin = () => [[J.tab0, 1]]; f.at(0, .93, -.246, 0, 0, 0, 1, () => f.anneau(.058, .016, .01, 1.2, .5 + 2 * PI, 22, {bevel: .003}));

  /* ——— glaive : hampe, douille en anneau brisé, lame courbe à un tranchant (–z), taillée de coups */
  rig('grip'); const [, , gx, gy, gz, grx] = P.grip;
  const glaive = (g: Forge, fn: () => void) => g.at(gx, gy, gz, grx, 0, 0, 1, fn);
  glaive(f, () => { f.couche = C.bois; f.teinte = 1; f.fut(S([-.86, .017, .019], [.2, .0165, .0185], [1.3, .016, .018]), 10); f.couche = C.maille; f.teinte = .6; f.fut(S([-.16, .021, .023], [.2, .021, .023]), 10); f.fut(S([.52, .021, .023], [.76, .021, .023]), 10);
    f.couche = C.bronze; f.teinte = 1.2; f.fut(S([-1.0, .001, .001], [-.95, .012, .012], [-.88, .026, .026], [-.8, .02, .022]), 10); for (const y of [-.18, .22, .5, .78, 1.12]) f.fut(S([y - .014, .024, .026], [y, .028, .03], [y + .014, .024, .026]), 12); f.fut(S([1.12, .021, .024], [1.24, .03, .034], [1.32, .026, .05], [1.4, .016, .06]), 12, {sub: 2});
    f.at(0, 1.33, .005, 0, PI / 2, 0, 1, () => { f.couche = C.gravure; f.teinte = 1.4; f.anneau(.105, .024, .026, 1.1, .3 + 2 * PI, 30, {bevel: .006}); });
    const axe = (t: number) => -.012 + .055 * Math.sin(t * PI * .8) - .26 * t ** 2.3, larg = (t: number) => (.075 + .075 * Math.sin(Math.min(1, t * 1.15) * PI * .85)) * (1 - t ** 5) + .002, L = .88, y0 = 1.38;
    f.couche = C.fer; f.teinte = 1.75; const lame = (s: number) => (u: number, v: number): V3 => { const w = larg(v), z = axe(v) + w * (.45 - u), e = u < .12 ? u / .12 : u < .55 ? 1 : 1 - (u - .55) / .45, br = u > .97 ? .006 * Math.max(0, Math.sin(v * 57) - .55) : 0; return [s * .0105 * e * (1 - v * .55), y0 + v * L, z + br]; };
    f.grille(8, 26, lame(1), {uv: [.07, L / 2]}); f.grille(8, 26, lame(-1), {flip: true, uv: [.07, L / 2]});
    f.couche = C.gravure; f.teinte = 1.3; f.at(0, 1.41, 0, 0, 0, 0, 1, () => f.bloc(.028, .09, .09, .008)); f.at(0, 1.42, .075, -.7, 0, 0, 1, () => f.fut([{y: 0, rx: .011, rz: .02}, {y: .13, rx: .001, rz: .002}], 6));
    glaive2(axe, larg, L, y0); });
  function glaive2(axe: (t: number) => number, larg: (t: number) => number, L: number, y0: number) { glaive(sig, () => { for (const s of [-1, 1]) sig.grille(1, 24, (u, v) => { const w = larg(v), z = axe(v) - w * .55; return [s * (.0012 + u * .0022), y0 + .02 + v * (L - .03), z - .003 + u * .016]; }, {flip: s < 0}); }); }
  return {corps: f, signal: sig};
}

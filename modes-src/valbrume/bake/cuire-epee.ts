/** Épée courte et gantelet vus à la première personne : pour la DÉMO seulement (le jeu a déjà ses bras et ses armes). */
import {Forge, lerp, type V3} from './forge.ts';
import {COUCHE as C} from '../src/matiere.ts';
import {cuire} from './cuire.ts';
import {Glb} from './glb.ts';
const f = new Forge(42), PI = Math.PI; f.uvk = {[C.maille]: 2.6, [C.gravure]: 1.8, [C.bronze]: 1.6, [C.fer]: 2, [C.etoffe]: 2};
// lame : gouttière centrale, deux tranchants, pointe un peu lasse
const L = .86, larg = (t: number) => (.034 - .012 * t) * Math.min(1, (1 - t) * 7) ** .7 + .0008;
f.couche = C.fer; f.teinte = 1.45;
for (const s of [-1, 1]) f.grille(10, 20, (u, v): V3 => { const k = Math.abs(u - .5) * 2, ep = k < .32 ? .0042 + .0026 * (k / .32) : .0068 * (1 - (k - .32) / .68) + .0004; return [s * ep * (1 - v * .4), .1 + v * L, (u - .5) * 2 * larg(v) + (k > .97 ? .002 * Math.max(0, Math.sin(v * 71) - .6) : 0)]; }, {flip: s > 0, uv: [.012, .05]});
// garde : l'anneau du serment, fendu
f.couche = C.bronze; f.teinte = 1.35; f.at(0, .088, 0, 0, 0, 0, 1, () => { f.bloc(.03, .026, .19, .008); for (const s of [-1, 1]) f.at(0, .012, s * .1, s * .5, 0, 0, 1, () => f.bloc(.024, .036, .03, .007)); });
f.at(0, .105, 0, 0, PI / 2, 0, 1, () => { f.couche = C.gravure; f.teinte = 1.4; f.anneau(.048, .014, .022, 1.2, .5 + 2 * PI, 26, {bevel: .004}); });
f.couche = C.etoffe; f.teinte = 1; f.fut([{y: -.11, rx: .014, rz: .018}, {y: 0, rx: .0165, rz: .021}, {y: .078, rx: .014, rz: .018}], 14, {sub: 3, mod: (a, t) => 1 + .07 * Math.sin(t * 60 + a)});
f.couche = C.bronze; f.teinte = 1.4; f.fut([{y: -.15, rx: .002, rz: .002}, {y: -.143, rx: .02, rz: .022}, {y: -.125, rx: .026, rz: .028}, {y: -.108, rx: .015, rz: .018}], 16);
// gantelet : dos de main articulé, doigts refermés sur la fusée, canon d'avant-bras
const gantelet = (f: Forge) => f.at(.02, -.012, .012, 0, 0, 0, 1, () => {
  f.couche = C.gravure; f.teinte = 1.15; f.at(.022, .0, .03, 0, 0, -.12, 1, () => f.bloc(.036, .096, .075, .014)); f.couche = C.bronze; f.at(.043, .0, .028, 0, 0, -.12, 1, () => f.bloc(.01, .084, .05, .004));
  for (let i = 0; i < 4; i++) { const y = .037 - i * .0245; f.couche = i % 2 ? C.gravure : C.bronze; f.teinte = 1.1; f.at(.016, y, -.022, 0, .5, 0, 1, () => f.bloc(.032, .022, .034, .007)); f.at(-.012, y, -.038, 0, 1.35, 0, 1, () => f.bloc(.02, .021, .032, .006)); f.at(-.036, y, -.02, 0, 2.6, 0, 1, () => f.bloc(.017, .02, .03, .005)); f.couche = C.gravure; f.at(.035, y, -.006, 0, 0, -.1, 1, () => f.fut([{y: -.01, rx: .012, rz: .012}, {y: 0, rx: .015, rz: .015}, {y: .01, rx: .012, rz: .012}], 10, {caps: true})); }
  f.couche = C.bronze; f.at(-.016, .046, .012, .2, -.7, .5, 1, () => f.bloc(.022, .024, .058, .007));
});
gantelet(f);
// torche : hampe de bois noueux, cerclages, panier de fer. Modelée main droite, la démo la retourne pour la main gauche
const t = new Forge(44); t.uvk = {...f.uvk, [C.bois]: 1.4}; t.couche = C.bois; t.teinte = 1.25; t.fut([{y: -.24, rx: .017, rz: .018}, {y: -.1, rx: .019, rz: .02}, {y: .1, rx: .018, rz: .021}, {y: .27, rx: .026, rz: .027}], 14, {sub: 4, caps: true, mod: (a, v) => 1 + .1 * Math.sin(a * 3 + v * 17) + .05 * Math.sin(v * 60)});
t.couche = C.etoffe; t.teinte = .5; t.fut([{y: .2, rx: .03, rz: .03}, {y: .27, rx: .043, rz: .042}, {y: .33, rx: .036, rz: .036}, {y: .36, rx: .015, rz: .015}], 14, {sub: 3, mod: (a, v) => 1 + .1 * Math.sin(a * 5 + v * 22)});
t.couche = C.bronze; t.teinte = 1.4; for (const [y, r] of [[.1, .022], [.19, .033], [.3, .047]] as const) t.fut([{y: y - .008, rx: r, rz: r}, {y, rx: r + .005, rz: r + .005}, {y: y + .008, rx: r, rz: r}], 14, {ep: .004});
for (let i = 0; i < 5; i++) { const a = i * 1.2566; t.at(Math.cos(a) * .046, .27, Math.sin(a) * .046, 0, -a, -.12, 1, () => t.bloc(.007, .19, .013, .003)); }
gantelet(t);
// avant-bras : objet séparé, orienté vers le coude à chaque image (origine au poignet, axe +z)
const b = new Forge(43); b.uvk = f.uvk;
b.at(0, 0, 0, PI / 2, 0, 0, 1, () => { b.couche = C.maille; b.teinte = .8; b.fut([{y: -.03, rx: .034, rz: .036}, {y: .06, rx: .036, rz: .038}], 16);
    b.couche = C.gravure; b.teinte = 1.1; b.fut([{y: .02, rx: .058, rz: .06}, {y: .05, rx: .044, rz: .046}, {y: .16, rx: .052, rz: .055}, {y: .36, rx: .066, rz: .07}], 26, {ep: .005, sub: 3, mod: a => 1 + .09 * Math.exp(-((Math.atan2(Math.sin(a + 1.2), Math.cos(a + 1.2)) / .3) ** 2))});
    b.couche = C.bronze; b.teinte = 1.4; for (const [y, r] of [[.022, .06], [.17, .0575], [.33, .068]] as const) b.fut([{y: y - .007, rx: r, rz: r * 1.05}, {y, rx: r + .004, rz: r * 1.05 + .004}, {y: y + .007, rx: r, rz: r * 1.05}], 24, {ep: .004});
    b.couche = C.etoffe; b.teinte = 1.1; b.fut([{y: .33, rx: .06, rz: .065}, {y: .37, rx: .062, rz: .066}, {y: .4, rx: .05, rz: .052}], 24, {sub: 2, caps: true, mod: (a, t) => 1 + .05 * Math.sin(a * 5 + t * 9)}); });
void lerp; const G = new Glb(); G.scene.addChild(G.node('epee', G.mesh('epee', f, cuire(f, [f], [], {rayons: 64, portee: .3})))) ; G.scene.addChild(G.node('avant-bras', G.mesh('avant-bras', b, cuire(b, [b], [], {rayons: 64, portee: .3})))); G.scene.addChild(G.node('torche', G.mesh('torche', t, cuire(t, [t], [], {rayons: 64, portee: .3})))); await G.write('demo/epee.glb'); console.log('épée', f.tris + b.tris);

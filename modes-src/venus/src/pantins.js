// Personnages : volumes facettés, articulés, posés par calcul. Ils regardent +x ; +z est leur gauche.
import * as THREE from 'three';
import { Atelier, matVif } from './matiere.js';
const { sin, cos, min, max, PI, abs } = Math;
const lisse = (x) => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); };

function squelette(m, drapeau) {
  const g = new THREE.Group(), mat = matVif(drapeau), j = {}, n = (nom, p, x, y, z) => { const q = new THREE.Group(); q.position.set(x, y, z); q.userData.p = q.position.clone(); p.add(q); j[nom] = q; return q; };
  const ra = n('racine', g, 0, 0, 0), ba = n('bassin', ra, 0, m.hanche, 0), bu = n('buste', ba, 0, 0.04, 0);
  n('tete', bu, m.avance || 0, m.cou, 0); n('cheveux', j.tete, -0.12, 0.12, 0);
  for (const [c, s] of [['G', 1], ['D', -1]]) { n('bras' + c, bu, 0, m.epaule, s * m.large); n('avant' + c, j['bras' + c], 0, -m.bras, 0); n('main' + c, j['avant' + c], 0, -m.bras, 0); n('jambe' + c, ba, 0, 0, s * m.pas); n('tibia' + c, j['jambe' + c], 0, -m.hanche * 0.5, 0); }
  n('jupe', ba, 0, 0, 0); n('cape', bu, -0.13, m.epaule, 0);
  return { g, j, mat, m, poser: (nom, f) => { const a = new Atelier(); f(a); j[nom].add(a.fondre(mat)); } };
}
const deux = (p, nom, f) => { for (const [c, s] of [['G', 1], ['D', -1]]) p.poser(nom + c, (a) => f(a, s)); };
const visage = (a, o) => { // tête effilée : crâne, mâchoire, oreilles, yeux
  a.boule(o.peau, 0.17, 0.01, 0.17, 0, 0.98, 1.12, 0.92).boule(o.peau, 0.12, 0.05, 0.06, 0, 0.9, 1, 0.82); if (o.oreilles) for (const s of [1, -1]) a.add(new THREE.ConeGeometry(0.045, 0.3, 4), o.peau, -0.03, 0.2, s * 0.24, s * 1.18, 0, 0.35);
  if (!o.vide) for (const s of [1, -1]) a.boite(o.yeux || '#33221f', 0.03, o.plisse ? 0.022 : 0.05, 0.055, 0.165, 0.175, s * 0.07).boite(o.sourcil, 0.03, 0.02, 0.085, 0.165, 0.235, s * 0.075, 0, 0, s * 0); if (o.bouche) a.boite(o.bouche, 0.03, 0.022, 0.06, 0.15, 0.055, 0);
  a.boite(o.peau, 0.05, 0.05, 0.035, 0.18, 0.125, 0);
};
const FAIRE = {
  venus() {
    const p = squelette({ hanche: 0.92, cou: 0.6, epaule: 0.48, large: 0.215, bras: 0.29, pas: 0.095 }, 2), P = '#d99b62', P2 = '#c4834e', V = '#5f8f46', V2 = '#83ad55', R = '#e0718f', O = ['#f3c765', 1.25], CH = '#9c3a27', CH2 = '#b9502f', AR = '#eadccb';
    p.poser('bassin', (a) => a.cyl(V, 0.15, 0.2, 0.16, 0, 0.02, 0).tore(O, 0.165, 0.022, 0, 0.08, 0, PI / 2));
    p.poser('buste', (a) => { a.cyl(V, 0.19, 0.145, 0.34, 0, 0.2, 0, 0, 0, 0, 9).cyl(P, 0.1, 0.18, 0.13, 0, 0.43, 0, 0, 0, 0, 9).cyl(P, 0.055, 0.06, 0.12, 0, 0.53, 0).boule(V2, 0.09, 0.1, 0.31, 0.075).boule(V2, 0.09, 0.1, 0.31, -0.075).tore(O, 0.1, 0.014, 0.02, 0.48, 0, PI / 2 - 0.2); for (let i = 0; i < 8; i++) { const b = i * 0.785; a.feuille(i % 2 ? V2 : V, 0.17, 0.1, cos(b) * 0.12, 0.36, sin(b) * 0.12, 0, -b, 0.35); } a.boule(R, 0.055, 0.13, 0.4, 0.11).boule(R, 0.04, 0.16, 0.36, 0.15); });
    p.poser('tete', (a) => { visage(a, { peau: P, oreilles: 1, sourcil: CH, bouche: '#a5433f', yeux: '#2d4a2c' }); a.boule(CH, 0.2, -0.04, 0.22, 0, 1, 1.02, 1.04).boite(CH2, 0.1, 0.07, 0.26, 0.11, 0.33, 0, 0, 0, -0.5).boite(AR, 0.09, 0.05, 0.05, 0.13, 0.33, 0.07, 0, 0, -0.5); for (let i = 0; i < 9; i++) { const b = -2.2 + i * 0.55; a.feuille(i % 3 ? V2 : O, 0.13, 0.07, cos(b) * 0.18, 0.31, sin(b) * 0.18, 0, -b, 0.9); } a.boule(R, 0.05, 0.1, 0.36, -0.14).boule('#f4a9bd', 0.035, 0.05, 0.38, -0.17); });
    p.poser('cheveux', (a) => { a.boule(CH, 0.17, -0.04, -0.02, 0, 0.8, 1.2, 1.15).cyl(CH, 0.16, 0.12, 0.42, -0.07, -0.26, 0, 0, 0, 0.1).cyl(CH2, 0.12, 0.05, 0.36, -0.06, -0.58, 0.02, 0, 0, -0.08).cyl(AR, 0.03, 0.02, 0.6, -0.1, -0.34, 0.12, 0.08, 0, 0.05).cone(CH, 0.05, 0.2, -0.04, -0.8, 0.02, PI).boule(R, 0.035, -0.16, -0.34, -0.06).boule('#f4e7d2', 0.03, -0.15, -0.5, 0.05); });
    p.poser('jupe', (a) => { for (let i = 0; i < 14; i++) { const b = i / 14 * PI * 2, l = 0.62 + (i % 3) * 0.06; if (abs(b - 0.45) < 0.23) continue; a.add(new THREE.BoxGeometry(0.03, l, 0.12).translate(0, -l / 2, 0), i % 4 === 1 ? V2 : i % 4 === 3 ? '#4c7a3c' : V, cos(b) * 0.17, 0.02, sin(b) * 0.17, 0, -b, 0.2 + (i % 2) * 0.05); a.feuille(i % 2 ? V2 : '#4c7a3c', 0.2, 0.11, cos(b) * 0.28, -0.5, sin(b) * 0.28, 0, -b, -1.15); } for (const b of [0.9, 2.6, 4.4, 5.6]) a.boule(R, 0.04, cos(b) * 0.27, -0.36, sin(b) * 0.27); });
    deux(p, 'bras', (a) => a.boule(P, 0.075, 0, 0, 0).cyl(P, 0.062, 0.048, 0.28, 0, -0.14, 0).feuille(V2, 0.16, 0.1, 0, 0.03, 0, 0, 0, -0.9).feuille(V, 0.15, 0.09, 0, 0.03, 0, 0, 2.4, -0.7)); deux(p, 'avant', (a) => { a.cyl(P, 0.048, 0.038, 0.27, 0, -0.14, 0); for (let i = 0; i < 4; i++) a.tore(i === 1 ? O : V, 0.052, 0.013, 0, -0.05 - i * 0.055, 0, PI / 2 + 0.3); }); deux(p, 'main', (a) => a.boule(P, 0.052, 0.01, -0.03, 0, 1, 1.2, 0.7));
    deux(p, 'jambe', (a) => a.cyl(P2, 0.085, 0.06, 0.48, 0, -0.23, 0)); deux(p, 'tibia', (a) => a.cyl(P, 0.058, 0.038, 0.42, 0, -0.21, 0).boite(P, 0.17, 0.05, 0.08, 0.05, -0.435, 0).tore(V, 0.05, 0.012, 0, -0.3, 0, PI / 2).tore(O, 0.047, 0.012, 0, -0.38, 0, PI / 2)); return p;
  },
  willow() {
    const p = squelette({ hanche: 0.9, cou: 0.6, epaule: 0.48, large: 0.22, bras: 0.29, pas: 0.1 }, 2), P = '#b98a63', V = '#2f5a3c', V2 = '#437a4a', E = ['#9be052', 1.5], CH = '#4c6b35', B = '#4d3626';
    p.poser('bassin', (a) => a.cyl(V, 0.16, 0.21, 0.16, 0, 0.02, 0).tore(B, 0.18, 0.03, 0, 0.06, 0, PI / 2)); p.poser('buste', (a) => { a.cyl(V, 0.2, 0.155, 0.4, 0, 0.23, 0, 0, 0, 0, 9).cyl(P, 0.055, 0.065, 0.12, 0, 0.53, 0).boite(V2, 0.32, 0.08, 0.5, 0, 0.45, 0); for (const s of [1, -1]) for (let i = 0; i < 3; i++) a.cone(E, 0.022, 0.13, -0.05 + i * 0.05, 0.52, s * (0.15 + i * 0.05), s * 0.7); });
    p.poser('tete', (a) => { visage(a, { peau: P, oreilles: 1, sourcil: '#33482a', plisse: 1, yeux: '#2c3a24' }); a.boule(CH, 0.2, -0.05, 0.22, 0, 1, 1, 1.05); for (let i = 0; i < 12; i++) { const b = -2.6 + i * 0.47; a.feuille(['#5f8338', '#3f5f30', '#86a04a'][i % 3], 0.2, 0.1, cos(b) * 0.14, 0.32, sin(b) * 0.15, 0, -b, 0.25 + (i % 3) * 0.3); } });
    p.poser('cheveux', (a) => { a.cyl(CH, 0.19, 0.15, 0.3, -0.05, -0.12, 0); for (let i = 0; i < 9; i++) a.feuille(['#5f8338', '#3f5f30'][i % 2], 0.24, 0.12, -0.08, -0.05 - (i % 3) * 0.12, -0.16 + (i % 3) * 0.16, 0, PI, -0.9); }); p.poser('jupe', (a) => a.cyl(V, 0.19, 0.36, 0.84, 0, -0.42, 0, 0, 0, 0, 10).cyl(V2, 0.36, 0.38, 0.07, 0, -0.82, 0, 0, 0, 0, 10));
    deux(p, 'bras', (a) => a.boule(V2, 0.09, 0, 0, 0).cyl(V, 0.075, 0.06, 0.28, 0, -0.14, 0)); deux(p, 'avant', (a) => { a.cyl(P, 0.05, 0.04, 0.27, 0, -0.14, 0); for (let i = 0; i < 4; i++) a.tore(B, 0.055, 0.016, 0, -0.04 - i * 0.06, 0, PI / 2 + 0.35).cone(E, 0.016, 0.08, 0.06, -0.05 - i * 0.06, 0, 0, 0, -PI / 2); }); deux(p, 'main', (a) => a.boule(P, 0.052, 0.01, -0.03, 0, 1, 1.2, 0.7)); return p;
  },
  // Sa silhouette, étirée et sans visage : un miroir.
  reflet() {
    const p = squelette({ hanche: 1.16, cou: 0.74, epaule: 0.6, large: 0.24, bras: 0.42, pas: 0.1 }, 2), G = '#c9cfe6', G2 = '#98a0c8', M = ['#eef4ff', 1.5], N = '#4e4a72';
    p.poser('bassin', (a) => a.cyl(G, 0.13, 0.19, 0.18, 0, 0.02, 0)); p.poser('buste', (a) => { a.cyl(G, 0.2, 0.12, 0.46, 0, 0.28, 0, 0, 0, 0, 7).cyl(G2, 0.05, 0.06, 0.2, 0, 0.64, 0); for (let i = 0; i < 9; i++) { const b = i * 0.7; a.add(new THREE.TetrahedronGeometry(0.17), i % 2 ? M : G2, cos(b) * 0.2, 0.5 + (i % 3) * 0.05, sin(b) * 0.24, b, b, 0, 0.5, 1.7, 0.4); } });
    p.poser('tete', (a) => { a.boule(G2, 0.17, -0.03, 0.18, 0, 0.9, 1.2, 0.95).add(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 14), M, 0.12, 0.18, 0, 0, 0, PI / 2, 1.25, 1, 0.85).tore(N, 0.18, 0.025, 0.12, 0.18, 0, 0, PI / 2, 0); for (let i = 0; i < 7; i++) { const b = -1.5 + i * 0.5; a.add(new THREE.TetrahedronGeometry(0.1), M, -0.02, 0.36 + cos(b) * 0.06, sin(b) * 0.18, b, 0, 0, 0.4, 2.2, 0.5); } });
    p.poser('cheveux', (a) => a.cyl(G2, 0.17, 0.12, 0.7, -0.07, -0.34, 0, 0, 0, 0.06).cyl(G, 0.11, 0.02, 0.8, -0.08, -1.0, 0)); p.poser('jupe', (a) => { for (let i = 0; i < 12; i++) { const b = i / 12 * PI * 2, l = 0.95 + (i % 3) * 0.09; a.add(new THREE.BoxGeometry(0.03, l, 0.12).translate(0, -l / 2, 0), [G, G2, M][i % 3], cos(b) * 0.16, 0.02, sin(b) * 0.16, 0, -b, 0.22); } });
    deux(p, 'bras', (a) => a.cyl(G, 0.055, 0.04, 0.42, 0, -0.2, 0)); deux(p, 'avant', (a) => a.cyl(G2, 0.04, 0.03, 0.42, 0, -0.2, 0)); deux(p, 'main', (a) => { for (const z of [-0.05, 0, 0.05]) a.cone(M, 0.02, 0.3, 0.02, -0.15, z, PI, 0, 0, 4); }); p.haut = 2.5; return p;
  },
  // Manteau, dossiers, règle, et une horloge à la place du visage.
  jamais() {
    const p = squelette({ hanche: 1.3, cou: 0.98, epaule: 0.86, large: 0.46, bras: 0.52, pas: 0.17 }, 2), N = '#3a3444', N2 = '#544c5e', PA = '#e8dcc0', L = '#a9763f', O = ['#f2c766', 1.3];
    p.poser('bassin', (a) => a.boite(N, 0.46, 0.3, 0.62, 0, 0, 0).boite(L, 0.5, 0.08, 0.66, 0, 0.12, 0)); p.poser('buste', (a) => { a.cyl(N, 0.42, 0.28, 0.86, 0, 0.46, 0, 0, 0, 0, 6).boite(N2, 0.5, 0.2, 1.06, -0.02, 0.86, 0).boite(PA, 0.06, 0.5, 0.2, 0.33, 0.62, 0, 0, 0, 0.12).boite('#8f3a34', 0.05, 0.46, 0.08, 0.37, 0.58, 0, 0, 0, 0.12); for (let i = 0; i < 9; i++) a.boite(i % 3 ? PA : '#cdbd98', 0.36, 0.05, 0.34, -0.06, 0.98 + (i % 5) * 0.055, (i < 5 ? 1 : -1) * 0.38, 0, i * 0.5, 0); });
    p.poser('tete', (a) => { a.boite(L, 0.34, 0.56, 0.5, 0, 0.26, 0).add(new THREE.ConeGeometry(0.42, 0.22, 4), L, 0, 0.64, 0, 0, PI / 4).add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16), PA, 0.18, 0.3, 0, 0, 0, PI / 2).tore(O, 0.21, 0.025, 0.19, 0.3, 0, 0, PI / 2, 0); for (let i = 0; i < 12; i++) a.boite(N, 0.02, 0.035, 0.012, 0.215, 0.3 + cos(i * PI / 6) * 0.165, sin(i * PI / 6) * 0.165, i * PI / 6); });
    p.poser('cheveux', (a) => a.boite(N, 0.02, 0.16, 0.022, 0.345, 0.24, 0).boite('#8f3a34', 0.02, 0.022, 0.12, 0.35, 0.17, 0.05)); // les aiguilles
    p.poser('jupe', (a) => { for (let i = 0; i < 10; i++) { const b = i / 10 * PI * 2; if (cos(b) > 0.9) continue; a.add(new THREE.BoxGeometry(0.05, 1.02, 0.26).translate(0, -0.51, 0), i % 2 ? N : N2, cos(b) * 0.25, 0.05, sin(b) * 0.33, 0, -b, 0.12); } });
    deux(p, 'bras', (a) => a.cyl(N2, 0.14, 0.1, 0.54, 0, -0.24, 0)); deux(p, 'avant', (a) => a.cyl(N, 0.11, 0.09, 0.5, 0, -0.24, 0).cyl(PA, 0.105, 0.105, 0.07, 0, -0.47, 0)); deux(p, 'main', (a, s) => { a.boite('#c9a98a', 0.13, 0.17, 0.12, 0.02, -0.07, 0); if (s < 0) { a.boite(L, 0.05, 2.0, 0.17, 0.08, 0.35, 0); for (let i = 0; i < 12; i++) a.boite(N, 0.06, 0.018, i % 3 ? 0.06 : 0.1, 0.08, -0.55 + i * 0.16, 0.05); } }); deux(p, 'jambe', (a) => a.cyl(N, 0.13, 0.1, 0.66, 0, -0.32, 0)); deux(p, 'tibia', (a) => a.cyl(N, 0.1, 0.08, 0.6, 0, -0.3, 0).boite('#231f2b', 0.32, 0.1, 0.15, 0.08, -0.6, 0)); p.haut = 3.1; return p;
  },
  // L'admirateur : masque souriant, collerette de pétales, bouquets.
  beaute() {
    const p = squelette({ hanche: 1.12, cou: 0.74, epaule: 0.62, large: 0.3, bras: 0.4, pas: 0.12 }, 2), R = '#8e2b47', R2 = '#b8435f', O = ['#ffd36e', 1.35], CR = '#f6e7d0', N = '#3b1a2c';
    p.poser('bassin', (a) => a.cyl(N, 0.17, 0.2, 0.2, 0, 0, 0).tore(O, 0.19, 0.025, 0, 0.08, 0, PI / 2)); p.poser('buste', (a) => { a.cyl(R, 0.27, 0.16, 0.6, 0, 0.32, 0, 0, 0, 0, 8).boite(CR, 0.05, 0.4, 0.14, 0.2, 0.36, 0, 0, 0, 0.2); for (let k = 0; k < 2; k++) for (let i = 0; i < 12; i++) { const b = i / 12 * PI * 2 + k * 0.26; a.feuille(k ? CR : R2, 0.42 - k * 0.1, 0.22, 0, 0.64 + k * 0.05, 0, 0, -b, 0.28 + k * 0.25); } for (let i = 0; i < 4; i++) a.boule(O, 0.025, 0.235, 0.2 + i * 0.1, 0); });
    p.poser('tete', (a) => { a.boule(N, 0.2, -0.06, 0.2, 0, 1, 1.15, 1).add(new THREE.SphereGeometry(0.2, 10, 8), O, 0.03, 0.19, 0, 0, 0, 0, 0.72, 1.22, 0.92); for (const s of [1, -1]) a.boite(N, 0.03, 0.025, 0.08, 0.175, 0.24, s * 0.075, s * 0.35).boite(N, 0.03, 0.02, 0.055, 0.165, 0.085, s * 0.055, s * -0.7); a.boite(N, 0.03, 0.02, 0.06, 0.17, 0.066, 0); for (let i = 0; i < 7; i++) a.feuille(i % 2 ? R2 : O, 0.4, 0.13, -0.08, 0.36, (i - 3) * 0.05, 0, PI + (i - 3) * 0.22, 0.9); });
    p.poser('cape', (a) => a.boite(N, 0.05, 1.45, 0.62, -0.1, -0.74, 0, 0, 0, -0.1).boite(R2, 0.055, 0.07, 0.66, -0.17, -1.42, 0, 0, 0, -0.1)); p.poser('jupe', (a) => { for (let i = 0; i < 9; i++) { const b = 0.75 + i / 9 * PI * 1.62; a.add(new THREE.BoxGeometry(0.04, 0.78, 0.2).translate(0, -0.39, 0), i % 2 ? R : R2, cos(b) * 0.17, 0.02, sin(b) * 0.2, 0, -b, 0.2); } });
    deux(p, 'bras', (a) => a.boule(R2, 0.14, 0, 0, 0).cyl(R, 0.09, 0.06, 0.4, 0, -0.2, 0)); deux(p, 'avant', (a) => a.cyl(R, 0.06, 0.05, 0.36, 0, -0.18, 0).cyl(CR, 0.1, 0.06, 0.09, 0, -0.37, 0)); deux(p, 'main', (a, s) => { a.boule(CR, 0.06, 0.01, -0.03, 0); if (s < 0) { a.cone('#4c7a3c', 0.08, 0.34, 0.06, -0.12, 0, 0, 0, 0.3); for (let i = 0; i < 8; i++) a.boule(['#e0718f', '#f6e7d0', '#d63f5f'][i % 3], 0.07, 0.02 + cos(i * 2.4) * 0.09, 0.1 + (i % 3) * 0.05, sin(i * 2.4) * 0.09); } }); deux(p, 'jambe', (a) => a.cyl(CR, 0.085, 0.065, 0.56, 0, -0.27, 0)); deux(p, 'tibia', (a) => a.cyl(CR, 0.065, 0.05, 0.5, 0, -0.26, 0).boite(N, 0.24, 0.08, 0.1, 0.06, -0.53, 0)); p.haut = 2.7; return p;
  },
  ombre() {
    const p = squelette({ hanche: 0.9, cou: 0.6, epaule: 0.47, large: 0.2, bras: 0.28, pas: 0.095 }, 2), N = '#0d0a12'; p.poser('buste', (a) => a.cyl(N, 0.19, 0.14, 0.44, 0, 0.24, 0).cyl(N, 0.05, 0.06, 0.14, 0, 0.52, 0).boule(N, 0.27, 0, 0.36, 0, 0.7, 0.55, 1).cyl(N, 0.25, 0.36, 0.72, 0, 0.02, 0)); p.poser('tete', (a) => { a.boule(N, 0.18, 0, 0.17, 0, 1, 1.15, 0.95).boule(N, 0.12, -0.12, 0.3, 0); for (const s of [1, -1]) a.add(new THREE.ConeGeometry(0.045, 0.28, 4), N, -0.03, 0.2, s * 0.24, s * 1.18, 0, 0.35); }); p.poser('jupe', (a) => a.cyl(N, 0.17, 0.33, 0.6, 0, -0.26, 0)); deux(p, 'bras', (a) => a.cyl(N, 0.06, 0.045, 0.28, 0, -0.14, 0)); deux(p, 'avant', (a) => a.cyl(N, 0.045, 0.035, 0.28, 0, -0.14, 0)); deux(p, 'jambe', (a) => a.cyl(N, 0.08, 0.055, 0.46, 0, -0.22, 0)); deux(p, 'tibia', (a) => a.cyl(N, 0.055, 0.05, 0.44, 0, -0.22, 0).boite(N, 0.18, 0.06, 0.09, 0.05, -0.43, 0)); p.mat.color.set('#000'); return p;
  },
};

export class Pantin {
  constructor(id) { Object.assign(this, FAIRE[id]()); this.id = id; this.t = Math.random() * 9; this.phase = 0; this.pas = 0; this.eclat = 0; this.teinte = [1, 0.9, 0.8]; this.pose = 'debout'; this.k = 1; this.regard = 0; this.regardY = 0; this.haut ||= 1.95; this.cible = {}; this.dissous = 0; }
  /** u : { x, z, y, face, vit, coup, garde, esq, reste, acte, sonne } */
  /** La tasse suit les mains quand on boit ; elle reste droite. */
  animer(u, dt) { this.bouger(u, dt); const on = this.pose === 'boire' || this.pose === 'infuse'; if (on && !this.tasse) { const a = new Atelier(); a.cyl('#efe3cc', 0.075, 0.055, 0.11, 0, 0, 0, 0, 0, 0, 9).cyl(['#c98a3a', 1.1], 0.062, 0.062, 0.01, 0, 0.052, 0, 0, 0, 0, 9).tore('#efe3cc', 0.04, 0.013, 0, 0, 0.09, 0, PI / 2); this.tasse = a.fondre(this.mat); this.g.add(this.tasse); } if (!this.tasse) return; this.tasse.visible = on; if (!on) return; this.g.updateWorldMatrix(true, true); const m = this.point('mainD', new THREE.Vector3(), -0.05), n = this.point('mainG', new THREE.Vector3(), -0.05); if (this.pose === 'infuse') m.lerp(n, 0.5); this.tasse.position.copy(this.g.worldToLocal(m)); this.tasse.position.x += 0.06; this.tasse.position.y += 0.05; }
  bouger(u, dt) {
    const j = this.j, t = (this.t += dt); this.g.position.set(u.x, u.y || 0, u.z); this.g.rotation.y = -u.face;
    const v = u.vit > 0.25 ? min(1, u.vit / 3) : 0; this.pas += (v - this.pas) * min(1, dt * 10); this.phase += dt * (3.4 + min(u.vit || 0, 7) * 1.15) * (this.pas > 0.02 ? 1 : 0); const s = sin(this.phase), w = this.pas, c = cos(this.phase), gr = this.id === 'jamais' ? 0.6 : 1, vite = min(1, (u.vit || 0) / 6);
    const B = {}; const r = (n, x = 0, y = 0, z = 0) => { B[n] = [x, y, z]; }; let hy = 0, hx = 0, rac = [0, 0, 0], ry = 0;
    const souf = sin(t * 1.9) * 0.02; hy = abs(c) * 0.045 * w - 0.02 * w; r('buste', 0, s * 0.13 * w, -0.05 * w - vite * 0.12 + souf); r('tete', 0, this.regard, -souf * 0.7 + this.regardY); r('cheveux', 0, 0, -0.1 - w * 0.4 - vite * 0.3 - sin(t * 2.1) * 0.04); r('cape', 0, 0, -0.06 - w * 0.4 - sin(t * 2.3) * 0.04); r('jupe', 0, s * 0.08 * w, -0.1 * w);
    r('jambeG', 0, 0, s * 0.62 * w * gr); r('jambeD', 0, 0, -s * 0.62 * w * gr); r('tibiaG', 0, 0, -max(0, -c) * 0.9 * w * gr - 0.03); r('tibiaD', 0, 0, -max(0, c) * 0.9 * w * gr - 0.03); r('brasG', -0.12, 0, -s * 0.5 * w + 0.06); r('brasD', 0.12, 0, s * 0.5 * w + 0.06); r('avantG', 0, 0, 0.18 + 0.4 * w); r('avantD', 0, 0, 0.18 + 0.4 * w); r('mainG'); r('mainD');
    const P = this.pose;
    if (P === 'assise') { hy = -0.36; hx = -0.05; r('jambeG', 0, 0, 1.45); r('jambeD', 0, 0, 1.4); r('tibiaG', 0, 0, -1.4); r('tibiaD', 0, 0, -1.3); r('jupe', 0, 0, 0.5); r('brasG', -0.1, 0, 0.6); r('brasD', 0.1, 0, 0.6); r('avantG', 0.25, 0, 0.85); r('avantD', -0.25, 0, 0.85); }
    if (P === 'seuil') { hy = -0.8; r('jambeG', 0.1, 0, 1.75); r('jambeD', -0.1, 0, 1.55); r('tibiaG', 0, 0, -2.0); r('tibiaD', 0, 0, -1.7); r('jupe', 0, 0, 0.75); r('brasG', 0.2, 0, 0.95); r('brasD', -0.2, 0, 0.95); r('avantG', 0.5, 0, 0.9); r('avantD', -0.5, 0, 0.9); r('buste', 0, 0, -0.2 + souf); r('tete', 0, this.regard, -0.25 + this.regardY); }
    if (P === 'boire') { hy = -0.36; hx = -0.05; r('jambeG', 0, 0, 1.45); r('jambeD', 0, 0, 1.4); r('tibiaG', 0, 0, -1.4); r('tibiaD', 0, 0, -1.3); r('jupe', 0, 0, 0.5); r('brasD', -0.2, 0, 1.0); r('avantD', -0.35, 0, 1.75); r('brasG', 0.1, 0, 0.5); r('avantG', 0.2, 0, 0.9); r('tete', 0, this.regard, 0.12); }
    if (P === 'infuse') { r('brasD', -0.25, 0, 0.9); r('brasG', 0.25, 0, 0.9); r('avantD', -0.3, 0, 1.75); r('avantG', 0.3, 0, 1.75); r('tete', 0, 0, 0.14); }
    if (P === 'ecrit') { hy = -0.36; r('jambeG', 0, 0, 1.45); r('jambeD', 0, 0, 1.4); r('tibiaG', 0, 0, -1.4); r('tibiaD', 0, 0, -1.3); r('jupe', 0, 0, 0.5); r('buste', 0, 0, -0.25); r('tete', 0, 0, -0.35); r('brasD', -0.1, 0, 0.75); r('avantD', sin(t * 9) * 0.05, sin(t * 2.2) * 0.15, 0.8); r('brasG', 0.2, 0, 0.8); r('avantG', 0.4, 0, 0.7); }
    if (P === 'sert') { r('brasD', -0.05, 0, 0.9); r('avantD', 0, 0, 0.5); r('buste', 0, 0, -0.12); r('tete', 0, this.regard, -0.2); }
    if (P === 'verse') { r('brasD', -0.05, 0, 1.25); r('avantD', 0, 0, 0.35); r('mainD', 0, 0, 0.8); r('tete', 0, this.regard, -0.22); }
    if (P === 'baisse') { hy = -0.72 * this.k; r('buste', 0, 0, -0.5 * this.k); r('jambeG', 0, 0, 1.5 * this.k); r('jambeD', 0, 0, 1.2 * this.k); r('tibiaG', 0, 0, -2.1 * this.k); r('tibiaD', 0, 0, -1.9 * this.k); }
    if (P === 'genou') { hy = -0.5; r('jambeG', 0, 0, 1.5); r('tibiaG', 0, 0, -1.55); r('jambeD', 0, 0, 0.1); r('tibiaD', 0, 0, -1.6); r('buste', 0, 0, -0.45); r('tete', 0, 0, -0.35); r('brasG', 0, 0, 0.7); r('brasD', 0, 0, 0.3); r('jupe', 0, 0, 0.3); }
    if (u.garde) { hy -= 0.06; r('brasG', 0.5, 0, 1.3); r('brasD', -0.5, 0, 1.4); r('avantG', 0.9, 0, 1.2); r('avantD', -0.9, 0, 1.2); r('buste', 0, 0.2, -0.08); }
    if (u.coup) this.frappeVenus(u.coup, r, B, rac, u.reste);
    else if (u.reste) { const o = sin(t * 2.2) * 0.05; r('jambeG', -0.16, 0, 0.12); r('jambeD', 0.16, 0, -0.12); r('brasG', -0.75, 0, 0.1 + o); r('brasD', 0.75, 0, 0.1 + o); r('avantG', -0.3, 0, 0.35); r('avantD', 0.3, 0, 0.35); r('tete', 0, 0, 0.1); r('cheveux', 0, 0, -0.9 + o * 3); }
    if (u.esq > 0) { const k = 1 - u.esq / 0.34; hy = -0.34 * sin(k * PI); ry = k * PI * 2; r('buste', 0, 0, -0.65); r('jambeG', 0, 0, 1.0); r('jambeD', 0, 0, -0.7); r('tibiaG', 0, 0, -1.2); r('tibiaD', 0, 0, -0.4); r('brasG', -1.1, 0, 0); r('brasD', 1.1, 0, 0); r('cheveux', 0, 0, -1.2); r('jupe', 0, 0, -0.4); }
    if (u.acte) this.geste(u.acte, r, rac); if (u.sonne > 0 || u.ouvert > 0) { r('buste', 0, sin(t * 3) * 0.1, -0.55); r('tete', 0, 0, -0.5); r('brasG', -0.2, 0, 0.1); r('brasD', 0.2, 0, 0.1); hy = -0.14; r('jambeG', 0, 0, 0.5); r('tibiaG', 0, 0, -0.9); r('jambeD', 0, 0, 0.2); r('tibiaD', 0, 0, -0.8); }
    if (this.id === 'jamais') { B.cheveux = [t * (u.sonne > 0 ? 9 : 0.5), 0, 0]; j.cheveux.position.set(0, 0.3, 0); }
    const vif = u.coup || u.acte || u.esq > 0 ? 30 : 11, q = min(1, dt * vif); for (const n in B) { const o = j[n].rotation, b = B[n]; o.x += (b[0] - o.x) * q; o.y += (b[1] - o.y) * q; o.z += (b[2] - o.z) * q; }
    const b = j.bassin, p = b.userData.p; b.position.x += (p.x + hx - b.position.x) * q; b.position.y += (p.y + hy - b.position.y) * q; j.racine.rotation.y = ry; j.racine.position.set(rac[0], rac[1], rac[2]); if (this.id === 'reflet') j.racine.position.y += 0.12 + sin(t * 1.6) * 0.05;
    this.eclat = max(0, this.eclat - dt * 6); const e = this.eclat; this.mat.emissive.setRGB(e * this.teinte[0], e * this.teinte[1], e * this.teinte[2]);
  }
  frappeVenus(q, r, B, rac, reste) {
    const k = q.t / q.def.impact, av = lisse(k), ap = lisse((q.t - q.def.impact) / (q.def.fin - q.def.impact)), f = k >= 1;
    if (q.n < 2) { const s = q.n ? 1 : -1, b = q.n ? 'G' : 'D', o = q.n ? 'D' : 'G'; r('bras' + b, -s * (f ? 0.2 : 1.1 * av), 0, f ? 1.5 - ap * 0.7 : 0.7); r('avant' + b, 0, 0, f ? 0.1 : 1.1 * av); r('bras' + o, s * 0.4, 0, -0.5); r('buste', 0, s * (f ? 0.75 * (1 - ap) : -0.7 * av), -0.18); if (!reste) { r('jambeG', 0, 0, s < 0 ? -0.35 : 0.6); r('jambeD', 0, 0, s < 0 ? 0.6 : -0.35); } }
    else { rac[1] = f ? 0 : 0.22 * sin(av * PI); r('brasG', -1.35, 0, 0.2); r('brasD', 1.35, 0, 0.2); r('avantG', 0, 0, 0.1); r('avantD', 0, 0, 0.1); this.j.racine.rotation.y = 0; r('buste', 0, f ? 1.4 * (1 - ap) : -1.3 * av, -0.1); r('cheveux', 0, 0, -1.3); }
  }
  geste(a, r, rac) {
    const k = a.t / a.impact, av = lisse(k), f = k >= 1, ap = lisse((a.t - a.impact) / max(0.1, a.fin - a.impact)), n = a.nom;
    if (n === 'griffe' || n === 'regle') { r('brasD', 0.2, 0, f ? 0.6 + ap * 0.2 : 0.4 + 2.4 * av); r('avantD', 0, 0, f ? 0.1 : 0.5); r('brasG', -0.3, 0, 0.5 * av); r('buste', 0, f ? 0.5 * (1 - ap) : -0.5 * av, f ? -0.55 * (1 - ap) : 0.22 * av); rac[0] = f ? 0.4 * (1 - ap) : -0.25 * av; }
    else if (n === 'eclats' || n === 'bouquets') { r('brasG', f ? -0.2 : -0.6, 0, f ? 1.5 : 2.4 * av); r('brasD', f ? 0.2 : 0.6, 0, f ? 1.5 : 2.4 * av); r('buste', 0, 0, f ? -0.35 * (1 - ap) : 0.25 * av); rac[1] = f ? 0 : 0.18 * av; }
    else if (n === 'repousse') { r('brasG', -1.3 * av, 0, 0.6); r('brasD', 1.3 * av, 0, 0.6); r('buste', 0, 0, f ? -0.4 * (1 - ap) : 0.35 * av); }
    else if (n === 'encore') { const q = (a.t % 0.55) / 0.55; r('brasD', 0.1, 0, 0.9 + 1.4 * lisse(q)); r('brasG', -0.1, 0, 0.5); r('buste', 0, 0, -0.1 + 0.15 * q); r('tete', 0, 0, -0.2); }
    else if (n === 'projecteur') { r('brasD', 0.3, 0, 2.7 * av); r('avantD', 0, 0, 0.2); r('brasG', -0.9, 0, 0.3); r('tete', 0, 0, 0.2); }
    else if (n === 'reverence') { r('buste', 0, 0, f ? 0.1 : -0.9 * av); r('brasD', 0.9 * av, 0, -0.5 * av); r('brasG', -0.2, 0, 1.2 * av); r('jambeD', 0, 0, -0.5 * av); r('tete', 0, 0, 0.5 * av); }
  }
  frapper(c = [1, 0.9, 0.8], v = 0.8) { this.eclat = v; this.teinte = c; }
  point(nom, v = new THREE.Vector3(), y = 0) { return this.j[nom].localToWorld(v.set(0, y, 0)); }
  jeter() { this.g.traverse((o) => o.geometry?.dispose()); this.mat.dispose(); this.g.removeFromParent(); }
}

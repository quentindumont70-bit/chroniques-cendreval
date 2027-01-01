// Les mondes en miniature. Chaque décor tient dans une bille de rayon 1, sol à y = -0,36, face avant vers +z.
import * as THREE from 'three';
import { Kit, hasard, halo, lumineux, peinture } from './kit';

const S = -0.36;
type Tic = (t: number, g: THREE.Group) => void;
interface Decor { ciel: [string, string]; soleil: string; ombre: string; lampe?: { p: [number, number, number]; c: string; r: number }; dessine(k: Kit, sous: (f: (k: Kit) => void) => THREE.Group): Tic | void }

function sol(k: Kit, dessus: string, terre: string, r = 0.93) {
  k.tube(r, r, 0.05, 0, S - 0.05, 0, dessus, 18, { grain: 0.16 });
  k.forme(new THREE.SphereGeometry(r, 14, 4, 0, 7, Math.PI / 2, Math.PI / 2), 0, S - 0.05, 0, terre, { sy: 0.66, grain: 0.22 });
}
const sapin = (k: Kit, x: number, z: number, h: number, c = '#2c6b4a') => { k.tube(0.012, 0.018, h * 0.3, x, S, z, '#5b3a26', 5); k.cone(h * 0.3, h * 0.55, x, S + h * 0.2, z, c, 6); k.cone(h * 0.22, h * 0.45, x, S + h * 0.5, z, c, 6); };
const arbre = (k: Kit, x: number, z: number, h: number, c = '#5a9a3c') => { k.tube(0.014, 0.024, h * 0.55, x, S, z, '#5b3a26', 5); k.boule(h * 0.3, x, S + h * 0.7, z, c, 1); k.boule(h * 0.2, x + h * 0.18, S + h * 0.55, z + 0.02, c, 1); };
const maison = (k: Kit, x: number, z: number, l: number, mur: string, toit: string, ry = 0) => {
  k.bloc(l, l * 0.7, l * 0.8, x, S, z, mur, { ry }); k.cone(l * 0.8, l * 0.6, x, S + l * 0.7, z, toit, 4, { ry: ry + Math.PI / 4 });
  k.bloc(l * 0.2, l * 0.24, 0.01, x + Math.sin(ry) * l * 0.41, S + l * 0.22, z + Math.cos(ry) * l * 0.41, '#ffd070', { ry, lueur: true });
};
const pion = (k: Kit, x: number, z: number, c: string, h = 0.13, y = S) => { k.tube(h * 0.16, h * 0.3, h * 0.7, x, y, z, c, 6); k.boule(h * 0.19, x, y + h * 0.84, z, '#e6bd98', 1); };
const totem = (k: Kit, x: number, z: number, h: number, c: string, oeil: string) => {
  for (let i = 0; i < 3; i++) k.bloc(h * (0.3 - i * 0.03), h * 0.31, h * 0.26, x, S + i * h * 0.32, z, i % 2 ? c : '#8a5a38', { ry: i * 0.08 });
  for (const s of [-1, 1]) k.boite(h * 0.06, h * 0.05, 0.02, x + s * h * 0.07, S + h * 0.8, z + h * 0.14, oeil, { lueur: true });
  for (const s of [-1, 1]) k.boite(h * 0.22, h * 0.07, 0.03, x + s * h * 0.2, S + h * 0.98, z, c, { rz: s * 0.5 });
};

const DECORS: Record<string, Decor> = {
  valbrume: {
    ciel: ['#241a4e', '#a36bb0'], soleil: '#ffd9b0', ombre: '#4a3f8e', lampe: { p: [0.34, S + 0.16, 0.45], c: '#ff9a3c', r: 0.5 },
    dessine(k) {
      sol(k, '#4f8a3a', '#4a3a4e');
      k.cone(0.5, 0.74, -0.12, S, -0.32, '#4a4478', 7); k.cone(0.3, 0.42, 0.42, S, -0.45, '#6a63a0', 6); k.cone(0.26, 0.34, -0.6, S, -0.35, '#6a63a0', 6);
      const y = S + 0.6;
      k.bloc(0.36, 0.18, 0.2, -0.12, y - 0.04, -0.3, '#c9bde0');
      for (const [x, h] of [[-0.3, 0.27], [0.06, 0.24], [-0.12, 0.4]]) { k.tube(0.056, 0.062, h, x, y, -0.27, '#d8cce8', 7); k.cone(0.085, 0.15, x, y + h, -0.27, '#3b4ab0', 7); k.boite(0.026, 0.045, 0.01, x, y + h * 0.7, -0.21, '#ffd070', { lueur: true }); }
      for (let i = 0; i < 7; i++) k.bloc(0.13 - i * 0.008, 0.012, 0.1, 0.1 + Math.sin(i * 0.9) * 0.1, S, 0.75 - i * 0.13, '#9a6b45', { ry: Math.sin(i) * 0.3 });
      k.bloc(1.7, 0.01, 0.12, 0, S + 0.001, 0.3, '#3d8fc4'); k.bloc(0.17, 0.035, 0.2, 0.19, S + 0.01, 0.3, '#b08a62');
      maison(k, -0.42, 0.4, 0.17, '#cdb490', '#8a4038', 0.4); maison(k, -0.62, 0.15, 0.14, '#c2a584', '#6e3a52', 0.8); maison(k, 0.55, 0.05, 0.14, '#cdb490', '#8a4038', -0.5);
      sapin(k, -0.2, 0.62, 0.24); sapin(k, 0.62, 0.42, 0.3); sapin(k, 0.7, -0.15, 0.26); sapin(k, -0.78, -0.08, 0.26);
      k.tube(0.009, 0.012, 0.13, 0.34, S, 0.45, '#5b3a26', 5); k.boule(0.028, 0.34, S + 0.15, 0.45, '#ffc050', 0, { lueur: true });
      k.boule(0.1, 0.52, 0.5, -0.6, '#fff0cf', 1, { lueur: true });
    },
  },
  brawls: {
    ciel: ['#285f73', '#f4d6a0'], soleil: '#fff0c4', ombre: '#426b79',
    dessine(k, sous) {
      sol(k, '#688f5e', '#5c4a37');
      k.bloc(0.19, 0.012, 1.42, 0, S, 0, '#c79d62', { grain: 0.2 }); k.bloc(0.14, 0.013, 0.73, -0.24, S, 0.16, '#c79d62', { grain: 0.2, ry: 0.72 }); k.bloc(0.14, 0.013, 0.73, 0.24, S, -0.16, '#c79d62', { grain: 0.2, ry: 0.72 });
      totem(k, 0, 0.68, 0.32, '#357eaa', '#c6eeff'); totem(k, 0, -0.68, 0.37, '#98453b', '#ffd393');
      for (const [x, z, h] of [[-0.56, -0.34, 0.22], [-0.65, 0.18, 0.26], [-0.46, 0.44, 0.17], [0.53, -0.42, 0.19], [0.71, 0.12, 0.19], [0.49, 0.33, 0.23]]) arbre(k, x, z, h, '#316a54');
      maison(k, -0.36, 0.1, 0.13, '#96846b', '#a35937'); maison(k, 0.37, -0.1, 0.13, '#96846b', '#a35937');
      const trio = (c: string, s: number) => sous((q) => { pion(q, -0.045, 0, c); pion(q, 0.055, s * 0.05, c); pion(q, 0, s * 0.12, c); }), a = trio('#3f7fc4', 1), b = trio('#b8443a', -1);
      return (t) => { const f = Math.sin(t * 0.7) * 0.09; a.position.set(0, Math.abs(Math.sin(t * 5)) * 0.012, 0.3 + f); b.position.set(0, Math.abs(Math.cos(t * 5)) * 0.012, -0.3 - f); };
    },
  },
  campagne: {
    ciel: ['#3b63b5', '#f7d79a'], soleil: '#fff0c4', ombre: '#5a6aa8',
    dessine(k, sous) {
      sol(k, '#6da544', '#6b4a34');
      for (const x of [-0.42, 0, 0.42]) k.bloc(0.15, 0.012, x ? 1.3 : 1.6, x, S, 0, '#c39a63', { grain: 0.2 });
      totem(k, 0, 0.66, 0.36, '#3f7fc4', '#a8e4ff'); totem(k, 0, -0.68, 0.46, '#b8443a', '#ffb050');
      for (const [x, z] of [[-0.21, 0.3], [0.22, -0.25], [-0.2, -0.4], [0.66, 0.3], [-0.68, -0.2], [0.22, 0.4]]) arbre(k, x, z, 0.22, '#3f8a45');
      const eq = (c: string) => sous((q) => { for (const x of [-0.42, 0, 0.42]) for (let i = 0; i < 3; i++) { pion(q, x + (i % 2 ? 0.035 : -0.035), i * 0.09, c); q.bloc(0.006, 0.12, 0.006, x + (i % 2 ? 0.06 : -0.01), S + 0.04, i * 0.09, '#e8e2d0'); } });
      const a = eq('#3f7fc4'), b = eq('#b8443a');
      return (t) => { const c = Math.sin(t * 0.5) * 0.08; a.position.set(0, Math.abs(Math.sin(t * 5)) * 0.012, 0.09 + c); b.position.set(0, Math.abs(Math.cos(t * 5)) * 0.012, -0.3 + c); };
    },
  },
  vacarme: {
    ciel: ['#3a0d22', '#ff7a3a'], soleil: '#ffc090', ombre: '#6a2a52', lampe: { p: [0, S + 0.45, 0.1], c: '#ff7a30', r: 0.9 },
    dessine(k, sous) {
      sol(k, '#7a4436', '#3d2230'); k.cone(0.42, 0.14, 0, S, 0, '#8f5540', 9);
      totem(k, 0, 0, 0.72, '#d0643a', '#fff0a0');
      for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283, x = Math.cos(a) * 0.8, z = Math.sin(a) * 0.8; k.cone(0.04, 0.22 + (i % 3) * 0.07, x, S, z, '#4a2a3a', 5, { rz: -Math.cos(a) * 0.35, rx: Math.sin(a) * 0.35 }); }
      const tambours = [-1, 1].map((s) => { const g = sous((q) => { q.tube(0.1, 0.08, 0.13, 0, 0, 0, '#a03a30', 9); q.tube(0.102, 0.102, 0.012, 0, 0.13, 0, '#f0dcb0', 9); }); g.position.set(s * 0.38, S, 0.45); return g; });
      const vagues = [0, 1].map((v) => sous((q) => { for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.283 + v * 0.28; pion(q, Math.cos(a), Math.sin(a), v ? '#5a2a5e' : '#38224e', 0.12); q.boite(0.012, 0.01, 0.012, Math.cos(a) * 0.975, S + 0.1, Math.sin(a) * 0.975, '#ff5030', { lueur: true }); } }));
      return (t) => {
        const b = (t * 2.8) % 1, coup = Math.exp(-b * 6);
        tambours.forEach((g, i) => g.scale.set(1 + coup * 0.12, 1 - coup * (i ? 0.1 : 0.22), 1 + coup * 0.12));
        vagues.forEach((g, i) => { const p = (t * 0.12 + i * 0.5) % 1, r = 0.85 - p * 0.5; g.scale.set(r, 1, r); g.position.y = Math.abs(Math.sin(t * 8.8 + i)) * 0.02 - Math.max(0, p - 0.85) * 1.6; });
      };
    },
  },
  ladder: {
    ciel: ['#1d2f6a', '#9fd0ff'], soleil: '#f4f0ff', ombre: '#4a5a9c',
    dessine(k, sous) {
      sol(k, '#7f8fb5', '#3f4668');
      for (let i = 0; i < 6; i++) { const a = -0.9 + i * 0.62, x = Math.sin(a) * 0.52, z = Math.cos(a) * 0.45 - 0.05, h = 0.08 + i * 0.13; k.tube(0.13, 0.15, h, x, S, z, i % 2 ? '#b9c4e4' : '#a4b0d6', 6); k.tube(0.15, 0.15, 0.025, x, S + h, z, '#e8d9a0', 6); if (i < 5) pion(k, x, z, ['#8a5a38', '#5a9a3c', '#b8443a', '#7a4aa0', '#3f7fc4'][i], 0.16, S + h + 0.025); }
      const roi = sous((q) => { pion(q, 0, 0, '#d8a83a', 0.21, 0); q.tube(0.045, 0.035, 0.035, 0, 0.215, 0, '#ffe070', 5, { lueur: true }); });
      const a = -0.9 + 5 * 0.62; roi.position.set(Math.sin(a) * 0.52, S + 0.755, Math.cos(a) * 0.45 - 0.05);
      for (const [x, c] of [[-0.72, '#b8443a'], [0.74, '#3f7fc4']] as const) { k.bloc(0.015, 0.75, 0.015, x, S, -0.2, '#d8c8a0'); k.boite(0.16, 0.3, 0.01, x + 0.09 * Math.sign(-x), S + 0.56, -0.2, c); }
      return (t) => { roi.rotation.y = t * 0.8; };
    },
  },
  bazar: {
    ciel: ['#170c33', '#7a2a72'], soleil: '#e8b8ff', ombre: '#4a2a72', lampe: { p: [0, S + 0.36, 0.2], c: '#ff8a5a', r: 0.95 },
    dessine(k) {
      sol(k, '#6a4a5e', '#2e1c3a');
      const toits = ['#d8486a', '#3fa89a', '#e0a03a', '#7a5ad0', '#d8486a'];
      for (let i = 0; i < 5; i++) { const a = -1.15 + i * 0.575, x = Math.sin(a) * 0.68, z = -Math.cos(a) * 0.55 + 0.05; const ry = -a;
        k.bloc(0.24, 0.1, 0.13, x, S, z, '#8a5a40', { ry }); for (let j = -2; j <= 2; j++) k.boite(0.056, 0.02, 0.2, x + Math.cos(ry) * j * 0.054, S + 0.29, z - Math.sin(ry) * j * 0.054, j % 2 ? '#f4e4c4' : toits[i], { ry, rx: 0.35 });
        for (const s of [-1, 1]) k.bloc(0.014, 0.27, 0.014, x + Math.cos(ry) * s * 0.11, S, z - Math.sin(ry) * s * 0.11, '#5b3a26');
        for (let j = 0; j < 3; j++) k.boule(0.024, x + Math.cos(ry) * (j - 1) * 0.07, S + 0.115, z - Math.sin(ry) * (j - 1) * 0.07, ['#ffcf50', '#8fe08a', '#ff7a7a'][j], 0, { lueur: i % 2 === 0 }); }
      k.tube(0.34, 0.38, 0.05, 0, S, 0.28, '#c4a070', 10); k.anneau(0.33, 0.014, 0, S + 0.07, 0.28, '#ff5fb0', { rx: Math.PI / 2, lueur: true }, 20);
      pion(k, -0.13, 0.28, '#3fa89a', 0.2, S + 0.05); pion(k, 0.14, 0.24, '#d8486a', 0.22, S + 0.05); k.boite(0.012, 0.012, 0.15, 0.06, S + 0.18, 0.28, '#fff0c0', { ry: 1.2, lueur: true });
      for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const u = i / 8, x = -0.75 + u * 1.5; k.boule(0.024, x, 0.36 - r * 0.02 - Math.sin(u * Math.PI) * (0.2 + r * 0.13), -0.25 + r * 0.42, ['#ffd070', '#ff8fc0', '#8fe0ff'][(i + r) % 3], 0, { lueur: true }); }
    },
  },
  fosse: {
    ciel: ['#1c0b1e', '#7a2030'], soleil: '#ffc8a8', ombre: '#4e2848', lampe: { p: [0, S - 0.05, 0], c: '#ff4a2a', r: 0.95 },
    dessine(k, sous) {
      k.forme(new THREE.SphereGeometry(0.93, 14, 4, 0, 7, Math.PI / 2, Math.PI / 2), 0, S - 0.05, 0, '#33202e', { sy: 0.66 });
      for (let i = 0; i < 5; i++) k.forme(new THREE.RingGeometry(0.75 - i * 0.14, 0.93 - i * 0.14, 16), 0, S + 0.1 - i * 0.07, 0, i % 2 ? '#7a4c50' : '#8f5c58', { rx: -Math.PI / 2, grain: 0.18 }), k.forme(new THREE.CylinderGeometry(0.79 - i * 0.14, 0.79 - i * 0.14, 0.07, 16, 1, true), 0, S + 0.065 - i * 0.07, 0, '#4e2f3c', { sx: -1 });
      k.tube(0.24, 0.24, 0.01, 0, S - 0.22, 0, '#ff5a30', 12, { lueur: true });
      for (const s of [-1, 1]) { k.tube(0.08, 0.1, 0.5, s * 0.72, S + 0.1, -0.3, '#5e4456', 7); k.tube(0.11, 0.08, 0.08, s * 0.72, S + 0.6, -0.3, '#75566a', 7); k.boule(0.05, s * 0.72, S + 0.76, -0.3, s < 0 ? '#5ab0ff' : '#ff5a4a', 0, { lueur: true }); }
      const duel = sous((q) => { for (const s of [-1, 1]) { pion(q, s * 0.2, 0, s < 0 ? '#3f6fb4' : '#b83a3a', 0.24, 0); q.boite(0.014, 0.26, 0.02, s * 0.1, 0.17, 0.03, '#f0f0ff', { rz: s * 0.7, lueur: true }); } });
      duel.position.set(0, S - 0.05, 0.1);
      return (t) => { duel.rotation.y = t * 0.6; duel.scale.x = 1 - Math.max(0, Math.sin(t * 2.2)) * 0.25; };
    },
  },
  donjons: {
    ciel: ['#1c1a30', '#6a4a4a'], soleil: '#ffd8b0', ombre: '#43406e', lampe: { p: [0, S + 0.22, -0.12], c: '#ff8a2a', r: 0.85 },
    dessine(k, sous) {
      sol(k, '#6e5f66', '#35303f');
      for (const [x, y, z, r] of [[-0.5, 0.1, -0.35, 0.42], [0.5, 0.1, -0.35, 0.42], [0, 0.42, -0.4, 0.4], [-0.72, -0.1, -0.05, 0.22], [0.74, -0.12, -0.02, 0.22]]) k.boule(r, x, S + y, z, '#6d6480', 0, { grain: 0.2 });
      k.bloc(0.5, 0.52, 0.1, 0, S, -0.05, '#8a7a86'); k.bloc(0.3, 0.38, 0.11, 0, S, -0.045, '#ff9a3a', { lueur: true });
      for (let i = -2; i <= 2; i++) k.bloc(0.018, 0.38, 0.02, i * 0.06, S, 0.02, '#33303f'); for (const y of [0.1, 0.24]) k.bloc(0.3, 0.018, 0.02, 0, S + y, 0.025, '#33303f');
      const roues = [[-0.42, 0.48, 0.17], [0.4, 0.4, 0.22]].map(([x, y, r]) => { const g = sous((q) => { q.anneau(r, r * 0.17, 0, 0, 0, '#c48a4a', {}, 12); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; q.boite(r * 0.3, r * 0.26, 0.06, Math.cos(a) * r * 1.18, Math.sin(a) * r * 1.18, 0, '#c48a4a', { rz: a }); } q.boite(r * 2, r * 0.18, 0.04, 0, 0, 0, '#9a6a3a'); q.boite(r * 0.18, r * 2, 0.04, 0, 0, 0, '#9a6a3a'); }); g.position.set(x, S + y, 0.03); return g; });
      ['#3f7fc4', '#b8443a', '#e8e0d0', '#5a9a3c', '#8a5ac0'].forEach((c, i) => pion(k, -0.3 + i * 0.15, 0.55 + (i === 2 ? 0.12 : Math.abs(i - 2) * -0.03), c, i === 0 ? 0.21 : 0.17));
      for (const s of [-1, 1]) { k.bloc(0.02, 0.24, 0.02, s * 0.36, S, 0.16, '#5b3a26'); k.boule(0.036, s * 0.36, S + 0.27, 0.16, '#ffb040', 0, { lueur: true }); }
      return (t) => { roues[0].rotation.z = t * 0.6; roues[1].rotation.z = -t * 0.46; };
    },
  },
  ascension: {
    ciel: ['#3c4cb4', '#e8a890'], soleil: '#f4e2cc', ombre: '#7a7ac4',
    dessine(k, sous) {
      k.tube(0.3, 0.4, 0.2, 0, -0.95, 0, '#b8a8d8', 9);
      for (let i = 0; i < 9; i++) { const y = -0.78 + i * 0.2, r = 0.3 - i * 0.016; k.tube(r - 0.02, r, 0.16, 0, y, 0, i % 2 ? '#f2e6d8' : '#e2d2d8', 9); k.tube(r + 0.03, r + 0.02, 0.035, 0, y + 0.16, 0, '#e0b860', 9); for (let j = 0; j < 4; j++) { const a = j * 1.57 + i * 0.5; k.bloc(0.035, 0.08, 0.02, Math.sin(a) * r * 0.97, y + 0.04, Math.cos(a) * r * 0.97, '#ffe08a', { ry: a, lueur: true }); } }
      for (let i = 0; i < 34; i++) { const a = i * 0.42, r = 0.38 - i * 0.0035; k.bloc(0.1, 0.018, 0.07, Math.sin(a) * r, -0.72 + i * 0.05, Math.cos(a) * r, '#cbb8d8', { ry: a }); }
      const nu = [0, 1].map((n) => sous((q) => { const r = hasard(n + 5); for (let i = 0; i < 12; i++) { const a = r() * 6.28, d = 0.55 + r() * 0.24; q.boule(0.1 + r() * 0.08, Math.sin(a) * d, -0.42 + n * 0.62 + r() * 0.08, Math.cos(a) * d, '#fff0f0', 1, { sy: 0.5, grain: 0.03 }); } }));
      const ruban = sous((q) => { for (let i = 0; i < 18; i++) { const a = i * 0.28; q.boite(0.1, 0.05, 0.008, Math.sin(a) * 0.55, 0.05 + i * 0.022 + Math.sin(i * 0.9) * 0.03, Math.cos(a) * 0.55, '#e0607a', { ry: a, rz: 0.2 }); } });
      return (t) => { nu[0].rotation.y = t * 0.07; nu[1].rotation.y = -t * 0.05; ruban.rotation.y = -t * 0.25; };
    },
  },
  cryptes: {
    ciel: ['#060a14', '#1f4a4e'], soleil: '#a8d8d0', ombre: '#1e2e4e', lampe: { p: [0.16, S + 0.24, 0.34], c: '#6affb0', r: 0.75 },
    dessine(k, sous) {
      sol(k, '#3e4a56', '#1c2230');
      for (const x of [-0.62, -0.22, 0.22, 0.62]) { k.tube(0.055, 0.065, 0.62, x, S, -0.42, '#5a6676', 6); k.bloc(0.15, 0.05, 0.15, x, S + 0.62, -0.42, '#6b7888'); }
      for (const x of [-0.42, 0, 0.42]) k.forme(new THREE.TorusGeometry(0.2, 0.04, 4, 8, Math.PI), x, S + 0.66, -0.42, '#6b7888');
      k.bloc(0.24, 0.4, 0.03, 0, S, -0.44, '#0a0e16');
      const r = hasard(9);
      for (const [x, z] of [[-0.56, 0.02], [-0.25, 0.2], [-0.6, 0.42], [0.5, 0], [0.62, 0.36], [-0.12, 0.66]]) { const h = 0.16 + r() * 0.1; k.bloc(0.12, h, 0.04, x, S, z, '#7c8a96', { rz: (r() - 0.5) * 0.3, ry: (r() - 0.5) * 0.5 }); k.tube(0.06, 0.06, 0.04, x, S + h - 0.02, z, '#7c8a96', 8, { rx: Math.PI / 2 }); k.bloc(0.16, 0.03, 0.22, x, S, z + 0.13, '#4c5866', { ry: (r() - 0.5) * 0.3 }); }
      k.bloc(0.3, 0.12, 0.5, 0.2, S, 0.05, '#66727f'); k.bloc(0.32, 0.03, 0.52, 0.27, S + 0.12, 0.05, '#8593a0', { ry: 0.16 });
      const lampe = sous((q) => { q.tube(0.03, 0.04, 0.02, 0, 0, 0, '#c4a050', 6); q.boule(0.036, 0, 0.055, 0, '#b8ffd8', 0, { lueur: true }); q.cone(0.045, 0.03, 0, 0.09, 0, '#c4a050', 6); });
      const ame = sous((q) => { q.boule(0.02, 0, 0, 0, '#a8ffe0', 0, { lueur: true }); q.boule(0.012, 0.03, -0.03, 0, '#6fe0b0', 0, { lueur: true }); });
      return (t) => { lampe.position.set(0.16, S + 0.17 + Math.sin(t * 1.3) * 0.012, 0.34); ame.position.set(Math.sin(t * 0.4) * 0.5, S + 0.35 + Math.sin(t * 0.9) * 0.1, Math.cos(t * 0.31) * 0.3 - 0.1); };
    },
  },
  table: {
    ciel: ['#1c0f16', '#4a2820'], soleil: '#c8a088', ombre: '#3c2838', lampe: { p: [0, S + 0.56, 0.16], c: '#c87a34', r: 1.05 },
    dessine(k, sous) {
      sol(k, '#6a4030', '#2c1a1e');
      for (let i = 0; i < 6; i++) k.bloc(0.28, 0.85 - Math.abs(i - 2.5) * 0.07, 0.04, -0.7 + i * 0.28, S, -0.6 + Math.abs(i - 2.5) * 0.09, i % 2 ? '#5a3830' : '#4e302c');
      k.bloc(0.3, 0.34, 0.03, 0.34, S + 0.28, -0.5, '#4a72c0', { lueur: true }); k.bloc(0.03, 0.34, 0.04, 0.34, S + 0.28, -0.49, '#3a2420'); k.bloc(0.3, 0.03, 0.04, 0.34, S + 0.44, -0.49, '#3a2420');
      k.tube(0.46, 0.46, 0.05, 0, S + 0.2, 0.08, '#a86a40', 14); k.tube(0.09, 0.14, 0.2, 0, S, 0.08, '#6a4030', 7);
      for (const [a, c] of [[0.8, '#5a9a3c'], [-0.8, '#b8443a'], [2.2, '#3f7fc4'], [-2.2, '#8a5ac0']] as const) { const x = Math.sin(a) * 0.62, z = Math.cos(a) * 0.55 + 0.08; pion(k, x, z, c, 0.34); k.bloc(0.17, 0.35, 0.03, x + Math.sin(a) * 0.1, S, z + Math.cos(a) * 0.1, '#5b3a26', { ry: a }); }
      pion(k, 0, -0.42, '#4a2a5e', 0.48); k.cone(0.09, 0.12, 0, S + 0.44, -0.42, '#6a3a86', 6); k.bloc(0.3, 0.09, 0.02, 0, S + 0.25, -0.24, '#8a5a40');
      const scene = sous((q) => { q.tube(0.15, 0.15, 0.02, 0, 0, 0, '#5a9a5a', 9); q.cone(0.06, 0.13, -0.04, 0.02, -0.04, '#8fc7ff', 5, { lueur: true }); q.cone(0.03, 0.07, 0.06, 0.02, 0.03, '#ffe08a', 5, { lueur: true }); });
      scene.position.set(0, S + 0.25, 0.1);
      for (const [x, z] of [[-0.27, 0.2], [0.25, 0.28], [0.3, 0]]) { k.tube(0.018, 0.02, 0.07, x, S + 0.25, z, '#fff0d0', 6); k.boule(0.02, x, S + 0.345, z, '#ffd060', 0, { lueur: true }); }
      const de = sous((q) => q.forme(new THREE.IcosahedronGeometry(0.04, 0), 0, 0, 0, '#d8384a'));
      return (t) => { scene.rotation.y = t * 0.4; const p = (t * 0.35) % 1; de.position.set(-0.12 + p * 0.24, S + 0.29 + Math.abs(Math.sin(p * 9.42)) * 0.12 * (1 - p), 0.38); de.rotation.set(p * 14, p * 9, 0); };
    },
  },
  raid: {
    ciel: ['#2a0f24', '#d0603a'], soleil: '#ffc09a', ombre: '#4a2450', lampe: { p: [0, S + 0.3, 0.1], c: '#ff5a2a', r: 0.9 },
    dessine(k, sous) {
      sol(k, '#4a3038', '#2a1a26');
      for (const s of [-1, 1]) {
        k.bloc(0.16, 1, 0.16, s * 0.62, S, -0.4, '#5a3a48'); k.bloc(0.2, 0.5, 0.02, s * 0.62, S + 0.36, -0.3, '#b8242a');
        k.boule(0.045, s * 0.7, S + 0.2, 0.2, '#ffa040', 0, { lueur: true }); k.tube(0.06, 0.03, 0.16, s * 0.7, S, 0.2, '#3a2a34', 6);
      }
      k.bloc(0.44, 0.1, 0.3, 0, S, -0.45, '#5a3a48'); k.bloc(0.3, 0.5, 0.08, 0, S + 0.1, -0.54, '#3a2634');
      ['#3f7fc4', '#e8e0d0', '#5a9a3c', '#8a5ac0', '#e0c040'].forEach((c, i) => pion(k, -0.4 + i * 0.2, 0.5 - Math.abs(i - 2) * 0.05, c, 0.17));
      pion(k, 0, 0.24, '#d8b060', 0.23);
      const dragon = sous((d) => {
        d.boite(0.34, 0.24, 0.3, 0, 0, 0, '#4a3466'); d.boite(0.24, 0.12, 0.3, 0, -0.02, 0.26, '#5a4078'); d.boite(0.2, 0.05, 0.24, 0, -0.14, 0.22, '#33244a');
        for (const s of [-1, 1]) { d.boite(0.05, 0.05, 0.02, s * 0.11, 0.05, 0.16, '#ffd040', { lueur: true }); d.boite(0.05, 0.26, 0.05, s * 0.14, 0.22, -0.1, '#d8c8a8', { rz: s * -0.35 }); d.boite(0.5, 0.3, 0.03, s * 0.42, -0.02, -0.2, '#3c2856', { rz: s * 0.4 }); }
        d.boite(0.14, 0.03, 0.2, 0, -0.095, 0.24, '#ff6a2a', { lueur: true });
      });
      return (t) => { dragon.position.set(Math.sin(t * 0.7) * 0.05, S + 0.68 + Math.sin(t * 1.3) * 0.03, -0.12); dragon.rotation.set(0.22 + Math.sin(t * 1.3) * 0.08, Math.sin(t * 0.5) * 0.3, 0); };
    },
  },
  theatre: {
    ciel: ['#141238', '#8a4a6a'], soleil: '#ffe0b0', ombre: '#3e2c5e', lampe: { p: [0, S + 0.62, 0.1], c: '#ffc860', r: 0.8 },
    dessine(k, sous) {
      sol(k, '#4a4460', '#2a2238');
      for (const [x, z] of [[-0.66, 0.2], [0.68, 0.12], [-0.5, 0.52]]) maison(k, x, z, 0.13, '#8a7a94', '#5a3a52', x);
      for (let i = -2; i <= 2; i++) pion(k, i * 0.13, 0.66 - Math.abs(i) * 0.04, ['#3f7fc4', '#5a9a3c', '#d8b060', '#8a5ac0', '#b8443a'][i + 2], i ? 0.12 : 0.16);
      const pattes = [-1, 1].map((s) => sous((d) => { d.boite(0.09, 0.34, 0.1, 0, -0.17, 0, '#6a4632'); d.boite(0.15, 0.06, 0.2, 0, -0.33, 0.04, '#4a2f2a'); }));
      const scene = sous((d) => {
        d.boite(0.92, 0.09, 0.42, 0, 0, 0, '#7a5236'); d.boite(0.86, 0.6, 0.05, 0, 0.32, -0.18, '#2a1630');
        for (const s of [-1, 1]) { d.boite(0.1, 0.62, 0.12, s * 0.42, 0.33, 0.12, '#c99a4a'); for (let i = 0; i < 3; i++) d.boite(0.07, 0.5, 0.04, s * (0.33 - i * 0.065), 0.29, 0.1 - (i % 2) * 0.03, i % 2 ? '#8a1c2a' : '#b8283a'); }
        d.boite(0.98, 0.13, 0.16, 0, 0.68, 0.12, '#d8a850'); d.boite(0.5, 0.12, 0.12, 0, 0.79, 0.12, '#c99a4a'); d.boite(0.8, 0.09, 0.05, 0, 0.58, 0.14, '#a02232');
        for (const s of [-1, 1]) d.boite(0.09, 0.06, 0.02, s * 0.11, 0.4, -0.12, '#ffe890', { lueur: true });
        for (let i = -3; i <= 3; i++) d.boite(0.035, 0.035, 0.03, i * 0.12, 0.06, 0.22, '#ffd070', { lueur: true });
      });
      return (t) => { const p = Math.sin(t * 1.6); scene.position.set(0, S + 0.4 + Math.abs(p) * 0.03, -0.2); scene.rotation.z = p * 0.05; pattes.forEach((g, i) => { const h = Math.max(0, i ? p : -p); g.position.set(i ? 0.27 : -0.27, S + 0.36 + h * 0.07, -0.18 + h * 0.06); }); };
    },
  },
  willow: {
    ciel: ['#2a7ab8', '#ffe8a8'], soleil: '#fff6c8', ombre: '#4a7a9c', lampe: { p: [0.4, S + 0.14, 0.12], c: '#ffb860', r: 0.42 },
    dessine(k, sous) {
      sol(k, '#6fbf4a', '#5a4a34');
      k.tube(0.07, 0.13, 0.52, -0.3, S, -0.22, '#7a5236', 7); for (const [x, y, z, r] of [[-0.3, 0.68, -0.22, 0.32], [-0.55, 0.52, -0.12, 0.22], [-0.08, 0.55, -0.2, 0.24], [-0.32, 0.55, 0.02, 0.2]]) k.boule(r, x, S + y, z, '#58a83e', 1, { grain: 0.16 });
      for (let i = 0; i < 11; i++) { const a = i * 0.57; k.bloc(0.012, 0.16 + (i % 3) * 0.08, 0.012, -0.3 + Math.sin(a) * 0.36, S + 0.28 - (i % 3) * 0.05, -0.18 + Math.cos(a) * 0.24, '#8fd060'); }
      maison(k, 0.44, -0.05, 0.3, '#e8d0a0', '#4a9a7a', -0.35); k.bloc(0.16, 0.02, 0.1, 0.4, S + 0.17, 0.18, '#e07a8a', { rx: 0.3 });
      k.boite(0.05, 0.03, 0.13, -0.12, S + 0.03, 0.4, '#e8c8b0', { ry: 1.4 }); k.boite(0.09, 0.035, 0.24, -0.02, S + 0.02, 0.42, '#5a8a4a', { ry: 1.45 });
      const r = hasard(3); for (let i = 0; i < 34; i++) { const a = r() * 6.28, d = 0.35 + r() * 0.52; k.bloc(0.018, 0.05 + r() * 0.03, 0.018, Math.sin(a) * d, S, Math.cos(a) * d, ['#ff8fb0', '#fff0a0', '#c8a0ff', '#ffffff'][i % 4], { lueur: true }); }
      const m = sous((q) => { q.boite(0.045, 0.035, 0.12, 0, 0, 0, '#ffffff'); q.boite(0.02, 0.015, 0.04, 0, 0, 0.075, '#ffb040'); }), ailes = [-1, 1].map((s) => { const g = sous((q) => q.boite(0.17, 0.012, 0.06, s * 0.09, 0, 0, '#e8f0ff')); m.add(g); return g; });
      return (t) => { const a = t * 0.55; m.position.set(Math.sin(a) * 0.55, 0.42 + Math.sin(t * 0.8) * 0.06, Math.cos(a) * 0.42 + 0.1); m.rotation.set(0, a + Math.PI / 2, 0.3); ailes.forEach((g, i) => (g.rotation.z = (i ? 1 : -1) * Math.sin(t * 5) * 0.5)); };
    },
  },
  accalmie: {
    ciel: ['#3a7fd0', '#e8c49c'], soleil: '#f4e6bc', ombre: '#5a8ab0',
    dessine(k, sous) {
      sol(k, '#8fc454', '#6b5638'); k.boule(0.5, -0.3, S - 0.28, -0.35, '#7ab84a', 2, { sy: 0.9 }); k.boule(0.4, 0.45, S - 0.25, -0.45, '#6aa848', 2);
      arbre(k, -0.32, -0.3, 0.46, '#4f9a3e');
      const rangs = [0, 1, 2].map((n) => sous((q) => { const r = hasard(20 + n); for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.86, x = Math.sin(a) * d, z = Math.cos(a) * d; if (z < -0.1) continue; q.cone(0.014, 0.1 + r() * 0.09, x, S, z, ['#a8d860', '#c8e078', '#78b848'][n], 3, { lueur: true }); } }));
      const nu = sous((q) => { for (const [x, y, z] of [[-0.4, 0.45, -0.5], [0.35, 0.58, -0.45], [0.05, 0.4, -0.7]]) for (let i = 0; i < 3; i++) q.boule(0.09 - i * 0.015, x + i * 0.1, y + (i % 2) * 0.03, z, '#ffffff', 1, { sy: 0.55, grain: 0.02 }); });
      const cheval = sous((q) => { q.boite(0.15, 0.07, 0.05, 0, 0.12, 0, '#8a5a38'); q.boite(0.04, 0.1, 0.035, 0.085, 0.18, 0, '#8a5a38', { rz: -0.5 }); q.boite(0.07, 0.035, 0.035, 0.125, 0.215, 0, '#8a5a38'); for (const x of [-0.055, 0.055]) for (const z of [-0.016, 0.016]) q.bloc(0.014, 0.09, 0.014, x, 0, z, '#6a4228'); q.boite(0.05, 0.02, 0.02, -0.09, 0.12, 0, '#3a2418', { rz: 0.8 }); });
      cheval.position.set(0.2, S, 0.32);
      return (t) => { rangs.forEach((g, i) => { g.rotation.z = Math.sin(t * 1.4 + i * 1.3) * 0.02 - 0.015; }); nu.position.x = Math.sin(t * 0.1) * 0.12; cheval.position.y = S + Math.max(0, Math.sin(t * 2)) * 0.008; cheval.position.x = 0.2 + Math.sin(t * 0.13) * 0.18; };
    },
  },
  venus: {
    ciel: ['#5a3a8a', '#ffb0b8'], soleil: '#ffd8d0', ombre: '#7a4f98', lampe: { p: [0.12, S + 0.2, 0.0], c: '#a05a28', r: 0.42 },
    dessine(k, sous) {
      sol(k, '#a884a0', '#5a3a5a');
      k.boule(0.45, 0.12, S - 0.22, -0.4, '#b08ca8', 2, { sy: 0.85 });
      for (let i = 0; i < 11; i++) { const u = i / 10; k.bloc(0.17 - u * 0.09, 0.012, 0.075, Math.sin(u * 5.5) * 0.3 * (1 - u) + u * 0.12, S + u * u * 0.14, 0.78 - u * 1.02, '#f4d8c8', { ry: Math.cos(u * 5.5) * 0.5 }); }
      k.bloc(0.26, 0.2, 0.2, 0.12, S + 0.15, -0.38, '#f0dcd0'); k.cone(0.23, 0.17, 0.12, S + 0.35, -0.38, '#b05a78', 4, { ry: Math.PI / 4 }); k.bloc(0.055, 0.12, 0.02, 0.12, S + 0.15, -0.275, '#ffcf80', { lueur: true }); k.bloc(0.04, 0.045, 0.02, 0.2, S + 0.24, -0.275, '#ffcf80', { lueur: true });
      for (const [x, z, h] of [[-0.6, -0.1, 0.42], [0.62, -0.12, 0.38], [-0.45, 0.35, 0.3], [0.58, 0.4, 0.32]]) { k.tube(0.012, 0.022, h * 0.6, x, S, z, '#7a4a5a', 5); k.boule(h * 0.34, x, S + h * 0.75, z, '#f0a0b8', 1, { grain: 0.12 }); }
      pion(k, 0.02, 0.48, '#e06a90', 0.19); k.boule(0.036, 0.02, S + 0.17, 0.462, '#5a2a30', 1);
      const p = sous((q) => { const r = hasard(8); for (let i = 0; i < 26; i++) q.boite(0.02, 0.006, 0.016, (r() - 0.5) * 1.3, r() * 0.9 - 0.3, (r() - 0.5) * 1.2, '#ffd0dc', { lueur: true, rx: r() * 3, rz: r() * 3 }); });
      return (t) => { p.position.y = -((t * 0.05) % 0.12); p.rotation.y = t * 0.12; };
    },
  },
  reliquaire: {
    ciel: ['#0e0a2a', '#5a3aa0'], soleil: '#d8c8ff', ombre: '#3a2f70', lampe: { p: [0, S + 0.3, 0.3], c: '#ffc850', r: 0.75 },
    dessine(k, sous) {
      sol(k, '#5e5288', '#2a2248');
      k.bloc(0.36, 0.15, 0.22, 0, S, 0.3, '#8a5a38'); k.bloc(0.38, 0.03, 0.24, 0, S + 0.13, 0.3, '#e0b050'); k.bloc(0.32, 0.015, 0.18, 0, S + 0.16, 0.3, '#ffe890', { lueur: true }); k.forme(new THREE.CylinderGeometry(0.12, 0.12, 0.36, 8, 1, false, 0, Math.PI), 0, S + 0.24, 0.17, '#9a6640', { rz: Math.PI / 2, rx: -0.5 });
      ['#5ac070', '#4a90e8', '#a860e8', '#ffb838', '#f04848'].forEach((c, i) => { const a = -1.25 + i * 0.625, x = Math.sin(a) * 0.68, z = -Math.cos(a) * 0.5 + 0.12, h = 0.16 + i * 0.07; k.tube(0.07, 0.09, h, x, S, z, '#8478b8', 6); k.boule(0.055, x, S + h + 0.12, z, c, 0, { sy: 1.6, lueur: true }); });
      k.boule(0.17, 0, S + 0.62, -0.62, '#3a2f5e', 1); for (const s of [-1, 1]) { k.boite(0.035, 0.022, 0.02, s * 0.06, S + 0.64, -0.46, '#ff5a7a', { lueur: true, rz: s * 0.4 }); k.cone(0.04, 0.24, s * 0.16, S + 0.7, -0.6, '#cabfe8', 5, { rz: -s * 0.6 }); }
      k.bloc(0.5, 0.45, 0.2, 0, S, -0.66, '#352a56');
      const piece = sous((q) => { q.forme(new THREE.OctahedronGeometry(0.075), 0, 0, 0, '#fff6d0', { lueur: true, sy: 1.4 }); q.anneau(0.13, 0.009, 0, 0, 0, '#ffd860', { lueur: true, rx: 1.2 }); });
      return (t) => { piece.position.set(0, S + 0.42 + Math.sin(t * 1.5) * 0.03, 0.3); piece.rotation.y = t; };
    },
  },
  binch: {
    ciel: ['#2a8a9a', '#fff0a0'], soleil: '#fff4c0', ombre: '#3f7a80',
    dessine(k, sous) {
      sol(k, '#8a9a3e', '#6a4a2e'); k.cone(0.4, 0.55, -0.45, S, -0.55, '#7a6a72', 7); k.boule(0.07, -0.45, S + 0.56, -0.55, '#ff6a30', 0, { lueur: true });
      for (const [x, z, h] of [[-0.68, 0.1, 0.5], [0.66, -0.3, 0.62], [0.74, 0.25, 0.44]]) { k.tube(0.02, 0.032, h, x, S, z, '#9a7048', 6); for (let i = 0; i < 6; i++) { const a = i * 1.05; k.boite(0.22, 0.012, 0.06, x + Math.cos(a) * 0.1, S + h, z + Math.sin(a) * 0.1, '#4aa848', { ry: -a, rz: -0.35 }); } }
      const rex = sous((q) => { const c = '#6a8a4a'; q.boite(0.18, 0.2, 0.32, 0, 0.36, 0, c, { rx: -0.25 }); q.boite(0.13, 0.13, 0.13, 0, 0.5, 0.17, c); q.boite(0.16, 0.11, 0.27, 0, 0.6, 0.29, c); q.boite(0.13, 0.04, 0.22, 0, 0.51, 0.31, '#d8c890', { rx: 0.25 }); for (const s of [-1, 1]) { q.boite(0.02, 0.025, 0.025, s * 0.082, 0.63, 0.26, '#ffe040', { lueur: true }); q.boite(0.025, 0.07, 0.025, s * 0.07, 0.36, 0.2, c, { rx: -0.6 }); } for (let i = 0; i < 4; i++) q.boite(0.13 - i * 0.03, 0.13 - i * 0.03, 0.13, 0, 0.36 + i * 0.015, -0.2 - i * 0.11, c); });
      const jambes = [-1, 1].map((s) => { const g = sous((q) => { q.boite(0.08, 0.17, 0.11, 0, -0.07, 0, '#5a783e'); q.boite(0.06, 0.13, 0.05, 0, -0.2, -0.03, '#5a783e'); q.boite(0.08, 0.03, 0.12, 0, -0.27, 0.02, '#4a6434'); }); g.position.set(s * 0.09, 0.285, -0.02); rex.add(g); return g; });
      const fuite = sous((q) => { pion(q, 0, 0, '#e0a03a', 0.2, 0); q.tube(0.03, 0.026, 0.055, 0.06, 0.15, 0, '#ffc830', 6, { lueur: true }); q.tube(0.034, 0.032, 0.02, 0.06, 0.205, 0, '#ffffff', 6, { lueur: true }); });
      const monde = new THREE.Group(); rex.parent!.add(monde); monde.add(rex, fuite); monde.position.y = S;
      return (t) => { const a = t * 0.5; rex.position.set(Math.sin(a) * 0.45, Math.abs(Math.sin(t * 5)) * 0.025, Math.cos(a) * 0.4 + 0.05); rex.rotation.y = a + Math.PI / 2; const b = a + 1.0; fuite.position.set(Math.sin(b) * 0.55, Math.abs(Math.sin(t * 9)) * 0.045, Math.cos(b) * 0.5 + 0.08); fuite.rotation.y = b; jambes.forEach((g, i) => (g.rotation.x = Math.sin(t * 5 + i * Math.PI) * 0.6)); };
    },
  },
  gabarit: {
    ciel: ['#10161e', '#3a4a5c'], soleil: '#e0ecf8', ombre: '#4a5a72',
    dessine(k, sous) {
      k.forme(new THREE.SphereGeometry(0.93, 14, 4, 0, 7, Math.PI / 2, Math.PI / 2), 0, S - 0.05, 0, '#2a3440', { sy: 0.66 });
      for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (x * x + z * z < 18) k.bloc(0.2, 0.05, 0.2, x * 0.2, S - 0.05, z * 0.2, (x + z) & 1 ? '#7a8a9c' : '#56657a', { grain: 0.03 });
      const cube = sous((q) => { const a = 0.2; for (const s of [-1, 1]) for (const u of [-1, 1]) { q.boite(a * 2, 0.03, 0.03, 0, s * a, u * a, '#ffd070', { lueur: true }); q.boite(0.03, a * 2, 0.03, s * a, 0, u * a, '#ffd070', { lueur: true }); q.boite(0.03, 0.03, a * 2, s * a, u * a, 0, '#ffd070', { lueur: true }); } });
      return (t) => { cube.rotation.set(t * 0.3, t * 0.5, 0); cube.position.y = 0.12 + Math.sin(t) * 0.04; };
    },
  },
};

export class Globe {
  groupe = new THREE.Group();
  monde = new THREE.Group();
  private tic?: Tic;
  private mats: THREE.ShaderMaterial[] = [];
  private ciel: THREE.ShaderMaterial; private verre: THREE.ShaderMaterial;
  aura: ReturnType<typeof halo>;
  private lampe = new THREE.Color(0, 0, 0); private lampeC?: THREE.Color;
  /** libre : sans verre ni ciel, posé à l'air de la surface. */
  constructor(cle: string, lueur: string, libre = false) {
    const d = DECORS[cle];
    if (!d) throw new Error('Décor de globe inconnu : ' + cle);
    if (d.lampe) this.lampeC = new THREE.Color(d.lampe.c);
    const p = peinture({ soleil: new THREE.Color(d.soleil), ombre: new THREE.Color(d.ombre), lampe: d.lampe && new THREE.Vector3(...d.lampe.p), lampeCouleur: this.lampe, portee: d.lampe?.r, brume: libre ? 0.0075 : 0.022, air: libre, lisere: libre ? undefined : new THREE.Color(lueur).multiplyScalar(0.2) });
    const l = lumineux(1.05);
    this.mats.push(p, l);
    let graine = 11;
    const sous = (f: (k: Kit) => void) => { const q = new Kit(graine++); f(q); const g = q.fermer(p, l); this.monde.add(g); return g; };
    const k = new Kit(7);
    this.tic = d.dessine(k, sous) || undefined;
    this.monde.add(k.fermer(p, l));
    this.ciel = new THREE.ShaderMaterial({
      side: THREE.BackSide, uniforms: { uA: { value: new THREE.Color(d.ciel[0]) }, uB: { value: new THREE.Color(d.ciel[1]) }, uJour: { value: 1 } },
      vertexShader: `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec3 vP; uniform vec3 uA,uB; uniform float uJour; void main(){ float h=clamp((normalize(vP).y+.38)/1.1,0.,1.); vec3 q=floor(normalize(vP)*26.); float e=fract(sin(dot(q,vec3(12.9,78.2,37.7)))*43758.5); vec3 c=mix(uB,uA,pow(h,.7)); c+=step(.992,e)*(1.-smoothstep(.17,.26,dot(uA,vec3(.33))))*smoothstep(.25,.6,h)*.7; gl_FragColor=vec4(c*uJour,1.); }`,
    });
    this.verre = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uC: { value: new THREE.Color(lueur) }, uChoix: { value: 0 } },
      vertexShader: `varying vec3 vN,vV; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-p.xyz); gl_Position=projectionMatrix*p; }`,
      fragmentShader: `varying vec3 vN,vV; uniform vec3 uC; uniform float uChoix; void main(){ float f=1.-max(dot(normalize(vN),normalize(vV)),0.); float r=pow(f,3.); vec3 c=mix(vec3(.55,.8,1.),uC,.35+uChoix*.5)*r*(.7+uChoix*.5); float s=smoothstep(.9905,.993,dot(normalize(vN),normalize(vec3(-.5,.62,.6)))); float s2=smoothstep(.998,.9988,dot(normalize(vN),normalize(vec3(-.36,.72,.6)))); c+=s*.75+s2*.5; gl_FragColor=vec4(c, clamp(r*.75+s,0.,1.)); }`,
    });
    this.aura = halo(lueur, 4.2, 0.3);
    this.aura.renderOrder = -1;
    const cielM = new THREE.Mesh(new THREE.SphereGeometry(0.985, 24, 16), this.ciel);
    const verreM = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), this.verre);
    verreM.renderOrder = 5;
    if (libre) { cielM.geometry.dispose(); verreM.geometry.dispose(); this.groupe.add(this.monde); } else this.groupe.add(this.aura, cielM, this.monde, verreM);
    this.mats.push(this.ciel);
  }
  /** jour : 0 éteint, 1 plein feu. choix : 0 à 1 quand le globe est visé. */
  animer(t: number, jour: number, choix: number) {
    this.tic?.(t, this.monde);
    for (const m of this.mats) if (m.uniforms.uJour) m.uniforms.uJour.value = jour; else if (m.uniforms.uForce) m.uniforms.uForce.value = jour * 1.05;
    this.verre.uniforms.uChoix.value = choix;
    this.aura.material.uniforms.uF.value = 0.12 + choix * 0.3 + Math.sin(t * 1.7) * 0.02;
    if (this.lampeC) this.lampe.copy(this.lampeC).multiplyScalar(0.8 + Math.sin(t * 9) * 0.05 + Math.sin(t * 5.3) * 0.08);
  }
  liberer() { this.groupe.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); }
}
export const DECORS_CONNUS = Object.keys(DECORS);

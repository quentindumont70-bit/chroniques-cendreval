// La tablée : Verrou, les héros, leur squelette simple (tête, deux bras à cinématique inverse, mains) et leurs expressions.
import * as THREE from 'three';
import { ell, cap, box, tor, strand, sculpt, hex, hash, LEGER, deLoin, ombreLegere } from './sdf.js';

export const rim = { color: { value: new THREE.Color(.25, .35, .7) } };
export function figureMaterial(opt = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...opt });
  m.onBeforeCompile = s => { s.uniforms.uRim = rim.color;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim;')
      .replace('#include <opaque_fragment>', `{ float r=1.-abs(dot(normalize(vNormal),normalize(vViewPosition))); outgoingLight+=uRim*r*r*r*(.35+diffuseColor.rgb)*.9; }\n#include <opaque_fragment>`); };
  return m;
}
const FIG = figureMaterial();

// Peintures procédurales
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const strands = (c1, c2, f = 90, ax = 'x') => { const a = hex(c1), b = hex(c2); return (x, y, z) => { const u = ax === 'x' ? Math.atan2(x, z + .3) * 1.2 + y * .15 : (x + z) * .6 + y; return mixc(a, b, .5 + .5 * Math.sin(u * f + Math.sin(y * 40) * .8)); }; };
const speck = (c1, c2, p = .3, s = 60) => { const a = hex(c1), b = hex(c2); return (x, y, z) => hash(Math.floor(x * s), Math.floor(y * s), Math.floor(z * s)) < p ? b : a; };
const bands = (c1, c2, y0, h, per = .1) => { const a = hex(c1), b = hex(c2); return (x, y) => { const t = ((y - y0) % per + per) % per; return t < h ? b : a; }; };

const HAND = (skin, nail) => { const c = skin, f = (x, l, s = 0) => cap(x, 0, .05, x * 1.25 + s, -.004, .05 + l, .0145, .0115, c, { k: .008 }); return [ell(0, 0, .02, .043, .021, .048, c), f(-.03, .058), f(-.01, .07), f(.011, .066), f(.031, .05), cap(-.036, 0, .01, -.066, .004, .05, .016, .012, c, { k: .012 }), nail || []]; };
const FIST = c => [ell(0, .005, .035, .044, .036, .042, c), ...[-.027, -.009, .009, .027].map(x => cap(x, .012, .06, x, -.018, .066, .015, .013, c, { k: .005 })), cap(-.04, .005, .03, -.012, .0, .085, .015, .012, c, { k: .008 })];

/* Chaque héros : tête (origine à la base du cou), buste (origine au niveau de la table), manches, mains, yeux. */
const P = {};
P.verrou = { // bronze sombre, cheveux d'argent en crête, moustache enroulée, manteau prune, serrure de laiton
  skin: '#8a5636', eye: { x: .047, y: .185, z: .108, r: .021, iris: '#ffb52e', glow: 1.7 }, brow: '#e6e9ee', mouth: [0, .092, .118], neck: [0, .43, .03], voice: 92,
  head: s => { const h = strands('#aeb6c6', '#f3f5f7', 95), g = '#d99a34'; return [ell(0, .19, 0, .112, .145, .122, s), ell(0, .1, .03, .083, .078, .088, s, { k: .05 }), ell(.06, .135, .07, .036, .032, .036, s, { mir: 1, k: .03 }), cap(0, .195, .115, 0, .147, .152, .017, .025, s, { k: .02 }), ell(.047, .212, .098, .04, .014, .02, s, { mir: 1, k: .02 }), ell(.115, .17, 0, .019, .042, .03, s, { mir: 1 }),
    ell(.047, .184, .124, .028, .017, .02, '#4c2a1e', { mir: 1, sub: 1, k: .01, cut: 1 }),
    ell(0, .285, -.03, .118, .075, .125, h, { k: .015 }), ...strand([[0, .3, .085], [.01, .372, .03], [.015, .395, -.07], [0, .34, -.17]], .05, .02, h, { k: .03 }), ...strand([[.055, .29, .07], [.075, .345, .0], [.07, .33, -.12], [.05, .25, -.19]], .042, .016, h, { mir: 1, k: .025 }), ...strand([[.1, .25, .03], [.115, .22, -.05], [.09, .12, -.12]], .032, .02, h, { mir: 1, k: .02 }),
    ...strand([[.004, .122, .142], [.045, .108, .137], [.088, .112, .112], [.118, .142, .096], [.112, .172, .1], [.092, .166, .115]], .019, .006, '#e9edf2', { mir: 1, k: .01 }), ...strand([[0, .06, .115], [0, .015, .135], [.004, -.045, .13]], .024, .005, '#dfe4ec', { k: .012 }), tor(.118, .118, 0, .014, .005, 1, .5, g, { mir: 1, k: 0 })]; },
  body: () => { const c = strands('#4a1c52', '#5d2664', 34, 'z'), d = '#2a1033', g = '#e2a53a'; return [ell(0, .08, -.01, .205, .37, .135, c), ell(.16, .345, -.01, .1, .075, .095, c, { mir: 1, k: .06 }), box(0, .13, .105, .05, .33, .05, .03, '#1a0e26', { k: .02 }), ...[-.05, .05, .15, .25].map(y => ell(0, y, .16, .011, .011, .009, g, { k: 0 })),
    ...strand([[.075, .42, .07], [.105, .28, .118], [.06, .02, .15], [.05, -.25, .14]], .026, .03, d, { mir: 1, k: .015 }), ...strand([[.094, .44, .068], [.128, .285, .11], [.088, .02, .148], [.08, -.25, .14]], .008, .008, g, { mir: 1, k: .004 }),
    ...strand([[.07, .4, .06], [.125, .47, .02], [.13, .55, -.07], [.06, .575, -.13], [0, .57, -.15]], .03, .02, d, { mir: 1, k: .03 }), ...strand([[.074, .425, .078], [.15, .5, .025], [.153, .585, -.075], [.07, .61, -.143], [0, .605, -.16]], .008, .008, g, { mir: 1, k: .003 }),
    cap(0, .34, .02, 0, .46, .03, .062, .056, '#8a5636', { k: .01 }), ell(0, .385, .098, .045, .04, .025, '#efe6d2', { k: .01 }), ell(.17, .39, .0, .09, .035, .085, d, { mir: 1, k: .01 }), tor(.17, .375, .0, .088, .009, 1, .95, g, { mir: 1, k: .003 })]; },
  up: ['#4a1c52', .072, .056], fore: ['#4a1c52', .056, .064, '#e2a53a', '#efe6d2'], hand: '#8a5636', rings: '#ffcf55', sx: .215, sy: .345, clasp: 1 };
P.grimjaw = { skin: '#5f8a3a', scale: 1.17, eye: { x: .05, y: .175, z: .118, r: .017, iris: '#ff6a1e', glow: .9 }, brow: '#1d1512', mouth: [0, .072, .15], neck: [0, .385, .075], voice: 62,
  head: () => { const p = '#b8341c', sk = hex('#5f8a3a'), wp = hex('#b03018'), sc = hex('#98b765'), s = (x, y, z) => (z > .05 && Math.abs(y - .178 - Math.abs(x) * .12) < .017) ? wp : (z > 0 && Math.abs(x - .055 + (y - .15) * .35) < .006 && y > .08 && y < .27) ? sc : sk;
    return [ell(0, .17, 0, .118, .135, .125, s), ell(0, .075, .055, .108, .075, .095, s, { k: .05 }), ell(0, .212, .098, .095, .022, .032, s, { k: .025 }), ell(0, .135, .135, .034, .026, .026, s, { k: .02 }), ell(.02, .125, .156, .008, .007, .01, '#25330f', { mir: 1, sub: 1, cut: 1, k: .004 }), ell(.05, .172, .138, .024, .013, .02, '#1e2b10', { mir: 1, sub: 1, cut: 1, k: .01 }), ...strand([[.115, .165, 0], [.18, .19, -.03], [.225, .235, -.055]], .032, .006, s, { mir: 1, k: .02 }), tor(.17, .185, -.02, .02, .006, .5, 1, '#d99a34', { mir: 1, k: 0 }),
      ...strand([[.056, .068, .135], [.064, .1, .165], [.06, .142, .172]], .017, .004, '#f0e6c4', { mir: 1, k: .004 }), ell(0, .29, -.04, .06, .035, .07, '#1b1310', { k: .01 }), cap(0, .31, -.05, 0, .36, -.08, .026, .03, p, { k: .005 }), ...strand([[0, .37, -.08], [0, .42, -.13], [0, .37, -.21], [0, .24, -.25]], .04, .014, strands('#1b1310', '#3b2820'), { k: .02 })]; },
  body: () => { const fur = speck('#5a3a22', '#8a6238', .45, 55), ir = '#454750', sk = '#5f8a3a'; return [ell(0, .06, -.02, .25, .36, .17, sk), ell(.09, .24, .1, .11, .085, .06, sk, { mir: 1, k: .03 }), cap(0, .3, .03, 0, .42, .07, .085, .08, sk), ell(.19, .35, -.02, .115, .09, .11, fur, { mir: 1, k: .03 }), ell(0, .36, -.09, .2, .09, .09, fur, { k: .04 }), ...[-.24, -.17, -.09, .09, .17, .24].map((x, i) => cap(x, .37, .06 + .02 * (i % 2), x * 1.08, .29, .115, .03, .008, fur, { k: .01 })),
      ell(-.24, .4, -.01, .11, .075, .1, ir, { k: .008 }), ...[[-.29, .47, 0], [-.23, .49, .03], [-.21, .48, -.05]].map(([x, y, z]) => cap(x, y - .03, z, x * 1.1, y + .05, z, .017, .003, '#b0b4b0', { k: .003 })), cap(-.18, .32, .12, .14, -.05, .19, .026, .026, '#6a2a16', { k: .006 }), ell(-.02, .14, .175, .034, .034, .014, '#dc5a1e', { k: .002 }), box(0, -.14, .02, .235, .05, .175, .03, '#4c2619', { k: .01 })]; },
  up: ['#5f8a3a', .078, .068], fore: ['#5f8a3a', .068, .056, '#454750', '#b8341c'], hand: '#5f8a3a', sx: .265, sy: .33, bracer: 1 };
P.halgrim = { skin: '#c98a62', scale: 1.0, eye: { x: .045, y: .165, z: .115, r: .017, iris: '#4fa9c9', glow: .3 }, brow: '#c7b39c', mouth: [0, .07, .16], neck: [0, .33, .05], voice: 78,
  head: s => { const b = strands('#a84d1f', '#d9823a', 80), g = '#c98a2e', d = '#7d4a1c'; return [ell(0, .16, 0, .122, .13, .122, s), ell(0, .135, .142, .034, .032, .032, '#cf7f5c', { k: .015 }), ell(.062, .125, .1, .036, .03, .03, '#cf7f5c', { mir: 1, k: .025 }), ell(.115, .15, 0, .02, .035, .028, s, { mir: 1 }), ell(.045, .163, .132, .024, .013, .02, '#5a2c1c', { mir: 1, sub: 1, cut: 1, k: .01 }),
    ell(0, .02, .085, .135, .115, .085, b, { k: .02 }), ...strand([[.012, .103, .155], [.06, .085, .155], [.11, .03, .13]], .03, .014, b, { mir: 1, k: .012 }), ...strand([[.0, -.03, .13], [.0, -.13, .165], [.0, -.23, .16]], .062, .03, b, { k: .025 }), ...strand([[.075, -.02, .13], [.085, -.12, .15], [.075, -.2, .15]], .035, .017, b, { mir: 1, k: .01 }), tor(.075, -.165, .15, .02, .009, 1, 1, g, { mir: 1, k: 0 }), tor(0, -.19, .163, .034, .01, 1, 1, g, { k: 0 }),
    ell(0, .225, -.005, .138, .115, .138, g, { k: .004 }), tor(0, .212, 0, .137, .016, 1, 1, d, { k: .004 }), cap(0, .22, .135, 0, .335, .03, .017, .014, d, { k: .004 }), cap(0, .335, .03, 0, .24, -.13, .014, .016, d, { k: .004 }), ell(0, .232, .148, .017, .02, .012, '#ff7a22', { k: 0 }), ...strand([[.13, .23, 0], [.185, .26, -.01], [.2, .33, 0]], .024, .005, '#e9dcbc', { mir: 1, k: .003 })]; },
  body: () => { const g = '#a8702a', i = '#3c3a42'; return [ell(0, .02, -.01, .25, .34, .18, i), ell(0, .16, .06, .2, .16, .13, bands('#a8702a', '#5f3a18', .02, .016, .07), { k: .02 }), ell(.21, .3, 0, .125, .09, .115, g, { mir: 1, k: .006 }), tor(.21, .285, 0, .12, .014, 1, .95, '#e2b04a', { mir: 1, k: .003 }), ell(.21, .385, .02, .02, .012, .02, '#ff7a22', { mir: 1, k: 0 }), cap(0, .28, 0, 0, .37, .04, .1, .09, '#7a2c1c'), box(0, -.12, .02, .24, .045, .175, .03, '#4c2619', { k: .005 }), box(0, -.12, .19, .04, .04, .015, .01, '#e2b04a', { k: 0 })]; },
  up: ['#7a2c1c', .078, .066], fore: ['#a8702a', .066, .066, '#e2b04a', '#3c3a42'], hand: '#c98a62', sx: .245, sy: .285, bracer: 1 };
P.elowen = { skin: '#d9a57c', eye: { x: .043, y: .168, z: .103, r: .021, iris: '#59c26a', glow: .5 }, brow: '#4c7a4a', mouth: [0, .082, .108], lips: '#b8584e', neck: [0, .395, .03], voice: 172,
  head: s => { const h = strands('#3f6e46', '#8fbf7a', 80); return [ell(0, .175, 0, .1, .13, .112, s), ell(0, .092, .032, .06, .06, .07, s, { k: .05 }), cap(0, .175, .108, 0, .142, .128, .011, .015, s, { k: .015 }), ...strand([[.095, .165, -.005], [.175, .19, -.04], [.25, .235, -.085]], .026, .004, s, { mir: 1, k: .015 }), ell(.043, .167, .119, .027, .019, .018, '#6e3d30', { mir: 1, sub: 1, cut: 1, k: .008 }),
    ell(0, .235, -.028, .122, .1, .128, h, { k: .01 }), ...strand([[.02, .3, .07], [.085, .265, .075], [.112, .18, .04], [.115, .07, .02], [.13, -.06, .05], [.12, -.2, .1]], .032, .014, h, { mir: 1, k: .015 }), ...strand([[0, .26, -.11], [0, .1, -.15], [0, -.12, -.17], [0, -.28, -.15]], .1, .05, h, { k: .03 }),
    ...[...Array(11)].map((_, i) => { const a = (i / 10 - .5) * 3.7, c = ['#ff8fb0', '#ffe07a', '#fff6e8', '#d98fd0'][i % 4]; return ell(Math.sin(a) * .122, .262 + .012 * (i % 2), Math.cos(a) * .118 - .012, .02, .017, .018, c, { k: 0 }); }), ...[...Array(10)].map((_, i) => { const a = (i / 9 - .5) * 3.5; return ell(Math.sin(a) * .125, .25, Math.cos(a) * .121 - .012, .017, .009, .013, '#6c9a45', { k: 0 }); })]; },
  body: () => { const c = strands('#4f7d50', '#6d9c62', 46, 'z'), g = '#e0b84e'; return [ell(0, .05, -.01, .175, .36, .125, c), ell(.115, .335, -.005, .085, .055, .075, c, { mir: 1, k: .05 }), cap(0, .33, .01, 0, .42, .03, .048, .043, '#d9a57c', { k: .01 }), ell(0, .345, .075, .05, .05, .03, '#d9a57c', { k: .01 }), ...strand([[.07, .4, .04], [.1, .3, .095], [0, .18, .135]], .014, .012, g, { mir: 1, k: .003 }), ...strand([[-.1, .02, .12], [.02, .1, .14], [.13, .2, .09], [.17, .33, .03]], .013, .01, '#3f6e39', { k: .003 }), ...[[-.02, .07, .145], [.08, .16, .125], [.15, .26, .075], [.16, .35, .06], [-.08, .03, .13]].map(([x, y, z], i) => ell(x, y, z, .022, .017, .014, i % 2 ? '#9cc05a' : '#ff8fb0', { k: 0 })), ell(.165, .37, 0, .07, .03, .06, '#7fa85a', { mir: 1, k: .01 }), ell(0, .165, .14, .02, .026, .012, '#8eeedb', { k: 0 })]; },
  up: ['#4f7d50', .058, .05], fore: ['#4f7d50', .05, .075, '#e0b84e', '#cfe08a'], hand: '#d9a57c', sx: .18, sy: .325 };
P.sanchez = { skin: '#e4dcc0', eye: { x: .045, y: .17, z: .1, r: .019, iris: '#e05cff', glow: 2.4, hollow: 1 }, brow: null, mouth: [0, .055, .1], neck: [0, .4, .035], voice: 128,
  head: s => { const m = '#ff3f94', teeth = (a => (x, y) => (y < .098 && y > .062 && (Math.abs((x * 62 % 1 + 1) % 1 - .5) > .36 || Math.abs(y - .08) < .004)) ? hex('#4a3a34') : a)(hex('#e4dcc0')); return [ell(0, .185, -.01, .112, .125, .125, s), ell(0, .085, .055, .064, .045, .056, teeth, { k: .03 }), ell(.068, .13, .06, .032, .025, .04, s, { mir: 1, k: .02 }), ell(.045, .172, .112, .034, .031, .042, '#221026', { mir: 1, sub: 1, cut: 1, k: .008 }), ell(0, .127, .122, .014, .02, .025, '#221026', { sub: 1, cut: 1, k: .004 }),
    ...[...Array(7)].map((_, i) => { const a = -.75 + i * .42; return cap(0, .19 + Math.cos(a) * .115, -.01 - Math.sin(a) * -1 * -.12, 0, .19 + Math.cos(a) * (.235 - .012 * Math.abs(i - 2)), -.01 - Math.sin(a) * .235, .027, .008, i % 2 ? m : '#ff86b8', { k: .012 }); }),
    ...strand([[.128, .18, 0], [.12, .27, -.01], [.06, .322, -.01], [0, .332, -.01]], .014, .015, '#2d2e37', { mir: 1, k: .004 }), ell(.128, .165, 0, .032, .056, .052, '#2d2e37', { mir: 1, k: .004 }), ell(.155, .165, 0, .01, .034, .031, '#47e8e0', { mir: 1, k: 0 })]; },
  body: () => { const j = '#33204f', n = '#47e8e0', ribs = bands('#e4dcc0', '#2a1a30', 0, .024, .052); return [ell(0, .05, -.02, .17, .35, .11, j), ell(0, .22, .07, .085, .17, .05, ribs, { k: .004 }), cap(0, .33, .0, 0, .43, .03, .033, .03, '#d8cfae', { k: .005 }), ell(.14, .335, -.01, .095, .062, .085, j, { mir: 1, k: .04 }), ...strand([[.05, .42, .05], [.1, .3, .1], [.09, .05, .115], [.08, -.2, .11]], .034, .034, j, { mir: 1, k: .01 }), ...strand([[.075, .435, .075], [.115, .3, .128], [.09, .05, .148], [.08, -.2, .14]], .009, .009, '#ff3f94', { mir: 1, k: .002 }), ...[[-.19, .39], [-.15, .41], [.15, .41], [.19, .39]].map(([x, y]) => cap(x, y - .02, 0, x * 1.05, y + .035, 0, .013, .003, '#b0b4b0', { k: 0 })), ell(.095, .21, .137, .016, .016, .008, n, { k: 0 })]; },
  up: ['#33204f', .06, .05], fore: ['#33204f', .05, .054, '#ff3f94', '#47e8e0'], hand: '#e4dcc0', sx: .185, sy: .33 };
P.ranulf = { skin: '#c78560', eye: { x: .044, y: .172, z: .105, r: .018, iris: '#8fc7e8', glow: .3 }, brow: '#4a2b1a', mouth: [0, .085, .115], neck: [0, .4, .03], voice: 98,
  head: s => { const h = strands('#4a2b1a', '#7a4a2a', 80); return [ell(0, .178, 0, .107, .135, .115, s), ell(0, .095, .03, .078, .068, .08, h, { k: .03 }), ell(0, .125, .085, .05, .025, .04, h, { k: .02 }), cap(0, .185, .108, 0, .143, .136, .013, .02, s, { k: .015 }), ell(.108, .165, 0, .018, .036, .026, s, { mir: 1 }), ell(.044, .172, .12, .025, .015, .018, '#5a2c1c', { mir: 1, sub: 1, cut: 1, k: .008 }), ell(0, .25, -.025, .118, .08, .125, h, { k: .01 }), ...strand([[-.03, .29, .08], [.06, .285, .085], [.11, .22, .05]], .03, .016, h, { k: .015 }), ...strand([[-.02, .3, .07], [-.09, .27, .06], [-.115, .19, .02]], .032, .016, h, { k: .015 }), tor(0, .238, 0, .116, .013, 1, 1.03, '#6a8fb0', { k: .003 })]; },
  body: () => { const l = speck('#6a4526', '#7d552f', .3, 50), b = '#6f94b4'; return [ell(0, .05, -.01, .2, .36, .135, l), ell(.15, .335, -.01, .1, .065, .09, b, { mir: 1, k: .05 }), ell(0, .39, -.07, .13, .075, .085, b, { k: .04 }), ...strand([[-.13, .38, .04], [0, .33, .115], [.13, .38, .04]], .034, .034, b, { k: .02 }), cap(0, .33, .01, 0, .43, .03, .055, .05, '#c78560', { k: .006 }), ...strand([[-.17, .32, .09], [.0, .13, .145], [.16, -.05, .12]], .02, .02, bands('#d8b878', '#a07a42', 0, .012, .026), { k: .003 }), ...strand([[-.15, .34, .1], [.02, .16, .15], [.17, -.01, .125]], .014, .014, '#e6cc92', { k: .003 }), cap(.12, .1, -.15, -.1, .5, -.17, .016, .016, '#874b2a', { k: 0 }), ...strand([[-.02, .55, -.17], [-.1, .52, -.17], [-.2, .43, -.17]], .02, .008, '#b0b4b0', { k: 0 })]; },
  up: ['#6a4526', .066, .056], fore: ['#6a4526', .056, .056, '#6f94b4', '#d8b878'], hand: '#c78560', sx: .205, sy: .33 };
P.kestrel = { skin: '#b9744a', eye: { x: .043, y: .17, z: .103, r: .02, iris: '#ffc23a', glow: .4 }, brow: '#7a4a1e', mouth: [0, .082, .11], lips: '#8f4030', neck: [0, .395, .03], voice: 188,
  head: s => { const h = strands('#c08a3e', '#ecc673', 70); return [ell(0, .175, 0, .1, .13, .11, s), ell(0, .092, .03, .062, .06, .07, s, { k: .05 }), cap(0, .175, .106, 0, .142, .128, .011, .016, s, { k: .015 }), ell(.1, .165, 0, .017, .033, .024, s, { mir: 1 }), ell(.043, .169, .118, .026, .018, .018, '#5a2c1c', { mir: 1, sub: 1, cut: 1, k: .008 }), ell(0, .24, -.028, .118, .092, .125, h, { k: .01 }), ...strand([[-.06, .29, .08], [.04, .315, .08], [.13, .29, .03], [.21, .25, -.05]], .034, .008, h, { k: .015 }), ...strand([[0, .32, -.02], [.1, .34, -.07], [.2, .31, -.15]], .045, .008, h, { k: .015 }), ...strand([[.05, .26, -.1], [.14, .22, -.17], [.21, .14, -.22]], .06, .01, h, { k: .015 }), ...strand([[-.08, .26, .06], [-.115, .17, .03], [-.1, .07, .01]], .028, .008, h, { k: .012 }), cap(.115, .25, .02, .16, .33, -.05, .01, .016, '#c0483a', { k: 0 })]; },
  body: () => { const cols = ['#b98a52', '#a8522e', '#c9a264', '#4c7a78', '#8a4a5a'].map(hex), pt = (x, y, z) => cols[Math.floor(hash(Math.floor(x * 11 + .5), Math.floor(y * 9), 3) * 5)]; return [ell(0, .05, -.01, .17, .36, .125, pt), ell(.12, .335, -.005, .085, .058, .08, '#b98a52', { mir: 1, k: .05 }), tor(0, .39, .015, .085, .04, 1, 1, bands('#c0483a', '#e8b45a', 0, .012, .03), { k: .01 }), ...strand([[.07, .37, .09], [.1, .22, .13], [.08, .06, .15]], .034, .026, '#c0483a', { k: .01 }), box(0, -.06, .01, .17, .03, .125, .02, '#4c2619', { k: .004 }), cap(-.16, .02, -.13, .12, .5, -.15, .015, .012, '#4c2619', { k: 0 }), cap(.16, .02, -.13, -.12, .5, -.15, .015, .012, '#4c2619', { k: 0 })]; },
  up: ['#b98a52', .056, .047], fore: ['#a8522e', .047, .046, '#4c2619', '#c9a264'], hand: '#b9744a', sx: .178, sy: .325 };
P.isolde = { skin: '#ecc9ac', eye: { x: .042, y: .172, z: .101, r: .021, iris: '#a48cff', glow: .6 }, brow: '#b9b4cf', mouth: [0, .084, .107], lips: '#a8355c', neck: [0, .415, .03], voice: 165,
  head: s => { const h = strands('#b7b9d6', '#f4f2fb', 90), g = '#f0c65a'; return [ell(0, .178, 0, .097, .132, .108, s), ell(0, .094, .03, .056, .06, .068, s, { k: .05 }), cap(0, .178, .104, 0, .144, .125, .01, .014, s, { k: .015 }), ...strand([[.092, .165, 0], [.14, .2, -.03], [.175, .25, -.05]], .022, .004, s, { mir: 1, k: .012 }), ell(.042, .171, .117, .026, .018, .018, '#5e3a4e', { mir: 1, sub: 1, cut: 1, k: .008 }), ell(0, .245, -.028, .116, .09, .124, h, { k: .01 }), ...strand([[0, .3, .075], [.075, .275, .07], [.108, .19, .03], [.1, .06, -.03]], .03, .016, h, { mir: 1, k: .015 }), ell(0, .36, -.09, .06, .06, .06, h, { k: .015 }), ...strand([[0, .27, -.11], [0, .12, -.15], [.02, -.1, -.17]], .085, .03, h, { k: .03 }), tor(0, .262, -.005, .113, .008, 1, 1.03, g, { k: 0 }), ell(0, .262, .117, .014, .021, .01, '#8c5cff', { k: 0 }), tor(0, .315, -.075, .05, .01, 1, 1, g, { k: 0 })]; },
  body: () => { const c = strands('#3b2a78', '#56409c', 40, 'z'), g = '#f0c65a'; return [ell(0, .05, -.01, .165, .37, .12, c), ell(.12, .345, -.005, .08, .055, .075, c, { mir: 1, k: .05 }), cap(0, .34, .01, 0, .44, .03, .05, .046, '#dcdff0', { k: .008 }), tor(0, .385, .015, .062, .014, 1, 1, g, { k: .003 }), ...strand([[0, .36, .085], [0, .15, .135], [0, -.2, .13]], .02, .016, g, { k: .004 }), ...strand([[.17, .4, -.02], [.2, .46, -.06], [.17, .52, -.12]], .04, .012, '#251a52', { mir: 1, k: .03 }), ell(0, .33, .1, .02, .026, .012, '#8c5cff', { k: 0 })]; },
  up: ['#3b2a78', .057, .048], fore: ['#3b2a78', .048, .07, '#f0c65a', '#dcdff0'], hand: '#ecc9ac', sx: .175, sy: .335 };
export const SPECS = P;

const cache = {};
export function parts(id) {
  if (cache[id]) return cache[id];
  const s = P[id], L1 = .29, L2 = .27;
  const [uc, u0, u1] = s.up, [fc, f0, f1, trim, inner] = s.fore;
  const fore = [cap(0, 0, 0, 0, 0, L2 - .035, f0, f1, fc), tor0(0, 0, L2 - .03, f1 * .98, .012, trim), cap(0, 0, L2 - .03, 0, 0, L2 - .012, f1 * .8, f1 * .72, inner, { k: .004 })];
  if (s.bracer) fore.push(cap(0, 0, L2 - .15, 0, 0, L2 - .05, f0 * 1.08, f1 * 1.12, trim, { k: .004 }));
  const hb = [-.1, -.06, -.06, .1, .06, .15], f = LEGER ? 1.3 : 1;
  return cache[id] = { L1, L2,
    head: sculpt(s.head(s.skin), [-.29, -.27, -.29, .29, .46, .23], .0092 * f),
    body: sculpt(s.body(), [-.42, -.42, -.28, .42, .66, .26], .0125 * f),
    up: sculpt([cap(0, 0, 0, 0, 0, L1, u0, u1, uc)], [-.1, -.1, -.1, .1, .1, L1 + .1], .014 * f),
    fore: sculpt(fore, [-.1, -.1, -.09, .1, .1, L2 + .08], .011 * f),
    open: sculpt(HAND(s.hand, s.rings ? [torZ(-.0125, 0, .085, .0165, .005, s.rings), torZ(.035, 0, .075, .0165, .005, '#e0406a')] : null), hb, .0062 * f),
    fist: sculpt(FIST(s.hand), hb, .0068 * f) };
}
function torZ(x0, y0, z0, R, r, col) { const c = hex(col); return { d: (x, y, z) => { x -= x0; y -= y0; z -= z0; const q = Math.hypot(x, y) - R; return Math.hypot(q, z) - r; }, col: () => c, k: 0 }; }
function tor0(x, y, z, R, r, c) { return torZ(x, y, z, R, r, c); }

const V = (x, y, z) => new THREE.Vector3(x, y, z), tA = V(), tB = V(), tC = V(), M = new THREE.Matrix4(), Z = V(0, 0, 1);
const REST = [{ p: [.2, .035, .4], up: [.2, 1, 0], dir: [-.35, -.05, 1] }, { p: [-.2, .035, .4], up: [-.2, 1, 0], dir: [.35, -.05, 1] }];

export class Actor {
  constructor(id) {
    this.id = id; const s = this.spec = P[id], g = this.g = parts(id); this.root = new THREE.Group();
    const mesh = geo => { const m = new THREE.Mesh(geo, FIG); m.castShadow = m.receiveShadow = true; return ombreLegere(m, .026); };
    this.body = mesh(g.body); this.head = new THREE.Group(); this.headMesh = mesh(g.head); this.head.add(this.headMesh); this.head.position.set(...s.neck);
    this.torso = new THREE.Group(); this.torso.add(this.body, this.head); this.root.add(this.torso);
    if (s.scale) this.root.scale.setScalar(s.scale);
    // yeux, sourcils, bouche : petits maillages mobiles
    const e = s.eye, ir = new THREE.Color(e.iris), sph = new THREE.SphereGeometry(1, 10, 8);
    this.eyes = [1, -1].map(k => { const o = new THREE.Group(); o.position.set(e.x * k, e.y, e.z); if (!e.hollow) { const w = new THREE.Mesh(sph, new THREE.MeshLambertMaterial({ color: '#f4ead8', emissive: '#3a2c26' })); w.scale.set(e.r * 1.15, e.r * .8, e.r * .62); o.add(w); }
      const p = new THREE.Mesh(sph, new THREE.MeshBasicMaterial({ color: ir.clone().multiplyScalar(e.hollow ? e.glow : .75 + e.glow * .6) })); p.scale.set(e.r * .56, e.r * .66, e.r * .3); p.position.z = e.r * .5; o.add(p); o.userData.p = p;
      if (!e.hollow) { const d = new THREE.Mesh(sph, new THREE.MeshBasicMaterial({ color: '#120a10' })); d.scale.set(e.r * .24, e.r * .36, e.r * .2); d.position.z = e.r * .68; p.userData.d = d; o.add(d); o.userData.d = d; } if (!e.hollow) { const l = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: new THREE.Color(s.skin).multiplyScalar(.72) })); l.scale.set(e.r * 1.32, e.r * .78, e.r * .98); l.position.set(e.x * k, e.y + e.r * .22, e.z + .001); l.rotation.x = .16; this.head.add(l); (this.lids ||= []).push(l); } this.head.add(o); return o; });
    if (s.brow) this.brows = [1, -1].map(k => { const b = new THREE.Mesh(new THREE.CapsuleGeometry(.0085, .042, 2, 5), new THREE.MeshLambertMaterial({ color: s.brow })); b.position.set(e.x * k, e.y + .036, e.z + .02); b.rotation.z = Math.PI / 2 - .15 * k; this.head.add(b); b.userData.k = k; return b; });
    this.mouth = new THREE.Mesh(sph, new THREE.MeshLambertMaterial({ color: s.lips || '#4a1814' })); this.mouth.position.set(...s.mouth); this.mouth.scale.set(.026, .005, .012); this.head.add(this.mouth);
    this.arms = [1, -1].map((k, i) => { const u = mesh(g.up), f = mesh(g.fore), h = new THREE.Group(), o = mesh(g.open), c = mesh(g.fist); if (k < 0) { o.scale.x = c.scale.x = -1; } c.visible = false; h.add(o, c); this.torso.add(u, f, h); const r = REST[i]; return { k, u, f, h, o, c, p: V(...r.p), v: V(), t: V(...r.p), up: V(...r.up), tup: V(...r.up), dir: V(...r.dir), tdir: V(...r.dir) }; });
    if (s.clasp) { // la serrure de laiton, allumée de l'intérieur
      const k = new THREE.Group(), br = new THREE.MeshLambertMaterial({ color: '#e2a53a', emissive: '#4a2a08' }); this.key = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.2, .3) });
      const pl = new THREE.Mesh(new THREE.CylinderGeometry(.043, .043, .016, 12), br); pl.rotation.x = Math.PI / 2; const h1 = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, .02, 8), this.key), h2 = new THREE.Mesh(new THREE.BoxGeometry(.012, .03, .02), this.key); h1.rotation.x = Math.PI / 2; h1.position.y = .008; h2.position.y = -.012; k.add(pl, h1, h2); k.position.set(0, .318, .158); this.torso.add(k); }
    this.seed = hash(id.length, id.charCodeAt(0)) * 10; this.yaw = this.pitch = this.roll = 0; this.look = V(0, .3, 1.3); this.talk = 0; this.mood = 0; this.lean = 0; this.leanT = 0;  this.blink = 2 + this.seed % 3; this.speed = 1; this.nod = 0;
  }
  // gestes : cibles de main dans le repère du buste
  hand(i, p, up, dir, fist = false) { const a = this.arms[i]; a.t.set(...p); if (up) a.tup.set(...up); if (dir) a.tdir.set(...dir); a.c.visible = fist; a.o.visible = !fist; }
  rest(i) { for (const k of i === undefined ? [0, 1] : [i]) this.hand(k, this.mine ? [REST[k].p[0] * 2.3, .035, .5] : REST[k].p, REST[k].up, REST[k].dir); }
  lookAt(v) { this.look.copy(v); }
  update(dt, t) {
    const T = t + this.seed, br = Math.sin(T * 1.7) * .5 + .5;
    this.lean += (this.leanT - this.lean) * Math.min(1, dt * 4);
    this.torso.rotation.x = this.lean + Math.sin(T * .6) * .008; this.torso.position.y = br * .006; this.torso.rotation.y = Math.sin(T * .37) * .025;
    this.body.scale.set(1 + br * .008, 1, 1 + br * .02);
    // regard
    tA.copy(this.look); this.head.parent.updateWorldMatrix(true, false); this.torso.worldToLocal(tA).sub(this.head.position); tA.y -= .17;
    let yaw = Math.atan2(tA.x, tA.z), pit = -Math.atan2(tA.y, Math.hypot(tA.x, tA.z)); yaw = Math.max(-1.05, Math.min(1.05, yaw)); pit = Math.max(-.45, Math.min(.5, pit));
    const k = Math.min(1, dt * 5 * this.speed); this.yaw += (yaw - this.yaw) * k; this.pitch += (pit - this.pitch) * k; this.nod *= Math.exp(-dt * 3);
    const tk = this.talk > 0 ? 1 : 0; this.talk -= dt;
    this.head.rotation.set(this.pitch * .85 + Math.sin(T * 9) * .02 * tk + Math.sin(t * 11) * this.nod, this.yaw * .9, Math.sin(T * .5) * .025 + this.roll + Math.sin(T * 5.3) * .02 * tk, 'YXZ');
    const ex = Math.max(-1, Math.min(1, (yaw - this.yaw) * 3 + Math.sin(T * .7) * .2)) * this.spec.eye.r * .35;
    this.blink -= dt; if (this.blink < -.13) this.blink = 1.6 + hash(Math.floor(T * 7), this.seed) * 4; const bl = this.blink < 0 ? .12 : 1;
    if (this.lids) for (const l of this.lids) l.position.y = this.spec.eye.y + this.spec.eye.r * (bl < 1 ? -.1 : .36 + this.mood * .16);
    for (const o of this.eyes) { o.scale.y = bl; o.userData.p.position.x = ex; if (o.userData.d) o.userData.d.position.x = ex; }
    if (this.brows) for (const b of this.brows) { b.position.y = this.spec.eye.y + .036 + this.mood * .012 + (tk ? Math.sin(T * 3) * .003 : 0); b.rotation.z = Math.PI / 2 + (.12 - this.mood * .3) * b.userData.k; }
    const op = tk ? Math.max(0, Math.sin(Math.floor(T * 11) * 2.3)) : 0; this.mouth.scale.y = .005 + op * .017; this.mouth.scale.x = .026 - op * .006;
    if (this.key) this.key.color.setRGB(2.2, 1.2, .3).multiplyScalar(.7 + .3 * Math.sin(t * 2.2) + tk * .6);
    // bras
    const kk = 46 * this.speed, dd = 10.5; const st = Math.min(dt, .033);
    for (const a of this.arms) {
      tA.copy(a.t); if (tk) { tA.y += Math.abs(Math.sin(T * 2.6 + a.k)) * .012; }
      tB.copy(tA).sub(a.p).multiplyScalar(kk).addScaledVector(a.v, -dd); a.v.addScaledVector(tB, st); a.p.addScaledVector(a.v, st);
      a.up.lerp(a.tup, Math.min(1, dt * 7)); a.dir.lerp(a.tdir, Math.min(1, dt * 7));
      const S0 = tB.set(this.spec.sx * a.k, this.spec.sy + br * .004, .0), D = tC.copy(a.p).addScaledVector(tA.copy(a.dir).normalize(), -.02).sub(S0); let d = D.length(); const L1 = this.g.L1, L2 = this.g.L2, mx = L1 + L2 - .004; if (d > mx) { D.multiplyScalar(mx / d); d = mx; }
      const c = Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))), sn = Math.sqrt(1 - c * c); D.divideScalar(d);
      const pole = V(a.k * .75, -.7, -.35); pole.addScaledVector(D, -pole.dot(D)).normalize();
      const E = S0.clone().addScaledVector(D, L1 * c).addScaledVector(pole, L1 * sn), W = S0.clone().addScaledVector(D, d);
      a.u.position.copy(S0); a.u.quaternion.setFromUnitVectors(Z, E.clone().sub(S0).normalize()); a.f.position.copy(E); a.f.quaternion.setFromUnitVectors(Z, W.clone().sub(E).normalize());
      a.h.position.copy(W); const f = a.dir.clone().normalize(), x = V().crossVectors(a.up, f).normalize(), y = V().crossVectors(f, x); M.makeBasis(x, y, f); a.h.quaternion.setFromRotationMatrix(M);
    }
  }
}
// Figurine peinte : le même buste, sur socle de laiton.
export function figurine(id, mat) {
  const g = parts(id), s = P[id], o = new THREE.Group(), k = .115; const b = new THREE.Mesh(deLoin(g.body, .03), mat), h = new THREE.Mesh(deLoin(g.head, .021), mat); h.position.set(...s.neck); const q = new THREE.Group(); q.add(b, h); q.position.y = .42 * k + .008; q.scale.setScalar(k * (s.scale || 1)); const base = new THREE.Mesh(new THREE.CylinderGeometry(.033, .037, .01, 14), new THREE.MeshLambertMaterial({ color: '#c08a35', emissive: '#2a1804' })); base.position.y = .005; o.add(q, base); for (const m of [b, h, base]) m.castShadow = true; return o;
}

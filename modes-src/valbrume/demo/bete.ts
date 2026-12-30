/** La cervelle des traqueurs : rôder, encercler, se ramasser, bondir. Pas d'image, pas de son : des événements. */
import {bougerMonde, eauMonde, solMonde, TANIERES, vue} from '../src/monde.ts';
import type {Allure} from '../src/meute.ts';
export type Bete = Allure & {i: number; nx: number; nz: number; nuit: boolean; pv: number; etat: 'rode' | 'guette' | 'ramasse' | 'bond' | 'souffle' | 'blesse' | 'mort'; t: number; cote: number; dx: number; dz: number; but: [number, number]; mordu: boolean};
export type Evenement = {quoi: 'alerte' | 'ramasse' | 'bond' | 'morsure' | 'mort'; b: Bete; d: number};
export const PV_BETE = 42, VITESSE_BOND = 9.5;
export const naitre = (): Bete[] => TANIERES.map((t, i) => ({i, nx: t.x, nz: t.z, nuit: !!t.nuit, x: t.x, z: t.z, y: solMonde(t.x, t.z), cap: i * 1.7, allure: 0, elan: 0, touche: 0, cendre: 0, phase: i, pv: PV_BETE, etat: 'rode', t: i * .4 % 2, cote: i % 2 ? 1 : -1, dx: 0, dz: 0, but: [t.x, t.z], mordu: false}));
const ecart = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), hasard = Math.random;
/** Un pas de temps pour toute la meute. j : le joueur ; nuit : les bêtes du soir sont sorties et on voit plus loin. */
export function penser(L: Bete[], dt: number, j: {x: number; z: number; y: number; esq: number; vivant: boolean}, nuit: boolean, dire: (e: Evenement) => void) {
  let attaque = 0; for (const b of L) if (b.etat === 'ramasse' || b.etat === 'bond') attaque++;
  for (const b of L) {
    if (b.nuit && !nuit && b.etat !== 'mort') continue; const dx = j.x - b.x, dz = j.z - b.z, d = Math.hypot(dx, dz); b.touche = Math.max(0, b.touche - dt * 5); if (b.etat === 'mort') { b.cendre = Math.min(1, b.cendre + dt / 1.3); b.allure = 0; continue; } if (d > 85) continue;
    b.t -= dt; const vers = Math.atan2(-dx, -dz), tourne = (c: number, v: number) => { b.cap += ecart(c - b.cap) * Math.min(1, dt * v); };
    const avance = (c: number, v: number) => { const x = b.x - Math.sin(c) * v * dt, z = b.z - Math.cos(c) * v * dt; if (eauMonde(x, z) - solMonde(x, z, b.y) > .7) return false; const [a, q] = bougerMonde(b.x, b.z, x, z, b.y, .45), fait = Math.hypot(a - b.x, q - b.z); b.x = a; b.z = q; b.phase += fait * (v > 3 ? 2.6 : 4.2); return fait > v * dt * .3; };
    let allure = 0, elan = 0; const loin = Math.hypot(b.x - b.nx, b.z - b.nz);
    if (b.etat === 'rode') { const D = Math.hypot(b.but[0] - b.x, b.but[1] - b.z); if (loin > 14 && b.t < 0) b.but = [b.nx, b.nz]; if (D > .8 && b.t > -9) { const c = Math.atan2(b.x - b.but[0], b.z - b.but[1]); tourne(c, 4); allure = 1; if (!avance(b.cap, loin > 14 ? 4 : 1.3)) b.but = [b.x, b.z]; if (loin > 14) allure = 1.7; } else if (b.t < 0) { b.t = 2 + hasard() * 4; const a = hasard() * 6.28, r = hasard() * 7; b.but = [b.nx + Math.cos(a) * r, b.nz + Math.sin(a) * r]; }
      if (j.vivant && Math.abs(j.y - b.y) < 6 && Math.hypot(j.x - b.nx, j.z - b.nz) < 34 && d < (nuit ? 19 : 15) && (d < 6 || vue(b.x, b.z, j.x, j.z, b.y))) { b.etat = 'guette'; b.t = .6 + hasard() * .9; dire({quoi: 'alerte', b, d}); } }
    else if (b.etat === 'guette') { if (!j.vivant || loin > 38 || d > 32 || Math.abs(j.y - b.y) > 7) { b.etat = 'rode'; b.t = 3; b.but = [b.nx, b.nz]; } else if (d > 7.5) { tourne(vers, 7); allure = 2; if (!avance(b.cap, 5.6)) b.cote = -b.cote; } else { const c = vers + b.cote * (d < 4 ? 2.1 : 1.35); tourne(b.t > .3 ? c : vers, 8); allure = 1.5; if (b.t > .3 && !avance(c, 3)) b.cote = -b.cote; if (b.t < 0) { if (attaque < 2 && d < 7 && Math.abs(j.y - b.y) < 1.6) { attaque++; b.etat = 'ramasse'; b.t = .62; dire({quoi: 'ramasse', b, d}); } else { b.t = .5 + hasard() * .8; if (hasard() < .4) b.cote = -b.cote; } } } }
    else if (b.etat === 'ramasse') { elan = Math.min(1, (.62 - b.t) / .35); if (b.t > .16) tourne(vers, 9); if (b.t < 0) { b.etat = 'bond'; b.t = .46; b.dx = -Math.sin(b.cap); b.dz = -Math.cos(b.cap); b.mordu = false; dire({quoi: 'bond', b, d}); } }
    else if (b.etat === 'bond') { elan = 2; avance(b.cap, VITESSE_BOND); if (!b.mordu && d < 1.5 && Math.abs(j.y - b.y) < 1.3) { b.mordu = true; if (j.esq <= 0) dire({quoi: 'morsure', b, d}); } if (b.t < 0) { b.etat = 'souffle'; b.t = 1 + hasard() * .5; } }
    else if (b.t < 0) { b.etat = 'guette'; b.t = .5 + hasard() * 1.1; } else if (b.etat === 'souffle') tourne(vers, 2);
    b.allure += (allure - b.allure) * Math.min(1, dt * 9); b.elan += (elan - b.elan) * Math.min(1, dt * (elan > 1 ? 22 : 14)); const y = solMonde(b.x, b.z, b.y); b.y += (y + (b.etat === 'bond' ? Math.sin(Math.max(0, b.t) / .46 * Math.PI) * .55 : 0) - b.y) * Math.min(1, dt * 14);
  }
}
/** Un coup de lame. Rend vrai si la bête en meurt. */
export function frapper(b: Bete, dx: number, dz: number, degats: number) { b.pv -= degats; b.touche = 1; const l = Math.hypot(dx, dz) || 1, [x, z] = bougerMonde(b.x, b.z, b.x + dx / l * .8, b.z + dz / l * .8, b.y, .45); b.x = x; b.z = z; if (b.pv <= 0) { b.etat = 'mort'; b.elan = 0; return true; } if (b.etat !== 'bond') { b.etat = 'blesse'; b.t = .42; b.elan = 0; } return false; }

// L'intérieur : cuivre, rivets, lampe chaude. Accroché à la caméra, il épouse le format de l'écran.
import * as THREE from 'three';
import { Kit, halo, lumineux, peinture } from './kit';

const Z = -1.25;
export class Cabine {
  groupe = new THREE.Group();
  private bas = new THREE.Group(); private pupitre = new THREE.Group(); private haut = new THREE.Group(); private cotes: THREE.Group[]; private lampe = new THREE.Group();
  private levier: THREE.Group; private aiguilles: THREE.Object3D[] = [];
  private sonar: CanvasRenderingContext2D; private texS: THREE.CanvasTexture; private lampeC = new THREE.Color('#ff9a48'); private mats: THREE.ShaderMaterial[];
  private hh = 0.5;
  tire = 0; retrait = 0;
  private reflet = new THREE.Color('#7fa8c8'); private base = new THREE.Color('#7fa8c8');
  /** Le monde choisi éclaire le cuivre : la lumière froide de la vitre prend sa couleur. */
  eclairer(lueur: string, part: number) { this.but.set(lueur).lerp(this.base, 0.5).multiplyScalar(0.82); this.reflet.lerp(this.but, part); for (const m of this.mats) m.uniforms.uSoleil.value.copy(this.reflet); }
  private but = new THREE.Color();
  constructor() {
    const fait = (f: (k: Kit) => void, lp: THREE.Vector3, portee: number) => { const k = new Kit(3, true); f(k); const m = peinture({ soleil: new THREE.Color('#7fa8c8'), ombre: new THREE.Color('#2b2148'), lisere: new THREE.Color('#2a3c58'), dir: new THREE.Vector3(0.1, 0.7, -0.7), lampe: lp, lampeCouleur: this.lampeC, portee, brume: 0 }); return { g: k.fermer(m, lumineux()), m }; };
    const cu = '#b87340', cu2 = '#8a5230', la = '#d8a860', fer = '#4a4660';
    // Le pupitre : plan local xy tourné vers le pilote, +z sort du panneau.
    this.pupitre.position.set(0, -0.05, 0.05); this.pupitre.rotation.x = -0.62;
    const b = fait((k) => {
      k.boite(4.2, 0.03, 0.09, 0, 0.055, -0.05, la, { grain: 0.04 }); k.boite(4.2, 0.02, 0.06, 0, 0.032, -0.03, cu2);
      for (let i = -20; i <= 20; i++) k.boule(0.009, i * 0.1 + 0.05, 0.055, 0, '#f0cc88', 0);
      k.tube(0.035, 0.03, 0.085, -0.3, 0.07, -0.04, '#ffb020', 8); k.tube(0.04, 0.038, 0.024, -0.3, 0.15, -0.04, '#fff4dc', 8); k.anneau(0.026, 0.007, -0.26, 0.115, -0.04, '#e8d8b0', {}, 8);
    }, new THREE.Vector3(-0.3, 0.5, 0.25), 1.5);
    const pu = fait((k) => {
      k.boite(4.2, 0.27, 0.03, 0, 0, -0.015, '#5b3a34', { grain: 0.04 });
      for (const x of [-1.5, -1.1, -0.72, -0.33, 0, 0.29, 0.83, 1.2, 1.6]) { k.boite(0.012, 0.27, 0.012, x, 0, 0.004, cu2); for (const y of [-0.1, 0.1]) k.boule(0.008, x + 0.03, y, 0.004, la, 0); }
      for (const x of [-0.6, -0.445, 0.4]) { k.anneau(0.063, 0.012, x, 0.02, 0.008, la, {}, 18); }
      for (let i = 0; i < 5; i++) { k.boite(0.026, 0.026, 0.012, 0.505 + i * 0.036, 0.05, 0.004, ['#ff6a4a', '#ffd060', '#7ae0a0', '#ffd060', '#6ac0ff'][i], { lueur: true }); k.boite(0.014, 0.034, 0.02, 0.505 + i * 0.036, -0.01, 0.006, '#c8c8d8', { rx: i % 2 ? 0.5 : -0.5 }); }
      k.boite(0.1, 0.2, 0.02, 0.745, 0, 0.004, fer); k.boite(0.02, 0.15, 0.01, 0.745, 0, 0.016, '#15121f');
      for (let i = 0; i < 6; i++) k.boite(0.09, 0.008, 0.01, -0.9, 0.055 - i * 0.022, 0.004, '#201428');
    }, new THREE.Vector3(-0.3, 0.42, 0.45), 1.45);
    const h = fait((k) => { k.boite(4.2, 0.09, 0.16, 0, 0.02, 0, cu2, { grain: 0.05 }); k.boite(4.2, 0.022, 0.18, 0, -0.03, 0, cu); for (let i = -20; i <= 20; i++) k.boule(0.011, i * 0.1, 0.0, 0.085, '#f0cc88', 0); for (const x of [-0.5, 0.35]) k.tube(0.02, 0.02, 1.1, x - 0.5, 0.0, 0.1, cu, 6, { rz: -Math.PI / 2, rx: 0 }); }, new THREE.Vector3(-0.3, -0.25, 0.25), 1.2);
    // Les montants : tôle sombre en retrait, gorge, puis un jonc de laiton qui borde la vitre. Le clair suit le bord, jamais la surface.
    const c = [-1, 1].map((s) => fait((k) => {
      for (let i = -7; i <= 7; i++) {
        const y = i * 0.09, x = s * (i * i * -0.0019), rz = s * i * 0.042;
        k.boite(0.1, 0.094, 0.03, x + s * 0.05, y, 0, '#6a3d3c', { rz, grain: 0.05 });
        k.boite(0.03, 0.094, 0.045, x - s * 0.006, y, 0.008, '#96593a', { rz, grain: 0.05 });
        k.boite(0.009, 0.096, 0.05, x - s * 0.026, y, 0.01, '#e0b068', { rz, grain: 0.03 });
        if (i % 2 === 0) { k.boite(0.13, 0.013, 0.05, x + s * 0.035, y, 0.004, '#4c2b34', { rz, grain: 0.03 }); k.boule(0.0085, x - s * 0.005, y + 0.045, 0.034, '#f0cc88', 0); }
      }
    }, new THREE.Vector3(s < 0 ? 0.6 : -1.1, 0.3, 0.2), s < 0 ? 1.15 : 1.75));
    this.cotes = c.map((x) => x.g);
    const l = fait((k) => { k.bloc(0.006, 0.16, 0.006, 0, 0.05, 0, fer); k.cone(0.06, 0.05, 0, 0.025, 0, cu, 8); k.tube(0.045, 0.045, 0.012, 0, -0.075, 0, cu, 8); k.boule(0.036, 0, -0.022, 0, '#ffe09a', 1, { lueur: true }); for (let i = 0; i < 4; i++) k.bloc(0.006, 0.1, 0.006, Math.sin(i * 1.571 + 0.7) * 0.043, -0.07, Math.cos(i * 1.571 + 0.7) * 0.043, cu2); }, new THREE.Vector3(0, -0.02, 0.05), 0.4);
    this.lampe.add(l.g); const hl = halo('#ff9a48', 0.7, 0.34); hl.position.y = -0.02; this.lampe.add(hl);
    const lv = fait((k) => { k.boite(0.018, 0.018, 0.1, 0, 0, 0.05, '#c8c8d8'); k.boule(0.026, 0, 0, 0.115, '#e04a3a', 1); }, new THREE.Vector3(-0.3, 0.3, 0.2), 1.4);
    this.levier = lv.g; this.levier.position.set(0.745, 0, 0.01);
    this.mats = [b.m, pu.m, h.m, ...c.map((x) => x.m), l.m, lv.m];
    const cv = document.createElement('canvas'); cv.width = cv.height = 44; this.sonar = cv.getContext('2d')!;
    this.texS = new THREE.CanvasTexture(cv); this.texS.magFilter = this.texS.minFilter = THREE.NearestFilter; this.texS.generateMipmaps = false;
    const ecran = new THREE.Mesh(new THREE.CircleGeometry(0.06, 20), new THREE.MeshBasicMaterial({ map: this.texS })); ecran.position.set(-0.445, 0.02, 0.006);
    this.bas.add(b.g, this.pupitre); this.pupitre.add(pu.g, this.levier, ecran);
    for (const x of [-0.6, 0.4]) {
      const f = new THREE.Mesh(new THREE.CircleGeometry(0.058, 16), new THREE.MeshBasicMaterial({ color: '#f0dcb0' })); f.position.set(x, 0.02, 0.005);
      const a = new THREE.Mesh(new THREE.PlaneGeometry(0.008, 0.045).translate(0, 0.02, 0.004), new THREE.MeshBasicMaterial({ color: '#c0382c' })); f.add(a); this.aiguilles.push(a); this.pupitre.add(f);
    }
    this.groupe.add(this.bas, this.haut, ...this.cotes, this.lampe); this.haut.add(h.g);
  }
  cadrer(fov: number, aspect: number) {
    const hh = Math.tan((fov * Math.PI) / 360) * -Z, hw = hh * aspect; this.hh = hh;
    const e = Math.min(1, hw / 0.72);
    this.bas.scale.setScalar(e); this.bas.position.set(0, -hh + 0.105 * e, Z); this.haut.position.set(0, hh + 0.01, Z);
    this.cotes[0].position.set(-hw + 0.022 * e, 0, Z); this.cotes[1].position.set(hw - 0.022 * e, 0, Z); this.lampe.position.set(-hw * 0.24, hh - 0.14, Z + 0.1); this.lampe.visible = aspect > 1.2;
  }
  /** cap : angle regardé ; echos : angles des globes visibles ; part : position dans la rangée, 0 à 1. Ne jamais y mettre la part de secrets trouvés, elle dirait combien il en manque. */
  animer(t: number, echos: number[], cap: number, part: number) {
    this.lampe.rotation.z = Math.sin(t * 0.9) * 0.07; this.lampe.rotation.x = Math.sin(t * 0.7) * 0.04;
    this.groupe.position.set(Math.sin(t * 0.33) * 0.004, Math.sin(t * 0.5) * 0.006, 0);
    this.lampeC.set('#ffab62').multiplyScalar(0.34 + Math.sin(t * 11) * 0.03 + Math.sin(t * 4.1) * 0.05);
    this.levier.rotation.x = -0.75 + this.tire * 1.5;
    this.aiguilles[0].rotation.z = 2.1 - part * 4.2 + Math.sin(t * 2.2) * 0.03; this.aiguilles[1].rotation.z = Math.sin(t * 0.5) * 0.5 - this.tire * 1.6;
    this.bas.visible = this.haut.visible = this.retrait < 0.98; const d = this.retrait * this.hh * 0.9;
    this.bas.position.y = -this.hh + 0.105 * this.bas.scale.x - d; this.haut.position.y = this.hh + 0.01 + d; this.lampe.position.y = this.hh - 0.14 + d;
    const c = this.sonar, n = 44, m = 22; c.fillStyle = '#04241e'; c.fillRect(0, 0, n, n); c.strokeStyle = '#1a6a50'; for (const r of [7, 14, 20]) { c.beginPath(); c.arc(m, m, r, 0, 7); c.stroke(); }
    const b = (t * 1.3) % 6.283; c.fillStyle = 'rgba(90,255,180,.28)'; c.beginPath(); c.moveTo(m, m); c.arc(m, m, 21, b - 1.571 - 0.6, b - 1.571); c.fill();
    echos.forEach((a) => { const q = a - cap, age = (((b - q) % 6.283) + 6.283) % 6.283; c.fillStyle = age < 1.4 ? '#c8ffe0' : '#3fc088'; c.fillRect(Math.round(m + Math.sin(q) * 14) - 1, Math.round(m - Math.cos(q) * 14) - 1, 3, 3); });
    this.texS.needsUpdate = true;
  }
}

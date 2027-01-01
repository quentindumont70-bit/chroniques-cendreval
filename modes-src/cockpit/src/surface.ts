// La surface : l'île de Valbrume au crépuscule, et autour d'elle une île par monde que le joueur connaît.
// C'est à la fois l'écran d'arrivée et la carte. Un monde caché n'y laisse rien : ni île, ni place réservée.
import * as THREE from 'three';
import { CENTRE, CITADELLE, lit, place, relief, vague } from './lieux';
import { GLSL_AIR, Kit, RECUL, halo, hasard, lumineux, peinture } from './kit';

export const VALBRUME = new THREE.Vector3(CENTRE[0], 0, CENTRE[1]);
export const placeDe = (id: string) => { const [x, z] = place(id); return new THREE.Vector3(x, 0, z); };

const borne = THREE.MathUtils.clamp;
export interface Ile { id: string; pos: THREE.Vector3; groupe: THREE.Group; leve: number; secret: boolean }

export class Surface {
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(42, 1, 0.05, 220);
  private dome: THREE.ShaderMaterial; private mer: THREE.ShaderMaterial; private brumes: THREE.ShaderMaterial;
  private oiseaux: THREE.InstancedMesh; private ailes: THREE.InstancedMesh;
  private barque: THREE.Group; private lanterne = halo('#ffb050', 3.4, 0.6);
  private eclats: Record<string, THREE.Object3D> = {};
  private cap = { r: 14.5, a: Math.PI / 2 }; private but = { r: 14.5, a: Math.PI / 2 };
  /** Part des profondeurs déjà découverte : une ombre passe sous l'eau. Rien quand rien n'a été trouvé. */
  presence = 0;
  /** Effets légers : ni brumes, ni oiseaux. */
  alleger(oui: boolean) { this.voiles.visible = this.oiseaux.visible = this.ailes.visible = !oui; }
  private voiles!: THREE.Object3D;
  constructor() {
    this.dome = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uT: { value: 0 } },
      vertexShader: `varying vec3 vP; void main(){ vP=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
      fragmentShader: `varying vec3 vP; uniform float uT; ${GLSL_AIR}
        float g(vec2 p){ return fract(sin(dot(floor(p),vec2(12.9898,78.233)))*43758.5453); }
        float b(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(g(i),g(i+vec2(1.,0.)),f.x),mix(g(i+vec2(0.,1.)),g(i+1.),f.x),f.y); }
        void main(){ vec3 d=normalize(vP); vec3 c=air(d); float h=d.y;
          vec2 q=d.xz/max(h+.22,.05); float n=b(q*1.6+uT*.012)*.55+b(q*3.7-uT*.02)*.3+b(q*8.+uT*.01)*.15;
          float nu=smoothstep(.50,.72,n)*smoothstep(.015,.10,h)*(1.-smoothstep(.42,.75,h)); nu=floor(nu*3.+.5)/3.;
          vec3 cn=mix(vec3(1.,.62,.45),vec3(.40,.28,.56),smoothstep(.02,.30,h)); c=mix(c,cn,nu*.62);
          vec3 l=normalize(vec3(.42,.34,-.85)); float m=dot(d,l); c+=vec3(.95,.78,.62)*pow(max(m,0.),90.)*.35; float disque=smoothstep(.9962,.9966,m); vec3 lune=vec3(1.,.95,.82)-.13*step(.55,b(d.xy*62.)); c=mix(c,lune,disque);
          vec3 e=floor(d*150.); float s=fract(sin(dot(e,vec3(12.9,78.2,37.7)))*43758.5); c+=step(.9965,s)*smoothstep(.16,.45,h)*(1.-nu)*(1.-disque)*(.55+.45*sin(uT*2.+s*900.));
          gl_FragColor=vec4(c,0.); }` });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 20), this.dome); dome.renderOrder = -10; dome.frustumCulled = false; this.scene.add(dome);

    this.mer = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uIles: { value: Array.from({ length: 24 }, () => new THREE.Vector4(0, 0, 0, -1)) }, uBarque: { value: new THREE.Vector3() }, uP: { value: 0 }, uRecul: RECUL },
      vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `varying vec3 vW; uniform float uT,uP,uRecul; uniform vec4 uIles[24]; uniform vec3 uBarque; ${GLSL_AIR}
        void main(){ vec3 v=vW-cameraPosition; float z=length(v); vec3 d=v/z; vec2 p=vW.xz;
          float o=sin(p.x*1.3+uT*.55+sin(p.y*.8))*sin(p.y*2.1-uT*.4+sin(p.x*.5)); float f=sin(p.x*4.2-uT*.9+sin(p.y*2.6)*1.4)*sin(p.y*6.4+uT*.7);
          vec3 r=air(normalize(vec3(d.x+o*.06,abs(d.y)+.05,d.z))); float fr=pow(1.-clamp(-d.y,0.,1.),2.2);
          vec3 c=mix(vec3(.045,.17,.33),vec3(.07,.30,.44),smoothstep(-.4,.7,o)); c=mix(c,r*vec3(.80,.78,.98),fr*.78);
          float pres=0.; for(int i=0;i<5;i++){ float k=float(i)-2.; float x=p.x-k*6.5-sin(p.y*.22+uT*.13+k)*3.2; pres=max(pres,smoothstep(1.7,.4,abs(x))*smoothstep(30.,14.,abs(p.y-13.))); } c*=1.-pres*uP*.42;
          float lointain=smoothstep(46.*uRecul,14.*uRecul,z); c+=vec3(.40,.34,.36)*step(.80,f)*step(.05,o)*(.25+.75*fr)*lointain;
          vec3 l=normalize(vec3(.42,.34,-.85)); vec2 dl=normalize(l.xz), dv=normalize(v.xz); float lune=pow(max(dot(dl,dv),0.),160.); c+=vec3(1.,.72,.48)*lune*step(.25,f+o*.7)*.75/(uRecul*uRecul);
          float ec=0.; for(int i=0;i<24;i++){ vec4 q=uIles[i]; if(q.w<0.) continue; float t=length(p-q.xy)-q.z+sin(atan(p.y-q.y,p.x-q.x)*7.+uT*.6+float(i))*.13; ec=max(ec,step(abs(t-.12-.07*sin(uT*1.1+float(i))),.07)+.6*step(abs(t-.55-.18*sin(uT*.7+float(i)*2.)),.045)); }
          vec2 b=p-uBarque.xy; float db=length(b); ec=max(ec,step(abs(db-.62-.06*sin(uT*3.)),.05)*.8+.6*step(abs(db-1.05-fract(uT*.4)*.5),.035)*uBarque.z);
          c=mix(c,vec3(.92,.88,.98),ec*.75); c+=vec3(1.,.55,.20)*exp(-db*1.1)*.5;
          c=mix(c,air(vec3(d.x,.012,d.z)),smoothstep(40.*uRecul,96.*uRecul,z)); gl_FragColor=vec4(c,0.); }` });
    const eau = new THREE.PlaneGeometry(420, 420); eau.rotateX(-Math.PI / 2); const mer = new THREE.Mesh(eau, this.mer); mer.frustumCulled = false; this.scene.add(mer);
    this.valbrume();

    this.brumes = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 } },
      vertexShader: `varying vec2 vU; varying float vI; void main(){ vU=uv; vI=float(gl_InstanceID); gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 vU; varying float vI; uniform float uT; void main(){ vec2 p=vU*2.-1.; float x=p.x*5.+vI*7.+uT*.10; float bord=.45+.28*sin(x)+.18*sin(x*2.3+1.)+.1*sin(x*5.1); float a=step(abs(p.y),bord*(1.-p.x*p.x)*.85); a*=.30+.16*step(p.y,-.05); gl_FragColor=vec4(mix(vec3(.86,.55,.62),vec3(1.,.78,.66),step(.12,p.y)),a); }` });
    const br = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), this.brumes, 7), o = new THREE.Object3D(); br.frustumCulled = false; br.renderOrder = 4;
    [[-3.4, 3.2, -7.2, 6.5, 1], [4.2, 2.6, -6.8, 6, 0.9], [0.4, 4.4, -9.4, 9, 1.2], [-7, 1.2, -3, 4.6, 0.6], [7.8, 1, -4.2, 4.4, 0.6], [2.6, 5.6, -7.4, 4, 0.6], [-1.6, 6.6, -10, 5.5, 0.7]].forEach((b, i) => { o.position.set(b[0], b[1], b[2]); o.scale.set(b[3], b[4], 1); o.updateMatrix(); br.setMatrixAt(i, o.matrix); }); this.scene.add(br); this.voiles = br;

    const aile = new THREE.BufferGeometry(); aile.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, -0.05, 0, 0, 0.05, 0.24, 0, 0]), 3)); const mo = new THREE.MeshBasicMaterial({ color: '#241a3c', side: THREE.DoubleSide });
    this.oiseaux = new THREE.InstancedMesh(aile, mo, 14); this.ailes = new THREE.InstancedMesh(aile, mo, 14); this.oiseaux.frustumCulled = this.ailes.frustumCulled = false; this.scene.add(this.oiseaux, this.ailes);

    // La cloche de plongée, sur sa barge : la position du joueur sur la carte.
    const k = new Kit(9); k.bloc(0.62, 0.12, 1.05, 0, -0.02, 0, '#8a5230'); k.bloc(0.7, 0.05, 1.12, 0, 0.1, 0, '#c98a45'); k.tube(0.05, 0.05, 0.9, 0.24, 0.1, -0.34, '#6a4028', 5); k.boite(0.5, 0.05, 0.05, 0.03, 0.98, -0.34, '#6a4028');
    k.tube(0.2, 0.25, 0.34, 0, 0.18, 0.05, '#c9803f', 9); k.boule(0.2, 0, 0.52, 0.05, '#e0a058', 1); k.boule(0.09, 0, 0.36, 0.26, '#ffe09a', 0, { lueur: true }); k.anneau(0.1, 0.03, 0, 0.36, 0.25, '#f0cc88', {}, 10); k.boule(0.06, -0.2, 0.92, -0.34, '#ffd070', 0, { lueur: true });
    this.barque = k.fermer(this.terre(), lumineux()); this.barque.scale.setScalar(1.15); this.lanterne.position.set(0, 0.7, 0.2); this.barque.add(this.lanterne); this.scene.add(this.barque);
  }
  private terre(lampe?: { p: THREE.Vector3; c: string; r: number }) {
    return peinture({ air: true, brume: 0.0075, soleil: new THREE.Color('#ffd3a4'), ombre: new THREE.Color('#4b428e'), dir: new THREE.Vector3(-0.62, 0.62, 0.55), lampe: lampe?.p, lampeCouleur: lampe && new THREE.Color(lampe.c), portee: lampe?.r });
  }
  private valbrume() {
    // Le terrain est peint par facette selon la hauteur et la pente.
    const n = 92, t = 25, g = new THREE.PlaneGeometry(t, t, n, n); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, relief(p.getX(i), p.getZ(i)));
    const f = g.toNonIndexed(); f.deleteAttribute('uv'); f.computeVertexNormals(); const q = f.attributes.position, m = f.attributes.normal, col = new Float32Array(q.count * 3), c = new THREE.Color(), r = hasard(21);
    for (let i = 0; i < q.count; i += 3) {
      const x = (q.getX(i) + q.getX(i + 1) + q.getX(i + 2)) / 3, y = (q.getY(i) + q.getY(i + 1) + q.getY(i + 2)) / 3, z = (q.getZ(i) + q.getZ(i + 1) + q.getZ(i + 2)) / 3, pente = m.getY(i);
      c.set(y < 0.16 ? '#e2bf88' : y < 1.5 ? (vague(x * 1.1, z * 1.1) > 0.2 ? '#6aa545' : '#57953f') : y < 2.6 ? '#6b8a52' : '#7d76a8'); if (pente < 0.72 && y > 0.4) c.set(y > 2.2 ? '#6f689c' : '#8a6f6a'); if (y > 5.4 && pente > 0.55) c.set(Math.abs(y - CITADELLE.y) < 0.02 ? '#9a8fb4' : '#e6def4');
      if (y > 0.3 && y < 1.4 && Math.abs(x - lit(z) - 1.05 - Math.sin(z * 1.4) * 0.25) < 0.17 && z > -3.4) c.set('#d3a56b');
      c.multiplyScalar(0.93 + r() * 0.14); for (let j = 0; j < 3; j++) c.toArray(col, (i + j) * 3);
    }
    f.setAttribute('color', new THREE.BufferAttribute(col, 3)); const ile = new THREE.Group(); ile.position.copy(VALBRUME); this.scene.add(ile); ile.add(new THREE.Mesh(f, this.terre()));
    const k = new Kit(33), pose = (x: number, z: number) => Math.max(0.05, relief(x, z) - 0.06), MUR = '#cfc3e6', TOIT = '#3f4bb4';
    // La citadelle.
    const cx = CITADELLE.x, cz = CITADELLE.z, y = CITADELLE.y - 0.2;
    // Ses fondations : un soubassement taillé qui descend dans la roche, et un pied évasé sous chaque tour d'angle.
    k.bloc(3, 1.1, 2.3, cx, y - 0.78, cz, '#857aa6'); k.bloc(2.8, 0.14, 2.16, cx, y + 0.32, cz, '#a99bc4');
    for (const [x, z] of [[-1.25, 0.85], [1.25, 0.85], [-1.2, -0.8], [1.2, -0.8]]) k.tube(0.42, 0.58, 0.95, cx + x, y - 0.5, cz + z, '#9387b2', 8);
    for (const [x, z, t] of [[-1.85, 1.1, 0.3], [1.8, 1.2, 0.26], [-1.5, 1.5, 0.2], [1.95, 0.2, 0.28], [-1.95, -0.2, 0.3]]) k.boule(t, cx + x, CITADELLE.y + t * 0.1, cz + z, '#756c9c', 0);
    k.bloc(2.5, 1.35, 1.9, cx, y, cz, '#b9accf'); k.bloc(2.7, 0.16, 2.1, cx, y + 1.3, cz, MUR); for (let i = -4; i <= 4; i++) k.bloc(0.16, 0.18, 0.16, cx + i * 0.3, y + 1.44, cz + 0.98, MUR);
    for (const [x, z, h, e] of [[-1.25, 0.85, 1.9, 0.33], [1.25, 0.85, 1.75, 0.33], [-1.2, -0.8, 2.3, 0.3], [1.2, -0.8, 2.2, 0.3], [-0.45, -0.15, 3.3, 0.36], [0.45, -0.3, 2.8, 0.32], [0, -0.35, 4.3, 0.42]]) {
      k.tube(e, e * 1.12, h, cx + x, y, cz + z, MUR, 8); k.tube(e * 1.28, e * 1.05, 0.2, cx + x, y + h, cz + z, '#a99bc4', 8); k.cone(e * 1.34, e * 3, cx + x, y + h + 0.2, cz + z, TOIT, 8); k.boite(0.03, 0.42, 0.03, cx + x, y + h + e * 3 + 0.3, cz + z, '#e8c070');
      for (let i = 0; i < 3; i++) k.boite(0.1, 0.17, 0.05, cx + x, y + h * (0.45 + i * 0.2), cz + z + e * 1.08, '#ffd070', { lueur: true });
    }
    k.bloc(0.52, 0.8, 0.12, cx, y + 0.28, cz + 0.96, '#ffb050', { lueur: true }); k.boite(0.72, 0.12, 0.2, cx, y + 1.12, cz + 0.98, '#8d7fb0'); for (const s of [-1, 1]) k.boite(0.2, 0.55, 0.03, cx + s * 0.62, y + 0.9, cz + 0.98, '#b8323a');
    // Le chemin en lacets jusqu'à la porte.
    for (let i = 0; i < 96; i++) { const u = i / 95, z = -1 - u * 2.36, x = 0.14 + u * (cx - 0.14) + Math.sin(u * 12.57) * (1.15 - u * 0.75), b = relief(x, z); k.bloc(0.3, 0.3, 0.17, x, b - 0.24, z, b < 2.4 ? '#c99c6a' : i % 2 ? '#b39a9c' : '#9c8692'); }
    // Le parvis : dallé du bord de la falaise au seuil.
    for (let i = 0; i < 6; i++) k.bloc(0.62 + (i % 2) * 0.1, 0.1, 0.15, cx, CITADELLE.y - 0.04, cz + 1.08 + i * 0.15, i % 2 ? '#c4abab' : '#b39a9c');
    k.bloc(0.8, 0.14, 0.2, cx, CITADELLE.y - 0.02, cz + 1.14, '#a99bc4');
    // Le village, le pont, le seuil.
    const maison = (x: number, z: number, l: number, toit: string, ry: number) => { const b = pose(x, z); k.bloc(l, l * 0.72, l * 0.82, x, b, z, '#d8bd96', { ry }); k.cone(l * 0.84, l * 0.72, x, b + l * 0.7, z, toit, 4, { ry: ry + Math.PI / 4 }); k.bloc(l * 0.12, l * 0.5, l * 0.12, x + l * 0.22, b + l * 0.85, z, '#7a6a80'); for (const s of [-1, 1]) k.boite(l * 0.17, l * 0.22, 0.03, x + Math.sin(ry) * l * 0.42 + Math.cos(ry) * s * l * 0.22, b + l * 0.38, z + Math.cos(ry) * l * 0.42 - Math.sin(ry) * s * l * 0.22, '#ffd070', { ry, lueur: true }); };
    for (const [x, z, l, c2, ry] of [[-1.7, 3.2, 0.72, 0, 0.3], [-2.7, 2.6, 0.62, 1, 0.7], [-2.3, 4.2, 0.6, 1, 0.2], [-3.5, 3.7, 0.7, 0, 0.6], [-1.5, 4.9, 0.56, 0, 0], [-3.2, 5, 0.5, 1, 0.4], [2.3, 3.6, 0.66, 0, -0.4], [2.7, 4.8, 0.56, 1, -0.3], [-1.9, 1.9, 0.55, 0, 0.5]] as [number, number, number, number, number][]) maison(x, z, l, c2 ? '#6e3a62' : '#a4483c', ry);
    const px = lit(3.9); k.boite(1.7, 0.1, 0.42, px, 0.62, 3.9, '#b08a62'); for (const s of [-1, 1]) { k.boite(1.7, 0.16, 0.05, px, 0.74, 3.9 + s * 0.21, '#8f6a48'); k.bloc(0.16, 0.6, 0.5, px + s * 0.8, 0.05, 3.9, '#9a8fae'); }
    for (const s of [-1, 1]) { const x = 1.35 + s * 0.5, b = pose(x, 7.4); k.bloc(0.34, 1.5, 0.4, x, b, 7.4, '#a99bc4'); k.cone(0.34, 0.5, x, b + 1.5, 7.4, TOIT, 4, { ry: Math.PI / 4 }); k.boule(0.09, x, b + 1.05, 7.66, '#ffb050', 0, { lueur: true }); } k.boite(1.1, 0.24, 0.3, 1.35, pose(1.35, 7.4) + 1.35, 7.4, '#8d7fb0');
    // La tour du Guet, les pierres debout, la jetée.
    const tx = 4.6, tz = -2.3, tb = pose(tx, tz); k.tube(0.3, 0.42, 2.1, tx, tb, tz, '#b9accf', 7); k.tube(0.46, 0.34, 0.22, tx, tb + 2.1, tz, '#9789b4', 7); k.cone(0.46, 0.7, tx, tb + 2.3, tz, '#7a4664', 7);
    for (let i = 0; i < 9; i++) { const a = i * 0.698, x = -3.1 + Math.cos(a) * 0.62, z = -1.5 + Math.sin(a) * 0.62; k.bloc(0.12, 0.42 + (i % 3) * 0.12, 0.1, x, pose(x, z), z, '#9a94b4', { ry: -a }); }
    for (let i = 0; i < 6; i++) k.boite(0.42, 0.06, 0.24, 1.35, 0.2, 8.6 + i * 0.28, '#9a6b45', { ry: (i % 2) * 0.06 });
    // Les bois : denses à l'ouest, clairsemés ailleurs.
    const r2 = hasard(5); let nb = 0; for (let i = 0; i < 900 && nb < 150; i++) {
      const ouest = r2() < 0.62, x = ouest ? -6 + (r2() - 0.5) * 5 : (r2() - 0.5) * 19, z = ouest ? -1.4 + (r2() - 0.5) * 5 : (r2() - 0.5) * 19, h = relief(x, z);
      if (h < 0.42 || h > 2.7 || Math.abs(x - lit(z)) < 1.5 && z > -3 || Math.hypot(x + 2.5, z - 3.6) < 2.1 || Math.hypot(x - 2.5, z - 4.2) < 1 || Math.hypot(x + 3.1, z + 1.5) < 1 || Math.hypot(x - tx, z - tz) < 0.7) continue;
      const s = 0.5 + r2() * 0.5; nb++; if (r2() < 0.72) { const v = r2() < 0.5 ? '#2c6b52' : '#357a4c'; k.cone(s * 0.42, s * 0.9, x, h, z, v, 6); k.cone(s * 0.31, s * 0.75, x, h + s * 0.5, z, v, 6); } else { k.tube(0.04, 0.06, s * 0.6, x, h - 0.05, z, '#5b3a26', 5); k.boule(s * 0.4, x, h + s * 0.75, z, r2() < 0.5 ? '#c9713f' : '#7fae45', 1); }
    }
    ile.add(k.fermer(this.terre({ p: new THREE.Vector3(-2.2, 1.3, 3.8), c: '#ff9a40', r: 3.4 }), lumineux()));
    const feu = halo('#ff9a48', 5.4, 0.42); feu.position.set(-2.3, 1.3, 3.8); const fc = halo('#ffc070', 6.5, 0.34); fc.position.set(cx, y + 2.2, cz + 1); ile.add(feu, fc);
    // Un repère s'allume là où le joueur a vraiment ramené un éclat dans sa partie de Valbrume.
    for (const [id, x, z, h] of [['lac', 5, 0.6, 0.2], ['bois', -6.4, -1.8, relief(-6.4, -1.8)], ['tour', tx, tz, tb + 3]] as [string, number, number, number][]) { const e = new THREE.Group(), kk = new Kit(2); kk.boule(0.17, 0, 0.45, 0, '#d8fbff', 0, { lueur: true, sy: 1.7 }); e.add(kk.fermer(lumineux(), lumineux()), halo('#7fe8ff', 2.6, 0.7)); e.children[1].position.y = 0.6; e.position.set(x, h, z); e.visible = false; ile.add(e); this.eclats[id] = e; }
  }
  /** Éclats rapportés dans Valbrume, lus dans la partie du joueur. */
  montrerEclats(ids: readonly string[]) { for (const [id, e] of Object.entries(this.eclats)) e.visible = ids.includes(id); }
  /** La barge fait route vers ce monde. */
  naviguer(id: string, tout = false) {
    const p = placeDe(id).sub(VALBRUME); if (id === 'valbrume') p.set(1.35, 0, 11.4);
    const r = Math.max(11.6, p.length() - (id === 'valbrume' ? 0 : 3.1)); let a = Math.atan2(p.z, p.x) + (id === 'valbrume' ? 0 : 0.1);
    while (a - this.cap.a > Math.PI) a -= 6.2832; while (a - this.cap.a < -Math.PI) a += 6.2832; this.but = { r, a }; if (tout) this.cap = { ...this.but };
  }
  animer(t: number, dt: number, iles: Ile[]) {
    this.dome.uniforms.uT.value = this.mer.uniforms.uT.value = this.brumes.uniforms.uT.value = t; this.mer.uniforms.uP.value = this.presence;
    const q = this.mer.uniforms.uIles.value as THREE.Vector4[]; q.forEach((v, i) => { const l = iles[i]; if (!l || l.leve < 0.9 || l.id === 'valbrume') v.w = -1; else v.set(l.pos.x, l.pos.z, l.secret ? 0.75 : 2.05, 1); });
    const c = this.cap, da = this.but.a - c.a, dr = this.but.r - c.r, pas = Math.min(1, dt * 1.5), vit = Math.min(1, Math.abs(da) * 1.5 + Math.abs(dr) * 0.3);
    c.a += borne(da * pas, -dt * 0.75, dt * 0.75); c.r += borne(dr * pas, -dt * 9, dt * 9);
    const x = VALBRUME.x + Math.cos(c.a) * c.r, z = VALBRUME.z + Math.sin(c.a) * c.r; this.barque.position.set(x, 0.02 + Math.sin(t * 1.6) * 0.05, z);
    this.barque.rotation.set(Math.sin(t * 1.3) * 0.05, -c.a + (da < 0 ? Math.PI : 0) * Math.min(1, vit * 3) + 0.5 * (1 - vit), Math.sin(t * 1.1) * 0.06); this.mer.uniforms.uBarque.value.set(x, z, vit); this.lanterne.material.uniforms.uF.value = 0.5 + Math.sin(t * 7) * 0.05;
    const o = new THREE.Object3D(); for (let i = 0; i < 14; i++) { const a = -t * 0.22 + i * 0.16 + (i % 3) * 0.06, d = 5 + (i % 4) * 0.7, b = Math.sin(t * 7 + i * 1.7) * 0.7; o.position.set(0.6 + Math.cos(a) * d, 8.2 + Math.sin(i * 2.1) * 0.9 + Math.sin(t * 0.5 + i) * 0.2, -10 + Math.sin(a) * d); o.rotation.set(0, -a, b); o.updateMatrix(); this.oiseaux.setMatrixAt(i, o.matrix); o.rotation.set(0, -a + Math.PI, b); o.updateMatrix(); this.ailes.setMatrixAt(i, o.matrix); } this.oiseaux.instanceMatrix.needsUpdate = this.ailes.instanceMatrix.needsUpdate = true;
    for (const e of Object.values(this.eclats)) e.children[0].rotation.y = t;
  }
}

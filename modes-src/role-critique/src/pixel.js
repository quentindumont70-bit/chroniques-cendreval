// Chaîne de rendu pixel art : 3D basse résolution -> contours -> palette tramée -> agrandissement net + halo doux.
import * as THREE from 'three';

export const PALETTE = `07060d 0e0c1a 17142b 211d3f 2e2b57 3f4176 565f96 7686b4 9fb2d0 cfe0ec
120c0e 1e1311 2c1c18 3d2a22 54402f 6f5842 8f7658 b39a74 d3bf98
140b0c 22110f 351a14 4c2619 683620 874b2a a66637 c48a4e dcb06f f0d7a0
3a0c14 5a1216 8a1c1a b8341c dc5a1e f28a2a fbb847 ffe07a fff6c8
0c1a17 16302a 24482f 3f6e39 679645 9cc05a d2e48e
08222c 0d3b47 146069 1f9290 47c4b5 8eeedb d6fff2
1d0d28 35174a 562a72 834199 b05fb5 dd93d2 f9d0ec
6b3a35 955246 bd7659 dc9f78 f1c79f
1b1b22 2d2e37 454750 63666e 878b8f b0b4b0 dadcd2
8a4030 a8604a c97a52 78503a 5a4654 7a6472 3a4a3c 5c7458 87a07e 4a5f74 6d8ba0 a81d5c ff4f9a ffffff`.split(/\s+/).map(h => [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) / 255));

const toLin = c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
function oklab([r, g, b]) {
  r = toLin(r); g = toLin(g); b = toLin(b);
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b);
  const m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b);
  const s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + .4505937099 * s,
    .0259040371 * l + .7827717662 * m - .808675766 * s];
}

function paletteLUT() {
  const N = 32, data = new Uint8Array(N * N * N * 4), labs = PALETTE.map(oklab);
  for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) {
    const L = oklab([r / 31, g / 31, b / 31]);
    let best = 0, bd = 9;
    for (let i = 0; i < labs.length; i++) {
      const p = labs[i], d = (p[0] - L[0]) ** 2 * 1.1 + ((p[1] - L[1]) ** 2 + (p[2] - L[2]) ** 2) * 2.2;
      if (d < bd) { bd = d; best = i; }
    }
    const o = (g * N * N + b * N + r) * 4, c = PALETTE[best];
    data[o] = c[0] * 255; data[o + 1] = c[1] * 255; data[o + 2] = c[2] * 255; data[o + 3] = 255;
  }
  const t = new THREE.DataTexture(data, N * N, N);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
  return t;
}

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

export class PixelRenderer {
  constructor(canvas) {
    const r = this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping;
    r.setPixelRatio(1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.Camera();
    const u = v => ({ value: v });
    this.grade = new THREE.ShaderMaterial({
      vertexShader: VS, depthTest: false, depthWrite: false,
      uniforms: { tC: u(null), tD: u(null), tL: u(paletteLUT()), px: u(new THREE.Vector2()), near: u(.05), far: u(30), expo: u(1), tint: u(new THREE.Color(1, 1, 1)), flash: u(new THREE.Color(0, 0, 0)), fade: u(1) },
      fragmentShader: `varying vec2 vUv; uniform sampler2D tC,tD,tL; uniform vec2 px; uniform float near,far,expo,fade; uniform vec3 tint,flash;
      float dz(vec2 o){ float d=texture2D(tD,vUv+o*px).x; return near*far/(far-d*(far-near)); }
      float b2(vec2 a){ a=floor(a); return fract(a.x/2.+a.y*a.y*.75); }
      float b8(vec2 a){ return ((b2(a*.25)*.25+b2(a*.5))*.25+b2(a)); }
      vec3 srgb(vec3 c){ return mix(c*12.92, 1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055, step(.0031308,c)); }
      void main(){
        vec3 c=texture2D(tC,vUv).rgb;
        float z=dz(vec2(0.)), up=dz(vec2(0.,1.)), sx=min(dz(vec2(1.,0.)),dz(vec2(-1.,0.))), n=min(sx,min(up,dz(vec2(0.,-1.))));
        float e=smoothstep(.022,.05,(z-n)/n);           // contour : le voisin est nettement devant
        c*=1.-e*.72; c*=1.+(1.-e)*.34*smoothstep(.03,.08,(up-z)/z);   // l'arête du dessus prend la lumière
        c=(c*tint+flash)*expo;
        c=c*(1.+c*.12)/(1.+c*.62);                       // épaule douce
        vec3 s=srgb(c);
        float l=dot(s,vec3(.3,.59,.11));
        s=mix(vec3(l),s,1.06); s+=vec3(-.012,-.008,.03)*(1.-smoothstep(0.,.4,l));
        s*=fade;
        s+=(b8(gl_FragCoord.xy)-.5)*(.024+.014*smoothstep(.02,.3,l));
        vec3 q=floor(clamp(s,0.,1.)*31.+.5);
        gl_FragColor=texture2D(tL,vec2((q.b*32.+q.r+.5)/1024.,(q.g+.5)/32.));
      }` });
    this.bright = new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, uniforms: { tC: u(null) },
      fragmentShader: `varying vec2 vUv; uniform sampler2D tC; void main(){ vec3 c=min(texture2D(tC,vUv).rgb,vec3(6.)); float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.75,1.8,l),1.); }` });
    this.blur = new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, uniforms: { tC: u(null), d: u(new THREE.Vector2()) },
      fragmentShader: `varying vec2 vUv; uniform sampler2D tC; uniform vec2 d; void main(){ vec3 s=texture2D(tC,vUv).rgb*.227; 
        s+=(texture2D(tC,vUv+d*1.38).rgb+texture2D(tC,vUv-d*1.38).rgb)*.316; s+=(texture2D(tC,vUv+d*3.23).rgb+texture2D(tC,vUv-d*3.23).rgb)*.0703; gl_FragColor=vec4(s,1.); }` });
    this.final = new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, uniforms: { tP: u(null), tB: u(null), tB2: u(null), bloom: u(1), vig: u(1) },
      fragmentShader: `varying vec2 vUv; uniform sampler2D tP,tB,tB2; uniform float bloom,vig;
      void main(){ vec3 c=texture2D(tP,vUv).rgb; vec3 b=texture2D(tB,vUv).rgb*.22+texture2D(tB2,vUv).rgb*.4; b=b/(1.+b*.7);
        c=1.-(1.-c)*(1.-min(b*bloom*.62,vec3(.9)));
        vec2 q=vUv-.5; c*=1.-vig*smoothstep(.38,1.,length(q*vec2(1.05,1.)))*.62; gl_FragColor=vec4(c,1.); }` });
    this.targetH = 360;
  }
  resize(wCss, hCss, dpr) {
    const W = Math.max(2, Math.floor(wCss * dpr)), H = Math.max(2, Math.floor(hCss * dpr));
    this.scale = Math.max(1, Math.round(Math.min(H / this.targetH, W / 480)));
    const w = this.w = Math.ceil(W / this.scale), h = this.h = Math.ceil(H / this.scale);
    this.gl.setSize(w * this.scale, h * this.scale, false);
    const c = this.gl.domElement; c.style.width = w * this.scale / dpr + 'px'; c.style.height = h * this.scale / dpr + 'px';
    for (const k of ['A', 'P', 'b1', 'b1t', 'b2', 'b2t']) this[k]?.dispose();
    const N = THREE.NearestFilter, L = THREE.LinearFilter;
    this.A = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: N, magFilter: N, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
    this.P = new THREE.WebGLRenderTarget(w, h, { minFilter: N, magFilter: N, depthBuffer: false });
    const rt = d => new THREE.WebGLRenderTarget(Math.ceil(w / d), Math.ceil(h / d), { type: THREE.HalfFloatType, minFilter: L, magFilter: L, depthBuffer: false });
    this.b1 = rt(2); this.b1t = rt(2); this.b2 = rt(6); this.b2t = rt(6);
  }
  pass(mat, target) { this.quad.material = mat; this.gl.setRenderTarget(target); this.gl.render(this.qs, this.qc); }
  render(scene, cam) {
    const g = this.gl, G = this.grade.uniforms, B = this.blur.uniforms;
    g.setRenderTarget(this.A); g.render(scene, cam);
    G.tC.value = this.A.texture; G.tD.value = this.A.depthTexture; G.px.value.set(1 / this.w, 1 / this.h); G.near.value = cam.near; G.far.value = cam.far;
    this.pass(this.grade, this.P);
    this.bright.uniforms.tC.value = this.A.texture; this.pass(this.bright, this.b1);
    const bl = (src, tmp) => { B.tC.value = src.texture; B.d.value.set(1 / src.width, 0); this.pass(this.blur, tmp); B.tC.value = tmp.texture; B.d.value.set(0, 1 / src.height); this.pass(this.blur, src); };
    bl(this.b1, this.b1t);
    B.tC.value = this.b1.texture; B.d.value.set(1 / this.b2.width * .5, 0); this.pass(this.blur, this.b2);
    bl(this.b2, this.b2t); bl(this.b2, this.b2t);
    const F = this.final.uniforms; F.tP.value = this.P.texture; F.tB.value = this.b1.texture; F.tB2.value = this.b2.texture;
    this.pass(this.final, null);
  }
  // Portrait : même chaîne, sur une petite cible, relue vers un canvas 2D.
  portrait(scene, cam, size) {
    const keep = [this.A, this.P, this.w, this.h];
    const N = THREE.NearestFilter;
    this.A = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, minFilter: N, magFilter: N, depthTexture: new THREE.DepthTexture(size, size, THREE.UnsignedIntType) });
    this.P = new THREE.WebGLRenderTarget(size, size, { minFilter: N, magFilter: N, depthBuffer: false });
    const g = this.gl, G = this.grade.uniforms, av = [G.fade.value, G.expo.value, G.tint.value.clone(), G.flash.value.clone()]; // un portrait ne dépend pas de l'humeur de la scène
    G.fade.value = 1; G.expo.value = 1; G.tint.value.setRGB(1, 1, 1); G.flash.value.setRGB(0, 0, 0);
    g.setRenderTarget(this.A); g.render(scene, cam);
    G.tC.value = this.A.texture; G.tD.value = this.A.depthTexture; G.px.value.set(1 / size, 1 / size); G.near.value = cam.near; G.far.value = cam.far;
    this.pass(this.grade, this.P);
    [G.fade.value, G.expo.value] = av; G.tint.value.copy(av[2]); G.flash.value.copy(av[3]); const buf = new Uint8Array(size * size * 4); g.readRenderTargetPixels(this.P, 0, 0, size, size, buf);
    const cv = document.createElement('canvas'); cv.width = cv.height = size; const x = cv.getContext('2d'), im = x.createImageData(size, size);
    for (let y = 0; y < size; y++) im.data.set(buf.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4);
    x.putImageData(im, 0, 0);
    this.A.dispose(); this.P.dispose(); [this.A, this.P, this.w, this.h] = keep; g.setRenderTarget(null);
    return cv;
  }
}

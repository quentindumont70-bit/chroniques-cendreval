/**
 * Finition HD facultative : anticrénelage, halo large des sources, rais de contre-jour (haut de gamme), étalonnage et vignette.
 * À utiliser À LA PLACE de depth-grade.ts en mode « haute définition ». Le mode pixel existant marche tel quel avec SEUIL_GRADE.
 */
import * as T from 'three';
const V = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export type Finition = {render: (s: T.Scene, c: T.PerspectiveCamera) => void; setSize: (w: number, h: number) => void; pixel: (n: number) => void; dispose: () => void};
export function creerFinition(r: T.WebGLRenderer, o: {msaa?: number; rais?: boolean; astre: T.Vector3}): Finition {
  const H = {type: T.HalfFloatType, depthBuffer: false} as const, S = new T.WebGLRenderTarget(4, 4, {type: T.HalfFloatType, samples: o.msaa ?? 4}), a = new T.WebGLRenderTarget(4, 4, H), b = new T.WebGLRenderTarget(4, 4, H), c = new T.WebGLRenderTarget(4, 4, H), d = new T.WebGLRenderTarget(4, 4, H);
  const mk = (f: string, u: Record<string, T.IUniform>, tone = false) => new T.ShaderMaterial({vertexShader: V, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: tone});
  const seuil = mk('varying vec2 u; uniform sampler2D t; uniform vec2 p; void main(){ vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i & 1), float(i >> 1)) - .5; vec3 s = min(texture2D(t, u + o * p * 2.0).rgb, vec3(6.0)); c += s; } c *= .25; float l = dot(c, vec3(.3, .59, .11)); gl_FragColor = vec4(c * smoothstep(.62, 1.5, l), 1.0); }', {t: {value: null}, p: {value: new T.Vector2()}});
  const flou = mk('varying vec2 u; uniform sampler2D t; uniform vec2 p; void main(){ vec3 c = texture2D(t, u).rgb * .227; c += (texture2D(t, u + p * 1.385).rgb + texture2D(t, u - p * 1.385).rgb) * .316; c += (texture2D(t, u + p * 3.23).rgb + texture2D(t, u - p * 3.23).rgb) * .0703; gl_FragColor = vec4(c, 1.0); }', {t: {value: null}, p: {value: new T.Vector2()}});
  const fin = mk(/* glsl */`varying vec2 u; uniform sampler2D t, h1, h2; uniform vec3 as; uniform float rais, px; uniform vec2 taille; float L(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
    void main(){ vec2 q = u; if (px > 0.0) { vec2 g = floor(taille / px); q = (floor(u * g) + .5) / g; } vec3 c = texture2D(t, q).rgb; c += texture2D(h1, q).rgb * .34 + texture2D(h2, q).rgb * .42;
      if (rais > 0.0 && as.z > 0.0) { vec2 v = (as.xy - q) / 20.0; float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.2))) * 43758.5), w = 1.0; vec3 s = vec3(0.0); vec2 z = q + v * j; for (int i = 0; i < 20; i++) { s += min(texture2D(h2, z).rgb, vec3(1.0)) * w; w *= .94; z += v; } c += s * .026 * as.z * rais * vec3(.8, .88, 1.1); }
      c = toneMapping(c); c = linearToOutputTexel(vec4(c, 1.0)).rgb; float l = L(c);
      // ombres vers l'indigo, lumières gardées neutres, noirs jamais bouchés
      c = mix(c, c * vec3(.92, .96, 1.12), (1.0 - smoothstep(.05, .5, l)) * .5); c += vec3(.012, .015, .034) * pow(1.0 - min(l, 1.0), 4.0); l = L(c); c = mix(vec3(l), c, 1.06); c = mix(c, c * c * (3.0 - 2.0 * c), .3);
      vec2 k = (u - .5) * vec2(1.1, 1.0); c *= 1.0 - .55 * smoothstep(.18, .75, dot(k, k) * 1.6);
      float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5; if (px > 0.0) { c = floor(c * 26.0 + .5 + n * .35) / 26.0; } else c += n / 255.0; gl_FragColor = vec4(c, 1.0); }`,
    {t: {value: S.texture}, h1: {value: a.texture}, h2: {value: c.texture}, as: {value: new T.Vector3()}, rais: {value: o.rais ? 1 : 0}, px: {value: 0}, taille: {value: new T.Vector2()}}, true);
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), seuil), sc = new T.Scene(), oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), v = new T.Vector3(); q.frustumCulled = false; sc.add(q);
  const passe = (m: T.ShaderMaterial, cible: T.WebGLRenderTarget | null) => { q.material = m; r.setRenderTarget(cible); r.render(sc, oc); };
  const brouille = (x: T.WebGLRenderTarget, y: T.WebGLRenderTarget) => { flou.uniforms.t.value = x.texture; flou.uniforms.p.value.set(1 / x.width, 0); passe(flou, y); flou.uniforms.t.value = y.texture; flou.uniforms.p.value.set(0, 1 / x.height); passe(flou, x); };
  return {
    render(s, cam) {
      const ms = r.shadowMap.autoUpdate; r.setRenderTarget(S); r.render(s, cam); r.shadowMap.autoUpdate = false;
      seuil.uniforms.t.value = S.texture; seuil.uniforms.p.value.set(1 / S.width, 1 / S.height); passe(seuil, a); brouille(a, b); flou.uniforms.t.value = a.texture; flou.uniforms.p.value.set(0, 0); passe(flou, c); brouille(c, d); brouille(c, d);
      v.copy(o.astre).multiplyScalar(300).add(cam.position).project(cam); cam.getWorldDirection(oc.userData.d ??= new T.Vector3()); const face = Math.max(0, (oc.userData.d as T.Vector3).dot(o.astre)); fin.uniforms.as.value.set(v.x * .5 + .5, v.y * .5 + .5, Math.pow(face, 2.5)); passe(fin, null); r.shadowMap.autoUpdate = ms;
    },
    setSize(w, h) { S.setSize(w, h); a.setSize(w >> 2, h >> 2); b.setSize(w >> 2, h >> 2); c.setSize(w >> 4, h >> 4); d.setSize(w >> 4, h >> 4); fin.uniforms.taille.value.set(w, h); },
    pixel(n) { fin.uniforms.px.value = n; },
    dispose() { for (const x of [S, a, b, c, d]) x.dispose(); for (const m of [seuil, flou, fin]) m.dispose(); q.geometry.dispose(); },
  };
}

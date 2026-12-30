/**
 * Rendu « peint ». La scène est vraiment calculée en petite définition (environ 360 lignes), puis chaque pixel est ramené
 * à la palette commune avec un tramage ordonné et un trait de contour. C'est à la fois le style et l'économie :
 * une image de téléphone passe de 1,3 million de pixels à 280 000.
 */
import * as T from 'three';
import {REGLAGES_VALLEE as RV} from './reglages-vallee.ts';
import {tablePalette} from './rampes.ts';
const V = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export type Peinture = {render: (s: T.Scene, c: T.PerspectiveCamera) => void; setSize: (w: number, h: number) => void; eclat: (v: number, c?: string) => void; dispose: () => void; taille: () => [number, number]};
export function creerPeinture(r: T.WebGLRenderer, o: {lignes?: number; msaa?: number} = {}): Peinture {
  const S = new T.WebGLRenderTarget(4, 4, {type: T.HalfFloatType, samples: o.msaa ?? 4, magFilter: T.NearestFilter, minFilter: T.NearestFilter}); S.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
  const H = {type: T.HalfFloatType, depthBuffer: false} as const, a = new T.WebGLRenderTarget(4, 4, H), b = new T.WebGLRenderTarget(4, 4, H), lut = tablePalette();
  const mk = (f: string, u: Record<string, T.IUniform>, tone = false) => new T.ShaderMaterial({vertexShader: V, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: tone});
  const flou = mk('varying vec2 u; uniform sampler2D t; uniform vec2 p; uniform float s; void main(){ vec3 c = vec3(0.0); float w = 0.0; for (int i = -4; i <= 4; i++) { float k = exp(-float(i * i) * .12); vec3 e = min(texture2D(t, u + p * float(i) * 1.5).rgb, vec3(5.0)); if (s > 0.0) e *= smoothstep(1.0, 1.9, max(e.r, max(e.g, e.b))); c += e * k; w += k; } gl_FragColor = vec4(c / w, 1.0); }', {t: {value: null}, p: {value: new T.Vector2()}, s: {value: 0}});
  const fin = mk(/* glsl */`varying vec2 u; uniform sampler2D t, h, z, lut; uniform vec2 taille; uniform float kP, trame, trait; uniform float pres, loin, eclat; uniform vec3 teinte;
    float P(vec2 q){ float d = texture2D(z, q).r; return pres * loin / (loin - d * (loin - pres)); }
    void main(){ vec2 g = floor(gl_FragCoord.xy / kP), q = (g + .5) / taille, e = 1.0 / taille; vec3 c = texture2D(t, q).rgb + texture2D(h, q).rgb * .55;
      // contour : seulement du côté de l'objet le plus proche, jamais sur les lointains
      float d = P(q), m = max(max(P(q + vec2(e.x, 0.0)), P(q - vec2(e.x, 0.0))), max(P(q + vec2(0.0, e.y)), P(q - vec2(0.0, e.y)))), ct = smoothstep(.18, .5, (m - d) / d) * (1.0 - smoothstep(16.0, 55.0, d));
      c = toneMapping(c); c = mix(c, c * vec3(.3, .28, .5), ct * .8 * trait); c = mix(c, teinte, eclat); c = linearToOutputTexel(vec4(c, 1.0)).rgb;
      float l = dot(c, vec3(.299, .587, .114)); c = mix(vec3(l), c, 1.16); vec2 k = u - .5; c *= 1.0 - .28 * smoothstep(.2, .62, dot(k, k) * 1.5);
      vec3 i = floor(clamp(c, 0.0, 1.0) * 31.0 + .5); vec2 w = vec2((i.b * 32.0 + i.r + .5) / 1024.0, (i.g + .5) / 64.0); vec4 v = texture2D(lut, w + vec2(0.0, .5));
      // matrice de Bayer 4 × 4, calculée
      ivec2 y = ivec2(g) & 3; int x0 = y.x ^ y.y; float by = (float(((x0 & 1) << 3) | ((y.y & 1) << 2) | ((x0 & 2)) | ((y.y & 2) >> 1)) + .5) / 16.0;
      gl_FragColor = vec4(by < v.a * trame ? v.rgb : texture2D(lut, w).rgb, 1.0); }`,
    {t: {value: S.texture}, h: {value: a.texture}, z: {value: S.depthTexture}, lut: {value: lut}, taille: {value: new T.Vector2()}, kP: {value: 1}, trame: {value: RV.tramage}, trait: {value: RV.contour}, pres: {value: .06}, loin: {value: 420}, eclat: {value: 0}, teinte: {value: new T.Color('#fff2b8')}}, true);
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), fin), sc = new T.Scene(), oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); q.frustumCulled = false; sc.add(q);
  const passe = (m: T.ShaderMaterial, c: T.WebGLRenderTarget | null) => { q.material = m; r.setRenderTarget(c); r.render(sc, oc); };
  return {
    render(s, c) { const ms = r.shadowMap.autoUpdate; r.setRenderTarget(S); r.render(s, c); r.shadowMap.autoUpdate = false; flou.uniforms.t.value = S.texture; flou.uniforms.s.value = 1; flou.uniforms.p.value.set(1 / a.width, 0); passe(flou, b); flou.uniforms.t.value = b.texture; flou.uniforms.s.value = 0; flou.uniforms.p.value.set(0, 1 / a.height); passe(flou, a); fin.uniforms.pres.value = c.near; fin.uniforms.loin.value = c.far; passe(fin, null); r.shadowMap.autoUpdate = ms; },
    /** w et h en vrais pixels. Un pixel peint couvre toujours k × k pixels entiers : aucun n'est plus gros que son voisin. */
    setSize(w, h) { const k = Math.max(1, Math.round(Math.min(w, h) / (o.lignes ?? RV.lignes))), m = Math.ceil(w / k), n = Math.ceil(h / k); fin.uniforms.kP.value = k; S.setSize(m, n); a.setSize(m >> 1, n >> 1); b.setSize(m >> 1, n >> 1); fin.uniforms.taille.value.set(m, n); },
    eclat(v, c) { fin.uniforms.eclat.value = v; if (c) fin.uniforms.teinte.value.set(c); }, taille: () => [S.width, S.height],
    dispose() { S.depthTexture?.dispose(); for (const x of [S, a, b]) x.dispose(); flou.dispose(); fin.dispose(); lut.dispose(); q.geometry.dispose(); },
  };
}

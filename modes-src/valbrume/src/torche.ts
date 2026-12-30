/** Flamme de torche tenue en main : une carte dessinée par le shader, à accrocher au modèle, et l'intensité qui vacille avec elle. */
import * as T from 'three';
export function creerFlamme(bruit: T.Texture, uTemps: T.IUniform<number>) {
  const m = new T.ShaderMaterial({transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: {uTemps, bruit: {value: bruit}, uPenche: {value: 0}},
    vertexShader: 'uniform float uPenche; varying vec2 vU; void main(){ vU = uv; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += vec2(position.x * .27 + uPenche * uv.y * uv.y, uv.y * .46 - .07); gl_Position = projectionMatrix * c; }',
    fragmentShader: `uniform float uTemps; uniform sampler2D bruit; varying vec2 vU; void main(){ vec2 G = vec2(22.0, 36.0), p = (floor(vU * G) + .5) / G; float n = texture2D(bruit, vec2(p.x * .3, p.y * .28 - uTemps * .42)).r - .5, n2 = texture2D(bruit, vec2(p.x * .9 + .4, p.y * .6 - uTemps * .8)).r - .5;
      float x = (p.x - .5) * 2.0 + (n * 1.9 + n2 * .9) * p.y, w = .66 * pow(1.0 - p.y, .7) * smoothstep(-.08, .2, p.y), f = 1.0 - abs(x) / max(w, .001); f -= smoothstep(.45, .7, n2 + .5) * p.y * .9;
      // étincelles détachées
      vec2 e = vec2(p.x * 11.0, p.y * 17.0 - uTemps * 5.0), c = floor(e); float h = fract(sin(dot(c, vec2(12.98, 78.23))) * 43758.5); bool et = h > .955 && p.y > .4 && p.y < .95 && abs(p.x - .5) < .3;
      if (f < 0.0 && !et) discard; vec3 k = mix(vec3(1.0, .16, .02), vec3(1.7, .62, .08), step(.2, f)); k = mix(k, vec3(2.4, 1.7, .6), step(.46 + p.y * .4, f)); if (f < 0.0) k = vec3(1.8, .7, .1); gl_FragColor = vec4(k, .85);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`});
  const o = new T.Mesh(new T.PlaneGeometry(1, 1), m); o.frustumCulled = false; o.renderOrder = 8; o.name = 'flamme';
  return {objet: o, /** 0,8 → 1,15 */ vacille: (t: number) => .97 + .09 * Math.sin(t * 11.3) + .07 * Math.sin(t * 23.7 + 1.3), pencher: (v: number) => { m.uniforms.uPenche.value = v; }, dispose() { o.geometry.dispose(); m.dispose(); }};
}

// Rendu pixel : la scène est dessinée dans une petite image, cernée, étalonnée et tramée, puis agrandie sans lissage.
import * as THREE from 'three';

export class Pixel {
  cible: THREE.WebGLRenderTarget;
  taille = 3;
  private scene = new THREE.Scene();
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  mat: THREE.ShaderMaterial;
  constructor(private r: THREE.WebGLRenderer) {
    this.cible = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(4, 4) });
    this.mat = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: {
        tC: { value: this.cible.texture }, tD: { value: this.cible.depthTexture }, uR: { value: new THREE.Vector2(4, 4) },
        uFlash: { value: new THREE.Color(0, 0, 0) }, uVoile: { value: 0 }, uIris: { value: 1.6 }, uIrisC: { value: new THREE.Vector2(0.5, 0.5) }, uOnde: { value: 0 }, uT: { value: 0 },
      },
      vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }`,
      fragmentShader: /* glsl */ `
        varying vec2 vU; uniform sampler2D tC, tD; uniform vec2 uR, uIrisC; uniform vec3 uFlash; uniform float uVoile, uIris, uOnde, uT;
        const float N=.05, F=120.;
        float w(vec2 u){ float z = texture2D(tD,u).r*2.-1.; return (F+N-z*(F-N))/(2.*N*F); } // 1/profondeur, linéaire sur un plan
        float bayer(vec2 p){ ivec2 i = ivec2(mod(p,4.)); int k = i.x+i.y*4;
          float m[16]; m[0]=0.;m[1]=8.;m[2]=2.;m[3]=10.;m[4]=12.;m[5]=4.;m[6]=14.;m[7]=6.;m[8]=3.;m[9]=11.;m[10]=1.;m[11]=9.;m[12]=15.;m[13]=7.;m[14]=13.;m[15]=5.;
          for(int j=0;j<16;j++) if(j==k) return (m[j]+.5)/16.-.5; return 0.; }
        void main(){
          vec2 px = floor(vU*uR), u = (px+.5)/uR, t = 1./uR;
          if(uOnde>.001){ vec2 q=(u-uIrisC)*vec2(uR.x/uR.y,1.); float l=length(q); u += normalize(q+1e-5)*sin(l*34.-uT*9.)*.012*uOnde*smoothstep(.0,.2,l); u=(floor(u*uR)+.5)/uR; }
          vec4 brut = texture2D(tC,u); vec3 c = brut.rgb;
          float d = w(u);
          float ex = 2.*d-w(u+vec2(t.x,0.))-w(u-vec2(t.x,0.)), ey = 2.*d-w(u+vec2(0.,t.y))-w(u-vec2(0.,t.y));
          float e = max(ex,ey)/max(d,1e-5);
          c *= mix(1., .46, smoothstep(.02,.055,e)*smoothstep(.04,.085,d)*smoothstep(.2,.6,brut.a));
          vec3 b = vec3(0.);
          for(int i=0;i<12;i++){ float a=float(i)*2.3999, r=1.5+float(i)*.62; vec3 s=texture2D(tC,u+vec2(cos(a),sin(a))*r*t).rgb; b += max(s-.62,0.)*(1.-float(i)/15.); }
          c += b*.17;
          c = mix(vec3(dot(c,vec3(.3,.59,.11))), c, 1.14);
          c = c*c*(3.-2.*c)*.35 + c*.65;
          c += uFlash;
          vec2 q = (vU-uIrisC)*vec2(uR.x/uR.y,1.);
          c *= 1.-step(uIris, length(q)+bayer(px)*.03);
          c *= 1.-uVoile;
          c = floor(c*15. + .5 + bayer(px)*.9)/15.;
          gl_FragColor = vec4(c,1.);
        }`,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    quad.frustumCulled = false;
    this.scene.add(quad);
  }
  /** Environ 270 lignes à l'écran, avec un pixel toujours entier. */
  dimensionner(l: number, h: number, dpr: number, detail = 285) {
    const L = Math.round(l * dpr), H = Math.round(h * dpr);
    this.taille = Math.max(1, Math.round(Math.min(H, L * 0.9) / detail));
    const pl = Math.ceil(L / this.taille), ph = Math.ceil(H / this.taille);
    this.r.setPixelRatio(1);
    this.r.setSize(pl * this.taille, ph * this.taille, false);
    const st = this.r.domElement.style;
    st.width = (pl * this.taille) / dpr + 'px'; st.height = (ph * this.taille) / dpr + 'px';
    this.cible.setSize(pl, ph);
    this.mat.uniforms.uR.value.set(pl, ph);
  }
  rendre(scene: THREE.Scene, cam: THREE.Camera) {
    this.r.setRenderTarget(this.cible); this.r.render(scene, cam);
    this.r.setRenderTarget(null); this.r.render(this.scene, this.cam);
  }
}

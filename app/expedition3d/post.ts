import * as T from 'three';
import type {Zone} from './world.ts';
/**
 * Post-traitement pixel art de Cendreval, pensé pour le téléphone.
 *
 * La scène est rendue une seule fois dans une cible HDR à la résolution « grain » (quelques centaines
 * de lignes), puis composée à l'écran avec :
 * - un halo (bloom) en quart de résolution sur les seules sources très lumineuses : braises, rosace,
 *   fenêtres, feux ; les couleurs ordinaires (télégraphes d'attaque, HUD) ne débordent pas ;
 * - un étalonnage par zone : ombres froides, lumières chaudes, saturation, vignette ;
 * - une palette réduite avec tramage ordonné 4×4, à l'échelle du pixel de jeu.
 * L'interface reste en HTML au-dessus : elle n'est ni pixelisée ni tramée.
 */
export type Grade={shadow:[number,number,number];light:[number,number,number];saturation:number;shadowSaturation:number;maxChroma:number;dither:number;vignette:number;levels:number;outline:number;ink:[number,number,number]};
export const GRADES:Record<Zone,Grade>={
 valley:{shadow:[.86,.93,1.1],light:[1.08,1.0,.88],saturation:1.18,shadowSaturation:.88,maxChroma:.68,dither:.28,vignette:.25,levels:23,outline:.8,ink:[.16,.12,.14]},
 crypt:{shadow:[.82,.9,1.18],light:[1.12,.98,.84],saturation:1.1,shadowSaturation:.72,maxChroma:.48,dither:.3,vignette:.25,levels:21,outline:.7,ink:[.04,.04,.08]},
 cistern:{shadow:[.8,1.0,1.08],light:[1.04,1.02,.92],saturation:1.1,shadowSaturation:.76,maxChroma:.5,dither:.3,vignette:.29,levels:21,outline:.7,ink:[.03,.07,.08]}
};
/** Seuil du halo en lumière HDR linéaire : au-dessus du blanc diffus, seules les sources émissives brillent. */
export const BLOOM_THRESHOLD=1.15;
const quadVertex='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const brightFragment=`uniform sampler2D tScene;uniform float threshold;varying vec2 vUv;
void main(){vec3 c=texture2D(tScene,vUv).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(threshold,threshold+.6,l),1.);}`;
const blurFragment=`uniform sampler2D tInput;uniform vec2 step;varying vec2 vUv;
void main(){vec3 c=texture2D(tInput,vUv).rgb*.227;
c+=(texture2D(tInput,vUv+step*1.385).rgb+texture2D(tInput,vUv-step*1.385).rgb)*.316;
c+=(texture2D(tInput,vUv+step*3.231).rgb+texture2D(tInput,vUv-step*3.231).rgb)*.07;gl_FragColor=vec4(c,1.);}`;
const compositeFragment=`uniform sampler2D tScene;uniform sampler2D tBloom;uniform float bloom;uniform vec3 shadowTint;uniform vec3 lightTint;
uniform float saturation;uniform float shadowSaturation;uniform float maxChroma;uniform float vignette;uniform float levels;uniform float dither;varying vec2 vUv;
uniform sampler2D tDepth;uniform vec2 texel;uniform float near;uniform float far;uniform float outline;uniform vec3 ink;
float viewZ(vec2 uv){float d=texture2D(tDepth,uv).x;return near*far/(far-d*(far-near));}
float l0(vec3 c){return .25+.75*dot(c,vec3(.2126,.7152,.0722));}
float bayer(vec2 p){ivec2 i=ivec2(mod(p,4.));int k=i.x+i.y*4;
 float m[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);return m[k]/16.-.47;}
void main(){
 vec3 c=texture2D(tScene,vUv).rgb;
 // Contour pixel : un pixel devant un fond nettement plus lointain prend l'encre de la zone.
 if(outline>0.&&texture2D(tDepth,vUv).x<1.){float z=viewZ(vUv);
  float far4=max(max(viewZ(vUv+vec2(texel.x,0.)),viewZ(vUv-vec2(texel.x,0.))),max(viewZ(vUv+vec2(0.,texel.y)),viewZ(vUv-vec2(0.,texel.y))));
  float edge=smoothstep(.18,.45,(far4-z)/z)*(1.-smoothstep(25.,60.,z));c=mix(c,ink*l0(c),edge*outline);}
 c+=texture2D(tBloom,vUv).rgb*bloom;
 const vec3 lum=vec3(.2126,.7152,.0722);
 float l=dot(c,lum);
 vec3 tinted=c*mix(shadowTint,lightTint,smoothstep(.04,.75,l));
 c=tinted*l/max(dot(tinted,lum),.0001);
 float d=length((vUv-.5)*vec2(1.25,1.));c*=1.-vignette*smoothstep(.32,.95,d);
 gl_FragColor=vec4(max(c,0.),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 // Désaturation dans l'ombre et compression douce du chroma après conversion écran.
 c=gl_FragColor.rgb;l=dot(c,lum);
 c=mix(vec3(l),c,mix(shadowSaturation,saturation,smoothstep(.06,.46,l)));
 float chroma=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
 float cap=maxChroma*mix(.58,1.,smoothstep(.08,.55,l));
 if(chroma>cap)c=mix(vec3(l),c,(cap+(chroma-cap)*.25)/chroma);
 gl_FragColor.rgb=clamp(c,0.,1.);
 if(dither>0.)gl_FragColor.rgb=floor(gl_FragColor.rgb*levels+.5+bayer(gl_FragCoord.xy)*dither)/levels;
}`;
function target(w:number,h:number,type:T.TextureDataType,depth:boolean){
 const t=new T.WebGLRenderTarget(Math.max(1,w),Math.max(1,h),{type,depthBuffer:depth,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false});
 // La profondeur de la scène sert aux contours : lue telle quelle, sans coût de rendu supplémentaire.
 if(depth)t.depthTexture=new T.DepthTexture(t.width,t.height,T.UnsignedIntType);
 return t;
}
export class PixelPost{
 renderer:T.WebGLRenderer;hdr:boolean;scene:T.WebGLRenderTarget;bloomA:T.WebGLRenderTarget;bloomB:T.WebGLRenderTarget;
 quad:T.Mesh;stage=new T.Scene();camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
 bright:T.ShaderMaterial;blur:T.ShaderMaterial;composite:T.ShaderMaterial;
 constructor(renderer:T.WebGLRenderer){
  this.renderer=renderer;
  // Cible HDR demi-flottante si le GPU sait y rendre (iPhone récents, PC) ; sinon 8 bits, toujours fonctionnel.
  this.hdr=renderer.extensions.has('EXT_color_buffer_half_float')||renderer.extensions.has('EXT_color_buffer_float');
  const type=this.hdr?T.HalfFloatType:T.UnsignedByteType;
  this.scene=target(1,1,type,true);this.bloomA=target(1,1,type,false);this.bloomB=target(1,1,type,false);
  this.bright=new T.ShaderMaterial({uniforms:{tScene:{value:null},threshold:{value:this.hdr?BLOOM_THRESHOLD:.82}},vertexShader:quadVertex,fragmentShader:brightFragment,depthTest:false,depthWrite:false,toneMapped:false});
  this.blur=new T.ShaderMaterial({uniforms:{tInput:{value:null},step:{value:new T.Vector2()}},vertexShader:quadVertex,fragmentShader:blurFragment,depthTest:false,depthWrite:false,toneMapped:false});
  this.composite=new T.ShaderMaterial({uniforms:{tScene:{value:this.scene.texture},tBloom:{value:this.bloomA.texture},bloom:{value:0},shadowTint:{value:new T.Vector3(1,1,1)},lightTint:{value:new T.Vector3(1,1,1)},saturation:{value:1},shadowSaturation:{value:1},maxChroma:{value:1},vignette:{value:0},levels:{value:32},dither:{value:1},tDepth:{value:null},texel:{value:new T.Vector2()},near:{value:.06},far:{value:180},outline:{value:0},ink:{value:new T.Vector3()}},vertexShader:quadVertex,fragmentShader:compositeFragment,depthTest:false,depthWrite:false});
  this.composite.uniforms.tDepth.value=this.scene.depthTexture;
  this.quad=new T.Mesh(new T.PlaneGeometry(2,2),this.composite);this.quad.frustumCulled=false;this.stage.add(this.quad);
  renderer.info.autoReset=false;
  this.resize();
 }
 /** Suit la taille du tampon de dessin du canvas (déjà réduit par le grain). */
 resize(){
  const size=this.renderer.getDrawingBufferSize(new T.Vector2()),w=Math.round(size.x),h=Math.round(size.y);
  this.scene.setSize(w,h);const bw=Math.max(1,Math.round(w/4)),bh=Math.max(1,Math.round(h/4));this.bloomA.setSize(bw,bh);this.bloomB.setSize(bw,bh);
 }
 private pass(material:T.ShaderMaterial,out:T.WebGLRenderTarget|null){this.quad.material=material;this.renderer.setRenderTarget(out);this.renderer.render(this.stage,this.camera)}
 render(scene:T.Scene,camera:T.Camera,zone:Zone,quality:string){
  const r=this.renderer,g=GRADES[zone],u=this.composite.uniforms,withBloom=quality!=='Fluide';
  r.info.reset();
  r.setRenderTarget(this.scene);r.render(scene,camera);
  if(withBloom){
   this.bright.uniforms.tScene.value=this.scene.texture;this.pass(this.bright,this.bloomA);
   const sx=1/this.bloomA.width,sy=1/this.bloomA.height;
   this.blur.uniforms.tInput.value=this.bloomA.texture;this.blur.uniforms.step.value.set(sx,0);this.pass(this.blur,this.bloomB);
   this.blur.uniforms.tInput.value=this.bloomB.texture;this.blur.uniforms.step.value.set(0,sy);this.pass(this.blur,this.bloomA);
  }
  u.bloom.value=withBloom?(zone==='valley'?.55:.9):0;u.shadowTint.value.set(...g.shadow);u.lightTint.value.set(...g.light);
  u.saturation.value=g.saturation;u.shadowSaturation.value=g.shadowSaturation;u.maxChroma.value=g.maxChroma;u.vignette.value=g.vignette;u.levels.value=g.levels;
  // « Détaillé » garde le rendu lisse : étalonnage et halo, mais sans palette réduite ni tramage.
  u.dither.value=quality==='Détaillé'?0:g.dither;
  const cam=camera as T.PerspectiveCamera;u.near.value=cam.near??.06;u.far.value=cam.far??180;u.texel.value.set(1/this.scene.width,1/this.scene.height);
  u.outline.value=g.outline;u.ink.value.set(...g.ink);
  this.pass(this.composite,null);
 }
 dispose(){this.scene.depthTexture?.dispose();this.scene.dispose();this.bloomA.dispose();this.bloomB.dispose();this.bright.dispose();this.blur.dispose();this.composite.dispose();this.quad.geometry.dispose()}
}

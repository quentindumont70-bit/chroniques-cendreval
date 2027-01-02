// Rendu WebGL2 du Sentier (M1) : primitives instanciées, ombre portée, basse définition puis agrandi. Aucune dépendance.
(() => { 'use strict';
const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n;
layout(location=2) in vec4 a; layout(location=3) in vec4 b; layout(location=4) in vec4 c; layout(location=5) in vec4 k;
uniform mat4 uVP, uOmbre; uniform float uT; out vec3 vN, vW; out vec4 vK, vO; out float vH;
void main(){ vec4 q=vec4(p,1.); vec3 w=vec3(dot(a,q),dot(b,q),dot(c,q)); if(k.a<0.){ float g=(p.y+.5)*-k.a; w.x+=sin(uT*1.3+w.x*.5+w.z*.3)*g; w.z+=cos(uT*1.05+w.z*.6)*g*.6; } vW=w; mat3 M=mat3(a.xyz,b.xyz,c.xyz);
 vec3 s=vec3(dot(vec3(a.x,b.x,c.x),vec3(a.x,b.x,c.x)),dot(vec3(a.y,b.y,c.y),vec3(a.y,b.y,c.y)),dot(vec3(a.z,b.z,c.z),vec3(a.z,b.z,c.z)));
 vN=(n/max(s,1e-6))*M; vK=k; vH=p.y+.5; vO=uOmbre*vec4(w,1.); gl_Position=uVP*vec4(w,1.); }`;
const VT = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 k;
uniform mat4 uVP, uOmbre; out vec3 vN, vW; out vec4 vK, vO; out float vH;
void main(){ vH=.5; vN=n; vW=p; vK=vec4(k.rgb,k.a); vO=uOmbre*vec4(p,1.); gl_Position=uVP*vec4(p,1.); }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vN, vW; in vec4 vK, vO; in float vH; layout(location=0) out vec4 o;
uniform vec3 uSol, uSolC, uCielC, uBrumeC, uOeil; uniform vec2 uBrume; uniform float uT, uSolTex, uTension, uLibre, uFig, uDecor, uVoileD; uniform vec4 uVoile; uniform sampler2DShadow uCarte; uniform sampler2D uForet,uRoche;
float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
void main(){
 // Fenêtre sur Ranulf : seules les pièces du Totem (rouge marqué +4) placées devant lui, dans une ellipse autour de lui, ne sont pas peintes. L'ombre et le volume restent.
 float totem=step(3.,vK.r); if(totem>.5&&uVoile.z>0.){ vec2 f=(gl_FragCoord.xy-uVoile.xy)/uVoile.zw; if(dot(f,f)<1.&&distance(vW,uOeil)<uVoileD)discard; }
 // Dégager la vue derrière Ranulf, y compris au pied du Totem.
 if(uLibre>0. && uSolTex<.5 && distance(vW,uOeil)<uLibre)discard;
 vec3 N=normalize(vN); vec3 c=vK.rgb; c.r-=4.*totem; float e=max(vK.a,0.);
 // Eau : bord = distance à l'axe (rouge), chute = nappe qui tombe (vert), f = écume au pied d'une chute ou d'une pile. Le courant va du nord au sud.
 if(e>1.5){ float bord=c.r, chute=c.g, f=(e-2.)/.95; vec2 g=floor(vW.xz*7.)/7.;
  float n=h2(floor(vec2(g.x*5.,g.y*1.6-uT*2.1))), m=h2(floor(vec2(g.x*2.2+sin(g.y*.9)*1.1,g.y*.9-uT*1.2)));
  c=mix(vec3(.035,.205,.33),vec3(.06,.40,.50),smoothstep(.05,.5,bord)); c=mix(c,vec3(.20,.64,.60),smoothstep(.5,.78,bord));
  c+=vec3(.05,.13,.14)*step(.74,m)+vec3(.22,.34,.32)*step(.965,n);
  float ec=step(.70,bord+.07*sin(uT*1.7+g.x*3.+g.y*4.)+.12*(h2(g*3.+floor(uT*3.))-.5)); c=mix(c,vec3(.74,.95,.92),ec*.75);
  c=mix(c,vec3(.90,1.,.97),step(1.-f*.95,n*.6+m*.4)*.9*step(.01,f));
  float fil=h2(vec2(floor(vW.x*6.),floor(vW.z*2.4-uT*4.6+h2(vec2(floor(vW.x*6.),3.))*7.)));
  vec3 nap=mix(vec3(.13,.46,.60),vec3(.38,.76,.82),step(.42,fil)); nap=mix(nap,vec3(.93,1.,.98),step(.74,fil)); c=mix(c,nap,chute); e=.1+.22*max(f,chute); }
 if(uSolTex>.5 && vK.a<1.5){
 // Sol peint en grappes de pixels. vK.a code la voie k et la distance à son axe : -(2k + 1 - d/2,44). Le bord est donc net, sans triangles.
 vec2 uv=vW.xz*.25, g8=floor(vW.xz*8.); float r1=h2(g8), r2=h2(floor(vW.xz*2.7)+7.), q0=max(-vK.a,0.), k0=floor(q0*.5+.0005), dv=q0-2.*k0;
 float axe=(1.-dv)*2.44, trait=axe+(r2-.5)*.2+(r1-.5)*.13, lane=step(.001,dv)*(1.-step(1.24,trait));
 vec3 pre=c*(r1>.84?1.17:r1<.17?.80:1.)*(.9+.2*r2);
 vec3 terre=k0<.5?vec3(0.800,0.643,0.455):k0<1.5?vec3(0.561,0.510,0.435):vec3(0.604,0.384,0.251);
 if(k0<.5){ terre*=(abs(axe-.55)<.17?.86:1.)*(r1>.93?1.16:r1<.10?.86:1.)*(.95+.1*r2); }
 else if(k0>1.5){ terre=mix(terre,vec3(0.435,0.490,0.235),step(.70,r2*.75+axe*.28)*.75); terre*=(r1>.90?1.20:r1<.20?.80:1.); }
 terre*=trait>1.02?.76:1.;
 c=mix(pre*(dv>.001&&trait<1.5&&lane<.5?.66:1.),terre,lane);
 // Falaises et berges : strates, joints, et une teinte froide côté allié, cuivrée côté Maraudeurs.
 if(N.y<.72&&lane<.5){ float st=vW.y*3.1+texture(uRoche,vW.xz*.11).b*1.5, b=floor(st), cam=smoothstep(-3.,7.,vW.x);
  c=mix(mix(vec3(0.545,0.576,0.635),vec3(0.365,0.392,0.486),h2(vec2(b,3.))),mix(vec3(0.659,0.502,0.416),vec3(0.412,0.282,0.353),h2(vec2(b,5.))),cam);
  c*=(fract(st)<.2?.66:1.)*(r1>.8?1.12:r1<.2?.88:1.); c=mix(c,vec3(0.373,0.498,0.271),step(.80,r2)*step(.35,N.y)*.7); c*=.72+.45*smoothstep(-1.2,1.4,vW.y); }
 vec3 detail=mix(texture(uForet,uv),texture(uRoche,uv),lane).rgb;
 float relief=mix(.8,.6,lane);
 N=normalize(N+vec3(detail.x-.5,0.,.5-detail.y)*relief*1.45);
 c*=.72+.36*detail.b;
 }
 else if(uDecor>.5&&e<.2)c*=mix(.66,1.12,vH)*(.92+.16*h2(floor(vec2(vW.x+vW.z*.7,vW.y+vW.z*.3)*7.)));
 float nl=dot(N,uSol); vec3 q=vO.xyz/vO.w*.5+.5; float s=1.;
 if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&q.z<1.) s=texture(uCarte,vec3(q.xy,q.z-.0022-.0016*(1.-max(nl,0.))));
 float d=h2(gl_FragCoord.xy)*.09; float l=smoothstep(-.06,.1,nl*s-.02)*.5+smoothstep(.34,.46,nl*s+d)*.32+smoothstep(.72,.82,nl*s+d)*.18;
 vec3 amb=mix(uBrumeC*.55,uCielC,N.y*.5+.5);
 float face=max(dot(N,normalize(uOeil-vW)),0.), fig=uFig*(1.-min(e*1.4,1.));
 vec3 L=c*(amb*(.72+fig*.14)+uSolC*l*(s*.55+.45)+fig*face*(1.-l)*vec3(.27,.28,.32)); float rim=pow(1.-face,3.)*(1.-uSolTex); L+=uSolC*c*rim*.35*s+fig*rim*vec3(.13,.14,.17); // uFig : débouche le dos des figurines, tourné vers la caméra
 L=mix(L,c*1.35,clamp(e,0.,1.));
 // Atmosphère du décor seul : matin frais chez nous, braise chez les Maraudeurs, lisière assombrie. Les figurines et les portraits n'y passent pas.
 if(uDecor>.5){ float lis=smoothstep(0.,8.,max(abs(vW.x)-18.5,abs(vW.z)-10.2)); L*=mix(vec3(.93,1.01,1.07),vec3(1.11,.95,.86),smoothstep(-9.,14.,vW.x)); L*=mix(vec3(1.),vec3(.50,.56,.72),lis); }
 float dist=length(vW-uOeil); L=mix(L,uBrumeC,clamp((dist-uBrume.x)/(uBrume.y-uBrume.x),0.,.92)*(1.-e*.5));
 L=mix(L,L*vec3(1.1,.93,.88),uTension*.6); o=vec4(L,e*.9); }`;
// Figurines sculptées : un seul tracé par personnage. Chaque sommet suit un ou deux os, d'où des coudes, des genoux et des étoffes souples.
const VF = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 k; layout(location=3) in vec4 m;
uniform mat4 uVP, uOmbre; uniform vec4 uOs[54]; out vec3 vN, vW, vP; out vec4 vK, vO; flat out float vM;
void main(){ int i=int(m.x)*3, j=int(m.y)*3; vec4 a=mix(uOs[i],uOs[j],m.z), b=mix(uOs[i+1],uOs[j+1],m.z), c=mix(uOs[i+2],uOs[j+2],m.z), q=vec4(p,1.);
 vec3 w=vec3(dot(a,q),dot(b,q),dot(c,q)); vN=vec3(dot(a.xyz,n),dot(b.xyz,n),dot(c.xyz,n)); vW=w; vP=p; vK=k; vM=m.w; vO=uOmbre*vec4(w,1.); gl_Position=uVP*vec4(w,1.); }`;
const FF = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vN, vW, vP; in vec4 vK, vO; flat in float vM; layout(location=0) out vec4 o;
uniform vec3 uSol, uSolC, uCielC, uBrumeC, uOeil, uDrap, uLisere; uniform vec2 uBrume, uEtat; uniform vec3 uEfface; uniform float uTension, uFig, uLoin, uTotem; uniform sampler2DShadow uCarte;
float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
void main(){
 // Totem : uTotem vaut 0 pour une figurine, sinon l'éclat du cœur. Devant Ranulf, le corps se retire d'une coupe nette, du cristal au socle, qui reste. Jamais un tirage au hasard : chaque éclat isolé prendrait un contour noir et morcellerait Ranulf.
 if(uTotem>0.&&vW.y>uEfface.z){ float r=vW.x<0.?uEfface.x:uEfface.y; if(r>0.&&vW.y>mix(7.8,uEfface.z,r))discard; } if(uEtat.y<0.&&mod(floor(gl_FragCoord.x)+2.*floor(gl_FragCoord.y),4.)/4.<-uEtat.y-.01)discard;
 vec3 N=normalize(vN), V=normalize(uOeil-vW), c=vK.rgb; float e=uTotem>0.?vK.a*uTotem:vK.a;
 if(vM>5.5)c*=.84+.2*h2(floor(vP.xy*7.)+floor(vP.z*7.)*3.1); else if(vM>4.5)c*=uLisere; else if(vM>3.5)c*=uDrap;
 // Coups de pinceau : un grain par touche, fixé au modèle, donc immobile quand la figurine bouge.
 vec3 g=floor(vP*26.); float grain=h2(g.xy+g.z*7.3); c*=vM>.5&&vM<1.5?1.:.93+.14*grain;
 float nl=dot(N,uSol); vec3 q=vO.xyz/vO.w*.5+.5; float s=1.;
 if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&q.z<1.)s=texture(uCarte,vec3(q.xy,q.z-.003-.002*(1.-max(nl,0.))));
 float d=h2(gl_FragCoord.xy)*.07, x=nl*(.35+.65*s);
 float l=smoothstep(-.1,.08,x)*.42+smoothstep(.26,.36,x+d)*.34+smoothstep(.66,.76,x+d)*.24;
 vec3 amb=mix(uBrumeC*.5+vec3(.06,.05,.09),uCielC,N.y*.5+.5); float face=max(dot(N,V),0.);
 float plein=uFig*face*(1.-l); // en bataille, la caméra voit surtout les dos : lumière d'appoint
 vec3 L=c*(amb*(.70+uFig*.5)+uSolC*l*(s*.5+.5)+plein*vec3(.62,.64,.70))+plein*.035;
 if(vM>.5&&vM<1.5){ // métal : horizon sombre, ciel clair, éclat net
  vec3 F=normalize(floor(N*3.5+.5)+N*1.2), R=reflect(-V,F); float ciel=smoothstep(-.15,.35,R.y), fil=pow(max(dot(R,uSol),0.),7.);
  L=c*(mix(vec3(.20,.19,.26),uCielC*1.15+.16,ciel)*(.62+.5*l+uFig*.45)+uSolC*l*.34+plein*.35)+uSolC*(c*.6+.12)*smoothstep(.3,.75,fil)*.62*(s*.7+.3);
 }else if(vM>2.5&&vM<3.5)L+=c*vec3(.34,.10,.05)*smoothstep(-.35,.1,nl)*(1.-smoothstep(.1,.5,nl)); // peau : lisière chaude entre jour et ombre
 else if(vM<2.5&&vM>1.5||vM>3.5)L+=c*uSolC*pow(1.-face,2.5)*.22;
 float rim=pow(1.-face,3.2); L+=(uSolC*c*.3*s+uFig*vec3(.12,.14,.19))*rim;
 L*=.84; if(uLoin>.5){ L=max(mix(vec3(dot(L,vec3(.3,.59,.11))),L,1.22),0.)*1.34; } float hi=max(L.r,max(L.g,L.b)); if(hi>.6){ float k=.6+.4*(1.-exp(-(hi-.6)/.5)); L=mix(L*(k/hi),vec3(k),.16*smoothstep(.7,1.6,hi)); } // épaule douce : les clairs gardent leur teinte
 L=mix(L,vec3(1.35),uEtat.x); e=max(e,max(uEtat.x*.8,uEtat.y)); L=mix(L,c*1.35,clamp(e,0.,1.));
 float dist=length(vW-uOeil); L=mix(L,uBrumeC,clamp((dist-uBrume.x)/(uBrume.y-uBrume.x),0.,.92)*(1.-e*.5));
 L=mix(L,L*vec3(1.1,.93,.88),uTension*.6); o=vec4(L,e*.9); }`;
const FO = `#version 300 es
precision highp float; void main(){}`;
const VQ = `#version 300 es
out vec2 u; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); u=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
const FQ = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D uC, uD; uniform vec2 uPx, uNF, uChoc; uniform float uTension, uContour, uT; uniform int uRayons;
float z(vec2 p){ float d=texture(uD,p).r*2.-1.; return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-d*(uNF.y-uNF.x)); }
void main(){ vec2 p=(floor((u+uChoc)/uPx)+.5)*uPx; vec4 t=texture(uC,p); vec3 c=t.rgb; float d=z(p);
 float e=max(max(z(p+vec2(uPx.x,0.)),z(p-vec2(uPx.x,0.))),max(z(p+vec2(0.,uPx.y)),z(p-vec2(0.,uPx.y))))-d; // contour porté par l'objet de devant
 float k=smoothstep(.012*d+.12,.03*d+.35,e)*uContour; vec3 g=vec3(0.);
 for(int i=0;i<uRayons;i++){ float a=float(i)*6.283185/float(uRayons), r=(i%2==0)?3.:6.5; vec4 q=texture(uC,p+vec2(cos(a),sin(a))*uPx*r); g+=q.rgb*q.a; }
 c=mix(c,c*.22,k*(1.-t.a)); c+=g/float(uRayons)*.62; vec2 v=u-.5; c*=1.-dot(v,v)*(.55+uTension*.35);
 c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.1); o=vec4(pow(max(c,0.),vec3(.94)),1.); }`;

// Ombre au sol des figurines : une tache allongée à l'opposé du soleil, posée sur la pente de la voie. Un seul tracé pour toutes.
const VG = `#version 300 es
layout(location=0) in vec4 a; layout(location=1) in vec4 b; uniform mat4 uVP; uniform vec2 uDir; out vec2 u; flat out vec3 f;
void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); float r=a.w, d=mix(-r,b.x+r,q.y), c=mix(-r,r,q.x); u=vec2(c,d); f=vec3(r,b.x,b.z);
 gl_Position=uVP*vec4(a.x+uDir.x*d-uDir.y*c, a.y+b.y*clamp(d/max(b.x,.01),0.,1.), a.z+uDir.y*d+uDir.x*c, 1.); }`;
const FG = `#version 300 es
precision highp float; in vec2 u; flat in vec3 f; out vec4 o;
void main(){ float t=clamp(u.y/max(f.y,.01),0.,1.), r=f.x*mix(1.,.62,t), d=length(vec2(u.x,u.y-t*f.y))/r; if(d>1.)discard;
 o=vec4(mix(vec3(1.),d<.8?vec3(.40,.38,.56):vec3(.66,.64,.78),f.z*(1.-.35*t)),1.); }`;

const M4 = {
  persp(f, a, n, r) { const t = 1 / Math.tan(f / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]; },
  ortho(w, h, n, f) { return [1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]; },
  vue(e, c, u = [0, 1, 0]) { let z = nor(sub(e, c)), x = nor(cro(u, z)), y = cro(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]; },
  mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  proj(m, x, y, z) { const w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, w]; },
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cro = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nor = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

function formes() {
  const tri = (V) => { const o = []; for (let i = 0; i < V.length; i += 3) { const n = nor(cro(sub(V[i + 1], V[i]), sub(V[i + 2], V[i]))); for (let k = 0; k < 3; k++) o.push(...V[i + k], ...n); } return new Float32Array(o); };
  const quad = (a, b, c, d) => [a, b, c, a, c, d], h = 0.5;
  const boite = [...quad([-h, -h, h], [h, -h, h], [h, h, h], [-h, h, h]), ...quad([h, -h, -h], [-h, -h, -h], [-h, h, -h], [h, h, -h]), ...quad([h, -h, h], [h, -h, -h], [h, h, -h], [h, h, h]), ...quad([-h, -h, -h], [-h, -h, h], [-h, h, h], [-h, h, -h]), ...quad([-h, h, h], [h, h, h], [h, h, -h], [-h, h, -h]), ...quad([-h, -h, -h], [h, -h, -h], [h, -h, h], [-h, -h, h])];
  const tour = (n, r0, r1) => { const o = []; for (let i = 0; i < n; i++) { const a = i / n * 6.28318, b = (i + 1) / n * 6.28318, P = (t, r, y) => [Math.sin(t) * r, y, Math.cos(t) * r]; if (r1) o.push(...quad(P(a, r0, -h), P(b, r0, -h), P(b, r1, h), P(a, r1, h)), [0, h, 0], P(a, r1, h), P(b, r1, h)); else o.push(P(a, r0, -h), P(b, r0, -h), [0, h, 0]); o.push([0, -h, 0], P(b, r0, -h), P(a, r0, -h)); } return o; };
  const boule = () => { const o = [], N = 7, K = 5, P = (i, j) => { const a = i / N * 6.28318, b = j / K * 3.14159; return [Math.sin(b) * Math.sin(a) * h, Math.cos(b) * h, Math.sin(b) * Math.cos(a) * h]; }; for (let j = 0; j < K; j++) for (let i = 0; i < N; i++) { const a = P(i, j), b = P(i, j + 1), c = P(i + 1, j + 1), d = P(i + 1, j); if (j > 0) o.push(a, b, d); if (j < K - 1) o.push(d, b, c); } return o; };
  const anneau = () => { const o = [], n = 28; for (let i = 0; i < n; i++) { const P = (t, r) => [Math.sin(t) * r, 0, Math.cos(t) * r], a = i / n * 6.28318, b = (i + 1) / n * 6.28318; o.push(...quad(P(a, 0.44), P(a, 0.5), P(b, 0.5), P(b, 0.44))); } return o; };
  return [boite, tour(8, h, h), tour(7, h, 0), boule(), anneau()].map(tri);
}
const BOITE = 0;
const CYL = 1;
const CONE = 2;
const BOULE = 3;
const ANNEAU = 4;

class Lot { // tampon d'instances par forme
  constructor() { this.d = [0, 1, 2, 3, 4].map(() => ({ a: new Float32Array(16 * 256), n: 0 })); this.f = []; this.nf = 0; this.marque = 0; }
  vider() { this.d.forEach((x) => { x.n = 0; }); this.nf = 0; }
  /** Une figurine sculptée : volume, matrices d'os à remplir, teintes de camp, éclat et transparence lumineuse. */
  figurine(modele, drap, lisere, flash, fantome) { const x = this.f[this.nf] ||= { os: new Float32Array(216) }; this.nf++; x.modele = modele; x.drap = drap; x.lisere = lisere; x.flash = flash; x.fantome = fantome; x.totem = 0; return x.os; }
  add(f, m, r, g, b, e) { const x = this.d[f]; if ((x.n + 1) * 16 > x.a.length) { const q = new Float32Array(x.a.length * 2); q.set(x.a); x.a = q; } const i = x.n * 16; x.a.set(m, i); x.a[i + 12] = r + this.marque; x.a[i + 13] = g; x.a[i + 14] = b; x.a[i + 15] = e; x.n++; }
}
function creerGL(cv) {
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); } return { p, u }; };
  const P = { inst: prog(VS, FS), sol: prog(VT, FS), oi: prog(VS, FO), os: prog(VT, FO), fin: prog(VQ, FQ), taches: prog(VG, FG), fig: prog(VF, FF), ofig: prog(VF, FO) }, F = formes().map((d) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return { b, n: d.length / 6 }; });
  const vaoInst = (geo, ib) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, geo); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); gl.bindBuffer(gl.ARRAY_BUFFER, ib); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(2 + i); gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(2 + i, 1); } gl.bindVertexArray(null); return v; };
  const groupe = () => F.map((f) => { const b = gl.createBuffer(); return { b, v: vaoInst(f.b, b), n: 0, geo: f.n }; });
  const envoyer = (G, lot, mode) => G.forEach((g, i) => { const d = lot.d[i]; g.n = d.n; if (d.n) { gl.bindBuffer(gl.ARRAY_BUFFER, g.b); gl.bufferData(gl.ARRAY_BUFFER, d.a.subarray(0, d.n * 16), mode); } });
  const tb = gl.createBuffer(), tv = gl.createVertexArray(); gl.bindVertexArray(tv); gl.bindBuffer(gl.ARRAY_BUFFER, tb); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
  const taches = (d, vp, s) => {
    const { p, u } = P.taches, l = Math.hypot(s[0], s[2]); gl.useProgram(p); gl.bindVertexArray(tv); gl.bindBuffer(gl.ARRAY_BUFFER, tb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STREAM_DRAW);
    gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform2f(u.uDir, -s[0] / l, -s[2] / l);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); gl.depthMask(false); gl.colorMask(true, true, true, false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -4);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, d.length / 8);
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true); gl.depthMask(true); gl.disable(gl.BLEND);
  };
  const volumes = new Map();
  const volume = (M) => { let q = volumes.get(M); if (q) return q; const v = gl.createVertexArray(), b = gl.createBuffer(), i = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, M.v, gl.STATIC_DRAW); [[3, 0], [3, 12], [4, 24], [4, 40]].forEach(([n, o], k) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, 56, o); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, M.i, gl.STATIC_DRAW); gl.bindVertexArray(null); volumes.set(M, q = { v, n: M.n }); return q; };
  const figurines = (lot, pass, reg) => { if (!lot.nf) return; const { p, u } = pass; gl.useProgram(p); reg(u, 0); gl.enable(gl.CULL_FACE); if (u.uFig) gl.uniform1f(u.uFig, pass.scene ? 1 : 0); for (let k = 0; k < lot.nf; k++) { const x = lot.f[k], q = volume(x.modele); gl.uniform4fv(u['uOs[0]'], x.os); if (u.uDrap) { gl.uniform3fv(u.uDrap, x.drap); gl.uniform3fv(u.uLisere, x.lisere); gl.uniform2f(u.uEtat, x.flash, x.fantome); gl.uniform1f(u.uLoin, x.modele.loin); gl.uniform1f(u.uTotem, x.totem); } gl.bindVertexArray(q.v); gl.drawElements(gl.TRIANGLES, q.n, gl.UNSIGNED_SHORT, 0); } gl.disable(gl.CULL_FACE); };
  const ext=gl.getExtension('WEBGL_debug_renderer_info');
  const soft=!!ext&&/swiftshader|llvmpipe/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
  let revision=0;
  const surface=(name)=>{
    const tex=gl.createTexture(),target=gl.TEXTURE_2D;
    gl.bindTexture(target,tex);gl.texImage2D(target,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([128,128,216,255]));
    const img=new Image();
    img.onload=()=>{if(gl.isContextLost())return;revision++;
      gl.activeTexture(gl.TEXTURE3);gl.bindTexture(target,tex);gl.texImage2D(target,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
      gl.generateMipmap(target);gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.activeTexture(gl.TEXTURE0)
    };
    img.src='m1/'+name+'.webp';return tex
  };
  // Original Godot shrines. Two depth-tested billboards share a single atlas
  // and the same cached background as the terrain in tactical view.
  let shrine=null;
  const atlas=new Image();
  atlas.onload=()=>{
    if(gl.isContextLost())return;
    let pass;
    try { pass=prog(`#version 300 es
      uniform mat4 uVP;
      uniform vec3 uStone,uRoot;
      out vec2 uv;
      void main(){
        vec2 corner=vec2(gl_VertexID&1,gl_VertexID>>1);
        vec3 base=gl_InstanceID==0?uStone:uRoot;
        vec4 clip=uVP*vec4(base,1.);
        vec4 tip=uVP*vec4(base+vec3(0.,3.8,0.),1.);
        vec2 scale=vec2(length(vec3(uVP[0].x,uVP[1].x,uVP[2].x)),
                        length(vec3(uVP[0].y,uVP[1].y,uVP[2].y)));
        // In landscape the upper path runs behind the stone spire.
        float size=scale.x<scale.y ? 3.35 : 3.95;
        clip.xy+=(corner-vec2(.5,.055))*scale*size;
        if(tip.w>.1)clip.z=mix(clip.z,tip.z/tip.w*clip.w,corner.y);
        gl_Position=clip.w<2. ? vec4(2.,2.,2.,1.) : clip;
        uv=vec2((corner.x+float(gl_InstanceID))*.5,1.-corner.y);
      }`,`#version 300 es
      precision mediump float;
      uniform sampler2D uAtlas;
      in vec2 uv; out vec4 color;
      void main(){
        vec4 texel=texture(uAtlas,uv,-.55);
        if(texel.a<.48)discard;
        color=vec4(texel.rgb*1.17,1.);
      }`); } catch {return}
    if(!gl.getProgramParameter(pass.p,gl.LINK_STATUS))return;
    const tex=gl.createTexture(),target=gl.TEXTURE_2D;
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(target,tex);
    gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(target,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
    gl.generateMipmap(target);gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    shrine={...pass,tex};revision++
  };
  atlas.src='m1/sanctuaires.webp';
  const shrines=o=>{
    if(!shrine||!o.relais)return;
    const {p,u,tex}=shrine,a=o.relais[0],b=o.relais[2];
    gl.useProgram(p);gl.bindVertexArray(vide);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.uniform1i(u.uAtlas,0);gl.uniformMatrix4fv(u.uVP,false,o.vp);
    gl.uniform3f(u.uStone,a.x,a.y+.12,a.z);gl.uniform3f(u.uRoot,b.x,b.y+.12,b.z);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,2);gl.bindTexture(gl.TEXTURE_2D,to)
  };
  const foret=surface('foret'),roche=surface('roche');
  const TO = soft?512:matchMedia('(pointer:coarse)').matches?1024:1536, to = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, to); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, TO, TO); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const fo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, to, 0); gl.drawBuffers([gl.NONE]);
  let bw = 0, bh = 0, fb, tc, td; const vide = gl.createVertexArray();
  const cadre = (w, h) => { if (w === bw && h === bh) return; bw = w; bh = h; if (fb) { gl.deleteFramebuffer(fb); gl.deleteTexture(tc); gl.deleteTexture(td); } const T = (f) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, f, w, h); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t; }; tc = T(gl.RGBA8); td = T(gl.DEPTH_COMPONENT24); fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tc, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, td, 0); };
  // Cache a colour + depth pair, never a flattened picture. Water, characters,
  // gates, totems, warnings and particles are depth-tested again on every frame.
  let fond=null, empreinte='', ombrePrete=false, decorCPU, premiereEau=0;
  const visibles=groupe(), tri=new Lot();
  function cadrage(w,h){
    if(fond?.w===w&&fond.h===h)return;
    if(fond){gl.deleteFramebuffer(fond.fb);for(const b of fond.buffers)gl.deleteRenderbuffer(b)}
    fond={w,h,fb:gl.createFramebuffer(),buffers:[]};
    gl.bindFramebuffer(gl.FRAMEBUFFER,fond.fb);
    for(const [type,slot] of [[gl.RGBA8,gl.COLOR_ATTACHMENT0],[gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT]]){
      const b=gl.createRenderbuffer();fond.buffers.push(b);gl.bindRenderbuffer(gl.RENDERBUFFER,b);
      gl.renderbufferStorage(gl.RENDERBUFFER,type,w,h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,slot,gl.RENDERBUFFER,b)
    }
    fond.ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
    empreinte=''
  }
  // In a moving camera, reject objects beyond the four side planes.
  // The sphere encloses the animated primitive, including sway.
  // Group the authored terrain into conservative bounding boxes once.
  // Keep one indexed terrain draw in follow mode, irrespective of tile count.
  const elements=gl.createBuffer();
  let secteurs, indices, indexCount=0;
  function decouper(d){
    const cells=new Map();
    for(let i=0;i<d.length;i+=30){
      const key=(Math.floor(d[i]/4)+32)*64+Math.floor(d[i+2]/4)+32;
      let cell=cells.get(key);
      if(!cell){cell={lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity],ids:[]};cells.set(key,cell)}
      for(let j=i;j<i+30;j+=10){
        cell.ids.push(j/10);
        for(let k=0;k<3;k++){cell.lo[k]=Math.min(cell.lo[k],d[j+k]);cell.hi[k]=Math.max(cell.hi[k],d[j+k])}
      }
    }
    secteurs=Array.from(cells.values());
    for(const cell of secteurs)cell.ids=Uint32Array.from(cell.ids);
    indices=new Uint32Array(d.length/10)
  }
  function filtrer(v,oeil){
    const planes=[0,1].flatMap(i=>[-1,1].map(sign=>{
      const p=[0,4,8,12].map(j=>v[j+3]+sign*v[j+i]);
      const l=Math.hypot(p[0],p[1],p[2]);return p.map(a=>a/l)
    }));
    indexCount=0;
    tiles:for(const {lo,hi,ids} of secteurs){
      for(const p of planes){
        const x=p[0]<0?lo[0]:hi[0],y=p[1]<0?lo[1]:hi[1],z=p[2]<0?lo[2]:hi[2];
        if(p[0]*x+p[1]*y+p[2]*z+p[3]<-.01)continue tiles
      }
      indices.set(ids,indexCount);indexCount+=ids.length
    }
    gl.bindVertexArray(terrain.v);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices.subarray(0,indexCount),gl.STREAM_DRAW);
    gl.bindVertexArray(null);
    for(let i=0;i<decorCPU.d.length;i++){
      const src=decorCPU.d[i],dst=tri.d[i],a=src.a;
      if(dst.a.length<a.length)dst.a=new Float32Array(a.length);
      let end=0;
      outer:for(let j=0;j<src.n*16;j+=16){
        const x=a[j+3],y=a[j+7],z=a[j+11],r=src.r[j/16];
        // Brindilles, galets et clous : sous deux pixels au loin, on ne les envoie pas.
        const loin=(x-oeil[0])**2+(z-oeil[2])**2;if(r<.42&&loin>(r<.3?190:420))continue;
        for(const p of planes)if(p[0]*x+p[1]*y+p[2]*z+p[3]<-r)continue outer;
        for(let t=0;t<16;t++)dst.a[end++]=a[j+t]
      }
      dst.n=end/16
    }
    envoyer(visibles,tri,gl.DYNAMIC_DRAW)
  }
  let terrain = null; const fixe = groupe(), mobile = groupe();
  return {
    gl, soft, get sanctuaires(){return !!shrine}, perdu: () => gl.isContextLost(),
    terrain(d) { decouper(d);revision++;ombrePrete=false;premiereEau=d.length/10;while(premiereEau>0&&d[premiereEau*10-1]>1.5)premiereEau--; if (terrain) gl.deleteBuffer(terrain.b); const b = gl.createBuffer(), v = terrain?.v || gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 4, 24]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o); }); gl.bindVertexArray(null); terrain = { b, v, n: d.length / 10 }; },
    decor(lot) {
      revision++;ombrePrete=false;decorCPU=lot;
      for(const src of lot.d){
        src.r=new Float32Array(src.n);
        for(let i=0;i<src.n;i++){
          const j=i*16,a=src.a;
          let r=0;for(let t=0;t<12;t++)if(t%4!==3)r+=a[j+t]*a[j+t];
          src.r[i]=Math.sqrt(r)*.87+Math.max(0,-a[j+15])*1.4+.1
        }
      }
      envoyer(fixe, lot, gl.STATIC_DRAW); },
    /** o = { lot, vp, oeil, near, far, amb, w, h, ombre:{centre, demi}, decor, tension, t } */
    rendre(o) {
      envoyer(mobile, o.lot, gl.DYNAMIC_DRAW); const A = o.amb, s = nor(A.sol), c = [0,0], d = o.decor===false?4:26, tex = d * 2 / TO, cx = Math.round(c[0] / tex / 4) * tex * 4, cz = Math.round(c[1] / tex / 4) * tex * 4;
      const LV = M4.mul(M4.ortho(d, d, 1, 90), M4.vue([cx + s[0] * 45, s[1] * 45, cz + s[2] * 45], [cx, 0, cz])); const scene = o.decor !== false;
      let G, first=0,count=0,indexed=false;
      // Les formes d'abord : le sol, plus coûteux, n'est jamais peint sous elles.
      const dessiner = (pi, ps, reg, pf) => { if (pf && G.includes(mobile)) { pf.scene = scene; figurines(o.lot, pf, reg); } gl.useProgram(pi.p); reg(pi.u, 0); for (const g of G) { if (pi.u.uFig) { gl.uniform1f(pi.u.uFig, scene && g === mobile ? 1 : 0); gl.uniform1f(pi.u.uDecor, g === mobile ? 0 : 1); } for (const x of g) if (x.n) { gl.bindVertexArray(x.v); gl.drawArraysInstanced(gl.TRIANGLES, 0, x.geo, x.n); } } if (count && terrain) { gl.useProgram(ps.p); reg(ps.u, 1); if (ps.u.uDecor) gl.uniform1f(ps.u.uDecor, 1); gl.bindVertexArray(terrain.v); if(indexed)gl.drawElements(gl.TRIANGLES,indexCount,gl.UNSIGNED_INT,0);else gl.drawArrays(gl.TRIANGLES, first, count); } };
      gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
      if(!ombrePrete||!scene){
        G=scene?[fixe]:[mobile];count=scene?premiereEau:0;
        gl.bindFramebuffer(gl.FRAMEBUFFER, fo); gl.viewport(0, 0, TO, TO); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); dessiner(P.oi, P.os, (u) => { gl.uniformMatrix4fv(u.uVP, false, LV); if (u.uT) gl.uniform1f(u.uT, o.t); }, P.ofig); gl.disable(gl.POLYGON_OFFSET_FILL);
        ombrePrete=scene
      }
      cadre(o.w,o.h);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,to);
      gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,foret);
      gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,roche);gl.activeTexture(gl.TEXTURE0);
      const dessine=()=>dessiner(P.inst, P.sol, (u, sol) => { gl.uniformMatrix4fv(u.uVP, false, o.vp); gl.uniformMatrix4fv(u.uOmbre, false, LV); gl.uniform3fv(u.uSol, s); gl.uniform3fv(u.uSolC, A.solC); gl.uniform3fv(u.uCielC, A.ciel); gl.uniform3fv(u.uBrumeC, A.brume); gl.uniform3fv(u.uOeil, o.oeil); gl.uniform2fv(u.uBrume, o.brumeDist); gl.uniform1f(u.uT, o.t); gl.uniform1f(u.uSolTex, sol); gl.uniform1f(u.uTension, o.tension || 0); gl.uniform1i(u.uCarte, 0);gl.uniform1f(u.uLibre,o.libre||0);if(u.uEfface)gl.uniform3fv(u.uEfface,o.efface||[0,0,9]);if(u.uVoile){gl.uniform4fv(u.uVoile,o.voile?o.voile.e:[0,0,0,0]);gl.uniform1f(u.uVoileD,o.voile?o.voile.d:0)}gl.uniform1i(u.uForet,2);gl.uniform1i(u.uRoche,3); }, P.fig);
      const clear=()=>{gl.viewport(0,0,o.w,o.h);gl.clearColor(...(scene?[.13,.21,.25]:A.brume),0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)};
      if(o.fixe)cadrage(o.w,o.h);
      if(o.fixe&&fond.ok){
        const id=revision+'|'+o.vp.join();
        if(empreinte!==id){
          gl.bindFramebuffer(gl.FRAMEBUFFER,fond.fb);clear();
          G=[fixe];count=premiereEau;dessine();shrines(o);empreinte=id
        }
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fond.fb);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fb);
        gl.blitFramebuffer(0,0,o.w,o.h,0,0,o.w,o.h,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);
        gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,o.w,o.h);
        G=[mobile];first=premiereEau;count=terrain.n-first
      }else{
        gl.bindFramebuffer(gl.FRAMEBUFFER,fb);clear();
        if(scene){filtrer(o.vp,o.oeil);indexed=true}
        G=scene?[visibles,mobile]:[mobile];count=scene?terrain.n:0
      }
      dessine();if(!o.fixe||!fond.ok)shrines(o);if(o.ombres?.length)taches(o.ombres,o.vp,s);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.DEPTH_TEST); gl.useProgram(P.fin.p); gl.bindVertexArray(vide); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tc); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, td); const u = P.fin.u; gl.uniform1i(u.uC, 0); gl.uniform1i(u.uD, 1); gl.uniform2f(u.uPx, 1 / o.w, 1 / o.h); gl.uniform2f(u.uNF, o.near, o.far); gl.uniform1f(u.uTension, o.tension || 0); gl.uniform1f(u.uContour, 1);gl.uniform1i(u.uRayons,soft?4:o.rapide?6:12);gl.uniform2fv(u.uChoc,o.choc||[0,0]); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0);
    },
  };
}

// totems : le shader des figurines sait effacer un Totem sculpté (uTotem, uEfface) et peindre la matière 6. totems.js l'exige.
window.M1_3D = { totems: 1, creerGL, Lot, M4, nor, sub, cro, BOITE, CYL, CONE, BOULE, ANNEAU };
})();

// Sculpte les images de la créature (100 % originales, calculées ici, aucune ressource externe).
// Usage : node outils/sculpter.mjs <dossier-de-sortie> [echelle]   puis conversion WebP par le même script.
import {createRequire} from 'node:module';import fs from 'node:fs';
const require=createRequire('/');const {chromium}=require('playwright');
const out=process.argv[2]||'../img',k=Number(process.argv[3]||1);
const COMMUN=`precision highp float;uniform vec2 R;uniform float mode;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+7.1;a*=.5;}return s;}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float ell(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/b;}
float cap(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(r1,r2,h);}
float tor(vec3 p,float R1,float r){return length(vec2(length(p.xy)-R1,p.z))-r;}
float rcyl(vec3 p,float r,float hh,float e){vec2 d=vec2(length(p.yz)-r+e,abs(p.x)-hh+e);return min(max(d.x,d.y),0.)+length(max(d,0.))-e;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 peau(float t){return mix(vec3(.030,.010,.030),vec3(.200,.040,.105),t);}
`;
const TETE=COMMUN+`
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
float corps(vec3 p){vec3 q=vec3(abs(p.x),p.y,p.z);
 float d=ell(p-vec3(0,.42,-.12),vec3(.83,.93,.88));
 d=smin(d,ell(p-vec3(0,.98,-.35),vec3(.62,.55,.68)),.3);
 d=smin(d,ell(q-vec3(.3,-.18,.34),vec3(.42,.42,.44)),.24);          // joues
 d=smin(d,cap(q,vec3(.1,.185,.8),vec3(.6,.33,.56),.125,.10),.13);         // arcade
 d=smin(d,ell(p-vec3(0,-.2,.62),vec3(.2,.32,.24)),.18);                 // arête
 d=smax(d,-ell(q-vec3(.335,.02,.86),vec3(.21,.17,.24)),.09);           // orbites
 d=smin(d,cap(q,vec3(.16,-.13,.82),vec3(.5,-.1,.66),.05,.06),.08);     // paupière basse
 // plis du crâne
 float w=sin(p.y*17.+sin(p.x*5.)*1.6+fbm(p*2.5)*5.);
 d+=.011*w*smoothstep(.35,.9,p.y)*smoothstep(-.4,.4,p.z);
 return d;}
float barbe(vec3 p){float d=1e3;
 for(int i=0;i<9;i++){float f=float(i)-4.,s=sign(f+.01),a=abs(f);
  vec3 o=vec3(f*.125,-.36-.012*a*a,.66-.03*a*a);float L=1.30-.07*a;float r0=.108-.006*a;
  vec3 A=o;for(int j=1;j<=9;j++){float t=float(j)/9.;
   vec3 B=o+vec3(f*.05*t+.13*sin(t*5.2+float(i)*1.9)*t+s*a*.035*t*t,-L*t+.24*smoothstep(.70,1.,t),.16*sin(t*3.1)+.1*cos(float(i)*2.4+t*4.)*t);
   d=smin(d,cap(p,A,B,mix(r0,.022,(t-.111)),mix(r0,.022,t)),.035);A=B;}}
 return d;}
vec2 map(vec3 p){vec3 q=vec3(abs(p.x),p.y,p.z);
 float d=smin(corps(p),barbe(p),.13);
 d-=.011*(fbm(p*6.)-.5)+.0035*(n3(p*34.)-.5);
 vec2 r=vec2(d,1.);
 // casque de studio
 vec3 b=p-vec3(0,.34,-.02);float arc=length(vec2(length(b.xy*vec2(1.,.80))-.985,b.z))-.001;
 vec2 e=vec2(length(b.xy*vec2(1.,.80))-.985,b.z);float band=length(max(abs(e)-vec2(.022,.10),0.))-.028;band=max(band,-(b.y-.02));
 r=U(r,vec2(band*.85,2.));
 vec3 c=q-vec3(.965,.20,.02);c.xy*=rot(-.10);
 r=U(r,vec2(rcyl(c,.33,.115,.06),2.));
 r=U(r,vec2(rcyl(c+vec3(.12,0,0),.29,.07,.06),4.));
 float an=length(vec2(length(c.yz)-.327,c.x-.045))-.017;r=U(r,vec2(an,3.));
 float an2=length(vec2(length(c.yz)-.09,c.x-.112))-.03;r=U(r,vec2(an2,2.));
 return r;}
vec3 nor(vec3 p){vec2 e=vec2(.0018,0);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
float ao(vec3 p,vec3 n){float s=0.,w=1.;for(int i=1;i<=5;i++){float h=.05*float(i);s+=w*(h-map(p+n*h).x);w*=.7;}return clamp(1.-2.2*s,0.,1.);}
float sh(vec3 p,vec3 l){float t=.04,r=1.;for(int i=0;i<26;i++){float d=map(p+l*t).x;r=min(r,9.*d/t);t+=clamp(d,.03,.16);if(r<.01||t>2.5)break;}return clamp(r,0.,1.);}
vec4 rendu(vec2 uv){vec3 ro=vec3(0,.12,5.2),rd=normalize(vec3(uv*vec2(1.62,1.62),-5.2));ro.y+=.0;
 float t=3.2;vec2 m=vec2(1);bool hit=false;for(int i=0;i<150;i++){m=map(ro+rd*t);if(m.x<.0011){hit=true;break;}t+=m.x*.78;if(t>7.5)break;}
 if(!hit)return vec4(0);
 vec3 p=ro+rd*t,n=nor(p),v=-rd;float o=ao(p,n);
 vec3 L1=normalize(vec3(-.45,.95,.62)),L2=normalize(vec3(.9,.15,-.55)),L3=normalize(vec3(-.95,-.15,-.45)),L4=normalize(vec3(0.,-.7,.6));
 float f=pow(1.-max(dot(n,v),0.),3.);vec3 col=vec3(0),em=vec3(0);float d1=max(dot(n,L1),0.)*sh(p+n*.01,L1);
 vec3 menthe=vec3(.50,1.,.86);
 if(m.y<1.5){
  float tache=fbm(p*3.2+3.),fin=n3(p*21.);
  float haut=smoothstep(-.9,1.2,p.y);
  vec3 a=peau(clamp(.18+.75*tache*tache*1.6+.12*fin,0.,1.));a=mix(a,vec3(.05,.12,.15),smoothstep(.5,.72,fbm(p*2.1+11.))*.75);
  float ss=pow(clamp(1.-map(p+L1*.18).x/.18,0.,1.),1.);
  col=a*(d1*vec3(2.5,2.25,2.05)+.24*vec3(.5,.9,1.)*(.5+.5*n.y)+.32*max(dot(n,L4),0.)*vec3(.35,1.,.85));
  col+=a*vec3(1.5,.35,.45)*.30*(1.-ss)*o;
  vec3 hv=normalize(L1+v);col+=pow(max(dot(n,hv),0.),42.)*.55*d1+pow(max(dot(n,hv),0.),9.)*.06*d1;
  col+=f*(max(dot(n,L2),0.)*vec3(.35,1.35,1.25)*1.7+max(dot(n,L3),0.)*vec3(.95,.5,1.0)*1.25);
  // lucioles : points bioluminescents sur le front et les tentacules
  vec3 g=vec3(abs(p.x),p.y,p.z)*7.2;vec3 id=floor(g);float al=h31(id+4.);vec3 c=fract(g)-.5-(vec3(h31(id),h31(id+9.),h31(id+17.))-.5)*.45;
  float pt=smoothstep(.17,.05,length(c))*step(.60,al)*(smoothstep(.42,.75,p.y)*smoothstep(.30,.62,abs(p.x)+.25*p.y)+.9*smoothstep(-.42,-.7,p.y));
  em=menthe*pt*.95;
 }else if(m.y<2.5||m.y>3.5){
  bool mousse=m.y>3.5;vec3 a=mousse?vec3(.018,.02,.022):vec3(.055,.075,.08);
  col=a*(d1*2.6+.35*(.5+.5*n.y));vec3 hv=normalize(L1+v);if(!mousse){vec3 r=reflect(-v,n);float env=smoothstep(.1,.9,r.y)*.55+smoothstep(.55,.9,r.x)*.35;col+=env*vec3(.33,.52,.55)*.55+pow(max(dot(n,hv),0.),90.)*1.6*d1;}
  col+=f*max(dot(n,L2),0.)*vec3(.35,1.35,1.25)+f*max(dot(n,L3),0.)*vec3(.95,.5,1.)*.8;
 }else em=menthe*1.25;
 col*=mix(.28,1.,o);
 col=mode<.5?col:em;
 col=1.-exp(-col*1.45);col=pow(col,vec3(.4545));
 return vec4(col,1.);}
void main(){vec4 s=vec4(0);for(int j=0;j<3;j++)for(int i=0;i<3;i++){vec2 f=gl_FragCoord.xy+(vec2(i,j)-1.)/3.;vec2 uv=(f-.5*R)/R.x*2.;s+=rendu(uv);}s/=9.;gl_FragColor=s;}`;
// Texture d'un bras : u = longueur (peau qui se répète), v = travers. Ventouses sur le bord bas.
const BRAS=COMMUN+`
float map(vec3 p){float r=.80;float d=length(p.yz)-r;
 float per=.62;float x=mod(p.x,per)-per*.5;
 vec3 q=vec3(x,p.y+.60,p.z-.52);float s=length(q*vec3(1.,.95,1.))-.235;d=smin(d,s,.07);
 vec3 q2=q-vec3(0.,-.09,.19);d=smax(d,-(length(q2)-.125),.05);
 float X=p.x*6.2831853/6.2;vec3 c=vec3(cos(X)*1.4,sin(X)*1.4,p.y);
 d-=.035*(fbm(c*2.6+p.z)-.5)+.006*(n3(c*16.+p.z*9.)-.5);return d;}
vec3 nor(vec3 p){vec2 e=vec2(.002,0);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}
vec4 rendu(vec2 uv){vec3 p=vec3(uv.x,uv.y,2.);bool hit=false;for(int i=0;i<90;i++){float d=map(p);if(d<.001){hit=true;break;}p.z-=d*.75;if(p.z<-1.2)break;}
 if(!hit)return vec4(0);vec3 n=nor(p),v=vec3(0,0,1);float o=0.,w=1.;for(int i=1;i<=5;i++){float h=.05*float(i);o+=w*(h-map(p+n*h));w*=.7;}o=clamp(1.-2.2*o,0.,1.);
 vec3 L1=normalize(vec3(0.,.8,.75));float d1=max(dot(n,L1),0.),f=pow(1.-max(n.z,0.),2.6);
 float X=p.x*6.2831853/6.2;vec3 c=vec3(cos(X)*1.4,sin(X)*1.4,p.y);float per=.62,x=mod(p.x,per)-per*.5;
 float ven=smoothstep(.26,.2,length(vec2(x,(p.y+.66)*1.05)))*step(p.y,-.35);
 vec3 a=peau(clamp(.16+1.1*fbm(c*2.4)*fbm(c*3.+5.)+.15*n3(c*14.),0.,1.));a=mix(a,vec3(.05,.12,.15),smoothstep(.52,.72,fbm(c*1.7+11.))*.7);a=mix(a,vec3(.36,.15,.20),ven*.8);
 vec3 col=a*(d1*vec3(2.3,2.05,1.9)+.3*vec3(.5,.9,1.)*(.6+.4*n.y));
 col+=pow(max(dot(n,normalize(L1+v)),0.),36.)*.5;col+=f*(max(n.y,0.)*vec3(.35,1.25,1.15)*.95+max(-n.y,0.)*vec3(.95,.45,.95)*.55);col*=mix(.25,1.,o);
 float creux=smoothstep(.13,.05,length(vec2(x,p.y+.70)));vec3 id=floor(vec3(p.x*5.,p.y*5.,1.));float xm=mod(id.x,31.);vec2 cc=fract(vec2(p.x,p.y)*5.)-.5-(vec2(h31(vec3(xm,id.y,7.)),h31(vec3(xm,id.y,9.)))-.5)*.5;
 float pt=smoothstep(.22,.06,length(cc))*step(.80,h31(vec3(xm,id.y,3.)))*step(-.25,p.y)*step(p.y,.55);
 vec3 em=vec3(.5,1.,.86)*(creux*1.1+pt*.8+ven*.10);
 col=mode<.5?col:em;col=1.-exp(-col*1.45);return vec4(pow(col,vec3(.4545)),1.);}
void main(){vec4 s=vec4(0);for(int j=0;j<3;j++)for(int i=0;i<3;i++){vec2 f=gl_FragCoord.xy+(vec2(i,j)-1.)/3.;vec2 uv=vec2(f.x/R.x*6.2,(f.y/R.y-.5)*2.04);s+=rendu(uv);}gl_FragColor=s/9.;}`;
// Décor : cité engloutie, rayons, brume. Trois plans.
const FOND=COMMUN+`
float bat(vec2 p,float s,float ech){float x=p.x*ech+s*17.;float i=floor(x),f=fract(x);float a=h31(vec3(i,s,1.)),b=h31(vec3(i,s,2.));float w=.16+.2*b,H=.05+.42*a*a;
 float inc=(b-.5)*.22;float c=abs(f-.5+inc*(p.y))-w*(1.-p.y*.45);float top=p.y-H-.018*step(.5,fract(x*6.))-.01*fbm(vec3(x*9.,s,1.));
 float d=max(c,top);float fen=step(abs(f-.5+inc*p.y),w*.3)*step(abs(p.y-H*.55),H*.22)*step(.55,b);return smoothstep(.02,-.01,d)*(1.-fen*.85);}
void main(){vec2 u=gl_FragCoord.xy/R;float asp=R.x/R.y;vec2 p=vec2((u.x-.5)*asp,u.y);
 vec3 c=mix(vec3(.010,.040,.052),vec3(.030,.145,.165),smoothstep(.0,.62,u.y));c=mix(c,vec3(.10,.34,.35),smoothstep(.45,1.12,u.y)*.75);
 vec2 s=vec2(.10,1.25);vec2 d=p-s;float an=atan(d.x,-d.y);float r=0.;r+=smoothstep(.45,.9,n3(vec3(an*13.,2.,1.)))*.6+smoothstep(.4,.9,n3(vec3(an*31.,5.,2.)))*.4;
 c+=vec3(.16,.42,.40)*r*exp(-length(d)*1.5)*.75;c+=vec3(.20,.42,.38)*exp(-length(d*vec2(1.,1.3))*2.6)*.9;
 for(int i=0;i<4;i++){float f=float(i);vec2 q=vec2(p.x+f*.13,u.y-.10+f*.035);float m=bat(q,f+1.,3.6-f*.62);vec3 k=mix(vec3(.045,.165,.18),vec3(.010,.038,.047),f/3.);c=mix(c,k,m*(.72+.09*f));c=mix(c,vec3(.040,.150,.162),.16*smoothstep(.5,.0,u.y)*(1.-f/4.));}
 c+=vec3(.02,.06,.06)*(fbm(vec3(p*3.,1.))-.5);float v=h31(vec3(gl_FragCoord.xy,1.));c+=(v-.5)*.007;
 c=mix(c,vec3(.0157,.0627,.0784),smoothstep(.20,.0,u.y));
 gl_FragColor=vec4(c,1.);}`;
const jobs=[['tete',TETE,760,900,0,.90],['tete-lueur',TETE,760,900,1,.8],['bras',BRAS,1240,96*2,0,.9],['bras-lueur',BRAS,1240,96*2,1,.8],['abysse',FOND,900,1200,0,.82]];
const only=process.argv[4];
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage();
for(const [nom,src,W,H,mode,q] of jobs){if(only&&!only.split(',').includes(nom))continue;const t=Date.now();
 const url=await p.evaluate(async([src,W,H,mode,q])=>{const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('webgl',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true});if(!g)return 'ERR pas de WebGL';
  const S=(t,s)=>{const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(x));return x};
  const P=g.createProgram();g.attachShader(P,S(g.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'));g.attachShader(P,S(g.FRAGMENT_SHADER,src));g.linkProgram(P);if(!g.getProgramParameter(P,g.LINK_STATUS))throw Error(g.getProgramInfoLog(P));g.useProgram(P);
  g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.bindAttribLocation(P,0,'a');g.vertexAttribPointer(g.getAttribLocation(P,'a'),2,g.FLOAT,false,0,0);
  g.uniform2f(g.getUniformLocation(P,'R'),W,H);g.uniform1f(g.getUniformLocation(P,'mode'),mode);g.enable(g.SCISSOR_TEST);const T=128;
  for(let y=0;y<H;y+=T)for(let x=0;x<W;x+=T){g.scissor(x,y,T,T);g.drawArrays(g.TRIANGLES,0,3);g.finish();await new Promise(r=>setTimeout(r,0))}
  return c.toDataURL('image/webp',q)},[src,Math.round(W*k),Math.round(H*k),mode,q]).catch(e=>'ERR '+e.message);
 if(!url.startsWith('data:')){console.log(nom,url.slice(0,600));continue}
 const buf=Buffer.from(url.split(',')[1],'base64');fs.writeFileSync(out+'/'+nom+'.webp',buf);console.log(nom,buf.length,(Date.now()-t)/1000+'s')}
await b.close();

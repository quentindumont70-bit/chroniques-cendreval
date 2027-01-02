// Assemble une page unique et autonome. Les modules existants sont LUS dans big-cthu-beta, jamais modifiés ni recopiés dans le dépôt.
// Usage : node outils/assembler.mjs [sortie.html]
import fs from 'node:fs';import path from 'node:path';import {ICI,BETA,lire} from './charger.mjs';
const out=path.resolve(process.argv[2]||ICI+'/dist/index.html'),img=n=>'data:image/webp;base64,'+fs.readFileSync(ICI+'/img/'+n+'.webp').toString('base64');
const sur=s=>s.replace(/<\/script/gi,'<\\/script');
const isole=(nom,f)=>'{const module={exports:{}};(function(module,window,document,localStorage){'+lire(BETA+'/'+f)+'\n})(module,undefined,undefined,undefined);globalThis.'+nom+'=module.exports;}';
const css=lire(ICI+'/style.css').replace(/url\((\w[\w-]*)\.webp\)/g,(_,n)=>'url('+img(n)+')');
const js=['<script>',isole('Routine','personal-routine.js'),isole('Collectes','maison-collectes.js'),lire(ICI+'/src/noyau.js'),lire(ICI+'/src/contenu.js'),lire(ICI+'/src/scene.js'),
 'globalThis.IMAGES='+JSON.stringify({tete:img('tete'),teteLueur:img('tete-lueur'),bras:img('bras'),brasLueur:img('bras-lueur')})+';'].map((s,i)=>i?sur(s):s).join('\n')+'</script>\n'
 +'<script type="text/plain" id="cuisine-source">'+sur(lire(BETA+'/kitchen-shared.js'))+'</script>\n<script>'+sur(lire(ICI+'/src/app.js'))+'</script>';
const html=lire(ICI+'/index.html').replace('<!--STYLE-->',()=>'<style>\n'+css+'\n</style>').replace('<!--SCRIPTS-->',()=>js);
fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,html);console.log(out,Math.round(html.length/1024)+' Ko');

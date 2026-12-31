// node build.mjs            → dist/          (cockpit + atelier)
// node build.mjs --publier → dist/ puis public/outbinched/index.html (rien d'autre n'y est touché)
// node build.mjs --joueur   → dist-joueur/   (sans atelier ni notes de découverte)
import { build } from 'esbuild';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
const joueur = process.argv.includes('--joueur'), dossier = joueur ? 'dist-joueur' : 'dist';
const notes = { name: 'notes', setup(b) { b.onLoad({ filter: /registry\.ts$/ }, async (a) => ({ loader: 'ts', contents: (await readFile(a.path, 'utf8')).replace(/atelier: \{ decouverte: .*? \},\n/g, "atelier: { decouverte: '', source: '' },\n") })); } };
const r = await build({ entryPoints: ['src/main.ts'], bundle: true, format: 'iife', target: 'es2022', minify: true, write: false, define: { ATELIER: String(!joueur) }, plugins: joueur ? [notes] : [], legalComments: 'none' });
const police = async (n, f, g) => `@font-face{font-family:"${n}";font-weight:${g};font-display:block;src:url(data:font/woff2;base64,${(await readFile('node_modules/@fontsource/' + f)).toString('base64')}) format("woff2")}`;
const css = (await Promise.all([police('Jacquard 24', 'jacquard-24/files/jacquard-24-latin-400-normal.woff2', 400), police('Pixelify Sans', 'pixelify-sans/files/pixelify-sans-latin-500-normal.woff2', '400 600'), police('Pixelify Sans', 'pixelify-sans/files/pixelify-sans-latin-700-normal.woff2', 700), police('Alegreya Sans', 'alegreya-sans/files/alegreya-sans-latin-500-normal.woff2', '400 600'), police('Alegreya Sans', 'alegreya-sans/files/alegreya-sans-latin-700-normal.woff2', 700)])).join('') + (await readFile('src/style.css', 'utf8'));
const portraits = await readFile('src/vignettes.webp').then((f) => `:root{--portraits:url(data:image/webp;base64,${f.toString('base64')})}`, () => '');
const js = r.outputFiles[0].text.replaceAll('</script', '<\\/script');
const html = (await readFile('src/index.html', 'utf8')).replace('/*STYLE*/', () => css + portraits).replace('/*SCRIPT*/', () => js);
await rm(dossier, { recursive: true, force: true }); await mkdir(dossier, { recursive: true });
await writeFile(dossier + '/index.html', html); await cp('modes', dossier + '/modes', { recursive: true });
for (const f of ["cockpit-options.js", "cockpit-options.css"]) await cp("../../public/outbinched/" + f, dossier + "/" + f);
console.log(dossier, Math.round(html.length / 1024) + ' Ko');
if (process.argv.includes('--publier') && !joueur) await writeFile('../../public/outbinched/index.html', html);

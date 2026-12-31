import { build } from 'esbuild'; import { readFileSync as r, writeFileSync as w, mkdirSync, copyFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const o = await build({ entryPoints: ['src/main.js'], bundle: true, write: false, minify: !process.argv.includes('--lisible'), format: 'esm', target: 'es2022', legalComments: 'none' });
const f = (n, d, s = 'normal') => `@font-face{font-family:"${n}";font-style:${s};src:url(data:font/woff2;base64,${r(`node_modules/@fontsource/${d}/files/${d}-latin-400-${s}.woff2`).toString('base64')}) format("woff2")}`;
mkdirSync('dist', { recursive: true });
const h = r('src/index.html', 'utf8').replace('/*FONTS*/', () => f('Jersey 20', 'jersey-20') + f('Jacquard 24', 'jacquard-24') + f('Alegreya', 'alegreya') + f('Alegreya', 'alegreya', 'italic')).replace('/*CSS*/', () => r('src/style.css', 'utf8')).replace('/*JS*/', () => o.outputFiles[0].text.replaceAll('</script', '<\\/script'));
w('dist/index.html', h); if (process.argv.includes('--publier')) { mkdirSync('../../public/outbinched/modes/venus', { recursive: true }); copyFileSync('dist/index.html', '../../public/outbinched/modes/venus/index.html'); } console.log(`${(h.length / 1024).toFixed(0)} Ko`);

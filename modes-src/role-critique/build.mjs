import { build } from 'esbuild'; import { readFileSync as r, writeFileSync as w, mkdirSync } from 'fs';
const o = await build({ entryPoints: ['src/main.js'], bundle: true, write: false, minify: process.argv.includes('--min'), target: 'es2022', legalComments: 'none' });
const f = (n, file) => `@font-face{font-family:"${n}";src:url(data:font/woff2;base64,${r(`node_modules/@fontsource/${file}/files/${file}-latin-400-normal.woff2`).toString('base64')}) format("woff2")}`;
mkdirSync('dist', { recursive: true });
w('dist/role-critique.html', r('src/index.html', 'utf8').replace('/*FONTS*/', () => f('Jersey 20', 'jersey-20') + f('Jacquard 24', 'jacquard-24')).replace('/*CSS*/', () => r('src/style.css', 'utf8')).replace('/*JS*/', () => o.outputFiles[0].text.replaceAll('</script', '<\\/script')));

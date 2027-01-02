// Assemble tout en une seule page, sans dépendance : node build.mjs [fichier de sortie]
import { readFileSync as lire, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
const ici = import.meta.dirname, faits = new Map(), ordre = [];
const nomMod = (f) => 'm_' + f.slice(ici.length + 1).replace(/\W/g, '_');
function module(f) {
  if (faits.has(f)) return; faits.set(f, 1); let s = lire(f, 'utf8'); const deps = [], exp = [];
  s = s.replace(/^import\s+(?:(\{[^}]*\})|\*\s+as\s+(\w+))\s+from\s+'([^']+)';?/gm, (_, liste, ns, c) => { const g = resolve(dirname(f), c); module(g); deps.push(g); return `const ${liste ? liste.replace(/\bas\b/g, ':') : ns} = ${nomMod(g)};`; });
  s = s.replace(/^export\s+\{([^}]*)\};?/gm, (_, l) => { exp.push(...l.split(',').map((x) => x.trim()).filter(Boolean)); return ''; });
  s = s.replace(/^export\s+((?:async\s+)?(?:function|class|const|let)\s+)(\w+)/gm, (_, k, n) => { exp.push(n); return k + n; });
  if (/^export const [^\n]*?\b(?:, )(\w+) = \(/m.test(lire(f, 'utf8').replace(/\{[^\n]*/g, ''))) console.warn('à vérifier : plusieurs exports sur une ligne dans', f);
  if (/^export |^import /m.test(s)) throw new Error('syntaxe non gérée dans ' + f); ordre.push(`const ${nomMod(f)}=(()=>{${s}\nreturn{${[...new Set(exp)].join(',')}};})();`);
}
module(resolve(ici, 'src/app.js'));
const js = `(()=>{'use strict';${ordre.join('\n')}})();`.replace(/<\/script/gi, '<\\/script'), police = lire(resolve(ici, 'src/police-jersey20.css'), 'utf8'), css = lire(resolve(ici, 'src/style.css'), 'utf8');
const html = lire(resolve(ici, 'src/index.html'), 'utf8').replace('/*POLICES*/', () => police).replace('/*STYLE*/', () => css).replace('/*JEU*/', () => js), sortie = resolve(process.argv[2] || resolve(ici, 'dist/index.html'));
mkdirSync(dirname(sortie), { recursive: true }); writeFileSync(sortie, html); console.log(sortie, Math.round(html.length / 1024) + ' Ko');

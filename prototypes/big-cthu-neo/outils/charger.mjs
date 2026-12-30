// Charge un module existant de big-cthu-beta (ou du prototype) sans DOM ni stockage : on lit le code, on ne le copie pas.
import fs from 'node:fs';import {fileURLToPath} from 'node:url';import path from 'node:path';
export const ICI=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const BETA=path.resolve(ICI,'../../big-cthu-beta');
export const lire=f=>fs.readFileSync(f,'utf8');
export function charge(f){const module={exports:{}},g={};new Function('module','window','document','localStorage','globalThis',lire(f))(module,undefined,undefined,undefined,g);return Object.keys(module.exports).length?module.exports:g}
export const Noyau=()=>{const module={exports:{}};new Function('module',lire(ICI+'/src/noyau.js'))(module);return module.exports};
export const Routine=()=>charge(BETA+'/personal-routine.js');
export const Collectes=()=>charge(BETA+'/maison-collectes.js');
export const Cuisine=()=>charge(BETA+'/kitchen-shared.js').BCKitchen;

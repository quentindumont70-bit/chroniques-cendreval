// Package the audited Big Cthu public beta without copying any other repository data.
// GitHub Pages publishes pages-dist/, not the repository root.
import { readFile, readdir, lstat, mkdir, copyFile } from 'node:fs/promises';
import { resolve, join, basename } from 'node:path';

const source = resolve('big-cthu-beta');
const destinationRoot = resolve('pages-dist');
const destination = join(destinationRoot, 'big-cthu-beta');
const sw = await readFile(join(source, 'sw.js'), 'utf8');
const assetList = sw.match(/const ASSETS=\[([\s\S]*?)\];/);
if (!assetList) throw new Error('Big Cthu: service worker asset manifest not found');

const assetNames = [...assetList[1].matchAll(/'\.\/([^']+)'/g)].map((match) => match[1]);
// A single reviewed public JSON is served network-only; the worker never caches it.
const publicNavigation = 'cockpit-navigation.json';
// Reviewed local photo and decorative PDF modules only; do not extend the public extension pattern.
const reviewedPhotoModules = new Set(['tournee-photo-identity.mjs', 'tournee-photo-future-backup.mjs', 'tournee-photo-backup-code.mjs', 'tournee-photo-lot.mjs', 'tournee-photo-lot-ui.mjs', 'tournee-passation-file-v1.mjs', 'tournee-passation-file-ui.mjs','tournee-passation-pdf.mjs','tournee-passation-zen-assets.mjs','tournee-passation-zen.mjs','tournee-passation-zen-scenes.mjs']);
const allowed = [...new Set([...assetNames, 'sw.js', publicNavigation])];
if (allowed.length < 30 || !allowed.includes('index.html') || !allowed.includes('manifest.webmanifest')
    || !allowed.includes('icon.svg') || !allowed.includes('apprentissage.html')
    || !allowed.includes('flashcards.html')) {
  throw new Error('Big Cthu: incomplete or invalid public asset manifest');
}
if (allowed.length !== assetNames.length + 2) {
  throw new Error('Big Cthu: duplicate paths in service worker assets');
}
for (const name of allowed) {
  if (basename(name) !== name || (name !== publicNavigation && !reviewedPhotoModules.has(name) && !/^[a-z0-9][a-z0-9.-]*\.(?:html|css|js|svg|png|webp|webmanifest)$/.test(name))) {
    throw new Error('Big Cthu: disallowed asset name: ' + name);
  }
}

const entries = await readdir(source, { withFileTypes: true });
const existing = entries.map((entry) => entry.name);
for (const entry of entries) {
  if (!entry.isFile() || !allowed.includes(entry.name)) {
    throw new Error('Big Cthu: unreviewed or non-file asset in public source: ' + entry.name);
  }
}
for (const name of allowed) {
  if (!existing.includes(name)) throw new Error('Big Cthu: missing public asset: ' + name);
  if (!(await lstat(join(source, name))).isFile()) throw new Error('Big Cthu: unsafe asset type: ' + name);
}
if (!(await lstat(destinationRoot)).isDirectory()) {
  throw new Error('Big Cthu: pages-dist is missing; build the existing site first');
}
const rawNavigation = await readFile(join(source, publicNavigation), 'utf8');
if (rawNavigation.length > 2048) throw new Error('Big Cthu: oversized public navigation');
const nav = JSON.parse(rawNavigation);
const accepted = new Set(['maison', 'kitchen', 'budget', 'agenda', 'musique', 'sport']);
if (!nav || Object.keys(nav).sort().join() !== 'modules,version' || nav.version !== 1
    || !Array.isArray(nav.modules) || nav.modules.length < 1 || nav.modules.length > accepted.size
    || new Set(nav.modules).size !== nav.modules.length || nav.modules.some((name) => !accepted.has(name))) {
  throw new Error('Big Cthu: invalid public navigation');
}
await mkdir(destination, { recursive: true });
for (const name of allowed) {
  await copyFile(join(source, name), join(destination, name));
}
console.log('Big Cthu: staged ' + allowed.length + ' reviewed static assets to pages-dist/big-cthu-beta/');

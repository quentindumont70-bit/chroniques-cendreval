/* Cache only this public prototype shell. Never cache clinical/UGAP/private data. */
const CACHE='big-cthu-public-v2-v424';
// Only the three public, cinematic background photographs can be stored after a successful first view.
// Cross-origin images are cached separately from the app shell; no user information enters this cache.
const PUBLIC_SCENERY_CACHE='big-cthu-public-scenery-v1';
const PUBLIC_ALPINE_PHOTO='/photo-1649401691853-6ecfa00f044e';
const PUBLIC_SCENERY_PHOTOS=new Set([PUBLIC_ALPINE_PHOTO,'/photo-1523486230352-65ff5222cea4','/photo-1648565726114-cfb73eb46340']);
const ASSETS=['./','./index.html','./anniversaires.html','./anniversaires.js','./cockpit-navigation.js','./cockpit-themes.css','./cockpit-palette.css','./massage.html','./massage.css','./massage-figures.js','./massage.js','./cockpit-skins.css','./skin-tidecrypt.svg','./skin-tidecrypt-horizon-v2.webp','./tidecrypt-player.js','./skin-abyss-v1.webp','./skin-poste-v1.webp','./skin-jardin-v1.webp','./cinema-upgrade.css','./cockpit-themes.js','./maison-pulse.js','./maison-collectes.js','./maison-collectes.css','./nutrition.html','./cinema-nutrition.css','./nutrition-hub.js','./musique.html','./cinema-musique.css','./musique-studio.js','./action-favorites.js','./active-pulse.js','./local-shell.js','./personal-routine.js','./daily-weather.js','./local-shell.css','./idel-echeances.html','./idel-echeances-core.js','./idel-echeances.js','./next-session.js','./cockpit-neuf.html','./premium-cinema.html','./organic-cinema.html','./medical-ops-cinema.html','./tournee-complete.html','./tournee-rejoindre.html','./tournee.webmanifest','./tournee-partage.css','./tournee-planning.js','./tournee-lecture.html','./tournee-lecture.css','./tournee-lecture.js','./tournee-lecture-core.js','./tournee-lecture-envoi.js','./tournee-lecture-guide.js','./tournee-qr.js','./tournee-partage.js','./tournee-partage-core.js','./tournee-partage-lien.js','./tournee-guest-day.js','./tournee-passation-link.js','./tournee-passation-scope-v4.js','./tournee-passation-file-v1.mjs','./tournee-passation-file-ui.mjs','./tournee-passation-pdf.mjs','./tournee-passation-zen-assets.mjs','./tournee-passation-zen.mjs','./tournee-passation-zen-scenes.mjs','./tournee-photo-store.js','./tournee-photo-diagnostic.js','./tournee-photo-diagnostic-ui.js','./tournee-photo-diagnostic-v2.js','./tournee-photo-diagnostic-ui-v2.js','./tournee-photo-identity.mjs','./tournee-photo-future-backup.mjs','./tournee-photo-future-ui.js','./tournee-photo-backup-code.mjs','./tournee-photo-lot.mjs','./tournee-photo-lot-ui.mjs','./tournee-inbox.js','./tournee-relay-client.js','./tournee-relay-test-ui.js','./tournee-relay-live-ui.js','./tournee-inbox-live.js','./tournee-medical-ops.css','./tournee-v262-mobile.css','./tournee-v263-calendar.css','./tournee-v266-intake.css','./tournee-v267-patients.css','./tournee-demarrage.html','./tournee-controle-iphone.html','./tournee-secours-v246.html','./tournee-import-v247.html','./tournee-quick-core.js','./tournee-diagnostic.html','./tournee-diagnostic-local.js','./tournee.html','./absences-demo.html','./absences-demo-core.js','./installation-iphone.html','./mobile-boot.js','./maison.html','./cinema-maison.css','./equipements.html','./migration-maison.html','./discobinch.html','./entretiens.html','./depenses-maison.html','./registre-maison.html','./force.html','./recettes.html','./kitchen.html','./shopping-pin.js','./kitchen-shared.js','./spartiate-fuel.js','./spartiate.html','./spartiate-suivi.html','./escalade.html','./programmes.html','./repas.html','./contrats.html','./consommations.html','./rpg.html','./ugap-demo.html','./agenda.html','./capture.html','./cinema-daily.css','./passions.html','./cerveau.html','./garde-manger.html','./budget.html','./voyages.html','./voyages-core.js','./cantine.html','./cantine-core.js','./etudes.html','./apprentissage.html','./apprentissage-data.js','./parcours-scolaires.html','./code-permis.html','./annales.html','./examens.html','./flashcards.html','./fiches-imprimables.html','./etudiant.html','./outils.html','./outils-mesure.html','./outils-atelier.html','./outils-tempo.html','./outils-favoris.html','./outils-chantier.html','./outils-scientifique.html','./outils-photo.html','./outils-intervalles.html','./sauvegardes.html','./cinema-coffre.css','./manifest.webmanifest','./icon.svg','./apple-touch-icon.png'];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(a=>new Request(new URL(a,self.registration.scope),{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('big-cthu-public-v2-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',event=>{
 const r=event.request;
 if(r.method!=='GET')return;
 const url=new URL(r.url);
 // Safari asks for CSS background images as cross-origin no-cors subresources.
 // Cache these three public photographs only; after the first online view they remain
 // available offline, but never let its CDN failure block installation of the app.
 if(url.hostname==='images.unsplash.com'&&PUBLIC_SCENERY_PHOTOS.has(url.pathname)&&r.destination==='image'){
  event.respondWith((async()=>{
   let gallery=null;
   try{
    gallery=await caches.open(PUBLIC_SCENERY_CACHE);
    const hit=await gallery.match(r);
    if(hit)return hit;
   }catch(e){/* Safari private mode or quota errors must not hide an online photo */}
   const response=await fetch(r);
   if(gallery&&(response.ok||response.type==='opaque')){
    try{await gallery.put(r,response.clone())}catch(e){/* storage quota: online photo still displays */}
   }
   return response;
  })());
  return;
 }
 if(url.origin!==self.location.origin)return;
 const asset=ASSETS.find(a=>new URL(a,self.registration.scope).pathname===url.pathname);
 if(r.mode==='navigate'){
  const offlineCopy=async()=>{
   const cached=await caches.match(r,{ignoreSearch:true});
   if(cached)return cached;
   if(asset)return (await caches.match(asset)) || (await caches.match('./index.html'));
   return caches.match('./index.html');
  };
  event.respondWith(fetch(r,{cache:'no-store'}).then(async response=>{
   if(response.status>=500)return (await offlineCopy())||response;
   return response;
  }).catch(offlineCopy));
  return;
 }
 if(asset)event.respondWith(caches.match(r,{ignoreSearch:true}).then(hit=>hit||fetch(r)));
});

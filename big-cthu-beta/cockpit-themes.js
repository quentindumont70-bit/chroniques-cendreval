/* Big Cthu V323 — appearance only. No patient, task or other data is moved. */
(function(){
'use strict';
const KEY='big-cthu-cockpit-theme-v1';
const themes={premium:'Cockpit classique',organic:'Les Abysses',medical:'Poste 07',garden:'Le Jardin',tidecrypt:'La Crypte des marées'};
const root=document.documentElement;
function valid(name){return Object.prototype.hasOwnProperty.call(themes,name)}
function stored(){
 try{const name=localStorage.getItem(KEY);return valid(name)?name:'premium'}
 catch(e){return 'premium'}
}
function apply(name,persist){
 if(!valid(name))return false;
 root.dataset.cthuTheme=name;
 if(persist){
  try{localStorage.setItem(KEY,name)}
  catch(e){
   const status=document.getElementById('cthuThemeStatus');
   if(status)status.textContent='Thème changé pour cette session ; stockage indisponible.';
  }
 }
 const cinemaLabel=document.getElementById('cthuCinemaThemeName');
 if(cinemaLabel)cinemaLabel.textContent=themes[name].toLocaleUpperCase('fr');
 const label=document.getElementById('cthuThemeCurrent');
 if(label)label.textContent=themes[name];
 document.querySelectorAll('[data-cthu-choice]').forEach(button=>{
  const selected=button.dataset.cthuChoice===name;
  button.setAttribute('aria-pressed',selected?'true':'false');
 });
 return true;
}
// Preview stays inside the dialog. Only confirmation touches the live skin or storage.
function setupGallery(toggle,menu){
 if(!toggle){
  const host=document.querySelector('main');
  if(!host)return;
  const holder=document.createElement('div');
  holder.className='palette-holder';
  toggle=document.createElement('button');
  toggle.type='button';
  toggle.id='cthuThemeToggle';
  holder.append(toggle);
  host.prepend(holder);
 }
 const gallery=document.createElement('dialog');
 gallery.id='paletteGallery';
 gallery.setAttribute('aria-labelledby','paletteTitle');
 gallery.innerHTML=`
  <h2 id="paletteTitle">Ambiance du cockpit</h2>
  <div class="palette-photo"><strong aria-live="polite"></strong></div>
  <div class="palette-list" role="group" aria-label="Prévisualiser un fond"></div>
  <div class="palette-actions"><button type="button">Annuler</button><button type="button">Appliquer</button></div>`;
 const list=gallery.querySelector('.palette-list');
 const [cancel,confirm]=gallery.querySelectorAll('button');
 const status=document.createElement('span');
 status.id='cthuThemeStatus';
 status.setAttribute('role','status');
 menu?.remove();
 toggle.after(status);
 document.body.append(gallery);
 toggle.textContent='Apparence';
 toggle.setAttribute('aria-haspopup','dialog');
 toggle.setAttribute('aria-controls',gallery.id);
 toggle.setAttribute('aria-expanded','false');
 function preview(name){
  gallery.dataset.palette=name;
  gallery.querySelector('strong').textContent=themes[name];
  for(const item of list.children)item.setAttribute('aria-pressed',String(item.dataset.palette===name));
 }
 for(const [name,title] of Object.entries(themes)){
  const item=document.createElement('button');
  item.type='button';
  item.dataset.palette=name;
  item.textContent=title;
  item.addEventListener('click',()=>preview(name));
  list.append(item);
 }
 toggle.addEventListener('click',()=>{
  preview(root.dataset.cthuTheme);
  toggle.setAttribute('aria-expanded','true');
  gallery.showModal();
  list.querySelector('[aria-pressed=true]').focus();
 });
 cancel.addEventListener('click',()=>gallery.close());
 confirm.addEventListener('click',()=>{
  status.textContent='';
  apply(gallery.dataset.palette,true);
  gallery.close();
 });
 gallery.addEventListener('close',()=>{
  toggle.setAttribute('aria-expanded','false');
  toggle.focus();
 });
 window.addEventListener('pageshow',event=>{
  if(event.persisted)apply(stored(),false);
 });
 apply(stored(),false);
}

function setup(){
 if(document.body && !document.body.dataset.cthuPalette && document.querySelector('link[href="./cockpit-palette.css"]')){
  document.body.dataset.cthuPalette='module';
 }
 let toggle=document.getElementById('cthuThemeToggle');
 let menu=document.getElementById('cthuThemeMenu');
 if(document.body?.dataset.cthuPalette && document.body.dataset.profile!=='steph' && typeof HTMLDialogElement!=='undefined' && HTMLDialogElement.prototype.showModal){
  setupGallery(toggle,menu);
  return;
 }
 // En dehors du cockpit, monter un sélecteur local seulement dans les pages explicitement opt-in.
 if((!toggle||!menu)&&document.body&&(document.body.dataset.cthuThemeTentacle==='yes'||document.body.dataset.cthuPalette)){
  const host=document.querySelector('header')||document.querySelector('main');
  if(host){
   const holder=document.createElement('div');
   holder.className='cthu-theme-wrap cthu-theme-mini';
   holder.innerHTML='<button class="pill" id="cthuThemeToggle" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="cthuThemeMenu">🎨 Apparence</button>'+
    '<div id="cthuThemeMenu" role="group" aria-label="Choix du thème Big Cthu" hidden>'+
    '<div class="cthu-theme-title">Un thème pour toutes les tentacules</div>'+
    '<button type="button" class="cthu-theme-choice" data-cthu-choice="premium" data-theme="premium" aria-pressed="false"><span class="cthu-theme-swatch" aria-hidden="true"></span><span><strong>Command Center Premium</strong><small>Bleu nuit · élégance</small></span></button>'+
    '<button type="button" class="cthu-theme-choice" data-cthu-choice="organic" data-theme="organic" aria-pressed="false"><span class="cthu-theme-swatch" aria-hidden="true"></span><span><strong>Les Abysses</strong><small>Violet · cuivre</small></span></button>'+
    '<button type="button" class="cthu-theme-choice" data-cthu-choice="medical" data-theme="medical" aria-pressed="false"><span class="cthu-theme-swatch" aria-hidden="true"></span><span><strong>Poste 07</strong><small>Cyan · précision</small></span></button>'+
    '<button type="button" class="cthu-theme-choice" data-cthu-choice="garden" data-theme="garden" aria-pressed="false"><span class="cthu-theme-swatch" aria-hidden="true"></span><span><strong>Le Jardin</strong><small>Verts doux</small></span></button>'+
    '<button type="button" class="cthu-theme-choice" data-cthu-choice="tidecrypt" data-theme="tidecrypt" aria-pressed="false"><span class="cthu-theme-swatch" aria-hidden="true"></span><span><strong>La Crypte des marées</strong><small>Port englouti</small></span></button>'+
    '<span id="cthuThemeStatus" role="status">Préférence locale à cet appareil.</span></div>';
   if(host.tagName==='MAIN')host.prepend(holder);
   else host.append(holder);
   toggle=document.getElementById('cthuThemeToggle');
   menu=document.getElementById('cthuThemeMenu');
  }
 }
 if(!toggle||!menu)return;
 const live=document.body&&Object.prototype.hasOwnProperty.call(document.body.dataset,'cthuSkinLive');
 if(live){menu.classList.add('cthu-skin-menu');document.body.append(menu)}
 apply(stored(),false);
 // V119 : garantir la visibilité complète du menu sur les iPhone étroits.
 const placeMenu=()=>{
  if(typeof window==='undefined'||!toggle.getBoundingClientRect||!menu.style)return;
  if(live){
   const bottom=toggle.getBoundingClientRect().bottom;
   menu.style.setProperty('--cthu-theme-top',Math.max(12,bottom+9)+'px');
   return;
  }
  const viewport=window.visualViewport?.width||window.innerWidth;
  if(!Number.isFinite(viewport)||viewport<=0)return;
  if(viewport>750){menu.style.left='';menu.style.right='';menu.style.width='';return}
  const rect=toggle.getBoundingClientRect();
  const margin=12;
  const width=Math.min(340,Math.max(160,viewport-margin*2));
  const left=Math.max(margin,Math.min(rect.right-width,viewport-width-margin));
  menu.style.width=width+'px';
  menu.style.left=(left-rect.left)+'px';
  menu.style.right='auto';
 };
 const close=()=>{
  menu.hidden=true;
  toggle.setAttribute('aria-expanded','false');
 };
 toggle.addEventListener('click',()=>{
  const open=menu.hidden;
  if(open)placeMenu();
  menu.hidden=!open;
  toggle.setAttribute('aria-expanded',open?'true':'false');
 });
 if(typeof window!=='undefined'&&window.addEventListener){
  window.addEventListener('resize',()=>{if(!menu.hidden)placeMenu()});
 }
 menu.querySelectorAll('[data-cthu-choice]').forEach(button=>{
  button.addEventListener('click',()=>{
   apply(button.dataset.cthuChoice,true);
   close();
   toggle.focus();
  });
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){close();toggle.focus()}});
 document.addEventListener('click',e=>{
  if(!menu.hidden&&!menu.contains(e.target)&&!toggle.contains(e.target))close();
 });
}
// Exécuté dans <head> avant le premier rendu, sans imposer de requête réseau.
apply(stored(),false);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true});
else setup();
})();

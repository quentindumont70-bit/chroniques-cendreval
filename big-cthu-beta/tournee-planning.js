/* Planning du cabinet : qui travaille quel jour. Rangé dans le coffre chiffré, donc partagé par la synchro.
   planning_inf_v1 : [{id, n: prénom, c: couleur}] · planning_v1 : {"AAAA-MM-JJ": [id, …]}. */
(function(root){'use strict';
 const COLORS=['#2f80ed','#e0457b','#f2994a','#27ae60','#9b51e0','#00a7b5','#d4a017','#6b7785'],MAX=6;
 const DAY=/^\d{4}-\d{2}-\d{2}$/,pad=n=>String(n).padStart(2,'0');
 const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),date=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};
 const okColor=c=>/^#[0-9a-f]{6}$/i.test(c);
 function people(x){return (Array.isArray(x)?x:[]).filter(p=>p&&/^[A-Za-z0-9-]{1,40}$/.test(p.id)&&typeof p.n==='string').map(p=>({id:p.id,n:p.n.slice(0,40),c:okColor(p.c)?p.c:COLORS[7]}))}
 function ink(c){const [r,g,b]=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));return r*.299+g*.587+b*.114>150?'#14202b':'#ffffff'}
 function month(ym){const [y,m]=ym.split('-').map(Number),first=new Date(y,m-1,1,12),n=new Date(y,m,0,12).getDate(),lead=(first.getDay()+6)%7;return {lead,days:Array.from({length:n},(_,i)=>y+'-'+pad(m)+'-'+pad(i+1))}}
 function shift(ym,n){const [y,m]=ym.split('-').map(Number);return iso(new Date(y,m-1+n,1,12)).slice(0,7)}
 const who=(plan,day)=>Array.isArray(plan?.[day])?plan[day]:[];
 function set(plan,day,ids){const next={...plan};if(ids.length)next[day]=[...new Set(ids)].sort();else delete next[day];return next}
 const toggle=(plan,day,id)=>{const now=who(plan,day);return set(plan,day,now.includes(id)?now.filter(x=>x!==id):[...now,id])};
 // Remplit une période : jours de semaine choisis (0 = dimanche), remplace ce qui y était.
 function fill(plan,{from,to,days,id}){
  if(!DAY.test(from)||!DAY.test(to)||to<from)throw Error('Vérifie les dates.');
  if(!days.length)throw Error('Choisis au moins un jour de la semaine.');
  let next={...plan},n=0;const d=date(from);
  while(iso(d)<=to){if(++n>366)throw Error('Un an maximum à la fois.');if(days.includes(d.getDay()))next=set(next,iso(d),id?[id]:[]);d.setDate(d.getDate()+1)}
  return next;
 }
 const count=(plan,ym,id)=>month(ym).days.filter(d=>who(plan,d).includes(id)).length;
 root.TOURNEE_PLANNING={COLORS,MAX,people,ink,month,shift,who,toggle,fill,count,iso,date,okColor};
 if(typeof module!=='undefined'&&module.exports)module.exports=root.TOURNEE_PLANNING;
})(typeof window==='undefined'?globalThis:window);

/* Écran. Utilise les fonctions communes de Tournée : st, esc, toast, render, TODAY, day. */
var equipeMonth='',equipeBrush='',equipeEditing=false,equipeFillOpen=false;
function equipePeople(){return TOURNEE_PLANNING.people(st.get('planning_inf_v1',[]))}
function equipeData(){const x=st.get('planning_v1',{});return x&&typeof x==='object'&&!Array.isArray(x)?x:{}}
function equipeNamed(a,b){if(equipePeople().length)return;const K=TOURNEE_PLANNING;st.set('planning_inf_v1',[a,b].filter(Boolean).map((n,i)=>({id:'i'+(i+1),n:String(n).slice(0,40),c:K.COLORS[i]})))}
function equipeBadge(p){return `<i style="background:${p.c}"></i>${esc(p.n)}`}
function equipeOn(d){const ids=TOURNEE_PLANNING.who(equipeData(),d);return equipePeople().filter(p=>ids.includes(p.id))}
function equipeChip(d){if(window.TOURNEE_GUEST)return '';const on=equipeOn(d);return on.length?`<button type="button" class="eq-chip" onclick="equipeGo()">${on.map(equipeBadge).join(' ')} <span>travaille${on.length>1?'nt':''} ${esc(rel(d).toLowerCase())}</span></button>`:''}
function equipeGo(){document.querySelector('nav.tabs button[data-t="equipe"]')?.click()}
function equipeForm(){
 const K=TOURNEE_PLANNING,list=equipePeople(),first=!list.length,rows=first?[{id:'i1',n:who()||'',c:K.COLORS[0]},{id:'i2',n:'',c:K.COLORS[1]}]:list;
 return `<section class="blk eq-edit"><div class="lab">${first?'Qui travaille dans le cabinet ?':'Prénoms et couleurs'}</div>
 <form id="eq-form" onsubmit="event.preventDefault();equipeSave()">${rows.map(equipeRow).join('')}</form>
 <div class="acts"><button type="button" class="btn" onclick="equipeSave()">Enregistrer</button>${rows.length<K.MAX?'<button type="button" class="btn ghost" onclick="equipeAdd(this)">＋ Une personne</button>':''}${first?'':'<button type="button" class="btn ghost" onclick="equipeEditing=false;render()">Annuler</button>'}</div></section>`;
}
function equipeRow(p,i){
 const K=TOURNEE_PLANNING,custom=!K.COLORS.includes(p.c);
 return `<fieldset data-id="${esc(p.id)}"><label class="fl">Prénom<input type="text" name="n" maxlength="40" autocomplete="off" value="${esc(p.n)}"></label><div class="eq-colors" role="radiogroup" aria-label="Couleur">${K.COLORS.map(c=>`<label style="--c:${c}"><input type="radio" name="c${esc(p.id)}" value="${c}" ${c===p.c?'checked':''}><span></span></label>`).join('')}<label class="eq-free" style="--c:${p.c}"><input type="radio" name="c${esc(p.id)}" value="libre" ${custom?'checked':''}><input type="color" aria-label="Autre couleur" value="${p.c}" oninput="this.parentNode.style.setProperty('--c',this.value);this.previousElementSibling.checked=true"></label></div></fieldset>`;
}
function equipeAdd(b){const f=document.getElementById('eq-form'),n=f.querySelectorAll('fieldset').length,K=TOURNEE_PLANNING;if(n>=K.MAX)return;f.insertAdjacentHTML('beforeend',equipeRow({id:'i'+Date.now().toString(36),n:'',c:K.COLORS[n%8]}));if(n+1>=K.MAX)b.remove()}
function equipeSave(){
 const rows=[...document.querySelectorAll('#eq-form fieldset')].map(f=>{const c=f.querySelector('input[type=radio]:checked')?.value;return {id:f.dataset.id,n:f.querySelector('[name=n]').value.trim(),c:c==='libre'?f.querySelector('input[type=color]').value:c}}).filter(p=>p.n);
 if(!rows.length){toast('Écris au moins un prénom');return}
 const kept=new Set(rows.map(p=>p.id)),gone=equipePeople().filter(p=>!kept.has(p.id));
 if(gone.length&&!confirm('Retirer '+gone.map(p=>p.n).join(', ')+' du planning ?'))return;
 if(gone.length){const plan=equipeData();for(const d of Object.keys(plan)){const ids=TOURNEE_PLANNING.who(plan,d).filter(x=>kept.has(x));if(ids.length)plan[d]=ids;else delete plan[d]}st.set('planning_v1',plan)}
 st.set('planning_inf_v1',rows);equipeEditing=false;render();
}
function equipeTap(d){const list=equipePeople();if(!list.length)return;const id=list.some(p=>p.id===equipeBrush)?equipeBrush:list[0].id;st.set('planning_v1',TOURNEE_PLANNING.toggle(equipeData(),d,id));if(navigator.vibrate)navigator.vibrate(6);render()}
function equipeFill(){
 try{
  const v=id=>document.getElementById(id).value,days=[...document.querySelectorAll('#eq-fill input[type=checkbox]:checked')].map(x=>Number(x.value));
  const next=TOURNEE_PLANNING.fill(equipeData(),{from:v('eq-from'),to:v('eq-to'),days,id:v('eq-who')});
  st.set('planning_v1',next);equipeFillOpen=false;equipeMonth=v('eq-from').slice(0,7);render();toast('Planning rempli');
 }catch(e){toast(e.message)}
}
function viewEquipe(){
 const K=TOURNEE_PLANNING,list=equipePeople();if(!list.length||equipeEditing)return equipeForm();
 equipeMonth||=TODAY.slice(0,7);if(!list.some(p=>p.id===equipeBrush))equipeBrush=list[0].id;
 const plan=equipeData(),m=K.month(equipeMonth),title=K.date(equipeMonth+'-01').toLocaleDateString('fr-FR',{month:'long',year:'numeric'}),brush=list.find(p=>p.id===equipeBrush);
 const cell=d=>{const on=list.filter(p=>K.who(plan,d).includes(p.id)),n=Number(d.slice(8)),w=K.date(d).getDay();
  const bg=on.length===1?on[0].c:on.length?`linear-gradient(135deg,${on.map((p,i)=>`${p.c} ${i*100/on.length}% ${(i+1)*100/on.length}%`).join(',')})`:'';
  return `<button type="button" class="eq-day${d===TODAY?' today':''}${w===0||w===6?' we':''}${on.length?' on':''}" ${bg?`style="background:${bg};color:${on.length>1?'#fff':K.ink(on[0].c)}"`:''} aria-label="${esc(K.date(d).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}))} : ${esc(on.map(p=>p.n).join(' et ')||'personne')}" onclick="equipeTap('${d}')"><b>${n}</b><small>${esc(on.map(p=>p.n.slice(0,on.length>1?1:8)).join('+'))}</small></button>`};
 const now=equipeOn(TODAY),free=m.days.filter(d=>d>=TODAY&&!K.who(plan,d).length).length;
 return `<section class="blk eq"><div class="eq-top"><button type="button" class="btn ghost" aria-label="Mois précédent" onclick="equipeMonth=TOURNEE_PLANNING.shift(equipeMonth,-1);render()">‹</button><h2>${esc(title)}</h2><button type="button" class="btn ghost" aria-label="Mois suivant" onclick="equipeMonth=TOURNEE_PLANNING.shift(equipeMonth,1);render()">›</button></div>
 <p class="eq-now">${now.length?`Aujourd’hui : ${now.map(equipeBadge).join(' ')}`:'Aujourd’hui : personne de noté'}</p>
 <div class="eq-who" role="radiogroup" aria-label="Personne à placer">${list.map(p=>`<button type="button" role="radio" aria-checked="${p.id===equipeBrush}" class="${p.id===equipeBrush?'on':''}" style="--c:${p.c}" onclick="equipeBrush='${p.id}';render()"><i></i><b>${esc(p.n)}</b><small>${K.count(plan,equipeMonth,p.id)} j</small></button>`).join('')}</div>
 <p class="sub">Touche un jour pour placer ou retirer ${esc(brush.n)}.${free&&equipeMonth>=TODAY.slice(0,7)?` ${free} jour${free>1?'s':''} sans personne ce mois-ci.`:''}</p>
 <div class="eq-grid">${['lun','mar','mer','jeu','ven','sam','dim'].map(x=>`<span>${x}</span>`).join('')}${'<em></em>'.repeat(m.lead)}${m.days.map(cell).join('')}</div>
 ${equipeMonth===TODAY.slice(0,7)?'':'<button type="button" class="lnk" onclick="equipeMonth=TODAY.slice(0,7);render()">Revenir à ce mois-ci</button>'}</section>
 <details class="blk hst" ${equipeFillOpen?'open':''} ontoggle="equipeFillOpen=this.open"><summary>Remplir une période</summary><div id="eq-fill"><label class="fl">Qui<select id="eq-who">${list.map(p=>`<option value="${p.id}" ${p.id===equipeBrush?'selected':''}>${esc(p.n)}</option>`).join('')}<option value="">Personne (vider)</option></select></label><div class="eq-dates"><label class="fl">Du<input type="date" id="eq-from" value="${equipeMonth+'-01'<TODAY?TODAY:equipeMonth+'-01'}"></label><label class="fl">Au<input type="date" id="eq-to" value="${m.days.at(-1)}"></label></div><div class="eq-week">${[['L',1],['M',2],['M',3],['J',4],['V',5],['S',6],['D',0]].map(([l,v])=>`<label><input type="checkbox" value="${v}" checked><span>${l}</span></label>`).join('')}</div><button type="button" class="btn" onclick="equipeFill()">Remplir</button></div></details>
 <button type="button" class="btn ghost" onclick="equipeEditing=true;render()">🎨 Prénoms et couleurs</button>`;
}

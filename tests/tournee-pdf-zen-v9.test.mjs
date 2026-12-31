
import {makePassationPdf as current} from '../big-cthu-beta/tournee-passation-pdf.mjs';
import {test} from 'node:test';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const ids=['fictif-alpha','fictif-beta','fictif-gamma'],days=['2027-01-03','2027-01-04','2027-01-05'],now=Date.parse('2027-01-03T08:00Z');
const patients=[
 {id:ids[0],n:'ALPHA FICTIF',a:'Adresse fictive ALPHA — aucun lieu réel',h:'6h45',nais:'1980-02-29',etage:'Étage fictif',acces:'Accès fictif – sans clé réelle',alerte:'Alerte fictive ALPHA',all:'Allergie fictive ALPHA',soins:'Soins fictifs ALPHA – ne pas administrer',sj:{[days[1]]:'Soin distinct fictif ALPHA'},telNote:'Contact fictif ALPHA',trt:[{n:'Traitement fictif ALPHA'}]},
 {id:ids[1],n:'BÊTA FICTIF',a:'Adresse fictive BÊTA',h:'8h15',soins:'Soins fictifs BÊTA',acces:'Consigne fictive BÊTA'},
 {id:ids[2],n:'GAMMA FICTIF',a:'Adresse fictive GAMMA',h:'9h30',soins:'Soins fictifs GAMMA',acces:'Consigne fictive GAMMA',alerte:'Vérification fictive GAMMA'},
];
const state={tidel_Pl:JSON.stringify(patients),tidel_who:JSON.stringify('Prénom FICTIF'),tidel_pn_fictif_alpha:JSON.stringify(''),tidel_ordos:JSON.stringify([{pid:ids[0],txt:'Ordonnance fictive ALPHA'}])};
delete state.tidel_pn_fictif_alpha;
state['tidel_pn_'+ids[0]]=JSON.stringify('Note de relève ALPHA. '+Array(45).fill('Texte fictif de démonstration ; contrôle de la continuité et du retour de ligne.').join('\n'));
const tiny=Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAgACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD6I1e8/s/Sr292eZ9mgebZnG7apOM9uleZf8Lf/wCoH/5N/wD2FeheLf8AkVNa/wCvKb/0W1fM1BhWnKLVj1f/AIW//wBQP/yb/wDsK9C8K6x/b2g2upeR9n8/d+7379u1yvXA9M9K+Zq+g/hX/wAiFpf/AG1/9GvSFSnKTszW8W/8iprX/XlN/wCi2r5mr6e8RW8t54f1O2t13zzWssca5AyxQgDJ46mvDf8AhXnij/oF/wDkxF/8VQFeLbVkZnhzXP7F+2f6HBc/aIvL/ej7v+KnuvfA54r2r4V/8iFpf/bX/wBGvXlH/CvPFH/QL/8AJiL/AOKr2LwBp11pPhKwstQi8q5i8zem4NjMjEcgkdCKSik2+4Uua9nsj//Z','base64');
const photoBytes=n=>Buffer.concat([tiny.subarray(0,2),Buffer.from([255,254,0,3,n]),tiny.subarray(2)]);
const photos={};let pos=1;for(let i=0;i<ids.length;i++){photos[ids[i]]=[];for(let n=0;n<[7,6,6][i];n++,pos++)photos[ids[i]].push('data:image/jpeg;base64,'+photoBytes(pos).toString('base64'))}
const packet={version:3,days,exp:Date.parse('2027-01-06T00:00Z'),on:{[days[0]]:[ids[0],ids[1]],[days[1]]:[ids[2],ids[0]],[days[2]]:[ids[1],ids[2]]},state,photos};
const hash=b=>createHash('sha256').update(b).digest('hex');

function topology(pdf){const raw=Buffer.from(pdf.bytes).toString('latin1');const pages=[...raw.matchAll(/^(\d+) 0 obj\n<< \/Type \/Page \/Parent /gm)].map(m=>Number(m[1]));const destinations=[...raw.matchAll(/\/Subtype \/Link \/Rect \[([^\]]+)\] \/Border \[0 0 0\] \/H \/I \/Dest \[(\d+) 0 R \/XYZ null ([^ ]+) null\]/g)].map(m=>({page:pages.indexOf(+m[2]),rect:m[1].split(' ').map(Number),height:Number(m[3])}));assert.equal(pages.length,pdf.pages);for(const d of destinations){assert(d.page>=0&&d.height>=0&&d.height<=595);assert(d.rect[0]>=0&&d.rect[1]>=0&&d.rect[2]<=420&&d.rect[3]<=595)}return destinations.map(d=>d.page)}
// Liens de chaque page : rectangles et destination, dans l'ordre d'écriture.
function pageLinks(pdf){const raw=Buffer.from(pdf.bytes).toString('latin1'),objs=new Map([...raw.matchAll(/^(\d+) 0 obj\n([^\n]*)\n(?:endobj|stream)/gm)].map(m=>[+m[1],m[2]]));
 const pages=[...objs].filter(([,v])=>v.startsWith('<< /Type /Page /Parent')).sort((a,b)=>a[0]-b[0]);
 return pages.map(([,v])=>[...(v.match(/\/Annots \[([^\]]*)\]/)?.[1]||'').matchAll(/(\d+) 0 R/g)].map(m=>{const a=objs.get(+m[1]);return{rect:a.match(/\/Rect \[([^\]]+)\]/)[1].split(' ').map(Number),dest:pages.findIndex(([id])=>id===+a.match(/\/Dest \[(\d+)/)?.[1]),uri:a.includes('/URI')}}))}
test('zen V9 preserves verified photos, logical navigation, source and plain PDF with explicit contact links',()=>{
 const original=JSON.stringify(packet),r=current(packet,{now,zen:true}),plain=current(packet,{now,zen:false});
 assert.equal(r.photos,19);assert.equal(r.patients,3);assert.equal(plain.pages,29);assert(r.pages>=22&&r.pages<=32);
 assert.equal(JSON.stringify(packet),original);assert.equal(r.filename,plain.filename);
 assert.equal(hash(plain.bytes),'28521ce06bc279cacfaf20704ac3c42ba086b3cbe5a070467591cf4270900b22');
 const targets=topology(r),plainTargets=topology(plain);assert.equal(targets[0],1); // couverture vers sommaire
 for(let k=0;k<r.pages;k++)if(k)assert(k===1||targets.includes(k)||pageLinks(r)[k].length>0);
 assert.equal(targets.filter(n=>n===1).length>=r.pages-3,true);assert(plainTargets.length>80&&targets.length>80);
 assert.deepEqual(r.photoDigests.map(x=>[x.id,hash(x.bytes)]),plain.photoDigests.map(x=>[x.id,hash(x.bytes)]));
 assert.deepEqual(r.photoDigests.map(p=>hash(p.bytes)),Array.from({length:19},(_,i)=>hash(photoBytes(i+1))));
 const raw=Buffer.from(r.bytes).toString('latin1');assert.equal((raw.match(/\/FontFile2/g)||[]).length,5);assert(raw.includes('/ToUnicode'));for(const name of ['aurore','encre','fleur','rameau'])assert(raw.includes('/'+name+' '));assert(!raw.includes('/JavaScript'));assert(!raw.includes('/Launch'));
});
test('zen personalization uses only selected replacement field and fallback; invalid photos and expired packet reject',()=>{
 const named=current(packet,{now,zen:true});const f=structuredClone(packet);delete f.state.tidel_who;const generic=current(f,{now,zen:true});assert.notEqual(hash(named.bytes),hash(generic.bytes));assert.equal(hash(current(packet,{now,zen:false}).bytes),hash(current(f,{now,zen:false}).bytes));assert.equal(named.photos,generic.photos);
 const token=s=>'<'+Buffer.from(s,'latin1').toString('hex')+'>';
 assert(Buffer.from(generic.bytes).toString('latin1').includes(token('Belle route, et prends soin de toi.')));
 const bad=structuredClone(packet);bad.photos[ids[0]][0]='data:image/jpeg;base64,/9j/AAAA/9k=';assert.throws(()=>current(bad,{now,zen:true}));assert.throws(()=>current(packet,{now:packet.exp+1,zen:true}));
});
test('short single-day immersive skin and long 14-day period keep scoped visits, photos and internal navigation',()=>{
 const one=structuredClone(packet);one.days=[days[0]];one.on={[days[0]]:[ids[0],ids[1],ids[2]]};const ps=JSON.parse(one.state.tidel_Pl);delete ps[0].sj;one.state.tidel_Pl=JSON.stringify(ps);one.exp=Date.parse('2027-01-04T00:00Z');one.state.tidel_who=JSON.stringify('Prénom FICTIF volontairement long');const r=current(one,{now,zen:true});assert.equal(r.patients,3);assert.equal(r.photos,19);assert(topology(r).length>19);
 const longDays=Array.from({length:14},(_,i)=>'2027-01-'+String(i+1).padStart(2,'0')),id='fictif-long',long={version:3,days:longDays,exp:Date.parse('2027-01-15T00:00Z'),on:Object.fromEntries(longDays.map(d=>[d,[id]])),state:{tidel_Pl:JSON.stringify([{id,n:'NOM FICTIF LONG POUR CONTRÔLER LES RETOURS DE LIGNE',a:'Adresse fictive',h:'6h45',soins:'Soins fictifs détaillés',nais:'1980-02-29'}]),tidel_who:JSON.stringify('Prénom FICTIF volontairement très long')},photos:{}};
 const lr=current(long,{now:Date.parse('2027-01-01T00:00Z'),zen:true});assert.equal(lr.patients,1);assert.equal(lr.photos,0);assert(topology(lr).length>=28);const clinical=[...Buffer.from(lr.bytes).toString('latin1').matchAll(/<([a-f0-9]+)> Tj ET/g)].map(m=>Buffer.from(m[1],'hex').toString('latin1')).join(' ');assert(clinical.includes('Tous les jours du 1er au 14 janvier · 6h45'));
});

test('contact actions are explicit, scoped, deterministic and no automatic SMS',()=>{
 const x=structuredClone(packet),ps=JSON.parse(x.state.tidel_Pl);
 ps[0].tel=['06 00 00 00 00','+33 6 00 00 00 00','01 00 00 00 00','telephone invalide','+33 6 12 34 56 78;malveillant'];
 ps[0].medtel='0600000009';
 ps[0].a='12 voie FICTIVE, Ville TEST';
 ps[1].a='';ps[1].tel=['abc','15','tel:0600000007'];ps[2].a='';ps[2].tel=[];
 x.state.tidel_Pl=JSON.stringify(ps);
 for(const zen of [true,false]){
  const res=current(x,{now,zen}),raw=Buffer.from(res.bytes).toString('latin1');
  const uris=[...raw.matchAll(/\/A << \/S \/URI \/URI <([a-f0-9]+)> >>/g)].map(m=>Buffer.from(m[1],'hex').toString('utf8'));
  assert.deepEqual(uris,['https://www.google.com/maps/dir/?api=1&destination=12%20voie%20FICTIVE%2C%20Ville%20TEST','tel:+33600000000','sms:+33600000000','tel:+33100000000','tel:+33600000009']);
  const visible=[...raw.matchAll(/<([a-f0-9]+)> Tj ET/g)].map(m=>Buffer.from(m[1],'hex').toString('latin1')).join(' ');
  assert.equal((visible.match(/06 00 00 00 00/g)||[]).length,1);assert(!visible.includes('+33 6 00 00 00 00'));assert(visible.includes('telephone invalide'));assert(visible.includes('0600000009'));assert(!raw.includes('/OpenAction'));assert(!raw.includes('/JavaScript'));assert(!raw.includes('/Launch'));assert(!raw.includes('/AA '));
  assert.equal(res.photos,19);assert.equal(topology(res).filter(n=>n>=0).length>80,true);
  assert.deepEqual(res.photoDigests.map(z=>hash(z.bytes)),Array.from({length:19},(_,i)=>hash(photoBytes(i+1))));
 }
 const bad=structuredClone(x);bad.on[days[0]].push('fictif-hors-perimetre');assert.throws(()=>current(bad,{now,zen:true}));
});
const denseDays=Array.from({length:7},(_,i)=>'2027-01-'+String(i+4).padStart(2,'0'));
function denseFixture(){
 const dense=Array.from({length:21},(_,i)=>({id:'fictif-'+i,n:'PATIENT FICTIF '+String(i+1).padStart(2,'0'),h:'8h15',a:'Voie de démonstration FICTIVE '+String(i+1),acces:'Exemple fictif, aucune clé réelle',soins:'Soin de démonstration',tel:i<2?['0600000000']:[],med:i===0?'Médecin FICTIF':undefined,medtel:i===0?'0100000009':undefined}));
 dense[1].sj={[denseDays[5]]:'Consigne distincte', [denseDays[6]]:'Consigne distincte'};
 const denseState={tidel_Pl:JSON.stringify(dense),tidel_who:JSON.stringify('Prénom FICTIF'),['tidel_hx_'+denseDays[3]]:JSON.stringify({'fictif-1':'9h10 puis 14h30'}),['tidel_hx_'+denseDays[4]]:JSON.stringify({'fictif-1':'9h10 puis 14h30'})};
 return {version:3,days:denseDays,exp:Date.parse('2027-01-11T00:00Z'),on:Object.fromEntries(denseDays.map((d,i)=>[d,dense.filter(p=>i!==2||p.id!=='fictif-1').map(p=>p.id)])),state:denseState,photos:{}};
}
test('7-day 21-patient PDF groups only consecutive identical care and exact hours',async()=>{
 const x=denseFixture();const r=current(x,{now:Date.parse('2027-01-04T00:00Z'),zen:true});
 const raw=Buffer.from(r.bytes).toString('latin1'),clinical=[...raw.matchAll(/<([a-f0-9]+)> Tj ET/g)].map(m=>Buffer.from(m[1],'hex').toString('latin1')).join(' ');
 assert.equal(r.patients,21);assert.equal(r.photos,0);
 assert(clinical.includes('Tous les jours du 4 au 10 janvier · 8h15'));
 assert(clinical.includes('Tous les jours du 4 au 5 janvier · 8h15'));
 assert(clinical.includes('Tous les jours du 7 au 8 janvier · 9h10 puis 14h30'));
 assert(clinical.includes('Tous les jours du 9 au 10 janvier · 8h15'));
 assert(clinical.includes('Consigne distincte'));assert(!clinical.includes('MER. 6 JANVIER'));
 assert.equal((clinical.match(/PATIENT FICTIF 02/g)||[]).length,7); // 6 scoped index visits, one card
 assert.equal(topology(r).length>=147,true);
 if(process.env.TOURNEE_QA_PDF){const {writeFile}=await import('node:fs/promises');await writeFile(process.env.TOURNEE_QA_PDF,r.bytes)}
});
test('long patient heading, address and invalid number remain readable without new automatic actions',()=>{
 const x=denseFixture(),ps=JSON.parse(x.state.tidel_Pl);
 ps[0].n='PATIENT FICTIF DE DEMONSTRATION NOM COMPOSE '.repeat(4).trim();
 ps[0].a='Voie FICTIVE, '.repeat(13)+'Ville TEST';ps[0].tel=['W'.repeat(40)];
 x.state.tidel_Pl=JSON.stringify(ps);const r=current(x,{now:Date.parse('2027-01-04T00:00Z'),zen:true});
 const raw=Buffer.from(r.bytes).toString('latin1'),uris=[...raw.matchAll(/\/A << \/S \/URI \/URI <([a-f0-9]+)> >>/g)].map(m=>Buffer.from(m[1],'hex').toString('utf8'));
 assert(uris.some(u=>u.includes(encodeURIComponent(ps[0].a))));assert(!uris.some(u=>u.includes('WWWW')));assert.equal(r.patients,21);assert(topology(r).length>=147);
});

test('V417 · équipe limitée aux fiches sélectionnées, actions explicites sans contenu',()=>{
 const original=JSON.stringify(packet);
 const equipeParId={
  [ids[0]]:[
   {type:'specialiste',nom:'EXEMPLE ALPHA',role:'Rôle fictif',tel:'01 99 00 00 04',email:'alpha+service@example.invalid'},
   {type:'hopital',nom:'CENTRE TEST',role:'Service FICTIF',tel:'',email:''},
   {type:'autre',nom:'PRO TEST',role:'',tel:'0123456789;extension',email:'x@example.invalid?body=texte'}
  ],
  horsPerimetre:[{type:'autre',nom:'HORS PERIMETRE',role:'',tel:'0199000005',email:'exclu@example.invalid'}]
 };
 for(const zen of [true,false]){
  const normal=current(packet,{zen,now});
  const res=current(packet,{zen,now,equipeParId});
  const raw=Buffer.from(res.bytes).toString('latin1');
  const uris=[...raw.matchAll(/\/A << \/S \/URI \/URI <([a-f0-9]+)> >>/g)].map(m=>Buffer.from(m[1],'hex').toString('utf8'));
  const visible=[...raw.matchAll(/<([a-f0-9]+)> Tj ET/g)].map(m=>Buffer.from(m[1],'hex').toString('latin1')).join(' ');
  assert(visible.includes('EXEMPLE ALPHA')&&visible.includes('CENTRE TEST')&&!visible.includes('HORS PERIMETRE'));
  assert.deepEqual(uris.filter(u=>u.startsWith('mailto:')),['mailto:alpha+service@example.invalid']);
  assert(uris.includes('tel:+33199000004')&&!uris.includes('tel:+33199000005'));
  assert(!uris.some(u=>u.includes('body=')||u.includes('extension')||u.includes('exclu')));
  assert(!/\/OpenAction|\/JavaScript|\/Launch|\/AA /.test(raw));
  assert.equal(res.photos,normal.photos);
  assert.deepEqual(current(packet,{zen,now,equipeParId:{horsPerimetre:equipeParId.horsPerimetre}}).bytes,normal.bytes);
 }
 assert.equal(JSON.stringify(packet),original);
});

const SCENES=['lac','brume','nenuphar','ruisseau','bambous','cerisier','crepuscule','lotus','fougere','etang','papillon','sakura'];
function zenPages(pdf){const raw=Buffer.from(pdf.bytes).toString('latin1');return [...raw.matchAll(/^\d+ 0 obj\n<< \/Type \/Page \/Parent .*?\/Contents (\d+) 0 R/gm)].map(m=>raw.match(new RegExp('^'+m[1]+' 0 obj\\n<< /Length \\d+[^\\n]*>>\\nstream\\n([\\s\\S]*?)\\nendstream','m'))[1])}
test('V419 · un paysage différent à chaque page, images écrites une fois, papier alterné par patient',()=>{
 const r=current(packet,{now,zen:true}),pages=zenPages(r),raw=Buffer.from(r.bytes).toString('latin1');assert.equal(pages.length,r.pages);
 const backs=pages.map(c=>c.match(/\/(\w+) Do/)[1]);assert.equal(backs[0],'aurore');
 for(let i=1;i<backs.length;i++){assert(SCENES.includes(backs[i]));assert.notEqual(backs[i],backs[i-1])}
 assert.equal(new Set(backs).size,13);assert((raw.match(/\/Subtype \/Image/g)||[]).length<=19+13+7*2+4);
 assert.equal((raw.match(/\/Im0 Do/g)||[]).length,19);
 for(const c of pages.filter(c=>c.includes('/Im0 Do')))assert(c.trimEnd().endsWith('/Im0 Do Q'),'aucun décor par-dessus une photo d’accès');
 const papers=pages.map(c=>c.includes('0.988 0.976 0.941 rg')?0:c.includes('0.937 0.961 0.929 rg')?1:null).filter(x=>x!==null);assert(papers.includes(0)&&papers.includes(1));
 // Seules les images utilisées sont embarquées.
 const id='fictif-seul',day='2027-01-04',one=current({version:3,days:[day],exp:Date.parse('2027-01-05T00:00Z'),on:{[day]:[id]},state:{tidel_Pl:JSON.stringify([{id,n:'SEUL FICTIF',h:'8h',a:'Adresse fictive',soins:'Test'}])},photos:{}},{now,zen:true});
 assert(one.pages<=4&&one.bytes.length<1.2e6);
});
test('V419 · chaque bouton reste assez grand et sans chevauchement, alertes en tête de fiche',()=>{
 for(const x of [packet,denseFixture()]){const r=current(x,{now:Date.parse('2027-01-04T00:00Z'),zen:true});
  for(const links of pageLinks(r)){for(const [i,a] of links.entries()){assert(a.uri||a.dest>=0);assert(a.rect[3]-a.rect[1]>=28&&a.rect[2]-a.rect[0]>=48);
   for(const b of links.slice(i+1))assert(a.rect[2]<=b.rect[0]+.02||b.rect[2]<=a.rect[0]+.02||a.rect[3]<=b.rect[1]+.02||b.rect[3]<=a.rect[1]+.02,JSON.stringify([a,b]))}}}
 const raw=zenPages(current(packet,{now,zen:true})).map(c=>[...c.matchAll(/<([a-f0-9]+)> Tj ET/g)].map(m=>Buffer.from(m[1],'hex').toString('latin1')));
 const fiche=raw.find(l=>l.includes('Alerte fictive ALPHA'));assert(fiche.indexOf('Alerte fictive ALPHA')<fiche.indexOf('ADRESSE'));assert(fiche.includes('Allergie fictive ALPHA'));
});
test('V419 · tous les textes de la version sobre se retrouvent dans la version zen',()=>{
 const words=(pdf)=>[...Buffer.from(pdf.bytes).toString('latin1').matchAll(/<([a-f0-9]+)> Tj ET/g)].map(m=>Buffer.from(m[1],'hex').toString('latin1')).join(' ').toUpperCase().split(/[\s:]+/).filter(Boolean);
 for(const x of [packet,denseFixture()]){const at={now:Date.parse('2027-01-04T00:00Z')},zen=words(current(x,{...at,zen:true})),count=new Map();for(const w of zen)count.set(w,(count.get(w)||0)+1);
  for(const w of new Set(words(current(x,{...at,zen:false}))))assert(count.has(w),'mot perdu : '+w)}
});

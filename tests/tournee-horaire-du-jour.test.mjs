import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../big-cthu-beta/tournee-complete.html',import.meta.url),'utf8');
test('Tournée : l’horaire du jour remplace l’habituel sans recalculer la tournée',()=>{
 const lines=source.split('\n'), get=name=>lines.find(x=>x.startsWith('function '+name+'('));
 const patient={id:'fiche',h:'07h00 fin'};
 const d=new Function('hxGet','esc','cyTag','rdvTag','isExtra','ROUT','day','TODAY','mins','Date',
 [get('hOf'),get('tqDisplayHour'),get('exTag'),get('lateChip'),'return {tqDisplayHour,exTag,lateChip};'].join('\n'))(
 ()=>({fiche:'08h20 fin'}),x=>String(x).replaceAll('<','&lt;'),()=>'',()=>'',()=>true,()=>false,'2026-12-09','2026-12-09',
 x=>{const [h,m]=x.split('h');return 60*+h+parseInt(m,10);},class{getHours(){return 8;}getMinutes(){return 15;}}
 );
 assert.equal(d.tqDisplayHour(patient),'08h20');
 assert.equal(d.tqDisplayHour(patient,' · fin de tournée'),'08h20 · fin de tournée');
 assert.match(d.lateChip(patient),/dans les temps/);
 assert.match(d.exTag(patient),/Passage exceptionnel.*Horaire modifié/);
 assert.match(source,/À suivre · \$\{tqDisplayHour\(nx\)\}/);
 assert.match(source,/tqDisplayHour\(p," · fin de tournée"\).*lateChip\(p\)/);
 assert.match(source,/tqDisplayHour\(L\[0\]\).*tqDisplayHour\(L\[L.length-1\]\)/);
 assert.equal(patient.h,'07h00 fin');
});

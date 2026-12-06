import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const page=readFileSync(new URL('../big-cthu-beta/spartiate.html',import.meta.url),'utf8');const env={};vm.runInNewContext(page.match(/<script id="sp-avatar-core">([\s\S]*?)<\/script>/)[1],env);const A=env.BCSpAvatar;

const now='2026-12-06',rows=[{exercise:'Dips',group:'Pectoraux',date:now,count:2},{exercise:'Dips',group:'Pectoraux',date:'2026-12-01',count:3},{exercise:'Rowing',group:'Dos',date:now,count:4},{exercise:'Dips',group:'Pectoraux',date:'2026-11-29',count:1},{exercise:'Dips',group:'Pectoraux',date:'2026-12-07',count:9},{exercise:'Merguez',group:'Corps entier',date:now,count:2}],s=A.summary(rows,now,7),l=A.summary(rows,now,28);
const checks=[s.start==='2026-11-30',s.days===2,s.sets===9,s.groups.Pectoraux.sets===5,s.groups.Dos.sets===4,s.groups.Pectoraux.moves.length===1,s.groups.Pectoraux.moves[0].sets===5,s.groups['Corps entier'].sets===0,l.sets===10,A.summary(null,now,7)===null,A.summary(rows,now,8)===null,A.summary([],now,7).sets===0,A.summary(rows,'2026-02-30',7)===null,A.catalog({plank:['Gainage'],dip:['Dips'],ell:['Elliptique']},{dip:'Pectoraux'},'Gainage').join()==='plank',A.catalog({ell:['Elliptique']},{},'Autre').join()==='ell'];

test('avatar counts recorded primary groups only, excludes future and complex',()=>checks.forEach((v,i)=>assert.equal(v,true,'check '+i)));
test('avatar accessible controls, live local updates, no writes',()=>{const ui=page.match(/<script id="sp-avatar-ui">([\s\S]*?)<\/script>/)[1];assert.match(page,/aria-label="Groupes musculaires"/);assert.match(page,/href="#sp-avatar"/);assert.match(ui,/sp-force-change/);assert.match(ui,/Q.read\(localStorage\)/);assert.doesNotMatch(ui,/setItem|fetch\(/)});

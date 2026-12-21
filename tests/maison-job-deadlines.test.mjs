import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const html=readFileSync(new URL('../big-cthu-beta/maison.html',import.meta.url),'utf8');
const helpers=html.slice(html.indexOf('const jobPriority='),html.indexOf('function render(){'));
const {jobDate,jobDeadline,jobOrder,localToday}=vm.runInNewContext(helpers+'\n;({jobDate,jobDeadline,jobOrder,localToday})');
const job=(name,status,due,priority='normale')=>({name,status,due,priority});
test('date cible : retard avant aujourd’hui, puis prochaine date et sans date ; archives à la fin',()=>{
 const data=[job('archive','done','2026-01-02'),job('sans date','todo',''),job('bientôt','doing','2027-01-05'),job('aujourd’hui','todo','2026-12-21'),job('retard','todo','2026-12-19')];
 assert.deepEqual(data.slice().sort((a,b)=>jobOrder(a,b,'due')).map(x=>x.name),['retard','aujourd’hui','bientôt','sans date','archive']);
 assert.equal(data.slice().sort((a,b)=>jobOrder(a,b,'priority'))[0].name,'bientôt');
});
test('date lisible, iso intact, pas de fausse alerte dans les archives ou sur une date invalide',()=>{
 assert.equal(jobDate('2026-02-29'),'');
 assert.equal(jobDate('2028-02-29'),'2028-02-29');
 assert.equal(jobDate('2026-01-01\n'),'');
 assert.equal(localToday(new Date(2026,11,21,0,1)),'2026-12-21');
 const d=jobDeadline(job('x','todo','2026-12-21'),'2026-12-21');
 assert.equal(d.label,'21/12/2026');
 assert.equal(d.notice,'Aujourd’hui');
 assert.equal(jobDeadline(job('a','doing','2026-12-20'),'2026-12-21').notice,'En retard');
 assert.equal(jobDeadline(job('a','done','2026-12-20'),'2026-12-21').notice,'');
 assert.equal(jobDeadline(job('a','todo','2027-13-01'),'2026-12-21'),null);
});
test('les contrôles et les dates accessibles sont reliés au rendu des cartes',()=>{
 assert.match(html,/<label class="sr" for="jobSort">Trier les chantiers<\/label>/);
 assert.match(html,/id="jobsCount" role="status"/);
 assert.ok(html.includes('time.dateTime=deadline.iso'));
 assert.ok(html.includes("$('jobSort')?.addEventListener('change',render)"));
});
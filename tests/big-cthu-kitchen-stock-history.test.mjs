import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=n=>readFileSync(new URL('../big-cthu-beta/'+n,import.meta.url),'utf8');
function helpers(name){const html=read(name),source=html.slice(html.indexOf('/* V24 stock history:'),html.indexOf('/* End V24 stock history. */'));return vm.runInNewContext(source+'\n({validHistory,receiptSummary,archiveReceipt,historyRows})')}
const receipt={session:'s1',title:'Omelette',date:'2026-12-07',state:'applied',changes:[{name:'Comté',used:40},{name:'Comté',used:10}]};
test('old receipt compatible, aggregation and current/archived states',()=>{const H=helpers('kitchen.html');assert.ok(H.validHistory(undefined));assert.equal(H.receiptSummary(receipt).lines[0].used,50);assert.equal(H.archiveReceipt({...receipt,state:'cancelled'}).length,0);assert.equal(H.archiveReceipt({...receipt,state:'pending'}).length,0);assert.equal(H.historyRows({...receipt,state:'undone'})[0].state,'undone')});
test('retention, invalid entries and backup use the same schema',()=>{const H=helpers('kitchen.html'),N=helpers('nutrition.html');let history=[];for(let i=0;i<110;i++)history=H.archiveReceipt({...receipt,session:'s'+i,history});assert.equal(history.length,100);assert.equal(history[0].session,'s10');assert.ok(H.validHistory(history)&&N.validHistory(history));assert.equal(N.validHistory([{...history[0],date:'2026-02-31'}]),false);assert.equal(N.validHistory([{...history[0],lines:[{name:'X',used:-1}]}]),false);assert.equal(H.historyRows({...receipt,state:'pending',history}).length,100)});

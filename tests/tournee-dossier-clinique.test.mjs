import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const html=readFileSync(new URL('../big-cthu-beta/tournee-complete.html',import.meta.url),'utf8');
const source=html.slice(html.indexOf('const historyFields='),html.indexOf('function historyValue('));
const {read,write}=runInNewContext(source+';({read:historyRead,write:historyText})');
const sample={date:'2026-02-14',source:'Démonstration',status:'À vérifier',
 story:'Événement fictif\n  Ligne 2\n\nAutre ligne',medical:'A',surgery:'B',help:'',prevention:'  \n<texte> & "test"'};

test('Le texte libre ne change pas, y compris les blancs, balises et fins de ligne',()=>{
 for(const text of ['', '  \r\nContexte\t  ', 'À vérifier\nSource : titre\n  Texte', '── Synthèse clinique ──\nDate : 2030-01-01', '<em>Ancien</em>\n']){
  assert.equal(read(text).original,text);
  const composed=write(text,sample);
  const {original,values}=read(composed);
  assert.equal(original,text);
  assert.equal(JSON.stringify(values),JSON.stringify(sample));
  assert.equal(write(original,values),composed);
 }
});
test('Une synthèse incomplète ou ambiguë reste intégralement du texte non validé',()=>{
 const valid={...sample,status:'Validé par le soignant'};
 assert.equal(read(write('',valid)).values.status,valid.status);
 for(const raw of [write('',valid).slice(0,-1), write('',{...valid,date:'2026-02-29'}),
   write('',{...valid,source:'   '}), write('',{...valid,status:'Inconnu'}), write('',valid)+'\nAutre texte']){
  assert.equal(read(raw).original,raw);
  assert.equal(read(raw).values.status,'À vérifier');
 }
});

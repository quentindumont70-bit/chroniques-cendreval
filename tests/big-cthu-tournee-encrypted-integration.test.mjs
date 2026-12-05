import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { webcrypto } from 'node:crypto';
import { canonicalTourneeProposal, createSignedTourneeInbox } from '../scripts/big-cthu-tournee-signed.mjs';

const html = await readFile(new URL('../big-cthu-beta/tournee-complete.html', import.meta.url), 'utf8');
const parts = [
  html.match(/const ORIGINAL_KEY=[\s\S]*?(?=\nconst DEVICE_DB=)/)[0],
  html.match(/const TOUR_STORE=\{[\s\S]*?(?=\ndocument\.getElementById\('tour-save-retry'\)\.addEventListener)/)[0],
  html.match(/async function tqCommitVaultKey[\s\S]*?(?=\nasync function tqSaveWeeks)/)[0],
  html.match(/\/\* Native roster command pilot; inactive without a verified owner transport\. \*\/[\s\S]*?(?=\nfunction daysOf)/)[0],
];
const keyName = 'bigcthu_tournee_full_encrypted_v1';
const patientId = 'fiche-fictive-a';
const targetAlias = 'opaque-fiction-only-1';
const fixture = [
  {id: patientId, n:'DEMO A', j:[0,1,2,3,4,5,6], rm:['2098-12-05'], add:['2098-12-01']},
  {id:'fiche-fictive-b', n:'DEMO B', j:[0,1,2,3,4,5,6]},
];
const password = 'Jetable, exclusivement pour ce test.';
const action = {id:'commande-fictive-1',op:'rythme-passages',target:patientId,from:'2098-12-01',days:[5],version:0};
const ecdsa = {name:'ECDSA', hash:'SHA-256'};
const today = Date.parse('2098-11-30T12:00:00Z');

function storage() {
  const values = new Map();
  return {getItem:(key)=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
}

function appTab(localStorage, weekOverride = () => null) {
  // Runs the exact application blocks with real Web Crypto, simulated browser
  // storage, and no UI DOM, session data or network. A reload instantiates them anew.
  return new Function('localStorage','crypto','fixture','password','weekOverride', `
    let P = [], tqBusy = false;
    const document = {getElementById:()=>null}, ALL = [0,1,2,3,4,5,6];
    const DT = s => new Date(s+'T12:00:00');
    function tqWeeks() {return []}
    function tqOverride(p,date) {return weekOverride(p,date)}
    function render() {}
    ${parts.join('\n')}
    async function open() {
      const record = localStorage.getItem(SECURE_KEY);
      secureSalt = record ? from64(JSON.parse(record).salt) : crypto.getRandomValues(new Uint8Array(16));
      secureKey = await keyFor(password,secureSalt);
      secureLastWrittenRecord = record;
      secureState = record ? await decryptRecord(record,password) : {tidel_Pl:JSON.stringify(fixture)};
      P = JSON.parse(secureState.tidel_Pl);
      secureBooted = true;
      if (!record) {secureGen++;await ensureVaultSaved()}
    }
    return {
      open, bind:owner=>createTourneeNativeCommandSession(owner),
      ruleVersion:()=>tourCommandReadRules().version,
      shows:(id,date)=>onDate(P.find(p=>p.id===id),date),
      decrypt:record=>decryptRecord(record,password),
    };
  `)(localStorage, webcrypto, fixture, password, weekOverride);
}

test('proposition signée, validation, coffre AES-GCM et planning après réouverture', async () => {
  const ls = storage(), tab = appTab(ls);
  await tab.open();
  const previous = ls.getItem(keyName);
  const kp = await webcrypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']);
  const audience = 'installation-fictive-01';
  const inbox = createSignedTourneeInbox({
    subtle:webcrypto.subtle, publicKey:kp.publicKey, audience, clock:()=>today,
    resolveTarget:async alias=>alias===targetAlias?patientId:null, adapter:tab.bind(()=>true),
  });
  const proposal = {version:1,aud:audience,issuedAt:today,expiresAt:today+60000,command:{...action,target:targetAlias}};
  const signature = Buffer.from(await webcrypto.subtle.sign(ecdsa,kp.privateKey,canonicalTourneeProposal(proposal))).toString('base64url');

  assert.equal((await inbox.receive({proposal,signature})).status,'awaiting-confirmation');
  assert.equal(ls.getItem(keyName),previous);
  assert.equal(tab.shows(patientId,'2098-12-02'),true);
  assert.deepEqual(await inbox.confirm(),{status:'saved',version:1});

  const saved = ls.getItem(keyName);
  const record = JSON.parse(saved);
  assert.notEqual(saved,previous);
  assert.deepEqual(Object.keys(record).sort(),['cipher','iv','salt','v']);
  assert.notEqual(record.iv,JSON.parse(previous).iv);
  assert.equal(saved.includes(patientId),false);

  const reopened = appTab(ls);
  await reopened.open();
  assert.equal(reopened.ruleVersion(),1);
  assert.equal(reopened.shows(patientId,'2098-11-30'),true);  // previous cadence
  assert.equal(reopened.shows(patientId,'2098-12-01'),true);  // explicit addition
  assert.equal(reopened.shows(patientId,'2098-12-02'),false); // everyday → Friday
  assert.equal(reopened.shows(patientId,'2098-12-05'),false); // explicit cancellation
  assert.equal(reopened.shows(patientId,'2098-12-12'),true);
  assert.equal(reopened.shows(fixture[1].id,'2098-12-02'),true);
  assert.deepEqual(JSON.parse((await reopened.decrypt(saved)).tidel_Pl),fixture);
});

test('refus et autre onglet : aucune écriture du brouillon devenu périmé', async () => {
  const ls = storage(), original = appTab(ls), second = appTab(ls);
  await original.open();
  await second.open();
  const initial = ls.getItem(keyName);
  const a = original.bind(()=>true), b = second.bind(()=>true);
  await a.stage(action);
  a.cancel();
  await assert.rejects(a.confirm(),/Aucune commande/);
  assert.equal(ls.getItem(keyName),initial);

  await a.stage(action);
  await b.stage({...action,id:'commande-seconde',days:[4]});
  await b.confirm();
  const winner = ls.getItem(keyName);
  await assert.rejects(a.confirm(),/tournée a changé/);
  assert.equal(ls.getItem(keyName),winner);
  const reopened = appTab(ls);
  await reopened.open();
  assert.equal(reopened.shows(patientId,'2098-12-04'),true);
  assert.equal(reopened.shows(patientId,'2098-12-12'),false);
});


test('titulaire révoqué après aperçu : aucun changement au coffre', async () => {
  const ls = storage(), tab = appTab(ls);
  await tab.open();
  const before = ls.getItem(keyName);
  let owner = true;
  const adapter = tab.bind(() => owner);
  await adapter.stage(action);
  owner = false;
  await assert.rejects(adapter.confirm());
  assert.equal(ls.getItem(keyName), before);
  const reopened = appTab(ls);
  await reopened.open();
  assert.equal(reopened.ruleVersion(), 0);
});

test('la semaine exceptionnelle reste prioritaire sur le nouveau rythme', async () => {
  const ls = storage(), tab = appTab(ls);
  await tab.open();
  const adapter = tab.bind(() => true);
  await adapter.stage(action);
  await adapter.confirm();
  const weekOverride = (p,date) => p.id === patientId && date >= '2098-12-07' && date <= '2098-12-13' ? {days:[4]} : null;
  const reopened = appTab(ls, weekOverride);
  await reopened.open();
  assert.equal(reopened.shows(patientId,'2098-12-11'),true);
  assert.equal(reopened.shows(patientId,'2098-12-12'),false);
  assert.equal(reopened.shows(patientId,'2098-12-19'),true);
  assert.equal(reopened.shows(fixture[1].id,'2098-12-12'),true);
});

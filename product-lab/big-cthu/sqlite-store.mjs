/**
 * Local SQLite bench ONLY. No listener, network access, provisioning,
 * account credentials or dependency on the static preview.
 */
import {DatabaseSync} from 'node:sqlite';
import {WorkspaceError,fail,readPortable,encodePortable} from './schema.mjs';

export const validRevision=n=>Number.isSafeInteger(n)&&n>=0;
const validKey=key=>typeof key==='string'&&/^[a-f0-9]{64}$/.test(key);
const emptyRecord=()=>({revision:0,exists:false,state:null});

export function openWorkspaceStore(path=':memory:'){
 const db=new DatabaseSync(path);
 db.exec('PRAGMA busy_timeout=5000; PRAGMA secure_delete=ON;');
 // The database has no emails, raw provider subjects, sessions or names.
 // A nullable payload is a tombstone: content removed, revision retained
 // to reject stale clients attempting to resurrect it.
 db.exec(`
   CREATE TABLE IF NOT EXISTS workspaces(
     tenant_key TEXT PRIMARY KEY NOT NULL CHECK(length(tenant_key)=64),
     revision INTEGER NOT NULL CHECK(revision>=1 AND revision<=9007199254740991),
     payload TEXT
   ) STRICT;
 `);
 const select=db.prepare('SELECT revision,payload FROM workspaces WHERE tenant_key=?');
 const insert=db.prepare('INSERT INTO workspaces(tenant_key,revision,payload) VALUES(?,?,?)');
 const replace=db.prepare('UPDATE workspaces SET revision=?,payload=? WHERE tenant_key=? AND revision=?');
 let closed=false;
 const readRow=key=>{
  if(closed||!validKey(key))fail('STORE_UNAVAILABLE','Espace indisponible.');
  let row;
  try{row=select.get(key);}catch{fail('STORE_UNAVAILABLE','Espace indisponible.');}
  if(!row)return emptyRecord();
  if(!validRevision(row.revision)||row.revision<1)fail('CORRUPT_WORKSPACE','Espace local illisible.');
  if(row.payload===null)return {revision:row.revision,exists:false,state:null};
  try{return {revision:row.revision,exists:true,state:readPortable(row.payload)};}
  catch{fail('CORRUPT_WORKSPACE','Espace local illisible.');}
 };
 function transact(key,expectedRevision,change){
  if(closed||!validKey(key))fail('STORE_UNAVAILABLE','Espace indisponible.');
  if(!validRevision(expectedRevision)||typeof change!=='function')fail('INVALID_REQUEST','Révision invalide.');
  let begun=false;
  try{
   // Begin a write transaction before reading the revision. Independent
   // SQLite connections serialize the compare-and-swap, not just JS code.
   db.exec('BEGIN IMMEDIATE');begun=true;
   const before=readRow(key);
   if(before.revision!==expectedRevision)fail('CONFLICT','L’espace a changé. Recharge avant de réessayer.');
   if(before.revision===Number.MAX_SAFE_INTEGER)fail('CAPACITY','Révisions épuisées.');
   const next=change(before);
   const payload=next===null?null:encodePortable(next),revision=before.revision+1;
   if(before.revision===0)insert.run(key,revision,payload);
   else if(replace.run(revision,payload,key,before.revision).changes!==1)
    fail('CONFLICT','L’espace a changé. Recharge avant de réessayer.');
   db.exec('COMMIT');begun=false;
   return {revision,exists:payload!==null,state:payload===null?null:JSON.parse(payload)};
  }catch(error){
   if(begun)try{db.exec('ROLLBACK');}catch{/* do not expose SQL details */}
   if(error instanceof WorkspaceError)throw error;
   fail('STORE_UNAVAILABLE','Enregistrement indisponible. Aucun changement confirmé.');
  }
 }
 return Object.freeze({
  read:readRow,transact,
  close(){if(!closed){db.close();closed=true;}}
 });
}

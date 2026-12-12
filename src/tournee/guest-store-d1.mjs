// D1-compatible optimistic compare-and-swap. No plaintext or key is added.
// A fresh revision token avoids accepting a stale read across a delete/recreate.
import { randomToken, TOKEN } from "./guest-envelope.mjs";
const enc=new TextEncoder();
const READ="SELECT rev, payload FROM tournee_guest_invites WHERE id=?";
const REV="SELECT rev FROM tournee_guest_invites WHERE id=?";
const INSERT="INSERT INTO tournee_guest_invites(id,rev,expires_at,payload) VALUES(?,?,?,?) ON CONFLICT(id) DO NOTHING";
const UPDATE="UPDATE tournee_guest_invites SET rev=?,expires_at=?,payload=? WHERE id=? AND rev=?";
const REMOVE="DELETE FROM tournee_guest_invites WHERE id=? AND rev=?";
const PURGE="DELETE FROM tournee_guest_invites WHERE id IN (SELECT id FROM tournee_guest_invites WHERE expires_at<=? ORDER BY expires_at LIMIT 25)";
const ROW_MAX_BYTES=1_750_000;
const maxTries=8;
export function createGuestSqlStore(db,{cryptoApi=globalThis.crypto}={}){
  if(typeof db?.prepare!=="function")throw new TypeError("Base du relais manquante");
  const stmt=(sql,...args)=>db.prepare(sql).bind(...args);
  const changes=(r)=>{
    const n=r?.meta?.changes;
    if(r?.success!==true||!Number.isSafeInteger(n)||n<0)throw Error("Écriture du relais incertaine");
    return n;
  };
  return Object.freeze({
    async atomic(id, decide){
      if(typeof id!=="string"||!TOKEN.test(id)||typeof decide!=="function")throw new TypeError("Opération du relais invalide");
      for(let attempt=0;attempt<maxTries;attempt++){
        const existing=await stmt(READ,id).first();
        const row=existing?JSON.parse(existing.payload):null;
        const {next,result}=await decide(row);
        if(next===row){
          if(!existing)return result;
          const current=await stmt(REV,id).first();
          if(current?.rev===existing.rev)return result;
          continue;
        }
        if(next===null){
          if(!existing||changes(await stmt(REMOVE,id,existing.rev).run())===1)return result;
          continue;
        }
        const payload=JSON.stringify(next);
        if(enc.encode(payload).length>ROW_MAX_BYTES||!Number.isSafeInteger(next.expiresAt))throw new TypeError("Passation trop volumineuse ou expiration invalide");
        const rev=randomToken(cryptoApi);
        const write=existing?stmt(UPDATE,rev,next.expiresAt,payload,id,existing.rev):stmt(INSERT,id,rev,next.expiresAt,payload);
        if(changes(await write.run())===1)return result;
      }
      throw Error("Relais occupé ; aucune confirmation donnée");
    },
    async purgeExpired(now){
      if(!Number.isSafeInteger(now))throw new TypeError("Date invalide");
      return changes(await stmt(PURGE,now).run());
    }
  });
}

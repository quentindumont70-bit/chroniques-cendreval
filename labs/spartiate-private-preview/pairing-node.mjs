import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import {issue,transition} from './pairing.mjs';
const hash=t=>createHash('sha256').update(t,'utf8').digest('hex');
const equal=(a,b)=>timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(b,'hex'));
function createTicket(owner,now){
 const ticket=randomBytes(32).toString('base64url');
 const id=randomBytes(16).toString('hex');
 return {ticket,record:issue({owner,id,digest:hash(ticket),now})};
}
function claimTicket(record,{ticket,device,now,revision}){
 if(typeof ticket!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(ticket))return {ok:false,reason:'invalid or expired ticket',record};
 return transition(record,'claim',{digest:hash(ticket),device,now,revision,equal});
}
export {createTicket,claimTicket};

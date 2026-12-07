import test from 'node:test';
import assert from 'node:assert/strict';
import {TTL,issue,transition} from './pairing.mjs';
import {createTicket,claimTicket} from './pairing-node.mjs';

const digest='a'.repeat(64),wrong='b'.repeat(64),owner='owner-demo',device='device-demo',now=100000;
const r=issue({owner,id:'ticket-demo',digest,now}),eq=(a,b)=>a===b;
const claim=(extra={})=>transition(r,'claim',{now:now+1,device,digest,revision:0,equal:eq,...extra});
const p=claim(),a=transition(p.record,'approve',{now:now+2,owner,device,revision:1});
const revoke=transition(a.record,'revoke',{now:now+3,owner,revision:2});
const checks=[r.state==='issued',r.expires===now+TTL,r.permissions.length===0,!claim({digest:wrong}).ok,!claim({now:r.expires}).ok,!claim({revision:2}).ok,p.ok,p.record.state==='pending',p.record.digest===null,p.record.revision===1,r.state==='issued',!transition(p.record,'claim',{now:now+2,device,digest,revision:1,equal:eq}).ok,!transition(p.record,'approve',{now:now+2,owner:'other',device,revision:1}).ok,!transition(p.record,'approve',{now:now+2,owner,device:'other-device',revision:1}).ok,!transition(p.record,'approve',{now:p.record.expires,owner,device,revision:1}).ok,a.ok,a.record.state==='associated',a.record.permissions.length===0,!transition(a.record,'approve',{now:now+3,owner,device,revision:2}).ok,revoke.ok,revoke.record.state==='revoked',!transition(revoke.record,'approve',{now:now+4,owner,device,revision:3}).ok,!transition(a.record,'revoke',{now:now+3,owner:'other',revision:2}).ok,transition(p.record,'reject',{now:now+2,owner,device,revision:1}).record.state==='revoked'];

test('pairing state machine: expiry, replay, owner and device binding, no implicit permissions',()=>checks.forEach((v,i)=>assert.equal(v,true,'check '+i)));
test('actual random tickets and SHA-256 verification',()=>{const x=createTicket('demo-owner',1000),y=createTicket('demo-owner',1000);assert.notEqual(x.ticket,y.ticket);assert.equal(x.ticket.length,43);assert.equal(x.record.digest.length,64);assert.ok(!JSON.stringify(x.record).includes(x.ticket));assert.equal(claimTicket(x.record,{ticket:y.ticket,device:'demo-device',now:1001,revision:0}).ok,false);const p=claimTicket(x.record,{ticket:x.ticket,device:'demo-device',now:1001,revision:0});assert.equal(p.ok,true);assert.equal(claimTicket(p.record,{ticket:x.ticket,device:'demo-device',now:1002,revision:1}).ok,false)});

import test from 'node:test';
import assert from 'node:assert/strict';
import {checkTravelSession} from '../lib/travel-entitlement.js';
const p={id:'cs_test_'+ 'a'.repeat(24),tier:'standard',proof:'a'.repeat(64)},now=1798885000;
const session={id:p.id,livemode:false,mode:'payment',status:'complete',payment_status:'paid',currency:'eur',amount_total:699,metadata:{version:'travel-test-v1',tier:'standard',proof:p.proof},created:now-5,payment_intent:{status:'succeeded',currency:'eur',amount_received:699,latest_charge:{paid:true,captured:true,currency:'eur',amount:699,refunded:false,disputed:false,amount_refunded:0}}};
test('valid test payment',()=>assert.equal(checkTravelSession(session,p,now),true));
test('live, wrong amount, unpaid, unrelated metadata, refund, dispute, expiry and forged proof denied',()=>{for(const modify of [s=>s.livemode=true,s=>s.amount_total=1299,s=>s.payment_status='unpaid',s=>s.metadata.version='2',s=>s.payment_intent.latest_charge.refunded=true,s=>s.payment_intent.latest_charge.disputed=true,s=>s.created=now-7*86400,s=>s.metadata.proof='b'.repeat(64)]){let s=structuredClone(session);modify(s);assert.equal(checkTravelSession(s,p,now),false)}});

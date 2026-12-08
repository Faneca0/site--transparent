import test from 'node:test';
import assert from 'node:assert/strict';
import {sha,checkPayment,validateDocument,verifyEvidence,PRICE,RETENTION,validSession} from '../lib/server.js';
const proof='a'.repeat(64),text='This agreement renews automatically every twelve months.';
const now=1700000000;
const session={mode:'payment',status:'complete',payment_status:'paid',amount_total:PRICE,currency:'eur',created:now,metadata:{version:'2',proof_hash:sha(proof),document_hash:sha(text)}};
test('payment must match amount, currency, proof and paid status',()=>{assert.equal(checkPayment(session,proof,now).version,'2');for(const override of [{payment_status:'unpaid'},{amount_total:1},{currency:'usd'},{metadata:{...session.metadata,version:'1'}},{created:now-RETENTION-1}])assert.throws(()=>checkPayment({...session,...override},proof,now));assert.throws(()=>checkPayment(session,'b'.repeat(64),now));});
test('document cannot be replaced after checkout',()=>{assert.doesNotThrow(()=>validateDocument(text,sha(text)));assert.throws(()=>validateDocument(text+' edited',sha(text)));assert.throws(()=>validateDocument('short',sha('short')));});

test('quoted evidence is matched against source',()=>{const r=verifyEvidence({findings:[{evidence:'renews automatically'},{evidence:'invented clause'},{evidence:''}]},text);assert.deepEqual(r.findings.map(x=>x.evidenceVerified),[true,false,false]);});
test('Stripe identifiers are constrained',()=>{assert.ok(validSession('cs_test_1234567890'));assert.ok(!validSession('../customers'));});

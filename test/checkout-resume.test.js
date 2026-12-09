import test from 'node:test';
import assert from 'node:assert/strict';
import checkout from '../api/checkout.js';
import {sha} from '../lib/server.js';
const id='cs_test_1234567890123456789',b={documentHash:sha('document'),proofHash:sha('proof'),tier:'standard',category:'auto',jurisdiction:'PT',language:'pt',resumeSession:id};
const session={id,mode:'payment',currency:'eur',amount_total:699,status:'complete',payment_status:'paid',metadata:{version:'2',tier:b.tier,category:b.category,jurisdiction:b.jurisdiction,language:b.language,proof_hash:b.proofHash,document_hash:b.documentHash}};
function req(body){return {method:'POST',headers:{'content-type':'application/json'},body};}
function res(){return {code:200,body:null,setHeader(){},status(n){this.code=n;return this;},json(v){this.body=v;return this;}};}
test('resume verifies Stripe and never creates another session, even while new checkout is disabled',async t=>{
 const old={...process.env};Object.assign(process.env,{STRIPE_SECRET_KEY:'test-key',OPENAI_API_KEY:'test-key',UPSTASH_REDIS_REST_URL:'https://redis.example',UPSTASH_REDIS_REST_TOKEN:'test-token',SITE_URL:'https://transparent.example',PAID_LAUNCH_APPROVED:'false'});t.after(()=>{for(const k of Object.keys(process.env))if(!(k in old))delete process.env[k];Object.assign(process.env,old);});
 let current=session;let created=0;t.mock.method(globalThis,'fetch',async(url,opts)=>{if(url==='https://redis.example')return new Response(JSON.stringify({result:1}));if(url.endsWith('/'+id))return new Response(JSON.stringify(current));created++;throw Error('Unexpected checkout creation');});
 for(const [value,status,expected] of [[session,200,{sessionId:id,resume:true}],[{...session,status:'open',payment_status:'unpaid',url:'https://checkout.stripe.com/c/pay/mock'},200,{sessionId:id,url:'https://checkout.stripe.com/c/pay/mock'}],[{...session,status:'expired'},410,{error:'checkout_expired'}],[{...session,amount_total:1},403,{error:'invalid_payment'}]]){current=value;const r=res();await checkout(req(b),r);assert.equal(r.code,status);assert.deepEqual(r.body,expected);}
 const r=res();await checkout(req({...b,proofHash:sha('other')}),r);assert.equal(r.code,403);assert.equal(created,0);
});

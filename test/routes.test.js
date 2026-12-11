import test from 'node:test';
import assert from 'node:assert/strict';
import checkout from '../api/checkout.js';
import analyse from '../api/analisar.js';
import verify from '../api/verificar.js';
import {sha,PRICE} from '../lib/server.js';

const proof='a'.repeat(64),doc='The agreement renews automatically every twelve months unless cancelled.',id='cs_test_1234567890123456789';
const session={mode:'payment',status:'complete',payment_status:'paid',currency:'eur',amount_total:PRICE,created:Math.floor(Date.now()/1000),metadata:{version:'2',proof_hash:sha(proof),document_hash:sha(doc),language:'en',jurisdiction:'unknown'}};
const report={language:'en',risk:'medium',summary:'Check renewal.',documentType:'Service agreement',obligations:[],costs:[],deadlines:[],findings:[{title:'Renewal',risk:'medium',evidence:'renews automatically',explanation:'Review the renewal terms.',action:'Ask about cancellation.'}],questions:[],limitations:[],conclusion:'Review before signing.'};
function req(body,method='POST'){return {method,headers:{'content-type':'application/json','x-vercel-forwarded-for':'192.0.2.1'},body};}
function res(){return {code:200,headers:{},body:null,setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},json(b){this.body=b;return this}};}
const json=x=>new Response(JSON.stringify(x),{status:200,headers:{'Content-Type':'application/json'}});
function fixture(t,overrides={}){
 const old={...process.env};Object.assign(process.env,{PAID_LAUNCH_APPROVED:'true',STRIPE_SECRET_KEY:'test-key',OPENAI_API_KEY:'test-key',UPSTASH_REDIS_REST_URL:'https://redis.example',UPSTASH_REDIS_REST_TOKEN:'test-token',SITE_URL:'https://transparent.example'});
 const cache=new Map();let ai=0,checkoutParams,failAI=false;
 const mock=t.mock.method(globalThis,'fetch',async(url,opts)=>{
  if(url.startsWith('https://api.stripe.com/v1/checkout/sessions/'))return json({...session,...overrides});
  if(url==='https://api.stripe.com/v1/checkout/sessions'){checkoutParams=opts.body;return json({id,url:'https://checkout.stripe.com/c/pay/test'});}
  if(url==='https://redis.example'){const [cmd,...a]=JSON.parse(opts.body);let result;
   if(cmd==='GET')result=cache.get(a[0])??null;
   else if(cmd==='SET'){if(cache.has(a[0]))result=null;else{cache.set(a[0],a[1]);result='OK';}}
   else if(cmd==='EVAL'){if(a[0].includes('INCR'))result=1;else if(cache.get(a[2])!==a[3])result=0;else if(a[0].includes("'DEL'")){cache.delete(a[2]);result=1;}else{cache.set(a[2],a[4]);result=1;}}
   else throw Error('unexpected redis command');
   return json({result});}
  if(url==='https://api.openai.com/v1/chat/completions'){ai++;if(failAI)return new Response('{}',{status:503});return json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(report)}}]});}
  throw Error('unexpected url '+url);
 });
 t.after(()=>{mock.mock.restore();for(const k of Object.keys(process.env))if(!(k in old))delete process.env[k];Object.assign(process.env,old);});
 return {cache,ai:()=>ai,params:()=>checkoutParams,failAI:()=>{failAI=true;}};
}
test('checkout sends hashes only and a fixed server-side price',async t=>{const f=fixture(t);const r=res();await checkout(req({startNow:true,documentHash:sha(doc),proofHash:sha(proof),language:'en',jurisdiction:'unknown'}),r);assert.equal(r.code,200);assert.equal(f.params().get('line_items[0][price_data][unit_amount]'),'699');assert.equal(f.params().get('metadata[document_hash]'),sha(doc));assert.ok(!f.params().toString().includes(doc));assert.equal(f.ai(),0);});
test('unpaid checkout never reaches AI',async t=>{const f=fixture(t,{payment_status:'unpaid'});const r=res();await analyse(req({sessionId:id,proof,texto:doc}),r);assert.equal(r.code,402);assert.equal(f.ai(),0);});
test('payment verification does not reveal personal details',async t=>{fixture(t,{customer_details:{email:'private@example.com'}});const r=res();await verify(req({sessionId:id,proof}),r);assert.equal(r.code,200);assert.deepEqual(r.body,{pago:true});});
test('tampered document cannot reach AI',async t=>{const f=fixture(t);const r=res();await analyse(req({sessionId:id,proof,texto:doc+' changed'}),r);assert.equal(r.code,403);assert.equal(f.ai(),0);});
test('wrong browser proof cannot reach AI',async t=>{const f=fixture(t);const r=res();await analyse(req({sessionId:id,proof:'b'.repeat(64),texto:doc}),r);assert.equal(r.code,403);assert.equal(f.ai(),0);});
test('paid analysis returns report once and stores only an entitlement marker',async t=>{const f=fixture(t);const r=res();await analyse(req({sessionId:id,proof,texto:doc}),r);assert.equal(r.code,200);assert.equal(r.body.report.findings[0].evidenceVerified,true);assert.equal(f.ai(),1);assert.ok(![...f.cache.values()].join('').includes('Check renewal.'));const ack=res();await analyse(req({sessionId:id,proof,ack:r.body.receipt}),ack);assert.equal(ack.code,200);const again=res();await analyse(req({sessionId:id,proof}),again);assert.equal(again.code,410);assert.equal(again.body.error,'report_delivered');assert.deepEqual([...f.cache.values()],['done']);assert.equal(f.ai(),1);});
test('simultaneous paid requests do not cause duplicate AI calls',async t=>{const f=fixture(t);const a=res(),b=res();await Promise.all([analyse(req({sessionId:id,proof,texto:doc}),a),analyse(req({sessionId:id,proof,texto:doc}),b)]);assert.equal(f.ai(),1);assert.ok([200,409].includes(a.code));assert.ok([200,409].includes(b.code));assert.ok([a.code,b.code].includes(200));});
test('checkout fails closed if storage is not configured',async t=>{const f=fixture(t);delete process.env.UPSTASH_REDIS_REST_TOKEN;delete process.env.KV_REST_API_TOKEN;const r=res();await checkout(req({startNow:true,documentHash:sha(doc),proofHash:sha(proof),language:'en',jurisdiction:'unknown'}),r);assert.equal(r.code,503);assert.equal(f.params(),undefined);});
test('GET is rejected by analysis and checkout',async t=>{fixture(t);const a=res(),b=res();await analyse(req({},'GET'),a);await checkout(req({},'GET'),b);assert.equal(a.code,405);assert.equal(b.code,405);});

test('lost response can be regenerated before delivery acknowledgement without a second payment',async t=>{const f=fixture(t);const first=res();await analyse(req({sessionId:id,proof,texto:doc}),first);assert.equal(first.code,200);assert.match([...f.cache.values()][0],/^issued:/);const second=res();await analyse(req({sessionId:id,proof,texto:doc}),second);assert.equal(second.code,200);assert.equal(f.ai(),2);const ack=res();await analyse(req({sessionId:id,proof,ack:second.body.receipt}),ack);assert.equal(ack.code,200);assert.deepEqual([...f.cache.values()],['done']);});

 test('failed regeneration preserves the previously issued receipt for acknowledgement',async t=>{const f=fixture(t),first=res();await analyse(req({sessionId:id,proof,texto:doc}),first);assert.equal(first.code,200);f.failAI();const retry=res();await analyse(req({sessionId:id,proof,texto:doc}),retry);assert.equal(retry.code,502);assert.ok([...f.cache.values()].includes('issued:'+first.body.receipt));const ack=res();await analyse(req({sessionId:id,proof,ack:first.body.receipt}),ack);assert.equal(ack.code,200);});

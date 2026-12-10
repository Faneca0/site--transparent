import test from 'node:test';
import assert from 'node:assert/strict';
import {preAnalyse,previewTopics,redact,combineDocuments,reminderFile,estimate} from '../assets/local.js';
import {sha,checkPayment,planFor,validatePremium} from '../lib/server.js';
import checkout from '../api/checkout.js';
import chat from '../api/chat.js';
const proof='a'.repeat(64),id='cs_test_1234567890123456789',doc='Contrato de arrendamento. O contrato renova automaticamente por doze meses.';
const paid={mode:'payment',status:'complete',payment_status:'paid',currency:'eur',amount_total:1299,created:Math.floor(Date.now()/1000),metadata:{version:'2',tier:'premium',proof_hash:sha(proof),document_hash:sha(doc),language:'pt',jurisdiction:'PT'}};
test('free screening classifies topics without a network dependency',()=>{const r=preAnalyse(doc);assert.equal(r.category,'rental');assert.ok(r.topics.includes('renewal'));assert.ok(r.readable);assert.equal(preAnalyse('???').readable,false);});
test('redaction masks common patterns without changing fees',()=>{const r=redact('NIF 123456789, email test@example.com, 40 euros');assert.ok(!r.includes('123456789'));assert.ok(!r.includes('test@example.com'));assert.ok(r.includes('40 euros'));});
test('premium price is verified against Stripe, never a client-supplied amount',()=>{assert.equal(checkPayment(paid,proof).tier,'premium');assert.throws(()=>checkPayment({...paid,amount_total:699},proof));assert.equal(planFor('free'),null);assert.equal(planFor('__proto__'),null);assert.equal(planFor('premium').questions,8);});
test('two contracts are combined without ambiguous separators',()=>{assert.deepEqual(JSON.parse(combineDocuments('A text','B text')),{documentA:'A text',documentB:'B text'});assert.equal(combineDocuments('A text',''),'A text');});
test('calendar export and cost estimate',()=>{assert.match(reminderFile('2027-03-20','Renewal'),/DTSTART;VALUE=DATE:20270320/);assert.throws(()=>reminderFile('2027-02-31','x'));assert.equal(estimate(20,3,10),70);assert.throws(()=>estimate(-1,3,0));});
test('premium report requires extra structured fields',()=>{assert.throws(()=>validatePremium({}));assert.doesNotThrow(()=>validatePremium({comparison:[],contradictions:[],missingClauses:[],negotiationDraft:'',terminationCalculation:{description:'',evidence:''}}));});
const request=(body)=>({method:'POST',headers:{'content-type':'application/json'},body});
const response=()=>({code:200,body:null,setHeader(){},status(n){this.code=n;return this;},json(x){this.body=x;return this;}});
function fixture(t,session=paid){
 const previous={...process.env};Object.assign(process.env,{PAID_LAUNCH_APPROVED:'true',STRIPE_SECRET_KEY:'test',OPENAI_API_KEY:'test',UPSTASH_REDIS_REST_URL:'https://redis.example',UPSTASH_REDIS_REST_TOKEN:'test',SITE_URL:'https://transparent.example'});
 let used=0,ai=0,params;
 const cache='done';
 const json=x=>new Response(JSON.stringify(x),{status:200});
 const mock=t.mock.method(globalThis,'fetch',async(url,opts)=>{
 if(url.startsWith('https://api.stripe.com/v1/checkout/sessions/'))return json(session);
 if(url==='https://api.stripe.com/v1/checkout/sessions'){params=opts.body;return json({id,url:'https://checkout.stripe.com/c/pay/mock'});}
 if(url==='https://redis.example'){const [cmd,...a]=JSON.parse(opts.body);if(cmd==='GET')return json({result:a[0].includes(':report:')?cache:used||null});if(cmd==='EVAL'){if(a[2].includes(':checkout:'))return json({result:1});if(used>=Number(a[3]))return json({result:-1});return json({result:++used});}}
 if(url==='https://api.openai.com/v1/chat/completions'){ai++;return json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({answer:'Check renewal.',evidence:'renova automaticamente'})}}]});}
 throw Error('unexpected url');
 });t.after(()=>{mock.mock.restore();for(const k of Object.keys(process.env))if(!(k in previous))delete process.env[k];Object.assign(process.env,previous);});
 return {ai:()=>ai,params:()=>params};
}
test('free checkout is rejected; premium checkout uses 1299 cents',async t=>{const f=fixture(t),b={startNow:true,documentHash:sha(doc),proofHash:sha(proof),jurisdiction:'PT',language:'pt',category:'rental'};const a=response();await checkout(request({...b,tier:'free'}),a);assert.equal(a.code,400);assert.equal(f.params(),undefined);const p=response();await checkout(request({...b,tier:'premium',price:1}),p);assert.equal(p.code,200);assert.equal(f.params().get('line_items[0][price_data][unit_amount]'),'1299');assert.equal(f.params().get('metadata[tier]'),'premium');});
test('premium chat has eight paid attempts, verified evidence, no ninth AI call',async t=>{const f=fixture(t);const b={sessionId:id,proof,texto:doc,question:'When does it renew?'};const status=response();await chat(request({...b,status:true}),status);assert.equal(status.body.remaining,8);assert.equal(f.ai(),0);for(let i=0;i<8;i++){const r=response();await chat(request(b),r);assert.equal(r.code,200);assert.equal(r.body.evidence,'renova automaticamente');assert.equal(r.body.remaining,7-i);}const extra=response();await chat(request(b),extra);assert.equal(extra.code,429);assert.equal(f.ai(),8);});
test('unpaid chat never reaches AI',async t=>{const f=fixture(t,{...paid,payment_status:'unpaid'});const r=response();await chat(request({sessionId:id,proof,question:'When does it renew?'}),r);assert.equal(r.code,402);assert.equal(f.ai(),0);});

test('free preview only reports literal matching words and does not invent a theme',()=>{const text='Contrato de telecomunicações. O período de fidelização termina em breve. A renovação automática está prevista.';const r=preAnalyse(text);assert.ok(r.matches.some(m=>m.key==='commitment'&&m.term==='fidelização'));assert.ok(r.matches.some(m=>m.key==='renewal'&&m.term==='renovação automática'));assert.ok(r.matches.every(m=>text.includes(m.term)));assert.ok(!r.topics.includes('fees'));assert.ok(text.includes(r.categoryTerm));assert.equal(preAnalyse('A simple unrelated sentence without contractual terms.').matches.length,0);});

test('paid preview follows actual matches, never a generic claim of fees',()=>{const r=preAnalyse('  Contrato de serviços que renova automaticamente por um período de doze meses.');assert.deepEqual(previewTopics(r),['renewal']);assert.equal(r.matches[0].term,'renova automaticamente');assert.equal('  Contrato de serviços que renova automaticamente por um período de doze meses.'.slice(r.matches[0].start,r.matches[0].end),r.matches[0].term);assert.deepEqual(previewTopics(preAnalyse('???')),[]);});

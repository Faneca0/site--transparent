import test from 'node:test';import assert from 'node:assert/strict';import checkout from '../api/checkout.js';import {sha} from '../lib/server.js';
const id='cs_test_1234567890123456789',b={documentHash:sha('fixture text'),proofHash:sha('proof'),tier:'standard',category:'auto',jurisdiction:'PT',language:'pt',startNow:true};
const s={id,livemode:false,mode:'payment',currency:'eur',amount_total:699,status:'open',payment_status:'unpaid',url:'https://checkout.stripe.com/c/pay/mock',metadata:{version:'2',tier:b.tier,category:b.category,jurisdiction:b.jurisdiction,language:b.language,proof_hash:b.proofHash,document_hash:b.documentHash}};
function req(body){return {method:'POST',headers:{'content-type':'application/json'},body};}
function res(){return {code:200,body:null,setHeader(){},status(n){this.code=n;return this;},json(v){this.body=v;return this;}};}
test('preview checkout with lost response reuses the saved session and never creates another',async t=>{
 const old={...process.env};Object.assign(process.env,{VERCEL_ENV:'preview',TRANSPARENT_TEST_CHECKOUT:'true',STRIPE_SECRET_KEY:'sk_test_mock',OPENAI_API_KEY:'test',UPSTASH_REDIS_REST_URL:'https://redis.example',UPSTASH_REDIS_REST_TOKEN:'test',SITE_URL:'https://test.example'});t.after(()=>{for(const k of Object.keys(process.env))if(!(k in old))delete process.env[k];Object.assign(process.env,old);});
 const cache=new Map();let calls=0;let current=s;
 t.mock.method(globalThis,'fetch',async(url,opts)=>{if(url==='https://redis.example'){const [cmd,...a]=JSON.parse(opts.body);let result;
 if(cmd==='GET')result=cache.get(a[0])??null;
 else if(cmd==='EVAL'){const [script,n,key,...args]=a;if(script.includes('if old then')){if(!cache.has(key))cache.set(key,args[0]);result=cache.get(key);}else if(script.includes('old==ARGV[2]')){if(cache.get(key)===args[1])result=1;else if(cache.get(key)===args[0]){cache.set(key,args[1]);result=1;}else result=0;}else result=1;}
 return new Response(JSON.stringify({result}));}
 if(url.endsWith('/checkout/sessions')){calls++;return new Response(JSON.stringify(s));}
 if(url.endsWith('/checkout/sessions/'+id))return new Response(JSON.stringify(current));
 throw Error('unexpected network request');});
 const first=res();await checkout(req(b),first);assert.equal(first.code,200);assert.equal(calls,1);
 const resumed=res();await checkout(req({...b,retryOnly:true}),resumed);assert.equal(resumed.code,200);assert.equal(resumed.body.sessionId,id);assert.equal(calls,1);
 current={...s,livemode:true};const wrongMode=res();await checkout(req(b),wrongMode);assert.equal(wrongMode.code,403);assert.equal(calls,1);
 process.env.TRANSPARENT_TEST_CHECKOUT='false';current={...s,status:'complete',payment_status:'paid'};const completed=res();await checkout(req(b),completed);assert.deepEqual(completed.body,{sessionId:id,resume:true});assert.equal(calls,1);
 const missing=res();await checkout(req({...b,proofHash:sha('unknown'),retryOnly:true}),missing);assert.equal(missing.body.error,'checkout_review_required');assert.equal(calls,1);
});
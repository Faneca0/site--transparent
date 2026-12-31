import test from 'node:test';
import assert from 'node:assert/strict';
import {walletAction,walletOverview,settleCredit,creditMetadata,walletPayment,walletClaim,walletDeliver,walletRetryReport,deleteWalletAccount} from '../lib/credit-wallet.js';
import {sha} from '../lib/server.js';
import {key,userKey} from '../lib/space-db.js';

// Isolated doubles: no Stripe request, OpenAI call or production Redis access.
test('wallet: one-time purchase, duplicate notification, reservation, failure recovery, delivery and privacy',async()=>{
 const saved={...process.env},realFetch=globalThis.fetch;
 Object.assign(process.env,{VERCEL_ENV:'preview',VERCEL_URL:'example.test',SITE_URL:'https://example.test',STRIPE_SECRET_KEY:'sk_test_mock',STRIPE_WEBHOOK_SECRET:'whsec_mock',TRANSPARENT_TEST_CHECKOUT:'true',OPENAI_API_KEY:'mock',TB_ACCOUNT_KEY:'x'.repeat(43),UPSTASH_REDIS_REST_URL:'https://redis.example.test',UPSTASH_REDIS_REST_TOKEN:'mock',STRIPE_BRANDED_CHECKOUT:'false'});
 const uid='a'.repeat(24),other='b'.repeat(24),purchase='1'.repeat(32),proof='e'.repeat(64),doc='A document to demonstrate an entirely fictitious analysis.',db=new Map(),sessions=new Map(),ids=new Map();
 let created=0,refund=false;
 const user={uid,version:1};db.set(userKey(uid),JSON.stringify(user));db.set(userKey(other),JSON.stringify({uid:other,version:1}));
 const hash=k=>{if(!db.has(k))db.set(k,new Map());return db.get(k)};
 const json=result=>new Response(JSON.stringify({result}),{status:200});
 const current=(k,p)=>db.get(k)?.get(p)||null;
 globalThis.fetch=async(url,options)=>{
  if(String(url).includes('redis.example.test')){
   const [cmd,...args]=JSON.parse(options.body),[a,b,c]=args;
   if(cmd==='HGET')return json(current(a,b));
   if(cmd==='HVALS')return json([...(db.get(a)?.values()||[])]);
   if(cmd==='GET')return json(db.get(a)||null);
   if(cmd==='SET'){db.set(a,b);return json('OK')}
   if(cmd==='EVAL'){
    const [script,n,...rest]=args,k=rest.slice(0,n),v=rest.slice(n),[k1,k2,k3]=k,[v1,v2,v3,v4,v5]=v;
    if(script.includes("redis.call('INCR'")){const previous=Number(db.get(k1)||0)+1;db.set(k1,previous);return json(previous)}
    if(script.includes("local rows=redis.call('HGETALL'")){
     if(db.get(k1)!==v1)return json(0);
     if([...(db.get(k2)?.values()||[])].some(x=>['available','reserved','pending'].includes(JSON.parse(x).state)))return json(-1);
     for(const p of db.get(k2)?.keys()||[])db.delete(v2+p);db.delete(k2);db.delete(k1);return json(1);
    }
    if(script.includes('for _,raw in ipairs')){
     if(!db.has(k2)||current(k1,v1)!==v2)return json(0);
     if([...hash(k1).values()].some(x=>{const r=JSON.parse(x);return r.proofHash===v4&&['reserved','consumed'].includes(r.state)}))return json(-1);
     hash(k1).set(v1,v3);return json(1);
    }
    if(script.includes("local old=redis.call('HGET'")){
     if(!db.has(k2)||(current(k1,v1)||'')!==v2)return json(0);hash(k1).set(v1,v3);return json(1);
    }
    if(script.includes("redis.call('SET',KEYS[3],ARGV[4])")){
     if(current(k1,v1)!==v2||db.get(k2)!==v3)return json(0);
     db.set(k3,v4);hash(k1).set(v1,v5);db.set(k2,'done');return json(1);
    }
    if(script.includes("redis.call('SET',KEYS[2],ARGV[3],'EX',180)")){
     if(current(k1,v1)!==v2||db.has(k2))return json(0);db.set(k2,v3);return json(1);
    }
    if(script.includes("redis.call('EXISTS',KEYS[2])~=0")&&script.includes("redis.call('HSET',KEYS[1],ARGV[1],ARGV[3])")){
     if(current(k1,v1)!==v2||db.has(k2))return json(0);hash(k1).set(v1,v3);return json(1);
    }
    if(script.includes("redis.call('DEL',KEYS[2])")){
     if(current(k1,v1)!==v2)return json(0);db.delete(k2);hash(k1).set(v1,v3);return json(1);
    }
    throw Error('unhandled script '+script);
   }
   throw Error('unhandled Redis command '+cmd);
  }
  if(String(url).startsWith('https://api.stripe.com/v1/checkout/sessions')){
   if(options.method==='POST'){
    const p=new URLSearchParams(options.body),idem=options.headers['Idempotency-Key'];assert.equal(p.get('mode'),'payment');assert.equal(p.get('line_items[0][quantity]'),'1');
    assert.equal(p.get('line_items[0][price_data][unit_amount]'),p.get('metadata[tier]')==='premium'?'1299':'699');
    if(!ids.has(idem)){
     const id='cs_test_'+String(++created).padStart(18,'0'),metadata=Object.fromEntries([...p].filter(([k])=>k.startsWith('metadata[')).map(([k,v])=>[k.slice(9,-1),v]));
     const amount=Number(p.get('line_items[0][price_data][unit_amount]'));ids.set(idem,id);
     sessions.set(id,{id,livemode:false,mode:'payment',metadata,currency:'eur',amount_total:amount,status:'open',payment_status:'unpaid',url:'https://checkout.stripe.com/c/pay/'+id});
    }
    return new Response(JSON.stringify(sessions.get(ids.get(idem))));
   }
   const id=String(url).split('/').pop().split('?')[0];const s=structuredClone(sessions.get(id));
   if(s.status==='complete'){s.payment_intent={status:'succeeded',amount_received:s.amount_total,currency:'eur',latest_charge:{paid:true,captured:true,currency:'eur',amount:s.amount_total,refunded:refund,disputed:false,amount_refunded:refund?s.amount_total:0}}}
   return new Response(JSON.stringify(s));
  }
  throw Error('unexpected network request');
 };
 const req={headers:{'x-vercel-forwarded-for':'192.0.2.1'}};
 const buy=(p,tier)=>walletAction(req,uid,{action:'walletCheckout',purchase:p,tier,accept:true});
 const use=()=>walletAction(req,uid,{action:'walletRedeem',tier:'standard',proofHash:sha(proof),documentHash:sha(doc),category:'auto',jurisdiction:'PT',language:'pt',accept:true});
 const count=async()=> (await walletOverview(uid)).available.standard;
 try{
  await buy(purchase,'standard');await buy(purchase,'standard');assert.equal(created,1);
  const id=[...sessions.keys()][0],s=sessions.get(id);
  assert.equal(await count(),0);
  assert.equal(creditMetadata({...s,amount_total:1299}),null);
  await assert.rejects(settleCredit(id,other),{code:'invalid_payment'});
  Object.assign(s,{status:'complete',payment_status:'paid'});
  await settleCredit(id,uid);await settleCredit(id,uid);assert.equal(await count(),1);
  await assert.rejects(deleteWalletAccount(uid,user),{code:'wallet_balance'});
  await assert.rejects(walletAction(req,uid,{action:'walletRedeem',tier:'premium',proofHash:sha(proof),documentHash:sha(doc),category:'auto',jurisdiction:'PT',language:'pt',accept:true}),{code:'no_credit'});
  let result=await use();assert.equal(result.sessionId,id);assert.equal(await count(),0);
  assert.equal((await use()).sessionId,id);
  const expanded=await (await globalThis.fetch('https://api.stripe.com/v1/checkout/sessions/'+id,{method:'GET'})).json();
  await assert.rejects(walletPayment(expanded,'f'.repeat(64)),{code:'invalid_payment'});
  let meta=await walletPayment(expanded,proof);
  assert.equal(await walletClaim(meta,id,'lock:one'),true);
  assert.equal(await walletClaim(meta,id,'lock:two'),false);
  await assert.rejects(walletAction(req,uid,{action:'walletRelease',purchase}),{code:'analysis_in_progress'});
  db.delete('tr:v4:report:'+id); // Empty report marker after failed generation.
  await walletAction(req,uid,{action:'walletRelease',purchase});assert.equal(await count(),1);
  assert.equal(await walletClaim(meta,id,'stale'),false);
  await use();meta=await walletPayment(expanded,proof);assert.equal(await walletClaim(meta,id,'lock:new'),true);
  const payload={summary:'A report kept encrypted',findings:[]};
  await walletDeliver(meta,id,'lock:new',payload);
  assert.equal(await count(),0);assert.equal((await walletOverview(uid)).records[0].state,'consumed');
  assert.equal(db.get('tr:v4:report:'+id),'done');
  const stored=db.get(key('wallet-report-v1',uid,purchase));assert.ok(typeof stored==='string'&&!stored.includes(payload.summary));
  assert.deepEqual((await walletAction(req,uid,{action:'walletReport',purchase})).report,payload);
  await assert.rejects(walletAction(req,other,{action:'walletReport',purchase}),{code:'report_delivered'});
  assert.deepEqual((await walletRetryReport(await walletPayment(expanded,proof))).report,payload);
  // A repeated event never replenishes an already used credit.
  await settleCredit(id,uid);assert.equal(await count(),0);
  refund=true;await settleCredit(id,uid);assert.equal((await walletOverview(uid)).records[0].state,'reversed');
  await assert.rejects(walletAction(req,uid,{action:'walletReport',purchase}),{code:'report_delivered'});
  await walletAction(req,uid,{action:'walletErase',purchase});assert.equal(db.has(key('wallet-report-v1',uid,purchase)),false);
  await deleteWalletAccount(uid,user);assert.equal(db.has(userKey(uid)),false);
 }finally{globalThis.fetch=realFetch;for(const k of Object.keys(process.env))if(!(k in saved))delete process.env[k];Object.assign(process.env,saved)}
});

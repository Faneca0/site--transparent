import test from 'node:test';
import assert from 'node:assert/strict';
import {portalConfiguration} from '../lib/space-billing.js';
import {allowance,assist,prompt} from '../lib/workspace-assistant.js';
import {issueReview} from '../lib/plan-access.js';
import {sha} from '../lib/server.js';
import {canMail,mail} from '../lib/space-identity.js';

const settings={STRIPE_SECRET_KEY:'sk_test_example',VERCEL_ENV:'preview'};
const config={active:true,livemode:false,id:'bpc_Example',features:{subscription_cancel:{enabled:true,mode:'at_period_end'},subscription_update:{enabled:false}}};
const stripe=(value)=>({billingPortal:{configurations:{list:async params=>{assert.equal(params.is_default,true);return {data:value?[value]:[]}},retrieve:async id=>{assert.equal(id,config.id);return value}}}});
test('billing uses the selected portal and checks that cancellation is available',async()=>{
 assert.equal(await portalConfiguration(stripe(config),settings),config.id);
 assert.equal(await portalConfiguration(stripe(config),{...settings,TB_PORTAL_CONFIG:config.id}),config.id);
 for(const invalid of [null,{...config,livemode:true},{...config,active:false},{...config,features:{}},{...config,features:{...config.features,subscription_update:{enabled:true}}},{...config,features:{subscription_cancel:{enabled:true,mode:'immediately'}}}]){
  await assert.rejects(portalConfiguration(stripe(invalid),settings),{code:'portal_off'});
 }
});
const excerpt={consent:true,text:'Example only',task:'summarize',lang:'pt'};
test('online AI requires a bounded allowance, only the approved excerpt and explicit consent',()=>{
 for(const value of [undefined,0,251,-1,1.3,'false'])assert.equal(allowance({WORKSPACE_AI_DAILY_LIMIT:value,OPENAI_API_KEY:'fake'}),0);
 assert.equal(allowance({WORKSPACE_AI_DAILY_LIMIT:10,OPENAI_API_KEY:'fake'}),10);
 assert.equal(allowance({WORKSPACE_AI_DAILY_LIMIT:10}),0);
 for(const change of [{consent:false},{document:'not allowed'},{lang:'invalid'},{text:'x'.repeat(2501)},{task:'other'}])assert.throws(()=>prompt({...excerpt,...change}));
 assert.equal(JSON.parse(prompt(excerpt)[1].content).passage,excerpt.text);
});
function response(){
 return {headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.statusCode=n;return this},json(body){this.body=body;return this}};
}
const env={...process.env};
test.afterEach(()=>{process.env={...env}});
test('the daily limit and same-origin filter stop requests before paid processing',async t=>{
 Object.assign(process.env,{WORKSPACE_AI_DAILY_LIMIT:'1',OPENAI_API_KEY:'test',TB_ACCOUNT_KEY:'k'.repeat(44),VERCEL_ENV:'production',STRIPE_SECRET_KEY:'sk_live_simulated',KV_REST_API_URL:'https://test.invalid/',KV_REST_API_TOKEN:'test'});
 delete process.env.UPSTASH_REDIS_REST_TOKEN;
 const now=Math.floor(Date.now()/1000),id='cs_live_simulatedOnly1234',proof='b'.repeat(64),tier='standard';
 const res=response();
 issueReview(res,id,proof,{tier,expiresAt:now+3600});
 const payment={id,mode:'payment',status:'complete',payment_status:'paid',livemode:true,created:now,amount_total:699,currency:'eur',
  metadata:{tier,version:'2',proof_hash:sha(proof),document_hash:'c'.repeat(64)},
  payment_intent:{status:'succeeded',amount_received:699,currency:'eur',latest_charge:{paid:true,captured:true,amount:699,currency:'eur',refunded:false,disputed:false,amount_refunded:0}}};
 let used=0,apiRequests=0;
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  if(url==='https://test.invalid/'){
   const [op,code,count,key]=JSON.parse(options.body);
   if(op==='GET')return Response.json({result:code==='tr:v4:report:'+id?'done':0});
   assert.equal(op,'EVAL');assert.equal(count,1);
   return Response.json({result:key.startsWith('tr:v6:assistant:')?(used++?-1:1):1});
  }
  if(url.startsWith('https://api.stripe.com/v1/checkout/sessions/'+id+'?'))return Response.json(payment);
  assert.equal(url,'https://api.openai.com/v1/chat/completions');
  const b=JSON.parse(options.body);assert.equal(b.store,false);assert.equal(b.max_completion_tokens,800);
  apiRequests++;
  return Response.json({choices:[{finish_reason:'stop',message:{content:'Example'}}]});
 });
 const request={method:'POST',headers:{origin:'https://transparent.bond','content-type':'application/json'},body:excerpt};
 assert.equal((await assist({...request,headers:{origin:'https://test.invalid'}},response())).statusCode,403);
 assert.equal((await assist(request,response())).statusCode,402);
 request.headers.cookie=res.headers['Set-Cookie'].split(';')[0];
 assert.equal((await assist({...request,body:{...excerpt,consent:false}},response())).statusCode,400);
 assert.equal(apiRequests,0);
 assert.equal((await assist(request,response())).statusCode,200);
 const r=await assist(request,response());
 assert.equal(r.statusCode,429);assert.equal(r.body.error,'daily_limit');
 assert.ok(Number(r.headers['Retry-After'])>0);assert.equal(apiRequests,1);
});
test('transactional emails require a sender and a provider key in production',async t=>{
 const send=t.mock.method(globalThis,'fetch',async()=>Response.json({id:'simulated'}));
 Object.assign(process.env,{VERCEL_ENV:'production',TB_EMAIL_FROM:'avisos@transparent.bond'});
 delete process.env.RESEND_API_KEY;
 assert.equal(canMail(),false);
 await assert.rejects(mail('test@example.invalid','Example','Example','demo'),{code:'mail_off'});
 assert.equal(send.mock.calls.length,0);
 process.env.RESEND_API_KEY='fake-local';
 await mail('test@example.invalid','Example','Example','demo');
 assert.equal(send.mock.calls.length,1);
 assert.equal(JSON.parse(send.mock.calls[0].arguments[1].body).from,'avisos@transparent.bond');
 process.env.VERCEL_ENV='preview';assert.equal(canMail(),false);
});

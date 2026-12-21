import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import checkout from '../api/checkout.js';
import verify from '../api/verificar.js';
import analyse from '../api/analisar.js';
import {sha} from '../lib/server.js';
import {currentAccess} from '../lib/plan-access.js';
import {preferences} from '../lib/space-notifications.js';
import {wrap} from '../lib/space-db.js';

async function run(fn,body){
 const res={headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},json(b){this.body=b}};
 await fn({method:'POST',headers:{'content-type':'application/json'},body},res);
 return res;
}
function setup(t){
 const old={...process.env};
 t.after(()=>{process.env=old});
 Object.assign(process.env,{VERCEL_ENV:'preview',TRANSPARENT_TEST_CHECKOUT:'true',STRIPE_SECRET_KEY:'sk_test_mock',OPENAI_API_KEY:'fake',UPSTASH_REDIS_REST_URL:'https://redis.example',UPSTASH_REDIS_REST_TOKEN:'test',SITE_URL:'https://test.example',TB_ACCOUNT_KEY:randomBytes(32).toString('base64url')});
}
for(const [tier,amount,questions] of [['standard',699,3],['premium',1299,8]]){
 test('Simulated payment to report receipt and access for '+tier,async t=>{
  setup(t);
  const proof=sha('example'),texto='O valor mensal do serviço é de 25 euros. O pagamento é feito por transferência.',id='cs_test_1234567890123456789';
  const state=new Map(),session={id,livemode:false,mode:'payment',currency:'eur',status:'open',payment_status:'unpaid',created:Math.floor(Date.now()/1000),url:'https://checkout.stripe.com/c/pay/mock'};
  let calls=0;
  t.mock.method(globalThis,'fetch',async(url,options)=>{
   if(url==='https://redis.example'){
    const [op,v,n,k,a,b]=JSON.parse(options.body);let result=1;
    if(op==='GET')result=state.get(v)??null;
    if(op==='SET'){state.set(v,n);result='OK'}
    if(op==='EVAL'&&v.includes('if old then')){if(!state.has(k))state.set(k,a);result=state.get(k)}
    else if(op==='EVAL'&&state.get(k)===a&&a!==undefined)state.set(k,b);
    return Response.json({result});
   }
   if(url==='https://api.stripe.com/v1/checkout/sessions'){
    const params=new URLSearchParams(options.body);
    session.amount_total=Number(params.get('line_items[0][price_data][unit_amount]'));
    session.metadata=Object.fromEntries([...params].filter(([k])=>k.startsWith('metadata[')).map(([k,v])=>[k.slice(9,-1),v]));
    return Response.json(session);
   }
   if(url.startsWith('https://api.stripe.com/v1/checkout/sessions/'+id))return Response.json(session);
   if(url==='https://api.openai.com/v1/chat/completions'){
    calls++;
    const report={risk:'low',language:'pt',summary:'Preço mensal',documentType:'Serviços',obligations:[],costs:[{description:'25 euros',evidence:texto}],deadlines:[],findings:[],questions:[],limitations:[],attachments:[],conclusion:'',comparison:[],contradictions:[],missingClauses:[],negotiationDraft:'',terminationCalculation:{description:'',evidence:''},rewrites:[],actionDrafts:[],negotiationPoints:[],legalReferences:[]};
    return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(report)}}]});
   }
   throw Error('External requests disabled');
  });
  const first=await run(checkout,{tier,documentHash:sha(texto),proofHash:sha(proof),category:'auto',jurisdiction:'unknown',language:'pt',startNow:true});
  assert.equal(first.code,200,first.body.error);assert.equal(session.amount_total,amount);
  const identity={sessionId:first.body.sessionId,proof};
  assert.equal((await run(analyse,{...identity,texto})).code,402);assert.equal(calls,0);
  Object.assign(session,{status:'complete',payment_status:'paid',payment_intent:{status:'succeeded',currency:'eur',amount_received:amount,latest_charge:{amount,currency:'eur',paid:true,captured:true,disputed:false,refunded:false,amount_refunded:0}}});
  assert.equal((await run(verify,identity)).body.pago,true);
  const paid=await run(analyse,{...identity,texto});
  assert.equal(paid.code,200,paid.body.error);assert.equal(paid.body.questions,questions);
  assert.equal(paid.body.report.costs[0].description,'25 euros');
  assert.equal(currentAccess({headers:{cookie:paid.headers['Set-Cookie'].split(';')[0]}}).tier,tier);
  assert.equal((await run(analyse,{...identity,ack:paid.body.receipt})).body.acknowledged,true);
  assert.equal((await run(analyse,{...identity,texto})).code,410);assert.equal(calls,1);
 });
}
test('A test alert only targets the registered device with consent',async t=>{
 setup(t);
 Object.assign(process.env,{TB_PUSH_PUBLIC:'mock',TB_PUSH_PRIVATE:'mock',CRON_SECRET:'mock'});
 const uid='user01',sub={endpoint:'https://web.push.apple.com/example',keys:{auth:randomBytes(16).toString('base64url'),p256dh:randomBytes(65).toString('base64url')}};
 const prefs=JSON.stringify(wrap('notice-'+uid,{push:sub,email:false,days:[]}));
 t.mock.method(globalThis,'fetch',async(url,o)=>Response.json({result:JSON.parse(o.body)[0]==='GET'?prefs:1}));
 const sent=t.mock.fn(async()=>({statusCode:201}));
 const check=(subscription,consent)=>preferences('testPush',{subscription,consent},{user:{uid}},sent);
 await assert.rejects(check(sub,false));await assert.rejects(check({...sub,endpoint:sub.endpoint+'2'},true));assert.equal(sent.mock.calls.length,0);
 assert.equal((await check(sub,true)).accepted,true);assert.equal(sent.mock.calls.length,1);assert.deepEqual(JSON.parse(sent.mock.calls[0].arguments[1]),{test:true});
});

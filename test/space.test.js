import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {checkOrigin,appOrigin,cookieLine,token,wrap,unwrap,ready,requireRecent} from '../lib/space-db.js';
import {localIdentity,validBox} from '../lib/space-identity.js';
import {cleanPush,daily} from '../lib/space-notifications.js';
import {normalizeTransactions} from '../lib/space-connect.js';
import {products,description} from '../lib/space-billing.js';
import {publicBoard} from '../lib/space-team.js';
import {today,dayList,plusDays} from '../assets/workspace-core.js';
import {empty,derive,seal,random} from '../assets/workspace-store.js';
import {copy,tr} from '../assets/workspace-info.js';
process.env.TB_ACCOUNT_KEY=randomBytes(32).toString('base64url');
process.env.VERCEL_ENV='development';
test('identity case folding and invalid names',()=>{
 assert.equal(localIdentity('  Example@EXAMPLE.test ').identity,localIdentity('example@example.test').identity);
 assert.equal(localIdentity('Casa01').identity,localIdentity('casa01').identity);
 for(const id of ['','f x ','<script>','x','a'.repeat(255)])assert.throws(()=>localIdentity(id));
});
test('online access requires a configured store and secret',()=>{
 const env=process.env;delete env.UPSTASH_REDIS_REST_TOKEN;delete env.KV_REST_API_TOKEN;
 assert.equal(ready(),false);
 env.KV_REST_API_TOKEN='test';env.KV_REST_API_URL='https://test.invalid';
 assert.equal(ready(),true);
});
test('sensitive operations require recent sign-in, same origin and host-only cookies',()=>{
 assert.doesNotThrow(()=>checkOrigin({headers:{origin:appOrigin(),'sec-fetch-site':'same-origin'}}));
 for(const headers of [{},{origin:'https://test.invalid'},{origin:appOrigin(),'sec-fetch-site':'cross-site'}])assert.throws(()=>checkOrigin({headers}),{status:403});
 assert.throws(()=>requireRecent({created:Date.now()-960000}),{code:'recent'});
 assert.match(cookieLine('__Host-tb-account',token(),604800),/Path=\/; HttpOnly; Secure; SameSite=Lax; Max-Age=604800$/);
});
test('team, alert and contact records are encrypted separately',()=>{
 const record={name:'Household',tasks:[{id:'one'}]},encoded=wrap('team-a',record);
 assert.deepEqual(unwrap('team-a',encoded),record);
 assert.notEqual(wrap('team-a',record),encoded);
 assert.throws(()=>unwrap('team-b',encoded));
 assert.ok(!encoded.includes(record.name));
});
test('a cloud upload accepts the encrypted profile format only',async()=>{
 const salt=random(16),secret=await derive('only-for-this-test',salt);
 const box=await seal({...empty(),name:'Home'},secret,salt);
 assert.equal(validBox(box),true);
 for(const invalid of [{...box,extra:'text'},{...box,box:'A'.repeat(420005)},{...box,iv:'x'},{...box,salt:'x'},{...box,version:0}])assert.equal(validBox(invalid),false);
});
test('reminder schedule is deduplicated and contains dates only',()=>{
 const now=today(),day=Math.floor(Date.parse(now)/86400000);
 const s={...empty(),subs:[{name:'Private name',id:'1',date:plusDays(now,7),every:1,days:7}],reminders:[{name:'Other',date:plusDays(now,7),days:7}],bills:[{date:plusDays(now,3),done:true}]};
 const days=dayList(s);assert.equal(days[0],day);assert.ok(days.length>=12&&days.length<=13);
 assert.equal(new Set(days).size,days.length);assert.ok(days.every(x=>Number.isSafeInteger(x)&&x>=day&&x<=day+365));
});
test('only supported HTTPS push providers and well formed keys',()=>{
 const keys={auth:token(16),p256dh:token(65)};
 const ok={keys,endpoint:'https://web.push.apple.com/example-id'};
 assert.deepEqual(cleanPush({...ok,extra:1}),ok);
 for(const endpoint of ['http://web.push.apple.com/example-id','https://invalid.example/path123','https://example.test@web.push.apple.com/path123'])assert.throws(()=>cleanPush({keys,endpoint}));
 assert.throws(()=>cleanPush({...ok,keys:{}}));
});
test('reminders cannot be triggered publicly',async()=>{
 await assert.rejects(daily({method:'GET',headers:{}},{}),{status:401});
});
test('no account data or vault in member view',()=>{
 const board={name:'shared',owner:'u',members:[{uid:'u',name:'A'}],tasks:[],version:2,private:'forbidden'};
 const shown=publicBoard({board},'member');
 assert.equal(shown.owner,false);assert.equal(shown.private,undefined);
 assert.equal(publicBoard({board},'u').owner,true);
});
test('bank import separates debits and credits, currencies and invalid dates',()=>{
 const one={transaction_amount:{currency:'EUR',amount:'129.16'},credit_debit_indicator:'DBIT',booking_date:'2026-02-28',creditor:{name:'Example'}};
 const rows=[one,{...one,credit_debit_indicator:'CRDT'},{...one,booking_date:'2026-02-30'},{...one,transaction_amount:{currency:'GBP',amount:'1'}}];
 assert.deepEqual(normalizeTransactions(rows,'EUR'),[['2026-02-28','Example','-129.16'],['2026-02-28','Example','129.16']]);
});
const env={VERCEL_ENV:'preview',STRIPE_SECRET_KEY:'sk_test_example',STRIPE_WEBHOOK_SECRET:'whsec_example',TB_RECURRING:'test'};
for(const level of ['PLUS','PREMIUM','BUSINESS'])for(const interval of ['MONTH','YEAR'])env['TB_PRICE_'+level+'_'+interval]='price_'+level+interval+'123456';
test('recurring plans require provable environment, mode and explicit activation',()=>{
 assert.equal(products({}).length,0);
 assert.equal(products({...env,VERCEL_ENV:'production'}).length,0);
 assert.equal(products({...env,TB_RECURRING:'approved'}).length,0);
 assert.equal(products({...env,STRIPE_WEBHOOK_SECRET:''}).length,0);
 assert.deepEqual(products(env).map(x=>x.cents),[499,4990,999,9990,2999,29990]);
});
test('entitlements match one active EUR item, price, interval, quantity and time',()=>{
 const options=products(env),item=options[0];
 const price={id:item.id,currency:'eur',unit_amount:499,recurring:{interval:'month',interval_count:1}};
 const now=Math.floor(Date.now()/1000);
 const sub=(p=price,n=1,until=now+1200)=>({items:{data:[{price:p,quantity:n,current_period_end:until}]},status:'active'});
 assert.equal(description(sub(),options).tier,'plus');
 for(const bad of [sub(price,2),sub(price,1,now-1),sub({...price,currency:'usd'}),sub({...price,unit_amount:20}),{...sub(),status:'unpaid'},sub({...price,recurring:{interval:'year',interval_count:1}})])assert.equal(description(bad,options),null);
});
test('account, sharing and notification information in all three languages',()=>{
 for(const key of ['about','online','notifications','collaboration','services'])assert.equal(new Set(['pt','en','es'].map(l=>tr(copy[key],l))).size,3);
});

import {deviceSummary} from '../assets/workspace-translate.js';
test('explicit browser summary uses the selected language and closes its model',async()=>{
 let released=0;
 const model={availability:async()=>'available',create:async opts=>{
  assert.equal(opts.outputLanguage,'pt');
  return {summarize:async text=>text.slice(0,8),destroy:()=>released++};
 }};
 assert.equal(await deviceSummary('Exemplo. Dados locais.','pt',()=>{},model),'Exemplo.');
 assert.equal(released,1);
 await assert.rejects(deviceSummary('Exemplo','pt',()=>{},{availability:async()=>'unavailable'}),/aiLocal/);
 await assert.rejects(deviceSummary('x'.repeat(10001),'pt',()=>{},model),/aiLocal/);
});

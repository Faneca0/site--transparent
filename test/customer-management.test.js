import test from 'node:test';
import assert from 'node:assert/strict';
import {createIdentity,ensureCustomerNumber,customerNumberKey,key,userKey,digest,lookup,hashPass,token,wrap,isCustomerNumber} from '../lib/space-db.js';
import {authenticate} from '../lib/space-identity.js';
import {customerAdmin} from '../lib/customer-admin.js';
import {grantPayment,walletAction,walletOverview,walletClaim,walletDeliver} from '../lib/credit-wallet.js';
import {sha,validSession,validGrant} from '../lib/server.js';
import {verifyAdminToken,adminDigest} from '../lib/admin-auth.js';

test('customer numbers, legacy login, recovery, audited grants, isolation and duplicate operations (isolated storage)',async()=>{
 const saved={...process.env},real=globalThis.fetch;
 Object.assign(process.env,{VERCEL_ENV:'preview',VERCEL_URL:'example.test',TB_ACCOUNT_KEY:'k'.repeat(43),UPSTASH_REDIS_REST_URL:'https://redis.example.test',UPSTASH_REDIS_REST_TOKEN:'mock',OPENAI_API_KEY:'mock',STRIPE_SECRET_KEY:'sk_test_mock',STRIPE_WEBHOOK_SECRET:'whsec_mock',TRANSPARENT_TEST_CHECKOUT:'true'});
 const db=new Map(),hashes=new Map(),lists=new Map();let forcedCollision=true,collisions=0,stripeSession=null;
 const h=k=>{if(!hashes.has(k))hashes.set(k,new Map());return hashes.get(k)};
 const l=k=>{if(!lists.has(k))lists.set(k,[]);return lists.get(k)};
 const J=result=>new Response(JSON.stringify({result}),{status:200});
 globalThis.fetch=async(url,opt)=>{
 if(String(url).startsWith('https://api.stripe.com/v1/checkout/sessions/'))return new Response(JSON.stringify(stripeSession));
 assert.equal(String(url),'https://redis.example.test');
 const [cmd,...args]=JSON.parse(opt.body),[a,b,c]=args;
 if(cmd==='GET')return J(db.get(a)??null);
 if(cmd==='SET'){db.set(a,b);return J('OK')}
 if(cmd==='HGET')return J(h(a).get(b)??null);
 if(cmd==='HVALS')return J([...h(a).values()]);
 if(cmd==='HEXISTS')return J(h(a).has(b)?1:0);
 if(cmd==='LRANGE')return J(l(a).slice(Number(b),Number(c)+1));
 if(cmd==='SCAN')return J(['0',[...db.keys()].filter(k=>k.startsWith(key('user','')))]);
 if(cmd==='EVAL'){
  const [script,n,...rest]=args,k=rest.slice(0,n),v=rest.slice(n),[k1,k2,k3,k4,k5,k6]=k,[v1,v2,v3,v4,v5,v6]=v;
  if(script.includes("EXISTS',KEYS[6]")){
   if([k1,k2,k3].some(x=>db.has(x)))return J(0);if([k4,k6].some(x=>db.has(x)))return J(-1);
   db.set(k1,v1);db.set(k2,v2);db.set(k3,v1);db.set(k4,v1);db.set(k5,v3);return J(1);
  }
  if(script.includes("return 'retry'")){
   if(!db.has(k2))return J('');if(db.has(k1))return J(db.get(k1));
   if(forcedCollision){forcedCollision=false;collisions++;return J('retry')}
   if(db.has(k3)||db.has(k4))return J('retry');db.set(k1,v1);db.set(k3,v2);return J(v1);
  }
  if(script.includes("redis.call('INCR'")){const z=Number(db.get(k1)||0)+1;db.set(k1,z);return J(z)}
  if(script.includes("redis.call('HEXISTS',KEYS[4]")){
   if(h(k4).has(v1))return J(2);if(!db.has(k1))return J(0);
   if(script.includes('local a={standard')){
    if((h(k2).get(v2)||'')!==v3)return J(0);const a={standard:0,premium:0};for(const raw of h(k2).values()){const r=JSON.parse(raw);if(r.state==='available')a[r.tier]++}
    const e=JSON.parse(v5);e.before={...a};a[e.tier]+=Number(v6);if(a[e.tier]<0)return J(0);e.after=a;h(k2).set(v2,v4);l(k3).unshift(JSON.stringify(e));
   }else{if((db.get(k2)||'')!==v2)return J(0);db.set(k2,v3);l(k3).unshift(v4)}
   h(k4).set(v1,'ok');return J(1);
  }
  if(script.includes("for _,raw in ipairs")){
   if(!db.has(k2)||h(k1).get(v1)!==v2)return J(0);
   for(const raw of h(k1).values()){const r=JSON.parse(raw);if(r.proofHash===v4&&['reserved','consumed'].includes(r.state))return J(-1);}
   h(k1).set(v1,v3);return J(1);
  }
  if(script.includes("redis.call('SET',KEYS[2],ARGV[3],'EX',180)")){if(h(k1).get(v1)!==v2||db.has(k2))return J(0);db.set(k2,v3);return J(1)}
  if(script.includes("redis.call('SET',KEYS[3],ARGV[4])")){if(h(k1).get(v1)!==v2||db.get(k2)!==v3)return J(0);db.set(k3,v4);h(k1).set(v1,v5);db.set(k2,'done');return J(1)}
  if(script.includes("local old=redis.call('GET'")){if((db.get(k1)||'')!==v1)return J(0);if(v2==='')db.delete(k1);else db.set(k1,v2);return J(1)}
  throw Error('unhandled script '+script);
 }
 throw Error('unhandled command '+cmd);
 };
 const req={headers:{origin:'https://example.test','x-vercel-forwarded-for':'192.0.2.1'}};
 const res={setHeader(){}},secret='password-example-12345',salt=token(16),recovery='recovery-example-code-1234567';
 try{
  const uid='a'.repeat(24),ident=digest('login','legacy-user'),user={uid,identity:ident,created:Date.now(),version:1,ref:'abcdefgh12345678',salt,hash:await hashPass(secret,salt),recovery:digest('recovery',recovery)};
  db.set(userKey(uid),JSON.stringify(user));db.set(key('identity',ident),JSON.stringify(uid));
  const numbers=await Promise.all(Array.from({length:8},()=>ensureCustomerNumber(uid)));assert.ok(numbers.every(x=>x===numbers[0]&&isCustomerNumber(x)));assert.equal(collisions,1);
  const number=numbers[0];assert.equal(await lookup(customerNumberKey(number)),uid);
  const created=await createIdentity(digest('login','other@example.test'),{email:wrap('email','other@example.test')});assert.notEqual(await ensureCustomerNumber(created.uid),number);
  await authenticate('login',req,res,{login:number,password:secret});
  await authenticate('login',req,res,{login:'legacy-user',password:secret});
  await assert.rejects(authenticate('login',req,res,{login:number,password:'incorrect-password-123'}),{code:'credentials'});
  await authenticate('reset',req,res,{login:number,password:'new-password-123456789',code:recovery});
  await authenticate('login',req,res,{login:number,password:'new-password-123456789'});
  const credential='a'.repeat(64),actor='actual-admin-token-12345678901234567890';assert.equal(verifyAdminToken(actor,adminDigest({TRANSPARENT_ADMIN_TOKEN:actor})),true);assert.equal(verifyAdminToken('wrong',credential),false);
  const action=(customerAction,data={})=>customerAdmin(req,{customerAction,...data},credential);
  await assert.rejects(customerAdmin({headers:{origin:'https://evil.example'}},{customerAction:'search',query:number},credential),{code:'origin'});
  assert.equal((await action('search',{query:number})).customer.uid,uid);
  const profile={uid,operation:'1'.repeat(32),reason:'Corrigir ficha de apoio',name:'Cliente A',note:'Nota interna'};
  await action('profile',profile);assert.equal((await action('search',{query:'Cliente A'})).matches[0].number,number);
  assert.equal((await action('search',{query:'other@example.test'})).customer.uid,created.uid);
  const grant={uid,operation:'2'.repeat(32),reason:'Compensação confirmada',tier:'premium'};
  await Promise.all([action('grant',grant),action('grant',grant)]);
  let c=(await action('search',{query:number})).customer;assert.equal(c.balance.premium,1);assert.equal(c.audit.length,2);assert.equal(c.audit[0].before.premium,0);assert.equal(c.audit[0].after.premium,1);
  await assert.rejects(action('grant',{...grant,operation:'3'.repeat(32),reason:''}),{code:'reason_required'});
  const proof='a'.repeat(64),doc='A fictitious document for a customer compensation test.';
  const redemption=await walletAction(req,uid,{action:'walletRedeem',tier:'premium',proofHash:sha(proof),documentHash:sha(doc),category:'auto',jurisdiction:'PT',language:'pt',accept:true});
  assert.ok(validGrant(redemption.sessionId));assert.ok(!validSession(redemption.sessionId));
  await assert.rejects(grantPayment(redemption.sessionId,'b'.repeat(64)),{code:'invalid_payment'});
  const meta=await grantPayment(redemption.sessionId,proof);
  await assert.rejects(action('remove',{uid,tier:'premium',purchase:meta.wallet.purchase,operation:'4'.repeat(32),reason:'Teste de crédito reservado'}),{code:'credit_not_removable'});
  assert.equal(await walletClaim(meta,redemption.sessionId,'lock'),true);await walletDeliver(meta,redemption.sessionId,'lock',{summary:'Relatório fictício'});
  assert.equal((await walletAction(req,uid,{action:'walletReport',purchase:meta.wallet.purchase})).report.summary,'Relatório fictício');
  assert.equal((await walletOverview(uid)).available.premium,0);
  await assert.rejects(walletAction(req,created.uid,{action:'walletReport',purchase:meta.wallet.purchase}),{code:'report_delivered'});
  await action('grant',{...grant,operation:'5'.repeat(32)});c=(await action('search',{query:number})).customer;
  const available=c.records.find(r=>r.state==='available');
  await action('remove',{uid,tier:'premium',purchase:available.purchase,operation:'6'.repeat(32),reason:'Retirar compensação duplicada'});
  assert.equal((await action('search',{query:number})).customer.balance.premium,0);
  const paymentPurchase='9'.repeat(32),sessionId='cs_test_'+'9'.repeat(20);
  h(key('wallet-v1',uid)).set(paymentPurchase,JSON.stringify({purchase:paymentPurchase,tier:'standard',created:Math.floor(Date.now()/1000),state:'pending',sessionId}));
  stripeSession={id:sessionId,livemode:false,mode:'payment',currency:'eur',amount_total:699,status:'complete',payment_status:'paid',metadata:{version:'credit-1',account_uid:uid,purchase_id:paymentPurchase,tier:'standard'},payment_intent:{status:'succeeded',currency:'eur',amount_received:699,latest_charge:{paid:true,captured:true,currency:'eur',amount:699,refunded:false,disputed:false,amount_refunded:0}}};
  await action('reconcile',{uid,tier:'standard',purchase:paymentPurchase,operation:'7'.repeat(32),reason:'Confirmar pagamento pendente'});
  c=(await action('search',{query:number})).customer;assert.equal(c.balance.standard,1);assert.equal(c.balance.grossCents,699);
  await assert.rejects(action('remove',{uid,tier:'standard',purchase:paymentPurchase,operation:'8'.repeat(32),reason:'Não retirar dinheiro pago'}),{code:'credit_not_removable'});
  stripeSession.payment_intent.latest_charge.refunded=true;stripeSession.payment_intent.latest_charge.amount_refunded=699;
  await action('reconcile',{uid,tier:'standard',purchase:paymentPurchase,operation:'9'.repeat(32),reason:'Confirmar reembolso Stripe'});
  c=(await action('search',{query:number})).customer;assert.equal(c.balance.standard,0);assert.equal(c.balance.grossCents,699);
 }finally{globalThis.fetch=real;for(const k of Object.keys(process.env))if(!(k in saved))delete process.env[k];Object.assign(process.env,saved)}
});

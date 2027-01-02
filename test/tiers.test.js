import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {currentAccess,clearReview,issueReview,readReview,requireFeature,questionsLeft,reserveQuestion,questionKey} from '../lib/plan-access.js';
import {canOpen,toolPlans,planPrice,homeCards,copy,tr} from '../assets/workspace-info.js';
import {v3} from '../assets/upgrade.js';
import {RETENTION,PLANS,sha} from '../lib/server.js';
import status from '../api/status.js';
import analyse from '../api/analisar.js';
import chat from '../api/chat.js';
const env={...process.env};
const id='cs_live_simulatedPaymentId',proof='b'.repeat(64),now=Math.floor(Date.now()/1000);
const response=()=>({headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.statusCode=n;return this},json(body){this.body=body;return this}});
const req=(cookie='',action='assistant')=>({method:'POST',headers:{cookie,origin:'https://transparent.bond','content-type':'application/json'},query:{workspace:action},body:{}});
const issue=(tier,sessionId=id)=>{
 const res=response();
 assert.equal(issueReview(res,sessionId,proof,{tier,expiresAt:now+RETENTION+10},now),now+RETENTION);
 const line=res.headers['Set-Cookie'];
 assert.match(line,/HttpOnly; Secure; SameSite=Lax/);
 assert.equal(line.includes(proof)||line.includes(id),false);
 return line.split(';')[0];
};
test.beforeEach(()=>{
 Object.assign(process.env,{TB_ACCOUNT_KEY:randomBytes(32).toString('base64url'),VERCEL_ENV:'production',STRIPE_SECRET_KEY:'sk_live_simulated',KV_REST_API_URL:'https://test.invalid/',KV_REST_API_TOKEN:'test',OPENAI_API_KEY:'fake',WORKSPACE_AI_DAILY_LIMIT:'250',TRANSPARENT_FREE_BETA:'true'});
 delete process.env.UPSTASH_REDIS_REST_TOKEN;
});
test.afterEach(()=>{process.env={...env}});
test('No workspace claim, expired or modified claim always falls back to free',()=>{
 const valid=issue('standard'),premium=issue('premium');
 assert.equal(currentAccess(req()).tier,'free');
 assert.equal(readReview(req(valid),now).tier,'standard');
 assert.equal(readReview(req(valid),now+RETENTION),null);
 assert.equal(readReview(req(valid.replace('standard','premium')),now),null);
 assert.equal(readReview(req(premium.slice(0,-10)),now),null);
 assert.equal(currentAccess(req(valid+'; '+premium)).tier,'premium');
 assert.equal(issueReview(response(),id,proof,{tier:'free',expiresAt:now+10}),null);
 const res=response();clearReview(req(premium),res);
 assert.equal(res.headers['Set-Cookie'].filter(x=>x.endsWith('Max-Age=0')).length,2);
 process.env.VERCEL_ENV='preview';
 assert.equal(readReview(req(premium),now),null);
});
test('Free and expired users can recover or remove their data. Writes check the required review',async t=>{
 const full=req(issue('premium',id+'premium')),basic=req(issue('standard',id+'standard'));
 t.mock.method(globalThis,'fetch',async(url)=>{
  const u=String(url);if(u==='https://test.invalid/')return Response.json({result:'done'});
  assert.ok(u.startsWith('https://api.stripe.com/v1/checkout/sessions/'));
  const tier=u.includes(id+'premium')?'premium':'standard',sessionId=id+tier,amount=PLANS[tier].price;
  return Response.json({id:sessionId,mode:'payment',status:'complete',payment_status:'paid',livemode:true,created:now,amount_total:amount,currency:'eur',metadata:{tier,version:'2',proof_hash:sha(proof),document_hash:'a'.repeat(64)},payment_intent:{status:'succeeded',currency:'eur',amount_received:amount,latest_charge:{paid:true,captured:true,currency:'eur',amount,refunded:false,disputed:false,amount_refunded:0}}});
 });
 for(const action of ['cloudPut','teamCreate','teamJoin','teamAdd','teamInvite','teamDone','bankRead','bankList','connect']){
  await assert.rejects(requireFeature(req(),action,'bank'),{status:402,code:'paid_required'});
  await assert.rejects(requireFeature(basic,action,'bank'),{status:402,code:'premium_required'});
  await assert.doesNotReject(requireFeature(full,action,'bank'));
 }
 for(const action of ['push','testPush','emailAlerts','alertsUpdate']){
  await assert.rejects(requireFeature(req(),action),{status:402,code:'paid_required'});
  await assert.doesNotReject(requireFeature(basic,action));
 }
 for(const action of ['cloudGet','cloudDelete','deleteAccount','teamLeave','bankStop','stopAlerts','reset'])await assert.doesNotReject(requireFeature(req(),action));
});
test('A direct free request, fake browser tier or old promotion never reaches the model',async t=>{
 let requests=0;
 t.mock.method(globalThis,'fetch',async(url)=>{
  if(String(url).includes('api.openai.com'))requests++;
  return Response.json({result:1});
 });
 const input={task:'explain',consent:true,text:'A short example',lang:'pt'};
 for(const body of [input,{...input,tier:'premium'},{...input,beta:true}]){
  const r=response();await status({...req('tier=premium'),body},r);
  assert.equal(r.statusCode,402);assert.equal(r.body.error,'paid_required');
 }
 for(const handler of [chat,analyse]){
  const r=response();await handler({...req(),body:{beta:true,consent:true}},r);
  assert.equal(r.statusCode,402);
  const spoof=response();await handler({...req(),body:{tier:'standard',proof}},spoof);
  assert.notEqual(spoof.statusCode,200);
 }
 const s=response();await status({...req(),method:'GET'},s);
 assert.deepEqual(s.body,{enabled:false});assert.equal(requests,0);
});
test('The question pool is shared and exhausted after 3 or 8 accepted reservations',async t=>{
 const counts=new Map();
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  assert.equal(url,'https://test.invalid/');
  const [op,v,k,key,limit,ttl]=JSON.parse(options.body);
  if(op==='GET')return Response.json({result:counts.get(v)||0});
  assert.equal(op,'EVAL');assert.equal(k,1);assert.equal(ttl,RETENTION);
  const n=counts.get(key)||0;
  if(n>=Number(limit))return Response.json({result:-1});
  counts.set(key,n+1);return Response.json({result:n+1});
 });
 for(const tier of ['standard','premium']){
  const session=id+tier,n=PLANS[tier].questions;
  assert.equal(questionKey(session),'tr:v3:chat:'+session);
  assert.equal(n,tier==='standard'?3:8);
  assert.equal(await questionsLeft(session,tier),n);
  const batch=await Promise.allSettled(Array.from({length:15},()=>reserveQuestion(session,tier)));
  assert.equal(batch.filter(x=>x.status==='fulfilled').length,n);
  assert.equal(batch.filter(x=>x.reason?.code==='chat_limit').length,15-n);
  assert.equal(await questionsLeft(session,tier),0);
 }
});
test('The published plans match the server and use the assistant name in all three languages',()=>{
 assert.deepEqual(planPrice,{free:0,standard:PLANS.standard.price,premium:PLANS.premium.price});
 assert.deepEqual(Object.keys(toolPlans).filter(k=>canOpen('free',k)),['contratos','proteger','resumo','conta']);
 assert.equal(canOpen('standard','assistente'),true);assert.equal(canOpen('standard','comparar'),false);
 assert.equal(canOpen('premium','comparar'),true);assert.equal(canOpen('unknown','faturas'),false);
 for(const [lang,name] of Object.entries({pt:'Assistente',en:'Assistant',es:'Asistente'})){
  assert.equal(v3(lang,'chat'),name);
  assert.match(tr(copy.planWindow,lang),/7/);
  assert.match(homeCards(lang),/is-premium/);assert.match(homeCards(lang),/is-standard/);
 }
 for(const dir of ['.','contratos','assets']){
  for(const file of readdirSync(dir).filter(x=>dir==='assets'?x.endsWith('.js'):x.endsWith('.html'))){
   const content=readFileSync(dir+'/'+file,'utf8').replace(/^\s*\/\/[^\n]*$/gm,'');
   const brandingContent=content.replaceAll('Autorizo o envio deste texto para a IA para esta análise independente.','').replaceAll('Sem envio do documento para análise IA','').replaceAll('No document sent for AI analysis','').replaceAll('Sin envío del documento para análisis con IA','');
   const found=brandingContent.match(/\b(?:IA|AI|agente digital|digital agent|intelig[eê]ncia artificial|artificial intelligence)\b/i);
   assert.equal(found?.[0],undefined,file);
  }
 }
});

test('The report and the excerpt assistant use exactly one pool for each settled payment',async t=>{
 delete process.env.WORKSPACE_AI_DAILY_LIMIT;
 const texto='O contrato tem uma duração de doze meses a partir da data de assinatura.';
 const payment={id,mode:'payment',status:'complete',payment_status:'paid',livemode:true,created:now,amount_total:699,currency:'eur',
  metadata:{tier:'standard',version:'2',proof_hash:sha(proof),document_hash:sha(texto),language:'pt'},
  payment_intent:{status:'succeeded',amount_received:699,currency:'eur',latest_charge:{paid:true,captured:true,amount:699,currency:'eur',refunded:false,disputed:false,amount_refunded:0}}};
 const cookie=issue('standard');
 let delivered=false,used=0,modelCalls=0;
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  if(url==='https://test.invalid/'){
   const [op,v,,key,limit]=JSON.parse(options.body);
   if(op==='GET'&&v==='tr:v4:report:'+id)return Response.json({result:delivered?'done':null});
   if(op==='GET'&&v===questionKey(id))return Response.json({result:used});
   if(op==='EVAL'&&key===questionKey(id))return Response.json({result:used>=Number(limit)?-1:++used});
   return Response.json({result:1});
  }
  if(url.startsWith('https://api.stripe.com/v1/checkout/sessions/'+id+'?'))return Response.json(payment);
  assert.equal(url,'https://api.openai.com/v1/chat/completions');
  modelCalls++;
  const content=JSON.parse(options.body).response_format?JSON.stringify({answer:'Doze meses.',evidence:'doze meses'}):'Doze meses.';
  return Response.json({choices:[{finish_reason:'stop',message:{content}}]});
 });
 const question=async(task='summarize')=>{
  const r=response();
  await status({...req(cookie),body:{text:texto,lang:'pt',task,consent:true}},r);
  return r;
 };
 const askReport=async(check=false)=>{
  const r=response();
  await chat({...req(),body:{sessionId:id,proof,texto,...(check?{status:true}:{question:'Qual é a duração?'})}},r);
  return r;
 };
 assert.equal((await question()).body.error,'report_required');
 delivered=true;
 assert.equal((await question('negotiate')).body.error,'premium_required');
 assert.equal(used,0);assert.equal(modelCalls,0);
 assert.equal((await askReport()).body.remaining,2);
 assert.equal((await question()).body.remaining,1);
 assert.equal((await askReport(true)).body.remaining,1);
 payment.payment_intent.latest_charge.refunded=true;
 assert.equal((await question()).body.error,'payment_reversed');
 assert.equal(used,2);assert.equal(modelCalls,2);
 payment.payment_intent.latest_charge.refunded=false;
 assert.equal((await askReport()).body.remaining,0);
 assert.equal((await question()).body.error,'chat_limit');
 assert.equal((await askReport()).body.error,'chat_limit');
 assert.equal(used,3);assert.equal(modelCalls,3);
});

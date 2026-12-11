import test from 'node:test';
import assert from 'node:assert/strict';
import {exposureConfig,planExposure,indicativeBalance} from '../lib/finance.js';
import {reserveAiExposure,aiExposureStatus} from '../lib/server.js';
const env={VERCEL_ENV:'preview',AI_EXPOSURE_DAILY_EUR:'5',AI_INPUT_EUR_PER_MTOK:'1',AI_OUTPUT_EUR_PER_MTOK:'2',AI_EXPOSURE_INPUT_TOKENS:'1000'};
test('exposure is optional, validates rates, and includes all allowed AI attempts',()=>{
 assert.deepEqual(exposureConfig({}),{enabled:false,valid:true});
 for(const value of ['0','-1','abc','Infinity'])assert.equal(exposureConfig({...env,AI_EXPOSURE_DAILY_EUR:value}).valid,false);
 assert.equal(exposureConfig({...env,AI_INPUT_EUR_PER_MTOK:''}).valid,false);
 const c=exposureConfig(env);assert.equal(c.budgetMicros,5000000);
 assert.equal(planExposure('standard',c),49800);assert.equal(planExposure('premium',c),74800);
 assert.equal(planExposure('invalid',c),null);
});
test('indicative balance omits unknown fees, partial results and disputes',()=>{
 const plans={standard:{financialUnknown:0,disputed:0,grossCents:699,refundedCents:100,feesCents:45}};
 assert.equal(indicativeBalance(plans,0.12,false),542);
 assert.equal(indicativeBalance(plans,null,false),null);
 assert.equal(indicativeBalance(plans,0.12,true),null);
 assert.equal(indicativeBalance({standard:{...plans.standard,disputed:1}},0.12,false),null);
});
test('budget reservation is scoped, retries reuse the same day and failure is closed',async t=>{
 const old={...process.env};Object.assign(process.env,{UPSTASH_REDIS_REST_URL:'https://redis.example',UPSTASH_REDIS_REST_TOKEN:'test'});
 t.after(()=>{for(const k of Object.keys(process.env))if(!(k in old))delete process.env[k];Object.assign(process.env,old);});
 const now=new Date('2026-12-11T00:01:00Z'),pending='pending:'+new Date('2026-12-10T23:59:00Z').getTime()+':hash',proof='a'.repeat(64);
 let result=1,calls=0,command;
 t.mock.method(globalThis,'fetch',async(u,o)=>{calls++;command=JSON.parse(o.body);return new Response(JSON.stringify({result}));});
 await reserveAiExposure('standard',proof,pending,{VERCEL_ENV:'preview'},now);assert.equal(calls,0);
 await reserveAiExposure('standard',proof,pending,env,now);
 assert.equal(command[3],'tr:v12:ai-exposure:preview:2026-12-10');assert.equal(command[4],proof);assert.equal(command[5],49800);assert.equal(command[6],5000000);
 result=2;await reserveAiExposure('standard',proof,pending,env,now);
 result=0;await assert.rejects(reserveAiExposure('standard',proof,pending,env,now),{status:429});
 result=null;await assert.rejects(reserveAiExposure('standard',proof,pending,env,now),{status:503});
 result=49800;const status=await aiExposureStatus(env,now);assert.equal(status.reservedMicros,49800);assert.equal(command[1],'tr:v12:ai-exposure:preview:2026-12-11');
});

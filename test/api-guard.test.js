import test from 'node:test';
import assert from 'node:assert/strict';
import {post,protectApi} from '../lib/server.js';
test('post checks actual body bytes and requires JSON media type',()=>{
 const res={setHeader(){}};
 assert.throws(()=>post({method:'POST',headers:{'content-type':'application/jsonx'},body:{}},res),{status:415});
 assert.throws(()=>post({method:'POST',headers:{'content-type':'application/json'},body:{text:'€'.repeat(200000)}},res),{status:413});
 assert.throws(()=>post({method:'POST',headers:{'content-type':'application/json'},body:' '.repeat(500001)+'{}'},res),{status:413});
 assert.deepEqual(post({method:'POST',headers:{'content-type':'application/json; charset=utf-8'},body:{ok:true}},res),{ok:true});
});
test('deployed guard uses separate scopes and HMAC IP buckets, denies excess and fails closed',async t=>{
 const old={...process.env};Object.assign(process.env,{UPSTASH_REDIS_REST_URL:'https://redis.example',UPSTASH_REDIS_REST_TOKEN:'test'});
 t.after(()=>{for(const k of Object.keys(process.env))if(!(k in old))delete process.env[k];Object.assign(process.env,old);});
 let result=1,command;
 t.mock.method(globalThis,'fetch',async(url,opts)=>{command=JSON.parse(opts.body);return new Response(JSON.stringify({result}));});
 const env={VERCEL_ENV:'preview',STRIPE_SECRET_KEY:'sk_test_mock'};
 const req={headers:{'x-vercel-forwarded-for':'192.0.2.1','x-forwarded-for':'192.0.2.2'}};
 await protectApi(req,'payment',env);assert.match(command[3],/^tr:v11:guard:preview:payment:[a-f0-9]{64}$/);assert.equal(command[4],90);assert.ok(!JSON.stringify(command).includes('192.0.2.1'));
 await protectApi(req,'admin',env);assert.match(command[3],/:admin:/);assert.equal(command[4],20);
 result=-1;await assert.rejects(protectApi(req,'admin',env),{status:429});
 result=null;await assert.rejects(protectApi(req,'payment',env),{status:503});
});

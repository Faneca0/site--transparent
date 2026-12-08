import test from 'node:test';
import assert from 'node:assert/strict';
import {redisConfig,redis,assertConfigured} from '../lib/server.js';
test('uses the Vercel Marketplace read-write credential pair',()=>{assert.deepEqual(redisConfig({KV_REST_API_URL:'https://kv.example',KV_REST_API_TOKEN:'kv-write',KV_REST_API_READ_ONLY_TOKEN:'kv-read'}),{url:'https://kv.example',token:'kv-write'});});
test('complete explicit pair takes precedence; partial pairs are not mixed',()=>{assert.deepEqual(redisConfig({UPSTASH_REDIS_REST_URL:'https://explicit.example',UPSTASH_REDIS_REST_TOKEN:'explicit',KV_REST_API_URL:'https://kv.example',KV_REST_API_TOKEN:'kv-write'}),{url:'https://explicit.example',token:'explicit'});assert.deepEqual(redisConfig({UPSTASH_REDIS_REST_URL:'https://explicit.example',KV_REST_API_URL:'https://kv.example',KV_REST_API_TOKEN:'kv-write'}),{url:'https://kv.example',token:'kv-write'});assert.throws(()=>redisConfig({UPSTASH_REDIS_REST_URL:'https://explicit.example',KV_REST_API_TOKEN:'kv-write'}),{code:'configuration_missing'});});
test('rejects missing credentials, read-only token and non-HTTPS endpoints',()=>{assert.throws(()=>redisConfig({KV_REST_API_URL:'https://kv.example',KV_REST_API_READ_ONLY_TOKEN:'read-only'}),{code:'configuration_missing'});assert.throws(()=>redisConfig({KV_REST_API_URL:'http://kv.example',KV_REST_API_TOKEN:'write'}),{code:'configuration_missing'});});
test('configuration and actual REST request support Marketplace credentials',async t=>{
 const old={...process.env};t.after(()=>{for(const k of Object.keys(process.env))if(!(k in old))delete process.env[k];Object.assign(process.env,old);});
 delete process.env.UPSTASH_REDIS_REST_URL;delete process.env.UPSTASH_REDIS_REST_TOKEN;Object.assign(process.env,{STRIPE_SECRET_KEY:'test',OPENAI_API_KEY:'test',KV_REST_API_URL:'https://kv.example',KV_REST_API_TOKEN:'kv-write'});
 assert.doesNotThrow(assertConfigured);
 t.mock.method(globalThis,'fetch',async (url,options)=>{assert.equal(url,'https://kv.example');assert.equal(options.headers.Authorization,'Bearer kv-write');assert.deepEqual(JSON.parse(options.body),['PING']);return new Response(JSON.stringify({result:'PONG'}),{status:200});});
 assert.equal(await redis('PING'),'PONG');
});

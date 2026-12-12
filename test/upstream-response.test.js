import test from 'node:test';
import assert from 'node:assert/strict';
import {stripe,redis} from '../lib/server.js';
test('malformed provider success responses fail closed with known errors',async t=>{
 const old={...process.env};Object.assign(process.env,{STRIPE_SECRET_KEY:'sk_test_mock',UPSTASH_REDIS_REST_URL:'https://redis.example',UPSTASH_REDIS_REST_TOKEN:'mock'});t.after(()=>{for(const k of Object.keys(process.env))if(!(k in old))delete process.env[k];Object.assign(process.env,old);});
 let body='not JSON';t.mock.method(globalThis,'fetch',async(url,o)=>{assert.equal(o.redirect,'error');return new Response(body);});
 for(const value of ['not JSON','null','[]','{"error":"private detail"}']){body=value;await assert.rejects(stripe('checkout/sessions/test'),{status:502,code:'payment_service_unavailable'});await assert.rejects(redis('GET','test'),{status:503,code:'storage_unavailable'});}
 body='{}';await assert.rejects(redis('GET','test'),{code:'storage_unavailable'});
 body='{"result":null}';assert.equal(await redis('GET','test'),null);
 body='{"id":"acct_test"}';assert.deepEqual(await stripe('account'),{id:'acct_test'});
});

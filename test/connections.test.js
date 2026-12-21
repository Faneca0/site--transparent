import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {connect,finishConnection,banking,normalizeTransactions} from '../lib/space-connect.js';
Object.assign(process.env,{VERCEL_ENV:'production',TB_ACCOUNT_KEY:randomBytes(32).toString('base64url'),UPSTASH_REDIS_REST_URL:'https://mock.invalid',UPSTASH_REDIS_REST_TOKEN:'mock',GOOGLE_CLIENT_ID:'example',GOOGLE_CLIENT_SECRET:'fixture',APPLE_CLIENT_ID:'app',APPLE_KEY_ID:'fixture',APPLE_TEAM_ID:'team',APPLE_PRIVATE_KEY:'fixture'});
const mock=t=>{
 const data=new Map();
 t.mock.method(globalThis,'fetch',async(url,params)=>{
  assert.equal(url,'https://mock.invalid');
  const [cmd,k,v,key]=JSON.parse(params.body);
  if(cmd==='SET')data.set(k,v);
  if(cmd==='EVAL'&&k.includes('DEL'))data.delete(key);
  return Response.json({result:cmd==='GET'?data.get(k)??null:1});
 });
 return data;
};
for(const provider of ['google','apple'])test(provider+' begins login and cancels without creating an account',async t=>{
 const data=mock(t),headers={},res={setHeader:(k,v)=>headers[k]=v,status(n){assert.equal(n,303);return this},end(){}};
 const {url}=await connect({headers:{}},res,{provider});
 const u=new URL(url),q=u.searchParams;
 assert.equal(u.origin,provider==='google'?'https://accounts.google.com':'https://appleid.apple.com');
 assert.equal(q.get('redirect_uri'),'https://transparent.bond/api/status?workspace=callback');
 assert.equal(q.get(provider==='google'?'code_challenge_method':'response_mode'),provider==='google'?'S256':'form_post');
 const input={state:q.get('state'),error:'access_denied'};
 const req={headers:{cookie:headers['Set-Cookie'].split(';')[0]},...provider==='apple'?{method:'POST',body:new URLSearchParams(input).toString()}:{method:'GET',query:input}};
 await finishConnection(req,res);
 assert.equal(headers.Location,'https://transparent.bond/espaco.html#conta');
 assert.equal(data.size,0);
});
test('Disconnect remains available for an expired bank link',async t=>{
 mock(t);
 Object.assign(process.env,{ENABLE_BANKING_APP_ID:'example',ENABLE_BANKING_PRIVATE_KEY:'fixture',TB_BANKING:'approved'});
 assert.deepEqual(await banking('bankStop',{},{user:{uid:'example'}}),{ok:true});
});
test('Pending movements and incomplete records stay out of booked imports',()=>{
 const row={transaction_amount:{currency:'EUR',amount:'1.00'},credit_debit_indicator:'DBIT',booking_date:'2026-01-01'};
 assert.equal(normalizeTransactions([null,{...row,status:'PDNG'},{...row,status:'BOOK'}],'EUR').length,1);
});

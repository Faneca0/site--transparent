// Read-only connectivity diagnostics. Never call payment creation, completions or invoicing.
export async function inspectIntegrations(env=process.env,fetcher=fetch){
 const result={stripe:{status:'not_configured'},redis:{status:'not_configured'},openai:{status:'not_configured'}};
 async function check(url,options,validator){
  try{const r=await fetcher(url,{...options,redirect:'error',signal:AbortSignal.timeout(8000)});
   if(!r.ok){try{await r.body?.cancel();}catch{}return {status:'unavailable',http:r.status};}
   const data=await r.json();return {status:validator(data)?'reachable':'unexpected_response'};
  }catch{return {status:'unavailable',reason:'network_or_response'};}
 }
 const stripe=(env.STRIPE_SECRET_KEY||'').trim();
 const redisPairs=[[env.UPSTASH_REDIS_REST_URL,env.UPSTASH_REDIS_REST_TOKEN],[env.KV_REST_API_URL,env.KV_REST_API_TOKEN]];
 let redis;for(const [url,token] of redisPairs){try{const u=new URL(url);if(u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash&&typeof token==='string'&&token.trim()){redis={url,token};break;}}catch{}}
 const model=env.OPENAI_MODEL||'gpt-4o-mini',openai=(env.OPENAI_API_KEY||'').trim();
 const tasks=[];
 if(stripe){if(!/^[sr]k_test_/.test(stripe))result.stripe={status:'skipped_non_test_key'};else tasks.push((async()=>{result.stripe=await check('https://api.stripe.com/v1/account',{method:'GET',headers:{Authorization:'Bearer '+stripe}},d=>d?.object==='account'&&typeof d.id==='string'&&d.id.startsWith('acct_'));})());}
 if(redis)tasks.push((async()=>{result.redis=await check(redis.url,{method:'POST',headers:{Authorization:'Bearer '+redis.token,'Content-Type':'application/json'},body:JSON.stringify(['PING'])},d=>d?.result==='PONG');})());
 if(openai)tasks.push((async()=>{result.openai=await check('https://api.openai.com/v1/models/'+encodeURIComponent(model),{method:'GET',headers:{Authorization:'Bearer '+openai}},d=>d?.object==='model'&&d.id===model);})());
 await Promise.all(tasks);return {checkedAt:new Date().toISOString(),...result,allReachable:Object.values(result).every(x=>x.status==='reachable'),modelGenerationTested:false,paymentTested:false};
}

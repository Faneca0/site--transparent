import {stripeFailureCode,stripeKeyFormat,normalizeStripeKey,stripeKeyIssue} from '../lib/stripe-transport.js';
import {setup,assertConfigured,checkoutEnabled,stripeMode,redisConfig,sha} from '../lib/server.js';
export const config={maxDuration:15};
export function publicStatus(state,env=process.env,checkedAt=new Date().toISOString()){return {state,mode:env.VERCEL_ENV==='preview'?'test':'production',checkedAt};}
export function healthCachePolicy(state){return 'public, max-age=0, s-maxage='+(state==='reachable'?60:state==='checking'?3:state==='paused'?10:10);}
export function healthCacheKey(env=process.env){return 'tr:health:v5:'+stripeMode(env)+':'+sha((env.VERCEL_URL||env.SITE_URL||'local')+'\n'+(env.OPENAI_MODEL||'gpt-4o-mini')).slice(0,24);}
function reply(res,result){res.setHeader('Cache-Control',healthCachePolicy(result.state));return res.status(200).json(result);}
async function fastRedis(...command){
 const {url,token}=redisConfig();const r=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(command),signal:AbortSignal.timeout(3000)});if(!r.ok)throw Error();const d=await r.json();if(d.error)throw Error();return d.result;
}
async function reachable(url,key){try{const r=await fetch(url,{headers:{Authorization:'Bearer '+String(key||'').trim()},signal:AbortSignal.timeout(7000),redirect:'error'});try{await r.body?.cancel();}catch{}return {ok:r.ok,status:r.status};}catch(e){return {ok:false,status:stripeFailureCode(e)};}}
export default async function handler(req,res){
 setup(res);if(req.method!=='GET')return res.status(405).json({error:'method_not_allowed'});
 if(!checkoutEnabled())return reply(res,publicStatus('paused'));
 try{assertConfigured();}catch{return reply(res,publicStatus('unavailable'));}
 const cache=healthCacheKey(),lock=cache+':lock';
 try{
  const existing=await fastRedis('GET',cache);if(existing){try{const parsed=JSON.parse(existing),age=Date.now()-Date.parse(parsed.checkedAt);if(['reachable','unavailable'].includes(parsed.state)&&parsed.mode===publicStatus('checking').mode&&age>=0&&age<=(parsed.state==='reachable'?60000:10000))return reply(res,publicStatus(parsed.state,process.env,parsed.checkedAt));}catch{}}
  const acquired=await fastRedis('SET',lock,'1','NX','EX',12);if(acquired===null)return reply(res,publicStatus('checking'));if(acquired!=='OK')throw Error();
  const [payment,model]=await Promise.all([reachable('https://api.stripe.com/v1/checkout/sessions?limit=1',normalizeStripeKey(process.env.STRIPE_SECRET_KEY)),reachable('https://api.openai.com/v1/models/'+encodeURIComponent(process.env.OPENAI_MODEL||'gpt-4o-mini'),process.env.OPENAI_API_KEY)]);
  const result=publicStatus(payment.ok&&model.ok?'reachable':'unavailable');if(result.state==='unavailable')console.warn('service-health upstream',JSON.stringify({payment:payment.status,analysis:model.status,keyFormat:stripeKeyFormat(normalizeStripeKey(process.env.STRIPE_SECRET_KEY)),keyIssue:stripeKeyIssue(process.env.STRIPE_SECRET_KEY)}));try{await fastRedis('SET',cache,JSON.stringify(result),'EX',result.state==='reachable'?60:10);}catch{}
  return reply(res,result);
 }catch{console.warn('service-health storage or connection unavailable');return reply(res,publicStatus('unavailable'));}
}

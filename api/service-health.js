import {setup,assertConfigured,checkoutEnabled,stripeMode,redis} from '../lib/server.js';
export const config={maxDuration:15};
export function publicStatus(state,env=process.env,checkedAt=new Date().toISOString()){return {state,mode:env.VERCEL_ENV==='preview'?'test':'production',checkedAt};}
async function reachable(url,key){try{const r=await fetch(url,{headers:{Authorization:'Bearer '+key},signal:AbortSignal.timeout(5000)});try{await r.body?.cancel();}catch{}return r.ok;}catch{return false;}}
export default async function handler(req,res){
 setup(res);if(req.method!=='GET')return res.status(405).json({error:'method_not_allowed'});
 res.setHeader('Cache-Control','public, max-age=0, s-maxage=60, stale-while-revalidate=30');
 if(!checkoutEnabled())return res.status(200).json(publicStatus('paused'));
 try{assertConfigured();}catch{return res.status(200).json(publicStatus('unavailable'));}
 const cache='tr:health:v1:'+stripeMode(),lock=cache+':lock';
 try{
  const existing=await redis('GET',cache);if(existing){const parsed=JSON.parse(existing);if(['reachable','unavailable'].includes(parsed.state)&&typeof parsed.checkedAt==='string')return res.status(200).json(parsed);}
  if(await redis('SET',lock,'1','NX','EX',20)!=='OK')return res.status(200).json(publicStatus('checking'));
  const [payment,model]=await Promise.all([reachable('https://api.stripe.com/v1/checkout/sessions?limit=1',(process.env.STRIPE_SECRET_KEY||'').trim()),reachable('https://api.openai.com/v1/models/'+encodeURIComponent(process.env.OPENAI_MODEL||'gpt-4o-mini'),process.env.OPENAI_API_KEY)]);
  const result=publicStatus(payment&&model?'reachable':'unavailable');await redis('SET',cache,JSON.stringify(result),'EX',60);return res.status(200).json(result);
 }catch{return res.status(200).json(publicStatus('unavailable'));}
}

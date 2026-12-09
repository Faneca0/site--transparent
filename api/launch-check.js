import {randomBytes} from 'node:crypto';
import {setup,redis,stripe} from '../lib/server.js';
// Only available in the specifically authorized, access-protected preview branch.
// Never expose credentials, customer records, document contents or payment identifiers.
export default async function handler(req,res){
 setup(res);if(req.method!=='GET'||process.env.VERCEL_ENV!=='preview'||process.env.TRANSPARENT_LAUNCH_CHECK!=='true')return res.status(404).json({error:'not_found'});
 const result={redis:false,stripe:false,openai:false,stripeMode:'unknown'};
 const nonce=randomBytes(16).toString('hex'),key='tr:diagnostic:'+nonce;
 await Promise.all([
 (async()=>{try{const set=await redis('SET',key,nonce,'NX','EX',60);const value=await redis('GET',key);result.redis=set==='OK'&&value===nonce;await redis('DEL',key);}catch{}})(),
 (async()=>{try{const data=await stripe('checkout/sessions?limit=1');result.stripe=Array.isArray(data.data);const k=process.env.STRIPE_SECRET_KEY||'';result.stripeMode=/^[sr]k_live_/.test(k)?'live':/^[sr]k_test_/.test(k)?'test':'unknown';}catch{}})(),
 (async()=>{try{const response=await fetch('https://api.openai.com/v1/models/'+encodeURIComponent(process.env.OPENAI_MODEL||'gpt-4o-mini'),{headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY},signal:AbortSignal.timeout(10000)});result.openai=response.ok;}catch{}})()
 ]);
 return res.status(200).json(result);
}

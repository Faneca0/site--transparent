import {randomBytes} from 'node:crypto';
import {setup,redis} from '../lib/server.js';
// Only available in the specifically authorized, access-protected preview branch.
// Never expose credentials, customer records, document contents or payment identifiers.
export default async function handler(req,res){
 setup(res);if(req.method!=='GET'||process.env.VERCEL_ENV!=='preview'||process.env.TRANSPARENT_LAUNCH_CHECK!=='true')return res.status(404).json({error:'not_found'});
 const result={redis:false,stripe:false,openai:false,stripeMode:'unknown'};
 const nonce=randomBytes(16).toString('hex'),key='tr:diagnostic:'+nonce;
 await Promise.all([
 (async()=>{try{const set=await redis('SET',key,nonce,'NX','EX',60);const value=await redis('GET',key);result.redis=set==='OK'&&value===nonce;await redis('DEL',key);}catch{}})(),
 (async()=>{const k=(process.env.STRIPE_SECRET_KEY||'').trim();result.stripeMode=/^[sr]k_live_/.test(k)?'live':/^[sr]k_test_/.test(k)?'test':k?'unrecognized':'missing';if(!k){result.stripeStatus='missing_key';return;}try{const response=await fetch('https://api.stripe.com/v1/checkout/sessions?limit=1',{headers:{Authorization:'Bearer '+k},signal:AbortSignal.timeout(10000)});result.stripeStatus=response.status;result.stripe=response.ok;if(!response.ok){const data=await response.json().catch(()=>({}));const code=data?.error?.code;result.stripeIssue=['api_key_expired','invalid_api_key','permission_denied','account_invalid','rate_limit','account_closed'].includes(code)?code:response.status===401?'authentication_failed':response.status===403?'insufficient_permissions':'api_error';}}catch{result.stripeStatus='connection_failed';}})(),
 (async()=>{try{const response=await fetch('https://api.openai.com/v1/models/'+encodeURIComponent(process.env.OPENAI_MODEL||'gpt-4o-mini'),{headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY},signal:AbortSignal.timeout(10000)});result.openai=response.ok;}catch{}})()
 ]);
 return res.status(200).json(result);
}

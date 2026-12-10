import {paymentAmount} from '../lib/promotions.js';
import {randomBytes} from 'node:crypto';
import {setup,redis,stripe,stripeMode,verifyCharge,validSession,planFor,validHex} from '../lib/server.js';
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
 // Read only: confirm genuine test checkout and acknowledgment, never return any identifiers or personal data.
 if(result.stripe&&result.redis&&stripeMode()==='test'){
  const journey={checked:0,complete:true,standard:{paid:0,delivered:0,issued:0},premium:{paid:0,delivered:0,issued:0}};
  try{
   const params=new URLSearchParams({limit:'100','created[gte]':String(Math.floor(Date.now()/1000)-7*86400),'expand[]':'data.payment_intent.latest_charge'});
   const page=await stripe('checkout/sessions?'+params);if(!Array.isArray(page.data))throw Error();
   journey.complete=page.has_more!==true;
   for(const s of page.data){const m=s.metadata,tier=m?.tier,p=planFor(tier);if(s.livemode!==false||!validSession(s.id)||!s.id.startsWith('cs_test_')||s.mode!=='payment'||m?.version!=='2'||!p||!Number.isInteger(s.amount_total)||s.amount_total!==paymentAmount(p,m)||s.currency!=='eur'||!validHex(m.proof_hash)||!validHex(m.document_hash))continue;journey.checked++;if(s.status!=='complete'||s.payment_status!=='paid')continue;try{verifyCharge(s);}catch{continue;}journey[tier].paid++;const state=await redis('GET','tr:v4:report:'+s.id);if(state==='done')journey[tier].delivered++;else if(typeof state==='string'&&state.startsWith('issued:'))journey[tier].issued++;}
  }catch{journey.complete=false;}
  result.journey=journey;
 }
 return res.status(200).json(result);
}

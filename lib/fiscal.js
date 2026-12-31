import {sha,redis,HttpError,validSession,planFor} from './server.js';
import {paymentAmount} from './promotions.js';
const TTL=90*86400;
const id=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{8,100}$/.test(v);
export const fiscalKey=paymentIntent=>'tr:v14:fiscal:'+paymentIntent;
export function fiscalConfig(env=process.env){
 const enabled=env.FISCAL_SANDBOX_DRAFTS==='true'&&env.VERCEL_ENV==='preview';
 if(!enabled)return {enabled:false,valid:false};
 const key=env.FIZ_API_KEY,customer=env.FIZ_TEST_CUSTOMER_ID,standard=env.FIZ_STANDARD_ITEM_ID,premium=env.FIZ_PREMIUM_ITEM_ID,series=env.FIZ_TEST_SERIES_ID,cae=env.FIZ_CAE;
 if(!/^fiz_test_[A-Za-z0-9_-]+$/.test(key||'')||![customer,standard,premium,series].every(id)||!/^\d{4,5}$/.test(cae||''))return {enabled:true,valid:false};
 return {enabled:true,valid:true,key,customer,standard,premium,series,cae};
}
export function fiscalPayment(s,live){
 const p=planFor(s?.metadata?.tier),intent=typeof s?.payment_intent==='string'?s.payment_intent:s?.payment_intent?.id;
 if(!p||!validSession(s?.id)||s.id.startsWith('cs_live_')!==live||s.livemode!==live||s.mode!=='payment'||s.status!=='complete'||s.payment_status!=='paid'||!['2','credit-1'].includes(s.metadata.version)||s.currency!=='eur'||!Number.isSafeInteger(s.amount_total)||s.amount_total!==paymentAmount(p,s.metadata)||!/^pi_[A-Za-z0-9]{8,250}$/.test(intent||''))return null;
 return {intent,tier:s.metadata.tier,amountCents:s.amount_total};
}
export function fiscalDraft(payment,c){
 if(!c.valid||!payment||!['standard','premium'].includes(payment.tier)||!Number.isSafeInteger(payment.amountCents)||payment.amountCents<1)return null;
 return {cae:c.cae,type:'INVOICE',customerId:c.customer,seriesId:c.series,notes:'TESTE Transparent.bond / '+payment.intent,items:[{id:c[payment.tier],quantity:1,unitPriceWithVat:payment.amountCents/100,discountType:'PERCENT',discountPercent:0,withholdingTaxEnabled:false}]};
}
export async function registerFiscalPayment(session,live,env=process.env){
 const c=fiscalConfig(env);if(live||!c.enabled)return 'disabled';
 if(!c.valid)throw new HttpError(503,'configuration_missing');
 const p=fiscalPayment(session,live);if(!p)throw new HttpError(503,'fiscal_review_required');
 const key=fiscalKey(p.intent);
 // Live records are preparation only. Never issue or transmit real fiscal documents.
 const initial=live||!c.enabled?'review':'pending';
 const state=await redis('EVAL',"local old=redis.call('GET',KEYS[1]); if old then return old end; redis.call('SET',KEYS[1],ARGV[1],'EX',ARGV[2]); return ARGV[1]",1,key,initial,TTL);
 if(state==='review'||state==='manual'||(typeof state==='string'&&state.startsWith('draft:')))return state;
 if(state!=='pending')throw new HttpError(503,'storage_unavailable');
 if(live||!c.valid)return 'pending';
 // Acquire a one-shot claim before the write. Any ambiguous result goes to manual reconciliation.
 const claim=await redis('EVAL',"if redis.call('GET',KEYS[1])~='pending' then return 0 end; redis.call('SET',KEYS[1],'manual','EX',ARGV[1]); return 1",1,key,TTL);
 if(Number(claim)===0)return 'manual';
 if(Number(claim)!==1)throw new HttpError(503,'storage_unavailable');
 try{
  const company=await fetch('https://api.fiz.co/company',{headers:{'x-api-key':c.key},signal:AbortSignal.timeout(6000)});
  if(!company.ok||(await company.json()).environment!=='sandbox')return 'manual';
  const response=await fetch('https://api.fiz.co/invoices',{method:'POST',headers:{'x-api-key':c.key,'Content-Type':'application/json','Idempotency-Key':sha('fiscal-draft:'+p.intent)},body:JSON.stringify(fiscalDraft(p,c)),signal:AbortSignal.timeout(10000)});
  if(!response.ok)return 'manual';const draft=await response.json();
  if(!id(draft.id)||draft.status!=='DRAFT'||!Array.isArray(draft.items)||draft.items.length!==1||Math.round(Number(draft.items[0]?.meta?.amountWithTax)*100)!==p.amountCents)return 'manual';
  if(await redis('SET',key,'draft:'+draft.id,'EX',TTL)!=='OK')throw new HttpError(503,'storage_unavailable');
  return 'draft:'+draft.id;
 }catch{return 'manual';}
}
export function fiscalReview(payment,state,charge){
 const refunded=charge?.amount_refunded;
 const refundKnown=Number.isSafeInteger(refunded)&&refunded>=0&&refunded<=payment.amountCents;
 const draftId=typeof state==='string'&&state.startsWith('draft:')&&id(state.slice(6))?state.slice(6):null;
 return {...payment,documentState:draftId?'draft':state==='manual'?'manual':state==='pending'?'pending':'review',draftId,refundedCents:refundKnown?refunded:null,refundState:!refundKnown?'unknown':refunded===0?'none':refunded===payment.amountCents?'full_review':'partial_review',disputed:typeof charge?.disputed==='boolean'?charge.disputed:null};
}

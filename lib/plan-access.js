// Paid workspace access comes only from a successfully delivered, Stripe-verified report.
// The browser receives a sealed, HTTP-only capability. Never put the contract or report in it.
import {validHex,validSession,validGrant,planFor,paidSession,redis,HttpError,RETENTION,stripeMode} from './server.js';
import {cookie,cookieLine,wrap,unwrap,ready,checkOrigin} from './space-db.js';
const name=tier=>'__Host-tb-review-'+tier;
const seconds=()=>Math.floor(Date.now()/1000);
const kind=tier=>'workspace-review-v1-'+(process.env.VERCEL_ENV||'local')+'-'+tier;

export function issueReview(res,sessionId,proof,meta,now=seconds()){
 const {tier,expiresAt}=meta;
 if(!ready()||!planFor(tier)||!(validSession(sessionId)||validGrant(sessionId))||!validHex(proof)||!Number.isSafeInteger(expiresAt)||expiresAt<=now)return null;
 const ttl=Math.min(expiresAt-now,RETENTION);
 const sealed=wrap(kind(tier),{tier,sessionId,proof,expiresAt:now+ttl});
 res.setHeader('Set-Cookie',cookieLine(name(tier),sealed,ttl));
 return now+ttl;
}
export function readReview(req,now=seconds()){
 if(!ready())return null;
 for(const tier of ['premium','standard']){
  const value=cookie(req,name(tier));
  if(!value||value.length>1700)continue;
  try{
   const grant=unwrap(kind(tier),value);
   if(grant.tier!==tier||!(validSession(grant.sessionId)||validGrant(grant.sessionId))||!validHex(grant.proof))continue;
   if(!Number.isSafeInteger(grant.expiresAt)||grant.expiresAt<=now||grant.expiresAt>now+RETENTION)continue;
   if(process.env.VERCEL_ENV==='production'&&(stripeMode()!=='live'||! /^(cs|gc)_live_/.test(grant.sessionId)))continue;
   if(process.env.VERCEL_ENV==='preview'&&(stripeMode()!=='test'||! /^(cs|gc)_test_/.test(grant.sessionId)))continue;
   return grant;
  }catch{}
 }
 return null;
}
export function clearReview(req,res){
 checkOrigin(req);
 res.setHeader('Set-Cookie',['premium','standard'].map(t=>cookieLine(name(t),'',0)));
 return {tier:'free',expiresAt:null};
}
export function currentAccess(req){
 const review=readReview(req);
 return {tier:review?.tier||'free',expiresAt:review?.expiresAt||null};
}
export async function requireFeature(req,action,provider){
 // Keep access to existing data, deletion, opt-out and account recovery even after expiry.
 const premium=['cloudPut','teamCreate','teamJoin','teamAdd','teamInvite','teamDone','bankRead','bankList'].includes(action)||(action==='connect'&&provider==='bank');
 const standard=['push','testPush','emailAlerts','alertsUpdate'].includes(action);
 if(!premium&&!standard)return;
 const review=await verifiedReview(req);
 if(!review||(premium&&review.tier!=='premium'))throw new HttpError(402,premium?'premium_required':'paid_required');
}
export async function assertReport(sessionId){
 const record=await redis('GET','tr:v4:report:'+sessionId);
 if(record!=='done'&&!(typeof record==='string'&&record.startsWith('issued:')))throw new HttpError(409,'report_required');
}
export async function verifiedReview(req){
 const grant=readReview(req);
 if(!grant)throw new HttpError(402,'paid_required');
 // Recheck the actual charge including refunds and disputes before each billable request.
 const meta=await paidSession(grant.sessionId,grant.proof);
 if(meta.tier!==grant.tier)throw new HttpError(403,'invalid_payment');
 await assertReport(grant.sessionId);
 return grant;
}
export const questionKey=id=>'tr:v3:chat:'+id;
export async function questionsLeft(id,tier){
 const used=Number(await redis('GET',questionKey(id))||0);
 if(!Number.isSafeInteger(used)||used<0)throw new HttpError(503,'storage_unavailable');
 return Math.max(0,planFor(tier).questions-used);
}
export async function reserveQuestion(id,tier){
 const limit=planFor(tier).questions;
 const used=Number(await redis('EVAL',"local n=tonumber(redis.call('GET',KEYS[1]) or '0'); if n>=tonumber(ARGV[1]) then return -1 end; n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[2]) end; return n",1,questionKey(id),limit,RETENTION));
 if(used===-1)throw new HttpError(429,'chat_limit');
 if(!Number.isSafeInteger(used)||used<1||used>limit)throw new HttpError(503,'storage_unavailable');
 return limit-used;
}

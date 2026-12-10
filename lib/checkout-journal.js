import {redis,sha,stripeMode,validSession,HttpError} from './server.js';
export const JOURNAL_TTL=8*86400,SAFE_RETRY_MS=23*3600000;
export function checkoutFingerprint(b,tier,category){return sha(JSON.stringify([b.documentHash,tier,category,b.jurisdiction,b.language,...(b.promotionCode?[b.promotionCode]:[])]));}
export function journalKey(proofHash,env=process.env){return 'tr:v9:checkout:'+stripeMode(env)+':'+proofHash;}
export function readRecord(raw,fingerprint,now=Date.now()){
 if(raw===null||raw===undefined)return null;
 if(typeof raw!=='string')throw new HttpError(503,'storage_unavailable');
 const [kind,value,hash,...rest]=raw.split(':');
 if(rest.length||hash!==fingerprint)throw new HttpError(409,'checkout_existing');
 if(kind==='session'&&validSession(value))return {sessionId:value};
 const created=Number(value);
 if(kind==='pending'&&Number.isSafeInteger(created)&&created>0&&created<=now+60000){
  if(now-created>=SAFE_RETRY_MS)throw new HttpError(409,'checkout_review_required');
  return {pending:raw};
 }
 throw new HttpError(503,'storage_unavailable');
}
export async function beginCheckout(key,fingerprint,now=Date.now()){
 const entry='pending:'+now+':'+fingerprint;
 const raw=await redis('EVAL',"local old=redis.call('GET',KEYS[1]); if old then return old end; redis.call('SET',KEYS[1],ARGV[1],'EX',ARGV[2]); return ARGV[1]",1,key,entry,JOURNAL_TTL);
 const result=readRecord(raw,fingerprint,now);
 if(!result)throw new HttpError(503,'storage_unavailable');
 return result;
}
export async function recordCheckout(key,fingerprint,pending,id){
 if(!validSession(id)||typeof pending!=='string')throw new HttpError(502,'payment_service_unavailable');
 const value='session:'+id+':'+fingerprint;
 const ok=await redis('EVAL',"local old=redis.call('GET',KEYS[1]); if old==ARGV[2] then return 1 end; if old~=ARGV[1] then return 0 end; redis.call('SET',KEYS[1],ARGV[2],'EX',ARGV[3]); return 1",1,key,pending,value,JOURNAL_TTL);
 if(Number(ok)!==1)throw new HttpError(503,'storage_unavailable');
}

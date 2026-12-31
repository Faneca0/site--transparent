import {walletClaim,walletDeliver,walletRetryReport} from '../lib/credit-wallet.js';
import {countMetric} from '../lib/metrics.js';
import {issueReview} from '../lib/plan-access.js';
import {recordOperation} from '../lib/operations.js';
import {randomBytes} from 'node:crypto';
import {post,assertConfigured,paidSession,validateDocument,redis,generateReport,respondError,HttpError,RETENTION,planFor,protectApi} from '../lib/server.js';
export const config={maxDuration:120};
export default async function handler(req,res){const started=performance.now();
 let key,lock,priorIssued,acquired=false;
 try{
  const b=post(req,res);if(b.beta===true)throw new HttpError(402,'paid_required');assertConfigured();await protectApi(req,'payment');const metadata=await paidSession(b.sessionId,b.proof);key='tr:v4:report:'+b.sessionId;
  const existing=await redis('GET',key);
  if(metadata.wallet?.record.state==='consumed'){
   if(b.ack!==undefined)return res.status(200).json({acknowledged:true});
   validateDocument(b.texto,metadata.document_hash);
   const archive=await walletRetryReport(metadata),accessUntil=issueReview(res,b.sessionId,b.proof,metadata);
   return res.status(200).json({...archive,accessUntil,cached:true,questions:planFor(metadata.tier).questions});
  }
  if(b.ack!==undefined){if(typeof b.ack!=='string'||!/^[a-f0-9]{36}$/.test(b.ack))throw new HttpError(400,'invalid_input');if(existing==='done')return res.status(200).json({acknowledged:true});const acknowledged=await redis('EVAL',"if redis.call('GET',KEYS[1])==ARGV[1] then redis.call('SET',KEYS[1],ARGV[2],'EX',ARGV[3]); return 1 end; return 0",1,key,'issued:'+b.ack,'done',RETENTION);if(Number(acknowledged)!==1)throw new HttpError(409,'analysis_in_progress');if(process.env.TRANSPARENT_METRICS==='true'){try{await countMetric(['event:report_delivered'])}catch{}}return res.status(200).json({acknowledged:true});}
  if(existing==='done')throw new HttpError(410,'report_delivered');
  if(existing&&!(typeof existing==='string'&&existing.startsWith('issued:')))throw new HttpError(409,'analysis_in_progress');
  validateDocument(b.texto,metadata.document_hash);priorIssued=existing;
  lock='lock:'+randomBytes(18).toString('hex');
  acquired=metadata.wallet?await walletClaim(metadata,b.sessionId,lock):existing?Number(await redis('EVAL',"if redis.call('GET',KEYS[1])==ARGV[1] then redis.call('SET',KEYS[1],ARGV[2],'EX',ARGV[3]); return 1 end; return 0",1,key,existing,lock,180))===1:(await redis('SET',key,lock,'NX','EX',180))==='OK';if(!acquired)throw new HttpError(409,'analysis_in_progress');
  const attempts=Number(await redis('EVAL',"local n=tonumber(redis.call('GET',KEYS[1]) or '0'); if n>=3 then return -1 end; n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]) end; return n",1,'tr:v3:attempts:'+b.sessionId,RETENTION));
  if(attempts<0)throw new HttpError(429,'analysis_limit');if(!Number.isInteger(attempts)||attempts<1||attempts>3)throw new HttpError(503,'storage_unavailable');
  const report=await generateReport(b.texto,metadata);
  if(metadata.wallet){
   const expiresAt=await walletDeliver(metadata,b.sessionId,lock,report);acquired=false;
   const accessUntil=issueReview(res,b.sessionId,b.proof,{...metadata,expiresAt});
   if(process.env.TRANSPARENT_METRICS==='true'){try{await countMetric(['event:report_delivered'])}catch{}}
   await recordOperation('report',null,performance.now()-started);
   return res.status(200).json({report,accessUntil,cached:false,tier:metadata.tier,questions:planFor(metadata.tier).questions,jurisdiction:metadata.jurisdiction,category:metadata.category||'auto',wallet:true});
  }
  // Only an entitlement marker is persisted. Never persist the document or report.
  const receipt=randomBytes(18).toString('hex');
  const stored=await redis('EVAL',"if redis.call('GET',KEYS[1])==ARGV[1] then redis.call('SET',KEYS[1],ARGV[2],'EX',ARGV[3]); return 1 end; return 0",1,key,lock,'issued:'+receipt,RETENTION);
  if(Number(stored)!==1)throw new HttpError(503,'storage_unavailable');
  acquired=false;const accessUntil=issueReview(res,b.sessionId,b.proof,metadata);await recordOperation('report',null,performance.now()-started);return res.status(200).json({report,receipt,accessUntil,cached:false,tier:metadata.tier,questions:planFor(metadata.tier).questions,jurisdiction:metadata.jurisdiction,category:metadata.category||'auto'});
 }catch(e){if(acquired){try{if(priorIssued){await redis('EVAL',"if redis.call('GET',KEYS[1])==ARGV[1] then redis.call('SET',KEYS[1],ARGV[2],'EX',ARGV[3]); return 1 end; return 0",1,key,lock,priorIssued,RETENTION);}else{await redis('EVAL',"if redis.call('GET',KEYS[1])==ARGV[1] then return redis.call('DEL',KEYS[1]) end; return 0",1,key,lock);}}catch{/* lock expires automatically */}}await recordOperation('report',e,performance.now()-started);return respondError(res,e);}
}


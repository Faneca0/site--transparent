import {randomBytes} from 'node:crypto';
import {post,assertConfigured,paidSession,validateDocument,redis,encryptReport,decryptReport,generateReport,respondError,HttpError,RETENTION,planFor} from '../lib/server.js';
export const config={maxDuration:120};
export default async function handler(req,res){
 let key,lock,acquired=false;
 try{
  const b=post(req,res);assertConfigured();const metadata=await paidSession(b.sessionId,b.proof);key='tr:v2:report:'+b.sessionId;
  const existing=await redis('GET',key);
  if(typeof existing==='string'&&existing.startsWith('done:')){const stored=decryptReport(existing.slice(5),b.proof);return res.status(200).json({report:stored.report||stored,cached:true,tier:metadata.tier,questions:planFor(metadata.tier).questions});}
  if(existing)throw new HttpError(409,'analysis_in_progress');
  validateDocument(b.texto,metadata.document_hash);
  lock='lock:'+randomBytes(18).toString('hex');
  acquired=(await redis('SET',key,lock,'NX','EX',180))==='OK';if(!acquired)throw new HttpError(409,'analysis_in_progress');
  const report=await generateReport(b.texto,metadata);
  const stored=await redis('EVAL',"if redis.call('GET',KEYS[1])==ARGV[1] then redis.call('SET',KEYS[1],ARGV[2],'EX',ARGV[3]); return 1 end; return 0",1,key,lock,'done:'+encryptReport({report,document:b.texto},b.proof),RETENTION);
  if(Number(stored)!==1)throw new HttpError(503,'storage_unavailable');
  acquired=false;return res.status(200).json({report,cached:false,tier:metadata.tier,questions:planFor(metadata.tier).questions});
 }catch(e){if(acquired){try{await redis('EVAL',"if redis.call('GET',KEYS[1])==ARGV[1] then return redis.call('DEL',KEYS[1]) end; return 0",1,key,lock);}catch{/* lock expires automatically */}}return respondError(res,e);}
}

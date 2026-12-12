// Repeat only the idempotent delivery acknowledgement, never the paid generation.
const retryable=new Set(['analysis_unavailable','storage_unavailable','payment_service_unavailable','server_error','analysis_in_progress','too_many_requests']);
export async function acknowledgeDelivery(send,payload,{sleep=ms=>new Promise(r=>setTimeout(r,ms)),active=()=>true}={}){
 if(typeof payload?.ack!=='string'||!/^[a-f0-9]{36}$/.test(payload.ack))return false;
 // Keep the minimal acknowledgement in memory; no report/document or new persistent storage.
 const body={sessionId:payload.sessionId,proof:payload.proof,ack:payload.ack};
 for(let attempt=0;attempt<3;attempt++){
  if(!active())return false;
  try{const result=await send('/api/analisar',body);if(result?.acknowledged===true)return true;}
  catch(error){if(!retryable.has(error?.message))return false;}
  if(attempt<2)await sleep(attempt===0?1000:3000);
 }
 return false;
}

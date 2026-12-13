// Keep credentials, URLs with session identifiers, and provider error messages out of logs.
const networkCodes=new Set(['ECONNRESET','ECONNREFUSED','ETIMEDOUT','ENETUNREACH','EHOSTUNREACH','ENOTFOUND','EAI_AGAIN','UND_ERR_CONNECT_TIMEOUT','UND_ERR_HEADERS_TIMEOUT','UND_ERR_BODY_TIMEOUT','UND_ERR_SOCKET','ERR_INVALID_CHAR','ERR_INVALID_ARG_VALUE','ERR_TLS_CERT_ALTNAME_INVALID','CERT_HAS_EXPIRED','UNABLE_TO_VERIFY_LEAF_SIGNATURE','SELF_SIGNED_CERT_IN_CHAIN']);
export function stripeFailureCode(error){const code=error?.cause?.code||error?.code;return networkCodes.has(code)?code:error?.name==='TimeoutError'?'timeout':error?.name==='AbortError'?'aborted':error?.name==='TypeError'?'network_or_invalid_header':'connection_failed';}
export function stripeKeyFormat(key){return typeof key==='string'&&/^[sr]k_(?:test|live)_[A-Za-z0-9_]+$/.test(key.trim());}
// Repair only whitespace introduced by copying a key. Never guess missing key characters.
export function normalizeStripeKey(raw){const key=String(raw||'').trim();if(stripeKeyFormat(key))return key;const compact=key.replace(/[\t\r\n ]/g,'');return stripeKeyFormat(compact)?compact:key;}
export function stripeKeyIssue(raw){const key=String(raw||'').trim();if(!key)return 'missing';if(stripeKeyFormat(key))return 'none';if(stripeKeyFormat(normalizeStripeKey(key)))return 'copy_whitespace';return 'invalid_characters';}
export function retryableStripeStatus(status){return status===429||status===500||status===502||status===503||status===504;}
export async function stripeFetch(path,{key,params,idempotency,branded=false,fetcher=fetch,wait=ms=>new Promise(r=>setTimeout(r,ms)),timeout=12000}={}){
 const safeRetry=!params||!!idempotency,attempts=safeRetry?2:1;
 for(let attempt=0;attempt<attempts;attempt++){
  let response;try{response=await fetcher('https://api.stripe.com/v1/'+path,{method:params?'POST':'GET',headers:{Authorization:'Bearer '+key,...(params?{'Content-Type':'application/x-www-form-urlencoded'}:{}),...(params&&path==='checkout/sessions'&&branded?{'Stripe-Version':'2026-11-18.endive'}:{}),...(idempotency?{'Idempotency-Key':idempotency}:{})},body:params?new URLSearchParams(params):undefined,redirect:'error',signal:AbortSignal.timeout(timeout)});}catch(error){if(attempt+1<attempts){await wait(300);continue;}throw error;}
  if(attempt+1<attempts&&retryableStripeStatus(response.status)&&response.headers?.get('Stripe-Should-Retry')!=='false'){try{await response.body?.cancel();}catch{}await wait(300);continue;}
  return response;
 }
 throw Error('stripe_unavailable');
}

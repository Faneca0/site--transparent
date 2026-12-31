// One payment, one credit, one analysis. Wallet records are durable and account-scoped.
import {redis,stripe,sha,validHex,validSession,validGrant,planFor,verifyCharge,stripeMode,checkoutEnabled,assertConfigured,assertPaymentMode,checkoutLimit,reserveCheckoutCapacity,reserveAiExposure,siteUrl,HttpError,RETENTION,categories,jurisdictions,languages} from './server.js';
import {recordOperation} from './operations.js';
import {key,userKey,ready,must,wrap,unwrap,quota} from './space-db.js';
const version='credit-1', uidOk=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{24}$/.test(v);
export const purchaseOk=v=>typeof v==='string'&&/^[a-f0-9]{32}$/.test(v);
export const walletKey=uid=>key('wallet-v1',uid), archiveKey=(uid,p)=>key('wallet-report-v1',uid,p);
const reportKey=id=>'tr:v4:report:'+id;
const now=()=>Math.floor(Date.now()/1000);
const validMode=id=>validSession(id)&&id.startsWith('cs_live_')===(stripeMode()==='live');
export function walletEnabled(){try{assertConfigured();return ready()&&checkoutEnabled()&&!!process.env.STRIPE_WEBHOOK_SECRET}catch{return false}}
export function creditMetadata(s){
 const m=s?.metadata,p=planFor(m?.tier);
 if(!m||m.version!==version||!uidOk(m.account_uid)||!purchaseOk(m.purchase_id)||!p||!validMode(s.id)||s.livemode!==(stripeMode()==='live')||s.mode!=='payment'||s.currency!=='eur'||s.amount_total!==p.price||m.promotion_code)return null;
 return {uid:m.account_uid,purchase:m.purchase_id,tier:m.tier};
}
const get=async(uid,p)=>{const raw=await redis('HGET',walletKey(uid),p);return raw?JSON.parse(raw):null};
export const all=async(uid)=>{const raw=await redis('HVALS',walletKey(uid));must(Array.isArray(raw),503,'storage_unavailable');return raw.map(x=>JSON.parse(x))};
async function cas(uid,p,before,after){
 const script="if redis.call('EXISTS',KEYS[2])~=1 then return 0 end; local old=redis.call('HGET',KEYS[1],ARGV[1]); if (old or '')~=ARGV[2] then return 0 end; redis.call('HSET',KEYS[1],ARGV[1],ARGV[3]); return 1";
 return Number(await redis('EVAL',script,2,walletKey(uid),userKey(uid),p,before?JSON.stringify(before):'',JSON.stringify(after)))===1;
}
const retrieve=id=>stripe('checkout/sessions/'+encodeURIComponent(id)+'?expand%5B%5D=payment_intent.latest_charge');
export async function settleCredit(id,expectedUid){
 must(validMode(id),403,'invalid_payment');assertPaymentMode();
 const s=await retrieve(id),m=creditMetadata(s);must(m&&s.id===id&&(!expectedUid||expectedUid===m.uid),403,'invalid_payment');
 for(let i=0;i<5;i++){
  const old=await get(m.uid,m.purchase);
  // Only entries created by our authenticated purchase endpoint can be fulfilled.
  must(old&&old.tier===m.tier&&(!old.sessionId||old.sessionId===id),403,'invalid_payment');
  let state=old.state;
  if(s.status==='complete'&&s.payment_status==='paid'){
   try{verifyCharge(s);if(state==='pending'||state==='expired')state='available';}
   catch(e){if(e.code==='payment_reversed')state='reversed';else throw e;}
  }else if(s.status==='expired'&&state==='pending')state='expired';
  const next={...old,sessionId:id,state,...(state==='available'&&!old.paidAt?{paidAt:now()}:{})};
  if(JSON.stringify(old)===JSON.stringify(next)||await cas(m.uid,m.purchase,old,next))return next;
 }
 throw new HttpError(409,'conflict');
}
export async function failCredit(s){
 const m=creditMetadata(s);must(m,403,'invalid_payment');
 for(let i=0;i<5;i++){const old=await get(m.uid,m.purchase);if(!old||old.state!=='pending')return;
  must(!old.sessionId||old.sessionId===s.id,403,'invalid_payment');
  if(await cas(m.uid,m.purchase,old,{...old,sessionId:s.id,state:'expired'}))return;
 }
 throw new HttpError(409,'conflict');
}
export async function walletOverview(uid,sync=false){
 const records=await all(uid);
 for(const r of records.filter(r=>r.state==='pending'&&!r.sessionId&&now()-r.created>48*3600)){await cas(uid,r.purchase,r,{...r,state:'expired'});}
 if(sync){const candidates=records.filter(r=>['pending','available'].includes(r.state)&&validSession(r.sessionId)).slice(0,8);const results=await Promise.allSettled(candidates.map(r=>settleCredit(r.sessionId,uid)));const failure=results.find(r=>r.status==='rejected'&&r.reason?.code!=='payment_pending');if(failure)throw failure.reason;}
 const current=sync||records.some(r=>r.state==='pending'&&!r.sessionId&&now()-r.created>48*3600)?await all(uid):records;
 const available={standard:0,premium:0};
 for(const r of current)if(r.state==='available')available[r.tier]++;
 return {enabled:walletEnabled(),available,records:current.sort((a,b)=>b.created-a.created).map(r=>({purchase:r.purchase,tier:r.tier,state:r.state,created:r.created,paidAt:r.paidAt||null,finished:r.finished||null,category:r.category||null,archived:!!r.archived,source:r.source==='admin'?'admin':'payment'}))};
}
async function checkout(req,uid,b){
 must(walletEnabled(),503,'configuration_missing');must(purchaseOk(b.purchase)&&!!planFor(b.tier)&&b.accept===true,400,'invalid_input');
 await checkoutLimit(req);await quota(key('wallet-buy',uid),12,600);
 let old=await get(uid,b.purchase);
 if(!old){const next={purchase:b.purchase,tier:b.tier,created:now(),state:'pending'};
  if(await cas(uid,b.purchase,null,next))old=next;else old=await get(uid,b.purchase);}
 must(old&&old.tier===b.tier,409,'conflict');
 if(['available','reserved','consumed'].includes(old.state))return {confirmed:true};
 must(old.state==='pending'&&now()-old.created<23*3600,409,'conflict');
 let s;
 if(old.sessionId)s=await stripe('checkout/sessions/'+encodeURIComponent(old.sessionId));
 else{
  await reserveCheckoutCapacity();
  const origin=siteUrl(),plan=planFor(b.tier);
  const brand=process.env.STRIPE_BRANDED_CHECKOUT==='true'?{'adaptive_pricing[enabled]':'false',integration_identifier:'transparent-wallet-kwfzpqnt'}:{};
  s=await stripe('checkout/sessions',{...brand,mode:'payment','line_items[0][price_data][currency]':'eur','line_items[0][price_data][unit_amount]':String(plan.price),'line_items[0][price_data][product_data][name]':'Transparent.bond — 1 crédito '+(b.tier==='premium'?'Premium':'Completa'),'line_items[0][quantity]':'1',success_url:origin+'/espaco.html?credit_session={CHECKOUT_SESSION_ID}#conta',cancel_url:origin+'/espaco.html#conta','metadata[version]':version,'metadata[account_uid]':uid,'metadata[purchase_id]':b.purchase,'metadata[tier]':b.tier,'metadata[language]':'pt','metadata[terms_version]':'2026-12-31',locale:'pt'},'tb-credit-v1-'+uid+'-'+b.purchase);
 }
 const m=creditMetadata(s);must(m&&m.uid===uid&&m.purchase===b.purchase&&m.tier===b.tier,502,'payment_service_unavailable');
 for(let i=0;i<5;i++){old=await get(uid,b.purchase);must(old&&(!old.sessionId||old.sessionId===s.id),409,'conflict');if(old.sessionId||await cas(uid,b.purchase,old,{...old,sessionId:s.id}))break;if(i===4)throw new HttpError(409,'conflict');}
 if(s.status==='complete'){const result=await settleCredit(s.id,uid);return {confirmed:result.state==='available'||result.state==='reserved'||result.state==='consumed',pending:result.state==='pending'}}
 if(s.status==='expired'){await settleCredit(s.id,uid);throw new HttpError(410,'checkout_expired')}
 must(s.status==='open'&&typeof s.url==='string'&&s.url.startsWith('https://checkout.stripe.com/'),502,'payment_service_unavailable');return {url:s.url};
}
async function redeem(uid,b){
 must(!!planFor(b.tier)&&validHex(b.proofHash)&&validHex(b.documentHash)&&categories.includes(b.category)&&jurisdictions.includes(b.jurisdiction)&&languages.includes(b.language)&&b.accept===true,400,'invalid_input');
 await quota(key('wallet-use',uid),30,600);
 const records=await all(uid);
 const same=records.find(r=>['reserved','consumed'].includes(r.state)&&r.proofHash===b.proofHash);
 if(same){must(same.documentHash===b.documentHash&&same.tier===b.tier&&same.category===b.category&&same.jurisdiction===b.jurisdiction&&same.language===b.language,409,'conflict');return {sessionId:same.sessionId,resume:true}}
 const choices=records.filter(r=>r.state==='available'&&r.tier===b.tier).sort((a,b)=>a.created-b.created);
 for(const candidate of choices){
  const r=candidate.source==='admin'?candidate:await settleCredit(candidate.sessionId,uid);if(r.state!=='available')continue;
  await reserveAiExposure(b.tier,b.proofHash,null);
  const next={...r,state:'reserved',reservedAt:now(),proofHash:b.proofHash,documentHash:b.documentHash,category:b.category,jurisdiction:b.jurisdiction,language:b.language};
  // Every proof can reserve only one credit, including across simultaneous requests.
  const script="if redis.call('EXISTS',KEYS[2])~=1 then return 0 end; local old=redis.call('HGET',KEYS[1],ARGV[1]); if old~=ARGV[2] then return 0 end; for _,raw in ipairs(redis.call('HVALS',KEYS[1])) do local r=cjson.decode(raw); if r.proofHash==ARGV[4] and (r.state=='reserved' or r.state=='consumed') then return -1 end end; redis.call('HSET',KEYS[1],ARGV[1],ARGV[3]); return 1";
  const result=Number(await redis('EVAL',script,2,walletKey(uid),userKey(uid),r.purchase,JSON.stringify(r),JSON.stringify(next),b.proofHash));
  if(result===1)return {sessionId:r.sessionId,resume:true};if(result===-1)throw new HttpError(409,'conflict');
 }
 throw new HttpError(409,'no_credit');
}
export async function grantPayment(id,proof){
 must(validGrant(id)&&validHex(proof),403,'invalid_payment');
 const match=/^gc_(live|test)_([A-Za-z0-9_-]{24})_([a-f0-9]{32})$/.exec(id);
 must(match[1]===(process.env.VERCEL_ENV==='production'?'live':'test'),403,'invalid_payment');
 const [,mode,uid,purchase]=match,r=await get(uid,purchase);
 must(r&&r.source==='admin'&&r.sessionId===id&&['reserved','consumed'].includes(r.state)&&r.proofHash===sha(proof)&&validHex(r.documentHash)&&!!planFor(r.tier),403,'invalid_payment');
 const expiresAt=(r.finished||r.reservedAt)+RETENTION;must(expiresAt>=now(),410,'session_expired');
 return {tier:r.tier,document_hash:r.documentHash,proof_hash:r.proofHash,category:r.category,jurisdiction:r.jurisdiction,language:r.language,expiresAt,wallet:{uid,purchase,record:r}};
}
export async function walletPayment(s,proof){
 const m=creditMetadata(s);must(m,403,'invalid_payment');must(s.status==='complete'&&s.payment_status==='paid',402,'payment_pending');verifyCharge(s);
 const r=await get(m.uid,m.purchase);
 must(r&&r.sessionId===s.id&&r.tier===m.tier&&['reserved','consumed'].includes(r.state)&&r.proofHash===sha(proof)&&validHex(r.documentHash),403,'invalid_payment');
 const expiresAt=(r.finished||r.reservedAt)+RETENTION;
 must(expiresAt>=now(),410,'session_expired');
 return {tier:r.tier,document_hash:r.documentHash,proof_hash:r.proofHash,category:r.category,jurisdiction:r.jurisdiction,language:r.language,expiresAt,wallet:{uid:m.uid,purchase:m.purchase,record:r}};
}
export async function walletClaim(meta,id,lock){
 const {uid,purchase,record}=meta.wallet;
 const script="if redis.call('HGET',KEYS[1],ARGV[1])~=ARGV[2] or redis.call('EXISTS',KEYS[2])~=0 then return 0 end; redis.call('SET',KEYS[2],ARGV[3],'EX',180); return 1";
 return Number(await redis('EVAL',script,2,walletKey(uid),reportKey(id),purchase,JSON.stringify(record),lock))===1;
}
export async function walletDeliver(meta,id,lock,report){
 const {uid,purchase,record}=meta.wallet,finished=now(),next={...record,state:'consumed',finished,archived:true};
 const sealed=wrap('wallet-report-'+uid+'-'+purchase,{report,tier:record.tier,category:record.category,jurisdiction:record.jurisdiction,finished});
 must(sealed.length<=500000,503,'storage_unavailable');
 // Delivery and deduction are one indivisible transaction. The encrypted report is available
 // from the account even if the network fails just as the report response is returned.
 const script="if redis.call('HGET',KEYS[1],ARGV[1])~=ARGV[2] or redis.call('GET',KEYS[2])~=ARGV[3] then return 0 end; redis.call('SET',KEYS[3],ARGV[4]); redis.call('HSET',KEYS[1],ARGV[1],ARGV[5]); redis.call('SET',KEYS[2],'done','EX',ARGV[6]); return 1";
 must(Number(await redis('EVAL',script,3,walletKey(uid),reportKey(id),archiveKey(uid,purchase),purchase,JSON.stringify(record),lock,sealed,JSON.stringify(next),RETENTION))===1,503,'storage_unavailable');
 return finished+RETENTION;
}
async function readArchive(uid,p){
 const r=await get(uid,p);must(r?.state==='consumed'&&r.archived,404,'report_delivered');
 // Refunds/disputes revoke paid access; do not unlock another analysis.
 const verified=r.source==='admin'?r:await settleCredit(r.sessionId,uid);must(verified.state==='consumed',403,'payment_reversed');
 const sealed=await redis('GET',archiveKey(uid,p));must(typeof sealed==='string',404,'report_delivered');
 return unwrap('wallet-report-'+uid+'-'+p,sealed);
}
export async function walletRetryReport(meta){return readArchive(meta.wallet.uid,meta.wallet.purchase)}
async function release(uid,p){
 const r=await get(uid,p);must(r?.state==='reserved',409,'conflict');
 const next={purchase:r.purchase,tier:r.tier,created:r.created,paidAt:r.paidAt,sessionId:r.sessionId,state:'available',...(r.source==='admin'?{source:'admin'}:{})};
 const script="if redis.call('HGET',KEYS[1],ARGV[1])~=ARGV[2] or redis.call('EXISTS',KEYS[2])~=0 then return 0 end; redis.call('HSET',KEYS[1],ARGV[1],ARGV[3]); return 1";
 must(Number(await redis('EVAL',script,2,walletKey(uid),reportKey(r.sessionId),p,JSON.stringify(r),JSON.stringify(next)))===1,409,'analysis_in_progress');return {ok:true};
}
async function erase(uid,p){
 const r=await get(uid,p);must(r&&['consumed','reversed'].includes(r.state),409,'conflict');
 const script="if redis.call('HGET',KEYS[1],ARGV[1])~=ARGV[2] then return 0 end; redis.call('DEL',KEYS[2]); redis.call('HSET',KEYS[1],ARGV[1],ARGV[3]); return 1";
 must(Number(await redis('EVAL',script,2,walletKey(uid),archiveKey(uid,p),p,JSON.stringify(r),JSON.stringify({...r,archived:false})))===1,409,'conflict');return {ok:true};
}
export async function walletAction(req,uid,b){
 if(b.action==='walletCheckout'){const started=performance.now();try{const result=await checkout(req,uid,b);await recordOperation('checkout',null,performance.now()-started);return result}catch(e){await recordOperation('checkout',e,performance.now()-started);throw e}}
 if(b.action==='walletRedeem')return redeem(uid,b);
 if(b.action==='walletSync'){
  await quota(key('wallet-sync',uid),30,600);
  if(b.sessionId)await settleCredit(b.sessionId,uid);
  return walletOverview(uid,true);
 }
 must(purchaseOk(b.purchase),400,'invalid_input');
 if(b.action==='walletRelease')return release(uid,b.purchase);
 if(b.action==='walletReport')return readArchive(uid,b.purchase);
 if(b.action==='walletErase')return erase(uid,b.purchase);
 throw new HttpError(400,'invalid_input');
}
export async function deleteWalletAccount(uid,user){
 // Never silently delete money. The account deletion and wallet inspection share one atomic transaction.
 const script="if redis.call('GET',KEYS[1])~=ARGV[1] then return 0 end; local rows=redis.call('HGETALL',KEYS[2]); for i=2,#rows,2 do local r=cjson.decode(rows[i]); if r.state=='available' or r.state=='reserved' or r.state=='pending' then return -1 end end; for i=1,#rows,2 do redis.call('DEL',ARGV[2]..rows[i]) end; redis.call('DEL',KEYS[2],KEYS[1]); return 1";
 const result=Number(await redis('EVAL',script,2,userKey(uid),walletKey(uid),JSON.stringify(user),archiveKey(uid,'')));
 must(result!==-1,409,'wallet_balance');must(result===1,409,'conflict');
}

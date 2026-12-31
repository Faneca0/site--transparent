import {randomBytes} from 'node:crypto';
import {redis,stripe,validSession,planFor,sha,HttpError,verifyCharge} from './server.js';
import {key,prefix,lookup,userKey,ready,must,ensureCustomerNumber,isCustomerNumber,customerNumberKey,digest,wrap,unwrap,checkOrigin} from './space-db.js';
import {all,walletKey,creditMetadata} from './credit-wallet.js';
const uidOk=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{24}$/.test(v);
const operationOk=v=>typeof v==='string'&&/^[a-f0-9]{32}$/.test(v);
const auditKey=uid=>key('support-audit',uid),operationKey=uid=>key('support-operations',uid);
const profileKey=uid=>key('support-profile',uid);
const clean=(v,max)=>typeof v==='string'&&v.trim().length<=max?v.trim():null;
const date=()=>Date.now();
const reasonFor=b=>{const r=clean(b.reason,400);must(r&&r.length>=5,400,'reason_required');return r};
const readable=(keyName,val)=>val?unwrap(keyName,val):'';
const counts=rows=>{const result={standard:0,premium:0,sold:0,granted:0,consumed:0,grossCents:0,available:0,paying:0};for(const r of rows){
 if(r.source==='admin'){result.granted++;}else if(r.paidAt){result.sold++;result.grossCents+=planFor(r.tier)?.price||0;result.paying=1;}
 if(r.state==='available'){result[r.tier]++;result.available++}if(r.state==='consumed')result.consumed++;
 }return result};
async function scanUsers(cursor='0'){
 must(typeof cursor==='string'&&/^\d{1,20}$/.test(cursor),400,'invalid_input');
 const result=await redis('SCAN',cursor,'MATCH',key('user','*'),'COUNT',50);
 must(Array.isArray(result)&&result.length===2&&Array.isArray(result[1]),503,'storage_unavailable');
 return {cursor:String(result[0]),uids:result[1].map(k=>String(k).slice((prefix()+'user:').length)).filter(uidOk)};
}
async function customer(uid){
 must(uidOk(uid),404,'customer_not_found');const u=await lookup(userKey(uid));must(u,404,'customer_not_found');
 const [number,profile,records,audit]=await Promise.all([ensureCustomerNumber(uid),lookup(profileKey(uid)),all(uid),redis('LRANGE',auditKey(uid),0,49)]);
 return {uid,number,created:u.created,email:u.email?readable('email',u.email):null,verified:!!u.verified,method:u.provider||'password',name:readable('support-name-'+uid,profile?.name),note:readable('support-note-'+uid,profile?.note),balance:counts(records),records:records.sort((a,b)=>b.created-a.created).map(r=>({purchase:r.purchase,tier:r.tier,state:r.state,source:r.source==='admin'?'admin':'payment',sessionId:r.source==='admin'?null:r.sessionId||null,paidAt:r.paidAt||null,created:r.created,finished:r.finished||null,archived:!!r.archived})),audit:(audit||[]).map(raw=>{const a=JSON.parse(raw);return {action:a.action,date:a.date,actor:a.actor,reason:readable('support-reason-'+uid,a.reason),before:a.action==='profile'?null:a.before,after:a.action==='profile'?null:a.after,tier:a.tier||null}})};
}
async function find(b){
 const q=clean(b.query,254);must(q,400,'invalid_input');let uid=null;
 if(isCustomerNumber(q))uid=await lookup(customerNumberKey(q));
 if(!uid&&uidOk(q))uid=await lookup(userKey(q))?q:null;
 if(!uid&&validSession(q)){const s=await stripe('checkout/sessions/'+encodeURIComponent(q));uid=creditMetadata(s)?.uid;}
 if(!uid&&/^pi_[A-Za-z0-9]{8,250}$/.test(q)){const s=await stripe('checkout/sessions?limit=1&payment_intent='+encodeURIComponent(q));uid=creditMetadata(s.data?.[0])?.uid;}
 if(!uid)uid=await lookup(key('identity',digest('login',q.toLowerCase())));
 if(uid)return {customer:await customer(uid)};
 // Exact display-name search, paginated; never enumerate account details anonymously.
 const page=await scanUsers(b.cursor||'0'),matches=[];
 for(let i=0;i<page.uids.length;i+=10){const batch=page.uids.slice(i,i+10);const items=await Promise.all(batch.map(async id=>{const [p,u]=await Promise.all([lookup(profileKey(id)),lookup(userKey(id))]);return (p?.name&&readable('support-name-'+id,p.name).toLowerCase()===q.toLowerCase())||(u?.email&&readable('email',u.email).toLowerCase()===q.toLowerCase())?id:null}));matches.push(...items.filter(Boolean));}
 return {matches:await Promise.all(matches.slice(0,20).map(async id=>{const c=await customer(id);return {number:c.number,name:c.name}})),cursor:page.cursor};
}
export async function customerBatch(cursor='0',migrate=false){
 const page=await scanUsers(cursor),stats={customers:0,assigned:0,paying:0,sold:0,granted:0,available:0,consumed:0,grossCents:0};
 for(let i=0;i<page.uids.length;i+=10){
  await Promise.all(page.uids.slice(i,i+10).map(async uid=>{const u=await lookup(userKey(uid));if(!u)return;stats.customers++;
   if(migrate){await ensureCustomerNumber(uid);stats.assigned++;}
   const c=counts(await all(uid));for(const k of ['paying','sold','granted','available','consumed','grossCents'])stats[k]+=c[k];
  }));
 }
 return {cursor:page.cursor,stats};
}
async function edit(uid,b,actor){
 const u=await lookup(userKey(uid));must(u,404,'customer_not_found');
 const reason=reasonFor(b);must(operationOk(b.operation),400,'invalid_input');
 if(Number(await redis('HEXISTS',operationKey(uid),b.operation))===1)return {customer:await customer(uid)};
 const action=b.customerAction,tier=b.tier;
 const event={action,date:date(),actor,reason:wrap('support-reason-'+uid,reason)};
 if(action==='profile'){
  const name=clean(b.name,100),note=clean(b.note,500);must(name!==null&&note!==null,400,'invalid_input');
  const old=await lookup(profileKey(uid)),next={name:name?wrap('support-name-'+uid,name):null,note:note?wrap('support-note-'+uid,note):null};
  // Operation ID and mutation are committed together; the audit records encrypted before/after profile.
  const script="if redis.call('HEXISTS',KEYS[4],ARGV[1])==1 then return 2 end; if redis.call('EXISTS',KEYS[1])~=1 then return 0 end; if (redis.call('GET',KEYS[2]) or '')~=ARGV[2] then return 0 end; redis.call('SET',KEYS[2],ARGV[3]); redis.call('LPUSH',KEYS[3],ARGV[4]); redis.call('HSET',KEYS[4],ARGV[1],'ok'); return 1";
  event.before=old||null;event.after=next;
  const result=Number(await redis('EVAL',script,4,userKey(uid),profileKey(uid),auditKey(uid),operationKey(uid),b.operation,old?JSON.stringify(old):'',JSON.stringify(next),JSON.stringify(event)));must([1,2].includes(result),409,'conflict');
 }else{
  must(['grant','remove','reconcile'].includes(action)&&!!planFor(tier),400,'invalid_input');
  const rows=await all(uid),purchase=action==='grant'?randomBytes(16).toString('hex'):b.purchase;
  const old=action!=='grant'?rows.find(r=>r.purchase===purchase):null;
  // Paid money is immutable here. Refunds remain in Stripe and normal reconciliation.
  if(action==='remove')must(old&&old.source==='admin'&&old.state==='available'&&old.tier===tier,409,'credit_not_removable');
  let next=action==='grant'?{purchase,tier,source:'admin',sessionId:'gc_'+(process.env.VERCEL_ENV==='production'?'live':'test')+'_'+uid+'_'+purchase,created:Math.floor(date()/1000),state:'available'}:{...old,state:'revoked'};
  if(action==='reconcile'){
   must(old&&old.source!=='admin'&&validSession(old.sessionId)&&old.tier===tier,409,'invalid_payment');
   const session=await stripe('checkout/sessions/'+encodeURIComponent(old.sessionId)+'?expand%5B%5D=payment_intent.latest_charge'),meta=creditMetadata(session);
   must(meta&&meta.uid===uid&&meta.purchase===purchase&&meta.tier===tier&&session.id===old.sessionId,403,'invalid_payment');
   let state=old.state;
   if(session.status==='complete'&&session.payment_status==='paid'){try{verifyCharge(session);if(['pending','expired'].includes(state))state='available'}catch(e){if(e.code==='payment_reversed')state='reversed';else throw e}}
   else if(session.status==='expired'&&state==='pending')state='expired';
   next={...old,state,...(state==='available'&&!old.paidAt?{paidAt:Math.floor(date()/1000)}:{})};
  }
  event.tier=tier;event.purchase=purchase;
  // Count both balances inside the same transaction that changes the record and appends the audit.
  const script="if redis.call('HEXISTS',KEYS[4],ARGV[1])==1 then return 2 end; if redis.call('EXISTS',KEYS[1])~=1 then return 0 end; if (redis.call('HGET',KEYS[2],ARGV[2]) or '')~=ARGV[3] then return 0 end; local a={standard=0,premium=0}; for _,raw in ipairs(redis.call('HVALS',KEYS[2])) do local r=cjson.decode(raw); if r.state=='available' and a[r.tier]~=nil then a[r.tier]=a[r.tier]+1 end end; local e=cjson.decode(ARGV[5]); e.before={standard=a.standard,premium=a.premium}; a[e.tier]=a[e.tier]+tonumber(ARGV[6]); if a[e.tier]<0 then return 0 end; e.after=a; redis.call('HSET',KEYS[2],ARGV[2],ARGV[4]); redis.call('LPUSH',KEYS[3],cjson.encode(e)); redis.call('HSET',KEYS[4],ARGV[1],'ok'); return 1";
  const result=Number(await redis('EVAL',script,4,userKey(uid),walletKey(uid),auditKey(uid),operationKey(uid),b.operation,purchase,old?JSON.stringify(old):'',JSON.stringify(next),JSON.stringify(event),Number(next.state==='available')-Number(old?.state==='available')));must([1,2].includes(result),409,'conflict');
 }
 return {customer:await customer(uid)};
}
export async function customerAdmin(req,b,credential){
 checkOrigin(req);must(ready(),503,'offline');
 const action=b.customerAction;
 if(action==='search')return find(b);
 if(action==='stats'||action==='migrate')return customerBatch(b.cursor||'0',action==='migrate');
 must(uidOk(b.uid),400,'invalid_input');
 if(action==='detail')return {customer:await customer(b.uid)};
 if(['profile','grant','remove','reconcile'].includes(action))return edit(b.uid,b,'admin-'+sha(credential).slice(0,12));
 throw new HttpError(400,'invalid_input');
}

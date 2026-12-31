import {deleteWalletAccount} from './credit-wallet.js';
import {redis} from './server.js';
import {emailAddress} from './email-config.js';
import {must,key,token,wrap,unwrap,compareSwap,validCode,userKey,lookup,digest,hashPass,same,limit,quota,signIn,put,remove,createIdentity,sessionName,cookieLine,requireRecent,isCustomerNumber,customerNumberKey,ensureCustomerNumber} from './space-db.js';
export const canMail=()=>!!(process.env.VERCEL_ENV==='production'&&process.env.RESEND_API_KEY&&emailAddress(process.env.TB_EMAIL_FROM||process.env.CONFIRMATION_EMAIL_FROM));
export async function mail(to,subject,text,reference){
 must(canMail()&&emailAddress(to),503,'mail_off');
 const r=await fetch('https://api.resend.com/emails',{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':reference},body:JSON.stringify({from:process.env.TB_EMAIL_FROM||process.env.CONFIRMATION_EMAIL_FROM,to:[to],subject,text}),signal:AbortSignal.timeout(7000)});
 must(r.ok,503,'mail_off');
}
export function localIdentity(x){
 must(typeof x==='string'&&x.length<=254);
 const v=x.trim().toLowerCase();
 must(/^[a-z0-9][a-z0-9._-]{3,47}$/.test(v)||emailAddress(v),400,'name');
 return {identity:digest('login',v),v};
}
const recoveryCode=()=>token(24);
const recoverKey=identity=>key('recover',identity);
export function accountMessage(kind,language,code){
 const reset=kind==='recover';
 const [subject,text]=language==='en'
  ?[reset?'Account recovery':'Verify your email',`Your ${reset?'recovery':'verification'} code is ${code}. It expires in 15 minutes. Never share this code. If you did not request it, ignore this email.`]
  :language==='es'
  ?[reset?'Recuperación de cuenta':'Confirmar correo electrónico',`Tu código de ${reset?'recuperación':'confirmación'} es ${code}. Caduca en 15 minutos. No lo compartas. Si no lo has solicitado, ignora este mensaje.`]
  :[reset?'Recuperação de conta':'Confirmar email',`O seu código de ${reset?'recuperação':'confirmação'} é ${code}. É válido durante 15 minutos. Não partilhe este código. Se não fez o pedido, ignore esta mensagem.`];
 return {subject:'Transparent.bond · '+subject,text};
}
async function issueMail(u,kind,language){
 const k=kind==='recover'?recoverKey(u.identity):key('verify',u.uid);
 const address=unwrap('email',u.email),code=token(12);
 await quota(key('emailLimit',u.uid),3,3600);
 await put(k,{hash:digest(kind,code),version:u.version},900);
 const message=accountMessage(kind,language,code);
 await mail(address,message.subject,message.text,digest('mail',code));
}
export async function redeem(k,kind,code,version){
 const saved=await lookup(k);
 must(saved&&saved.version===version&&same(saved.hash,digest(kind,code)),400,'code');
 await compareSwap(k,saved,null);
}
export async function authenticate(action,req,res,b){
 await limit(req,'auth',18,600);
 const {identity,v}=localIdentity(b.login);
 const legacy=await lookup(key('identity',identity)),id=legacy||((action!=='register'&&isCustomerNumber(v))?await lookup(customerNumberKey(v)):null),u=id?await lookup(userKey(id)):null;
 if(action==='register'){
  await limit(req,'register',5,3600);
  must(!!emailAddress(v),400,'name');
  const salt=token(16),hash=await hashPass(b.password,salt);
  must(!id,409,'taken');
  const referral=validCode(b.ref)?await lookup(key('ref',b.ref)):null;
  const recovery=recoveryCode();
  const user=await createIdentity(identity,{salt,hash,recovery:digest('recovery',recovery),...(emailAddress(v)?{email:wrap('email',v)}:{}),...(referral?{referral}:{})});
  await signIn(res,user);
  return {recovery};
 }
 if(action==='login'){
  const secret=await hashPass(b.password,u?.salt||token(16));
  must(u&&same(u.hash,secret),401,'credentials');
  await ensureCustomerNumber(u.uid);await signIn(res,u);return {ok:true};
 }
 if(action==='requestReset'){
  must(canMail(),503,'mail_off');
  if(u?.verified&&u.email)try{await issueMail(u,'recover',b.language)}catch{}
  return {ok:true};
 }
 if(action==='reset'){
  await quota(key('resetLimit',u?.identity||identity),6,900);
  must(u&&typeof b.code==='string'&&b.code.length<=128,400,'code');
  const salt=token(16),hash=await hashPass(b.password,salt),recovery=recoveryCode();
  if(!same(u.recovery,digest('recovery',b.code)))await redeem(recoverKey(u.identity),'recover',b.code,u.version);
  const next={...u,salt,hash,version:u.version+1,recovery:digest('recovery',recovery)};
  await compareSwap(userKey(id),u,next);await signIn(res,next);return {recovery};
 }
 must(false);
}
export async function settings(action,res,b,s){
 const u=s.user;
 if(action==='logout'){await remove(s.k);res.setHeader('Set-Cookie',cookieLine(sessionName,'',0));return {ok:true}}
 if(action==='verifyEmail'){
  must(u.email&&!u.verified&&canMail(),400,'mail_off');
  await issueMail(u,'verify',b.language);return {ok:true};
 }
 if(action==='confirmEmail'){
  must(u.email&&!u.verified&&validCode(b.code),400,'code');
  await quota(key('verifyLimit',u.uid),6,900);
  await redeem(key('verify',u.uid),'verify',b.code,u.version);
  await compareSwap(userKey(u.uid),u,{...u,verified:true});return {ok:true};
 }
 requireRecent(s);
 if(action==='disconnect'){
  const next={...u,version:u.version+1};
  await compareSwap(userKey(u.uid),u,next);await signIn(res,next);return {ok:true};
 }
 if(action==='password'){
  must(u.hash&&same(u.hash,await hashPass(b.current,u.salt)),401,'credentials');
  const salt=token(16),hash=await hashPass(b.password,salt),recovery=recoveryCode();
  const next={...u,salt,hash,version:u.version+1,recovery:digest('recovery',recovery)};
  await compareSwap(userKey(u.uid),u,next);await signIn(res,next);return {recovery};
 }
 if(action==='deleteAccount'){
  must(b.confirm===true);
  must(!await lookup(key('teamFor',u.uid)),409,'leave_team');
  must(!await lookup(key('plan',u.uid))&&!await lookup(key('subLive',u.uid))&&!await lookup(key('pending',u.uid)),409,'active_plan');
  await deleteWalletAccount(u.uid,u);
  // Number-to-UID allocation remains a non-reusable tombstone; remove the private profile.
  await remove(key('customer-number-for',u.uid),key('support-profile',u.uid));
  await remove(key('identity',u.identity),key('ref',u.ref),key('cloud',u.uid),key('notices',u.uid),key('customer',u.uid),key('verify',u.uid),recoverKey(u.identity),key('credit',u.uid),key('bank',u.uid),s.k);
  await redis('ZREM',key('calendar'),u.uid);
  res.setHeader('Set-Cookie',cookieLine(sessionName,'',0));return {ok:true};
 }
 must(false);
}
export function validBox(v){
 const bytes=(s,n)=>typeof s==='string'&&s.length===n&&/^[A-Za-z0-9+/]+={0,2}$/.test(s);
 return !!(v&&v.version===1&&Object.keys(v).length===4&&bytes(v.iv,16)&&bytes(v.salt,24)&&typeof v.box==='string'&&v.box.length>=32&&v.box.length<=420000&&bytes(v.box,v.box.length));
}
export async function cloud(action,b,s){
 const k=key('cloud',s.user.uid);
 await quota(key('cloudLimit',s.user.uid),100,600);
 if(action==='cloudGet'){
  const doc=await lookup(k);
  return {doc};
 }
 const deleting=action==='cloudDelete';
 if(deleting){requireRecent(s);must(b.confirm===true)}
 else must(validBox(b.box),413,'size');
 const revision=b.revision||'';
 must(revision===''||validCode(revision));
 const next=deleting?null:{box:b.box,revision:token(12),updated:Date.now()};
 const old=await lookup(k);
 must((old?.revision||'')===revision,409,'conflict');
 await compareSwap(k,old,next);
 return {revision:next?.revision||''};
}

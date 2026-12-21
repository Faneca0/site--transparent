// Optional external sign-in and read-only bank authorisation. No password collection from providers.
import {createHash} from 'node:crypto';
import {must,key,token,digest,appOrigin,put,lookup,limit,compareSwap,validCode,cookie,cookieLine,signIn,session,userKey,createIdentity,wrap,unwrap,quota} from './space-db.js';
const env=process.env,flowCookie='__Host-tb-flow';
const oidc={
 google:{issuer:'https://accounts.google.com',authorize:'https://accounts.google.com/o/oauth2/v2/auth',endpoint:'https://oauth2.googleapis.com/token',jwks:'https://www.googleapis.com/oauth2/v3/certs'},
 apple:{issuer:'https://appleid.apple.com',authorize:'https://appleid.apple.com/auth/authorize',endpoint:'https://appleid.apple.com/auth/token',jwks:'https://appleid.apple.com/auth/keys'}
};
export function providers(){
 return [env.GOOGLE_CLIENT_ID&&env.GOOGLE_CLIENT_SECRET&&'google',env.APPLE_CLIENT_ID&&env.APPLE_TEAM_ID&&env.APPLE_KEY_ID&&env.APPLE_PRIVATE_KEY&&'apple'].filter(Boolean);
}
export const bankEnabled=()=>!!(env.ENABLE_BANKING_APP_ID&&env.ENABLE_BANKING_PRIVATE_KEY&&env.TB_BANKING==='approved');
const callback=()=>appOrigin()+'/api/status?workspace=callback';
const keyText=(str)=>str.replace(/\\n/g,'\n');
const client=p=>p==='apple'?env.APPLE_CLIENT_ID:env.GOOGLE_CLIENT_ID;
async function secret(p){
 if(p==='google')return env.GOOGLE_CLIENT_SECRET;
 const {SignJWT,importPKCS8}=await import('jose');
 const k=await importPKCS8(keyText(env.APPLE_PRIVATE_KEY),'ES256');
 return new SignJWT({}).setProtectedHeader({alg:'ES256',kid:env.APPLE_KEY_ID}).setIssuer(env.APPLE_TEAM_ID).setSubject(client(p)).setAudience(oidc.apple.issuer).setIssuedAt().setExpirationTime('5m').sign(k);
}
async function bankCall(path,body,method=body?'POST':'GET'){
 must(bankEnabled(),503,'bank_off');
 const {SignJWT,importPKCS8}=await import('jose');
 const secret=await importPKCS8(keyText(env.ENABLE_BANKING_PRIVATE_KEY),'RS256');
 const jwt=await new SignJWT({}).setProtectedHeader({alg:'RS256',kid:env.ENABLE_BANKING_APP_ID,typ:'JWT'}).setIssuer('enablebanking.com').setAudience('api.enablebanking.com').setIssuedAt().setExpirationTime('5m').sign(secret);
 const r=await fetch('https://api.enablebanking.com'+path,{method,headers:{Authorization:'Bearer '+jwt,'Content-Type':'application/json'},redirect:'error',signal:AbortSignal.timeout(12000),...(body?{body:JSON.stringify(body)}:{})});
 if(method==='DELETE'&&[404,410].includes(r.status))return {};
 must(r.ok,503,'provider');return method==='DELETE'?{}:r.json();
}
export async function connect(req,res,b){
 await limit(req,'idp',20,600);
 const p=b.provider,bank=p==='bank';
 must(bank?bankEnabled():providers().includes(p),503,'provider');
 const u=bank?(await session(req)).user:null;
 const state=token(),binding=token(),nonce=token(),verifier=token(48);
 const flow={provider:p,nonce,verifier,bind:digest('binding',binding),uid:u?.uid,ref:validCode(b.ref)?b.ref:null};
 let url;
 if(bank){
  must(b.uid===u.uid&&b.consent===true&&typeof b.bank==='string'&&b.bank.length>0&&b.bank.length<=100);
  const auth=await bankCall('/auth',{access:{valid_until:new Date(Date.now()+86400000).toISOString()},aspsp:{name:b.bank,country:'PT'},psu_type:'personal',state,redirect_url:callback()});
  url=new URL(auth.url);
  must(url.origin==='https://auth.enablebanking.com'&&!url.username&&!url.password,503,'provider');
 }else{
  url=new URL(oidc[p].authorize);
  url.search=new URLSearchParams({response_type:'code',client_id:client(p),redirect_uri:callback(),scope:p==='google'?'openid email':'email',nonce,state,...(p==='apple'?{response_mode:'form_post'}:{code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256',prompt:'select_account'})});
 }
 await put(key('flow',digest('flow',state)),flow,600);
 res.setHeader('Set-Cookie',cookieLine(flowCookie,binding,600,p==='apple'?'None':'Lax'));
 return {url:url.href};
}
export async function finishConnection(req,res){
 const go=hash=>{res.setHeader('Location',appOrigin()+'/espaco.html#'+hash);res.setHeader('Referrer-Policy','no-referrer');return res.status(303).end()};
 try{
  await limit(req,'return',30);
  const {code,state,error}=req.method==='POST'?(typeof req.body==='string'?Object.fromEntries(new URLSearchParams(req.body)):req.body):req.query;
  must(validCode(state,43));
  const k=key('flow',digest('flow',state)),flow=await lookup(k);
  must(flow&&sameBinding(flow,cookie(req,flowCookie)));
  await compareSwap(k,flow,null);
  const p=flow.provider,clear=cookieLine(flowCookie,'',0);
  if(error==='access_denied'){
   res.setHeader('Set-Cookie',clear);
   return go(p==='bank'?'financas':'conta');
  }
  must(!error&&typeof code==='string'&&code.length>0&&code.length<=4000);
  if(p==='bank'){
   const {user}=await session(req);must(user.uid===flow.uid&&req.method==='GET');
   const data=await bankCall('/sessions',{code});
   must(Array.isArray(data.accounts)&&data.accounts.length&&typeof data.session_id==='string',503,'provider');
   const accounts=data.accounts.filter(a=>typeof a.uid==='string').slice(0,20).map(a=>({uid:a.uid,currency:String(a.currency||'').slice(0,3)}));
   await put(key('bank',user.uid),wrap('bank-'+user.uid,{accounts,id:data.session_id}),86400);
   res.setHeader('Set-Cookie',clear);return go('financas');
  }
  must(providers().includes(p)&&req.method===(p==='apple'?'POST':'GET'));
  const conf=oidc[p];
  const r=await fetch(conf.endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),body:new URLSearchParams({grant_type:'authorization_code',code,redirect_uri:callback(),client_id:client(p),client_secret:await secret(p),...(p==='google'?{code_verifier:flow.verifier}:{})})});
  must(r.ok);const data=await r.json();
  const {createRemoteJWKSet,jwtVerify}=await import('jose');
  const {payload}=await jwtVerify(data.id_token,createRemoteJWKSet(new URL(conf.jwks)),{algorithms:['RS256'],issuer:conf.issuer,audience:client(p),maxTokenAge:'10m',requiredClaims:['sub','exp','nonce']});
  must(payload.nonce===flow.nonce&&typeof payload.sub==='string'&&payload.sub.length>0);
  const identity=digest('idp-'+p,payload.sub),uid=await lookup(key('identity',identity));
  const referral=flow.ref?await lookup(key('ref',flow.ref)):null;
  const verified=!!(payload.email&&(payload.email_verified===true||payload.email_verified==='true'));
  const user=uid?await lookup(userKey(uid)):await createIdentity(identity,{provider:p,verified,...(verified?{email:wrap('email',payload.email)}:{}),...(referral?{referral}:{})});
  await signIn(res,user,[clear]);return go('conta');
 }catch{res.setHeader('Set-Cookie',cookieLine(flowCookie,'',0));return go('conta-erro')}
}
function sameBinding(flow,raw){return validCode(raw,43)&&digest('binding',raw)===flow.bind}
export function normalizeTransactions(rows,currency){
 const result=[];
 for(const x of rows){
  if(!x||typeof x!=='object')continue;
  const value=x.transaction_amount,sign=x.credit_debit_indicator;
  if(x.status&&x.status!=='BOOK')continue;
  if(value?.currency!==currency||!['CRDT','DBIT'].includes(sign)||!/^\d{4}-\d\d-\d\d$/.test(x.booking_date)||!Number.isFinite(Date.parse(x.booking_date))||new Date(x.booking_date).toISOString().slice(0,10)!==x.booking_date||!/^-?\d{1,9}(\.\d{1,2})?$/.test(value?.amount||''))continue;
  const name=[x.creditor?.name,x.debtor?.name,Array.isArray(x.remittance_information)?x.remittance_information.join(' '):''].filter(Boolean).join(' · ');
  result.push([x.booking_date,name.slice(0,100)||'Banco',(sign==='DBIT'?'-':'')+String(value.amount).replace(/^-/,'')]);
 }
 return result;
}
export async function banking(action,b,s){
 must(bankEnabled(),503,'bank_off');
 const uid=s.user.uid,k=key('bank',uid);
 if(action!=='bankStop')await quota(key('bankLimit',uid),20,3600);
 const box=await lookup(k),linked=box&&unwrap('bank-'+uid,box);
 if(action==='bankList'){
  if(linked)return {accounts:linked.accounts.map((a,i)=>({index:i,currency:a.currency}))};
  const banks=await bankCall('/aspsps?country=PT&service=AIS');
  return {banks:banks.aspsps.filter(a=>a.country==='PT').map(a=>a.name).sort()};
 }
 if(action==='bankStop'){
  if(!linked)return {ok:true};
  await bankCall('/sessions/'+encodeURIComponent(linked.id),null,'DELETE');await compareSwap(k,box,null);return {ok:true};
 }
 must(linked,400,'provider');
 must(Number.isInteger(b.index)&&linked.accounts[b.index]&&['EUR','GBP','USD','BRL'].includes(b.currency)&&b.consent===true);
 const path='/accounts/'+encodeURIComponent(linked.accounts[b.index].uid)+'/transactions?',params=new URLSearchParams({date_from:new Date(Date.now()-90*86400000).toISOString().slice(0,10),transaction_status:'BOOK'});
 let rows=[],total=0,more=false;
 for(let i=0;i<4;i++){
  const data=await bankCall(path+params);total+=data.transactions.length;
  rows.push(...normalizeTransactions(data.transactions,b.currency));more=!!data.continuation_key;
  if(!more||rows.length>=1000)break;
  params.set('continuation_key',data.continuation_key);
 }
 return {rows:rows.slice(0,1000),skipped:total-Math.min(rows.length,1000),more};
}

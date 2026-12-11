import {redis,redisConfig,HttpError} from './server.js';
export const OPERATIONS=Object.freeze(['checkout','report','chat','verify','webhook']);
export const OP_ERRORS=Object.freeze(['configuration_missing','storage_unavailable','payment_service_unavailable','analysis_unavailable','invalid_report','confirmation_unavailable','fiscal_review_required','server_error']);
export const OP_CAP=2000;
const day=d=>d.toISOString().slice(0,10);
export const operationMode=env=>env.VERCEL_ENV==='production'?'live':'test';
export const operationEnabled=env=>env.TRANSPARENT_OPERATIONS==='true'&&['preview','production'].includes(env.VERCEL_ENV);
export function operationOutcome(error){
 if(!error)return 'ok';
 if(error instanceof HttpError&&error.status<500)return null;
 return error instanceof HttpError&&OP_ERRORS.includes(error.code)?error.code:'server_error';
}
export function operationFields(scope,error,elapsed){
 const outcome=operationOutcome(error);
 if(!OPERATIONS.includes(scope)||!outcome||!Number.isFinite(elapsed)||elapsed<0)return null;
 const ms=Math.min(180000,Math.round(elapsed));
 return {scope,outcome,ms,slow:ms>=10000?1:0};
}
// Bounded, best-effort writes. Do not retain request data, session identifiers, IPs, URLs, messages or stack traces.
async function shortRedis(...command){
 const {url,token}=redisConfig();
 const r=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(command),signal:AbortSignal.timeout(1000)});
 if(!r.ok)throw Error();const data=await r.json();if(data.error)throw Error();return data.result;
}
export async function recordOperation(scope,error,elapsed,env=process.env,now=new Date(),store=shortRedis){
 try{
  if(!operationEnabled(env))return false;
  const f=operationFields(scope,error,elapsed);if(!f)return false;
  const key='tr:v15:ops:'+operationMode(env)+':'+day(now);
  const script="local p=ARGV[1]; local n=tonumber(redis.call('HGET',KEYS[1],p..':count') or '0'); if n>=tonumber(ARGV[5]) then return 0 end; redis.call('HINCRBY',KEYS[1],p..':count',1); redis.call('HINCRBY',KEYS[1],p..':'..ARGV[2],1); redis.call('HINCRBY',KEYS[1],p..':ms',ARGV[3]); redis.call('HINCRBY',KEYS[1],p..':slow',ARGV[4]); redis.call('EXPIRE',KEYS[1],691200); return 1";
  return Number(await store('EVAL',script,1,key,f.scope,f.outcome,f.ms,f.slow,OP_CAP))===1;
 }catch{return false;}
}
const empty=()=>({count:0,ok:0,errors:0,ms:0,slow:0,byCode:{},capDays:0});
export async function operationsSummary(env=process.env,now=new Date(),store=redis){
 const dates=Array.from({length:7},(_,i)=>day(new Date(now.getTime()-(6-i)*86400000)));
 const result={enabled:operationEnabled(env),mode:operationMode(env),days:7,complete:true,scopes:Object.fromEntries(OPERATIONS.map(s=>[s,empty()])),daily:[]};
 if(!result.enabled)return result;
 const rows=await Promise.allSettled(dates.map(date=>store('HGETALL','tr:v15:ops:'+result.mode+':'+date)));
 for(let j=0;j<rows.length;j++){
  const r=rows[j];if(r.status!=='fulfilled'||(r.value!==null&&(!Array.isArray(r.value)||r.value.length%2))){result.complete=false;continue;}
  const values=Object.create(null),row=r.value||[];for(let i=0;i<row.length;i+=2){const n=Number(row[i+1]);if(Number.isSafeInteger(n)&&n>=0)values[String(row[i])]=n;}
  let count=0,errors=0;
  for(const scope of OPERATIONS){
   const f=k=>values[scope+':'+k]||0,p=result.scopes[scope],n=f('count'),ok=f('ok'),fail=OP_ERRORS.reduce((sum,k)=>sum+f(k),0);
   if(n!==ok+fail||n>OP_CAP||f('slow')>n||f('ms')>180000*n){result.complete=false;continue;}
   p.count+=n;p.ok+=ok;p.errors+=fail;p.ms+=f('ms');p.slow+=f('slow');if(n===OP_CAP)p.capDays++;
   for(const k of OP_ERRORS)if(f(k))p.byCode[k]=(p.byCode[k]||0)+f(k);
   count+=n;errors+=fail;
  }
  result.daily.push({date:dates[j],count,errors});
 }
 for(const p of Object.values(result.scopes)){p.avgMs=p.count?Math.round(p.ms/p.count):null;delete p.ms;}
 return result;
}

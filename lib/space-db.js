// Online identity and encrypted-storage primitives. Keep document keys on the client.
import {randomBytes,createHmac,timingSafeEqual,scrypt,createCipheriv,createDecipheriv} from 'node:crypto';
import {promisify} from 'node:util';
import {HttpError,requireInput,redis,redisConfig} from './server.js';
export const DAY=86400;
export const token=(n=32)=>randomBytes(n).toString('base64url');
export const prefix=()=> 'tb:61:'+ (process.env.VERCEL_ENV==='production'?'prod':'test')+':';
export function key(...parts){return prefix()+parts.join(':')}
export function ready(){try{redisConfig();return !!(process.env.TB_ACCOUNT_KEY?.length>=43)}catch{return false}}
export function must(condition,status=400,code='invalid_input'){if(!condition)throw new HttpError(status,code)}
export const digest=(kind,x)=>createHmac('sha256',process.env.TB_ACCOUNT_KEY).update(kind+'\0'+x).digest('hex');
export function same(x,y){return typeof x==='string'&&typeof y==='string'&&x.length>0&&Buffer.byteLength(x)===Buffer.byteLength(y)&&timingSafeEqual(Buffer.from(x),Buffer.from(y))}
export function wrap(kind,value){
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',Buffer.from(digest('storage',kind),'hex'),iv);
 const encrypted=Buffer.concat([cipher.update(JSON.stringify(value),'utf8'),cipher.final()]);
 return Buffer.concat([iv,cipher.getAuthTag(),encrypted]).toString('base64url');
}
export function unwrap(kind,value){
 const bytes=Buffer.from(value,'base64url'),cipher=createDecipheriv('aes-256-gcm',Buffer.from(digest('storage',kind),'hex'),bytes.subarray(0,12));
 cipher.setAuthTag(bytes.subarray(12,28));
 return JSON.parse(Buffer.concat([cipher.update(bytes.subarray(28)),cipher.final()]).toString());
}
export async function hashPass(text,salt){
 requireInput(typeof text==='string'&&text.length>=12&&text.length<=256);
 const hashed=await promisify(scrypt)(text,salt,32,{N:131072,r:8,p:1,maxmem:192*1024*1024});
 return hashed.toString('hex');
}
export const appOrigin=()=>process.env.VERCEL_ENV==='production'?'https://transparent.bond':process.env.VERCEL_ENV==='preview'?'https://'+process.env.VERCEL_URL:'http://127.0.0.1:4400';
export function checkOrigin(req){must(req.headers.origin===appOrigin()&&(!req.headers['sec-fetch-site']||req.headers['sec-fetch-site']==='same-origin'),403,'origin')}
export const lookup=async(k)=>JSON.parse((await redis('GET',k))||'null');
export const put=(k,v,ttl)=>redis('SET',k,JSON.stringify(v),...(ttl?['EX',ttl]:[]));
export const remove=(...keys)=>redis('DEL',...keys);
export async function compareSwap(k,expected,updated,ttl=0){
 const script="local old=redis.call('GET',KEYS[1]); if (old or '')~=ARGV[1] then return 0 end; if ARGV[2]=='' then redis.call('DEL',KEYS[1]) elseif ARGV[3]=='0' then redis.call('SET',KEYS[1],ARGV[2]) else redis.call('SET',KEYS[1],ARGV[2],'EX',ARGV[3]) end; return 1";
 const ok=await redis('EVAL',script,1,k,expected===null?'':JSON.stringify(expected),updated===null?'':JSON.stringify(updated),ttl);
 must(Number(ok)===1,409,'conflict');
}
export async function quota(k,max,seconds){
 const script="local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]) end; return n";
 const n=Number(await redis('EVAL',script,1,k,seconds));
 must(Number.isSafeInteger(n)&&n>=1,503,'storage_unavailable');must(n<=max,429,'limit');
}
export const limit=(req,name,max=30,seconds=600)=>quota(key('guard',name,digest('client',String(req.headers['x-vercel-forwarded-for']||req.socket?.remoteAddress||'unknown').split(',')[0].trim().slice(0,128))),max,seconds);
export const sessionName='__Host-tb-account';
export const cookie=(req,name=sessionName)=>String(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(name+'='))?.slice(name.length+1)||'';
export const cookieLine=(name,value,age,mode='Lax')=>name+'='+value+'; Path=/; HttpOnly; Secure; SameSite='+mode+'; Max-Age='+age;
export const userKey=id=>key('user',id);
export async function session(req,needed=true){
 const raw=cookie(req);
 const k=/^[\w-]{43}$/.test(raw)?key('session',digest('sid',raw)):null;
 const data=k?await lookup(k):null;
 if(data){const user=await lookup(userKey(data.uid));if(user&&user.version===data.version)return {k,user,created:data.created}}
 must(!needed,401,'login');return null;
}
export async function signIn(res,user,clear=[]){
 const raw=token(),uid=user.uid;
 await put(key('session',digest('sid',raw)),{uid,version:user.version,created:Date.now()},7*DAY);
 res.setHeader('Set-Cookie',[cookieLine(sessionName,raw,7*DAY),...clear]);
}
export const requireRecent=s=>must(s.created>Date.now()-15*60*1000,401,'recent');
export function validCode(x,n=16){return typeof x==='string'&&x.length===n&&/^[\w-]+$/.test(x)}
export async function createIdentity(identity,fields){
 const uid=token(18);
 const u={uid,identity,created:Date.now(),version:1,ref:token(12),...fields};
 const script="if redis.call('EXISTS',KEYS[1])+redis.call('EXISTS',KEYS[2])+redis.call('EXISTS',KEYS[3])>0 then return 0 end; redis.call('SET',KEYS[1],ARGV[1]); redis.call('SET',KEYS[2],ARGV[2]); redis.call('SET',KEYS[3],ARGV[1]); return 1";
 must(Number(await redis('EVAL',script,3,key('identity',identity),userKey(uid),key('ref',u.ref),JSON.stringify(uid),JSON.stringify(u)))===1,409,'taken');
 return u;
}

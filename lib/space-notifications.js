import {migrateCustomerNumbers} from './space-db.js';
import {sendNotification} from 'web-push';
import {redis} from './server.js';
import {key,wrap,unwrap,lookup,quota,same,must,userKey,DAY} from './space-db.js';
import {mail,canMail} from './space-identity.js';
export const pushKey=()=>process.env.TB_PUSH_PUBLIC&&process.env.TB_PUSH_PRIVATE&&process.env.CRON_SECRET?process.env.TB_PUSH_PUBLIC:'';
export const epochDay=()=>Math.floor(Date.now()/86400000);
export function cleanPush(p){
 must(p&&typeof p.endpoint==='string'&&p.endpoint.length<=1800&&/^https:\/\//.test(p.endpoint));
 let u;try{u=new URL(p.endpoint)}catch{must(false)}
 const h=u.hostname;
 must(!u.username&&!u.password&&!u.port&&!u.hash&&
  (h==='fcm.googleapis.com'||h==='updates.push.services.mozilla.com'||h==='push.services.mozilla.com'||h==='web.push.apple.com'||h.endsWith('.push.apple.com')||h.endsWith('.notify.windows.com'))&&u.pathname.length>5);
 const valid=(str,n)=>typeof str==='string'&&/^[\w-]+={0,2}$/.test(str)&&Buffer.from(str,'base64url').length===n;
 must(valid(p.keys?.p256dh,65)&&valid(p.keys?.auth,16));
 return {endpoint:u.href,keys:{auth:p.keys.auth,p256dh:p.keys.p256dh}};
}
export async function noticeState(uid){
 const saved=await lookup(key('notices',uid));
 return saved?unwrap('notice-'+uid,saved):{days:[],email:false,push:null};
}
async function schedule(uid,prefs,prev=null){
 const value=prefs.push||prefs.email?JSON.stringify(wrap('notice-'+uid,prefs)):'';
 const script="if ARGV[4]~='' and redis.call('GET',KEYS[1])~=ARGV[4] then return 0 end; if ARGV[1]=='' then redis.call('DEL',KEYS[1]) else redis.call('SET',KEYS[1],ARGV[1],'EX',34560000) end; if ARGV[2]=='' then redis.call('ZREM',KEYS[2],ARGV[3]) else redis.call('ZADD',KEYS[2],ARGV[2],ARGV[3]) end;return 1";
 await redis('EVAL',script,2,key('notices',uid),key('calendar'),value,value&&prefs.days.length?prefs.days[0]:'',uid,prev?JSON.stringify(prev):'');
}
export async function preferences(action,b,s,sendTest=sendNotification){
 const u=s.user;
 await quota(key('noticesLimit',u.uid),80,600);
 const p=await noticeState(u.uid);
 if(action==='testPush'){
  must(pushKey()&&p.push&&b.consent===true,403,'permission');
  const current=cleanPush(b.subscription);
  must(current.endpoint===p.push.endpoint&&current.keys.auth===p.push.keys.auth&&current.keys.p256dh===p.push.keys.p256dh,403,'permission');
  await quota(key('noticeTest',u.uid),3,600);
  try{
   await sendTest(cleanPush(p.push),JSON.stringify({test:true}),{
    TTL:120,topic:'tb-test',timeout:5500,vapidDetails:{subject:'https://transparent.bond',publicKey:pushKey(),privateKey:process.env.TB_PUSH_PRIVATE}
   });
  }catch{must(false,503,'permission')}
  return {accepted:true};
 }
 if(action==='stopAlerts'){await schedule(u.uid,{email:false,push:null,days:[]});return {ok:true}}
 must(Array.isArray(b.days)&&b.days.length<=370&&b.days.every(d=>Number.isSafeInteger(d)&&d>=epochDay()-1&&d<=epochDay()+370));
 if(['pt','es','en'].includes(b.language))p.language=b.language;
 p.days=[...new Set(b.days)].sort((a,b)=>a-b);
 if(action==='push'){must(pushKey()&&b.consent===true);p.push=cleanPush(b.subscription)}
 if(action==='emailAlerts'){must(b.consent===true&&u.email&&u.verified&&canMail()&&process.env.CRON_SECRET,403,'mail_off');p.email=true}
 if(action==='alertsUpdate')must(p.push||p.email,409,'conflict');
 await schedule(u.uid,p);return {ok:true};
}
export function reminderMessage(language){
 if(language==='en')return ['Reminders','You have deadlines to review. Open your personal area to check them.','You can turn off reminders at the same link.'];
 if(language==='es')return ['Avisos','Tienes plazos pendientes. Abre tu área personal para consultarlos.','Puedes desactivar los avisos en el mismo enlace.'];
 return ['Avisos','Tem prazos a rever. Abra a área pessoal para consultar os avisos.','Pode desativar os avisos neste mesmo endereço.'];
}
export async function deliverBoth(email,push){
 const results=await Promise.allSettled([Promise.resolve().then(email),Promise.resolve().then(push)]);
 const failure=results.find(r=>r.status==='rejected');
 if(failure)throw failure.reason;
}
export async function daily(req,res){
 must(req.method==='GET'&&process.env.CRON_SECRET&&same(req.headers.authorization,'Bearer '+process.env.CRON_SECRET),401,'unauthorized');
 const current=epochDay(),index=key('calendar');
 const rows=await redis('ZRANGEBYSCORE',index,'-inf',current,'LIMIT',0,80);
 let done=0,errors=0;
 const send=async uid=>{
  const [record,u]=await Promise.all([lookup(key('notices',uid)),lookup(userKey(uid))]);
  if(!record||!u){await redis('ZREM',index,uid);return}
  const p=unwrap('notice-'+uid,record);
  if(!p.days.length||p.days[0]>current)return;
  const title='Transparent.bond';
  const [label,body,stop]=reminderMessage(p.language);
  const email=async()=>{
   if(p.email&&u.verified&&canMail())await mail(unwrap('email',u.email),title+' · '+label,body+'\nhttps://transparent.bond/espaco.html#alertas\n\n'+stop,uid+'-'+current);
  };
  const push=async()=>{
   if(!p.push||!pushKey())return;
   const sent=key('pushSent',uid,current);
   if(await redis('GET',sent))return;
   try{await sendNotification(cleanPush(p.push),JSON.stringify({title,body}),{TTL:DAY,topic:'tb-reminder',timeout:5500,vapidDetails:{subject:'https://transparent.bond',publicKey:pushKey(),privateKey:process.env.TB_PUSH_PRIVATE}})}
   catch(e){if([404,410].includes(e.statusCode)){p.push=null;return}throw e}
   await redis('SET',sent,1,'EX',DAY);
  };
  await deliverBoth(email,push);
  p.days=p.days.filter(d=>d>current);
  await schedule(uid,p,record);done++;
 };
 const end=Date.now()+42000;
 async function worker(){
  while(rows.length&&Date.now()<end){
   const uid=rows.shift(),lock=key('sent',uid,current);
   if(await redis('SET',lock,1,'EX',DAY,'NX')!=='OK')continue;
   try{await send(uid)}catch{await redis('DEL',lock);errors++}
  }
 }
 await Promise.all([worker(),worker(),worker(),worker()]);
 if(Date.now()<end-12000){try{await migrateCustomerNumbers()}catch{/* Retry on next authenticated daily run. */}}
 return res.status(200).json({done,errors,remaining:rows.length});
}

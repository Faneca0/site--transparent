export const emailAddress=v=>typeof v==='string'&&v.length<=254&&/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(v)?v:null;
export function confirmationConfig(env=process.env){
 const mode=env.VERCEL_ENV,enabled=env.CONFIRMATION_EMAIL_ENABLED==='true'&&['production','preview'].includes(mode);
 if(!enabled)return {enabled:false,valid:false};
 const from=emailAddress(env.CONFIRMATION_EMAIL_FROM),key=env.RESEND_API_KEY,startAt=Date.parse(env.CONFIRMATION_EMAIL_START_AT||'')/1000;
 const testTo=mode==='preview'?emailAddress(env.CONFIRMATION_EMAIL_TEST_TO):null;
 if(!from||typeof key!=='string'||!/^re_[A-Za-z0-9_-]+$/.test(key)||!Number.isSafeInteger(startAt)||startAt<=0||(mode==='preview'&&!testTo))return {enabled:true,valid:false};
 return {enabled:true,valid:true,mode,from,key,startAt,testTo};
}
export function confirmationEligible(session,c){
 return c.valid&&session?.livemode===(c.mode==='production')&&Number.isSafeInteger(session.created)&&session.created>=c.startAt&&session.status==='complete'&&session.payment_status==='paid';
}

import {walletOverview,walletAction,walletEnabled} from './credit-wallet.js';
import {requireFeature,currentAccess} from './plan-access.js';
import {post,respondError,setup} from './server.js';
import {session,ready,checkOrigin,limit,key,lookup,must,ensureCustomerNumber,unwrap} from './space-db.js';
import {authenticate,cloud,settings,canMail} from './space-identity.js';
import {membership,publicBoard,teamwork,credits,reward,boardLimit} from './space-team.js';
import {pushKey,daily,noticeState,preferences} from './space-notifications.js';
import {billing} from './space-billing.js';
import {bankEnabled,providers,banking,connect,finishConnection} from './space-connect.js';

export async function overview(req){
 if(!ready())return {online:false};
 const s=await session(req,false);
 const options={online:true,walletEnabled:walletEnabled(),providers:providers(),bank:bankEnabled()&&currentAccess(req).tier==='premium',pushKey:pushKey(),email:canMail(),items:[],access:currentAccess(req)};
 if(!s)return options;
 const u=s.user,uid=u.uid;
 await reward(u);
 const [state,notices,bonus,plan,customer,bankLink]=await Promise.all([membership(uid),noticeState(uid),credits(uid),lookup(key('plan',uid)),lookup(key('customer',uid)),bankEnabled()?lookup(key('bank',uid)):null]);
 const team=publicBoard(state,uid);
 if(team)team.limit=await boardLimit(state.board.owner);
 const [wallet,customerNumber,support]=await Promise.all([walletOverview(uid),ensureCustomerNumber(uid),lookup(key('support-profile',uid))]);
 return {...options,account:{wallet,uid,customerNumber,displayName:support?.name?unwrap('support-name-'+uid,support.name):null,bankLinked:!!bankLink,method:u.provider||'password',email:!!u.email,verified:!!u.verified,plan,customer:!!customer,ref:u.ref,bonus,team,notices:{email:notices.email,push:!!notices.push,days:notices.days.length}}};
}
export default async function handle(req,res){
 setup(res);res.setHeader('Referrer-Policy','no-referrer');
 try{
  if(req.query.workspace==='cron')return await daily(req,res);
  if(req.query.workspace==='callback')return await finishConnection(req,res);
  if(req.method==='GET'){
   if(ready())await limit(req,'account-read',180);
   return res.status(200).json(await overview(req));
  }
  must(ready(),503,'offline');checkOrigin(req);
  const b=post(req,res),a=b.action;
  must(typeof a==='string'&&a.length<=32);
  if(a!=='cloudPut')must(JSON.stringify(b).length<12000,413,'size');
  if(a==='checkout')must(false,403,'billing_off');
  await requireFeature(req,a,b.provider);
  let result;
  if(['register','login','requestReset','reset'].includes(a))result=await authenticate(a,req,res,b);
  else if(a==='connect')result=await connect(req,res,b);
  else {
   const s=await session(req);
   must(b.uid===s.user.uid,409,'conflict');
   if(['logout','disconnect','verifyEmail','confirmEmail','password','deleteAccount'].includes(a))result=await settings(a,res,b,s);
   else if(['walletCheckout','walletRedeem','walletSync','walletRelease','walletReport','walletErase'].includes(a))result=await walletAction(req,s.user.uid,b);
   else if(['cloudPut','cloudGet','cloudDelete'].includes(a))result=await cloud(a,b,s);
   else if(['teamCreate','teamJoin','teamInvite','teamLeave','teamRemove','teamDone','teamErase','teamAdd'].includes(a))result=await teamwork(a,b,s);
   else if(['emailAlerts','push','testPush','stopAlerts','alertsUpdate'].includes(a))result=await preferences(a,b,s);
   else if(['billingPortal','billingSync'].includes(a))result=await billing(a,b,s);
   else if(['bankList','bankRead','bankStop'].includes(a))result=await banking(a,b,s);
   else must(false);
  }
  return res.status(200).json(result);
 }catch(e){return respondError(res,e)}
}

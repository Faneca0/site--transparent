// An opt-in shared task board. The personal vault is never exposed to other members.
import {redis} from './server.js';
import {must,key,token,userKey,lookup,digest,quota,compareSwap,validCode,wrap,unwrap,put} from './space-db.js';
const text=(s,n)=>{must(typeof s==='string'&&s.trim().length>0&&s.length<=n);return s.trim()};
export async function membership(uid){
 const id=await lookup(key('teamFor',uid));if(!id)return null;
 const encoded=await lookup(key('board',id));if(!encoded)return null;
 const board=unwrap('team-'+id,encoded);
 if(!board.members.some(x=>x.uid===uid))return null;
 return {id,board,encoded};
}
export function publicBoard(state,uid){
 if(!state)return null;
 const {board}=state;
 return {name:board.name,version:board.version,owner:board.owner===uid,members:board.members,tasks:board.tasks};
}
export async function teamwork(action,b,s){
 const uid=s.user.uid,own=key('teamFor',uid),state=await membership(uid);
 await quota(key('teamLimit',uid),90,600);
 if(action==='teamCreate'){
  must(!state,409,'conflict');
  const id=token(12),board={name:text(b.name,70),owner:uid,version:1,members:[{uid,name:text(b.nick,40)}],tasks:[]};
  const script="if redis.call('EXISTS',KEYS[1])+redis.call('EXISTS',KEYS[2])>0 then return 0 end; redis.call('SET',KEYS[1],ARGV[1]);redis.call('SET',KEYS[2],ARGV[2]);return 1";
  must(Number(await redis('EVAL',script,2,own,key('board',id),JSON.stringify(id),JSON.stringify(wrap('team-'+id,board))))===1,409,'conflict');
  return {ok:true};
 }
 if(action==='teamJoin'){
  must(!state&&validCode(b.code,32));
  const invitation=key('invite',digest('join',b.code)),id=await lookup(invitation);
  must(id,400,'code');const k=key('board',id),old=await lookup(k);
  must(old,400,'code');const board=unwrap('team-'+id,old);
  must(board.members.length<12,409,'team_full');board.members.push({uid,name:text(b.nick,40)});board.version++;
  const script="if redis.call('EXISTS',KEYS[1])>0 or redis.call('GET',KEYS[2])~=ARGV[1] or redis.call('GET',KEYS[3])~=ARGV[2] then return 0 end; redis.call('SET',KEYS[1],ARGV[2]);redis.call('SET',KEYS[2],ARGV[3]);redis.call('DEL',KEYS[3]);return 1";
  must(Number(await redis('EVAL',script,3,own,k,invitation,JSON.stringify(old),JSON.stringify(id),JSON.stringify(wrap('team-'+id,board))))===1,409,'conflict');
  return {ok:true};
 }
 must(state&&b.version===state.board.version,409,'conflict');
 const {id,board,encoded}=state,k=key('board',id),owner=uid===board.owner;
 if(action==='teamInvite'){
  must(owner,403,'denied');const code=token(24);
  await put(key('invite',digest('join',code)),id,86400);return {code};
 }
 if(action==='teamLeave'||action==='teamRemove'){
  const target=action==='teamLeave'?uid:b.member;
  must((owner||target===uid)&&board.members.some(m=>m.uid===target),403,'denied');
  must(target!==board.owner||board.members.length===1,409,'team_owner');
  board.members=board.members.filter(m=>m.uid!==target);board.version++;
  for(const x of board.tasks)if(x.assignee===target)x.assignee='';
  const script="if redis.call('GET',KEYS[1])~=ARGV[1] then return 0 end;redis.call('DEL',KEYS[2]);if ARGV[2]=='' then redis.call('DEL',KEYS[1]) else redis.call('SET',KEYS[1],ARGV[2]) end;return 1";
  must(Number(await redis('EVAL',script,2,k,key('teamFor',target),JSON.stringify(encoded),board.members.length?JSON.stringify(wrap('team-'+id,board)):''))===1,409,'conflict');
  return {ok:true};
 }
 if(action==='teamAdd'){
  must(board.tasks.length<await boardLimit(board.owner)&&(!b.assignee||board.members.some(x=>x.uid===b.assignee)));
  must(typeof b.date==='string'&&/^\d{4}-\d\d-\d\d$/.test(b.date)&&Number.isFinite(Date.parse(b.date))&&new Date(b.date).toISOString().slice(0,10)===b.date);
  board.tasks.unshift({id:token(12),name:text(b.name,120),date:b.date,assignee:b.assignee||'',done:false});
 }else{
  const x=board.tasks.find(x=>x.id===b.task);must(x);
  if(action==='teamDone')x.done=!x.done;
  else if(action==='teamErase'){must(owner,403,'denied');board.tasks=board.tasks.filter(x=>x.id!==b.task)}
  else must(false);
 }
 board.version++;await compareSwap(k,encoded,wrap('team-'+id,board));
 // Never roll back an already created task if a reward is temporarily unavailable.
 if(action==='teamAdd'&&s.user.referral)await reward(s.user,true).catch(()=>{});
 return {ok:true};
}
// Either verify a new identity or persist a first shared-board task. Never accept eligibility from request data.
export async function reward(u,taskCreated=false){
 if(!u.referral||u.referral===u.uid||!(u.verified||taskCreated)||!await lookup(userKey(u.referral)))return;
 const script="if redis.call('SET',KEYS[1],1,'NX') then redis.call('INCR',KEYS[2]);redis.call('INCR',KEYS[3]);return 1 end;return 0";
 await redis('EVAL',script,3,key('redeemed',digest('referral',u.identity)),key('credit',u.referral),key('credit',u.uid));
}
export async function credits(uid){return Math.min(Number(await redis('GET',key('credit',uid))||0),10)}

export async function boardLimit(uid){
 const plan=await lookup(key('plan',uid));
 return ({plus:200,premium:400,business:800}[plan?.tier]||100)+10*await credits(uid);
}

// Optional, encrypted profiles. Only opaque IDs, salt, revision, nonce and ciphertext in IndexedDB.
import {parseDate} from './workspace-core.js';
const enc=new TextEncoder(),dec=new TextDecoder();
export function empty(){
 return {name:'',currency:'EUR',budget:0,goal:0,people:[],bills:[],subs:[],entries:[],reminders:[],docs:[],history:[]};
}
export function encode(a){
 let out='';for(let i=0;i<a.length;i+=24576)out+=btoa(String.fromCharCode(...a.subarray(i,i+24576)));return out;
}
export function decode(s){return Uint8Array.from(atob(s),x=>x.charCodeAt(0))}
export const random=n=>crypto.getRandomValues(new Uint8Array(n));
export async function derive(password,salt){
 if(password.length<12||password.length>256||salt.length!==16)throw Error('password');
 const material=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,hash:'SHA-256',iterations:600000},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
export async function seal(state,key,salt){
 const json=JSON.stringify(state);
 if(json.length>24000000)throw Error('full');
 const iv=random(12);
 const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode('Transparent.bond/local/1')},key,enc.encode(json));
 return {version:1,salt:encode(salt),iv:encode(iv),box:encode(new Uint8Array(bytes))};
}
export function validate(state){
 const validSum=x=>Number.isSafeInteger(x)&&x>=0&&x<=1e12;
 if(!state||typeof state.name!=='string'||state.name.length>64||!['EUR','BRL','USD','GBP'].includes(state.currency)||!validSum(state.budget)||!validSum(state.goal))throw Error('invalid');
 for(const k of ['subs','bills','reminders','entries','docs','history','people']){
  if(!Array.isArray(state[k])||state[k].length>10000)throw Error('invalid');
  for(const x of state[k]){
   if(k==='people'){if(typeof x!=='string'||x.length>60)throw Error('invalid');continue}
   if(!x||typeof x.name!=='string'||x.name.length>200||!/^[a-f0-9-]{36}$/.test(x.id)||typeof x.id!=='string')throw Error('invalid');
   if(x.date||k==='entries'||k==='subs'||k==='reminders')if(!parseDate(x.date)||parseDate(x.date)!==x.date)throw Error('invalid');
   if(['subs','entries','bills'].includes(k)&&!validSum(x.amount))throw Error('invalid');
   if(k==='bills'&&(!parseDate(x.month+'-01')||!Number.isInteger(x.category)||x.category<0||x.category>5))throw Error('invalid');
   if(k==='docs'&&(!Number.isInteger(x.category)||x.category<0||x.category>5||typeof x.notes!=='string'))throw Error('invalid');
   if(k==='subs'&&![1,3,6,12].includes(x.every))throw Error('invalid');
   if(k==='entries'&&(!Number.isInteger(x.category)||x.category<0||x.category>6))throw Error('invalid');
   if(k==='docs'&&x.file&&(!/\.(txt|pdf|jpe?g|png)$/i.test(x.file)||typeof x.content!=='string'))throw Error('invalid');
   if(x.days!=null&&(!Number.isInteger(x.days)||x.days<0||x.days>365))throw Error('invalid');
  }
 }
 return state;
}
export async function unseal(payload,password){
 try{
  if(payload?.version!==1||typeof payload.box!=='string'||payload.box.length>36000000||payload.iv.length!==16||payload.salt.length!==24)throw Error();
  const salt=decode(payload.salt),key=await derive(password,salt);
  const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(payload.iv),additionalData:enc.encode('Transparent.bond/local/1')},key,decode(payload.box));
  return {state:validate(JSON.parse(dec.decode(bytes))),key,salt};
 }catch{throw Error('unlock')}
}
function connect(){
 return new Promise((ok,fail)=>{
  const db=indexedDB.open('transparent-local-v1',1);
  db.onupgradeneeded=()=>db.result.createObjectStore('profiles');
  db.onsuccess=()=>ok(db.result);
  db.onerror=()=>fail(Error('storage'));
 });
}
async function tx(fn,write=false){
 const db=await connect();
 try{return await new Promise((ok,fail)=>{
  const t=db.transaction('profiles',write?'readwrite':'readonly'),store=t.objectStore('profiles');
  let result,reason='storage';
  t.oncomplete=()=>ok(result);
  t.onabort=()=>fail(Error(reason));
  fn(store,value=>{result=value},msg=>{reason=msg;t.abort()});
 })}finally{db.close()}
}
export const profiles=()=>tx((s,done)=>{s.getAllKeys().onsuccess=e=>done(e.target.result)});
export const getBox=id=>tx((s,done)=>{s.get(id).onsuccess=e=>done(e.target.result)});
export async function storeBox(id,box,revision=0){
 return tx((s,done,fail)=>{
  s.get(id).onsuccess=e=>{
   if((e.target.result?.revision||0)!==revision)return fail('conflict');
   if(!box)s.delete(id);
   else s.put({...box,revision:revision+1},id);
   done(revision+1);
  }
 },true);
}
export function saveFile(data,name,type='text/plain;charset=utf-8'){
 const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');
 a.href=url;a.download=name;a.rel='noopener';a.click();setTimeout(()=>URL.revokeObjectURL(url),20000);
}

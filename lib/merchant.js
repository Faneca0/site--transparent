import {confirmationConfig} from './email-config.js';
// Explicitly owner-confirmed PUBLIC business data only; never derive public identity from payment account KYC.
const string=(v,max=400)=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=max?v.trim():null;
const email=v=>string(v,254)&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())?v.trim():null;
function https(v){try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null;}}
export function merchantPublic(env=process.env){
 let v;try{v=JSON.parse(env.MERCHANT_PUBLIC_JSON||'null');}catch{return null;}
 if(!v||typeof v!=='object'||Array.isArray(v))return null;
 const result={name:string(v.name,160),taxId:string(v.taxId,40),address:string(v.address,400),email:email(v.email),phone:string(v.phone,40),disputeEntity:string(v.disputeEntity,200),disputeUrl:https(v.disputeUrl),complaintsUrl:https(v.complaintsUrl),privacyEmail:email(v.privacyEmail)||email(v.email)};
 if(!result.name||!result.taxId||!result.address||!result.email||!result.phone||!result.disputeEntity||!result.disputeUrl||!result.complaintsUrl)return null;
 return result;
}
export function commercialReadiness(env=process.env){return {identity:!!merchantPublic(env),taxAndInvoicing:env.MERCHANT_FISCAL_REVIEWED==='true',consumerAndPrivacy:env.MERCHANT_LEGAL_REVIEWED==='true',sandboxJourney:env.MERCHANT_TEST_JOURNEY_VERIFIED==='true',supportAndRefunds:env.MERCHANT_SUPPORT_READY==='true',confirmationEmail:confirmationConfig(env).valid,durableConfirmation:env.MERCHANT_CONFIRMATION_READY==='true',aiGovernance:env.MERCHANT_AI_REVIEWED==='true'};}
export function merchantReady(env=process.env){return Object.values(commercialReadiness(env)).every(Boolean);}

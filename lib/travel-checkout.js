import {randomBytes} from 'node:crypto';
import {setup,post,protectApi,checkoutLimit,checkoutEnabled,stripeMode,stripe,respondError,HttpError} from './server.js';
import {checkOrigin,ready,cookie,cookieLine,wrap,unwrap,appOrigin} from './space-db.js';
import {checkTravelSession,travelPrice} from './travel-entitlement.js';
const pendingName='__Host-tb-travel-test-pending',accessName='__Host-tb-travel-test-access';
const now=()=>Math.floor(Date.now()/1000);
export const travelCheckoutAvailable=()=>process.env.VERCEL_ENV==='preview'&&stripeMode()==='test'&&checkoutEnabled()&&ready();
function read(req,name){try{let v=unwrap(name,cookie(req,name));return v?.expiresAt>now()?v:null}catch{return null}}
const retrieve=id=>stripe('checkout/sessions/'+encodeURIComponent(id)+'?expand%5B%5D=payment_intent.latest_charge');
export async function verifiedTravel(req){
 if(!travelCheckoutAvailable())return null;
 const grant=read(req,accessName);if(!grant)return null;
 const s=await retrieve(grant.id);if(!checkTravelSession(s,grant))throw new HttpError(402,'paid_required');
 return {tier:grant.tier};
}
export default async function travelCheckout(req,res){
 setup(res);try{
 if(!travelCheckoutAvailable())throw new HttpError(503,'configuration_missing');
 checkOrigin(req);const b=post(req,res);await protectApi(req,'payment');
 if(b.action==='start'){
  if(!Object.hasOwn(travelPrice,b.tier)||b.testConsent!==true)throw new HttpError(400,'invalid_input');
  await checkoutLimit(req);
  // No live mode, no actual money. Never reuse an unrelated checkout.
  let p=read(req,pendingName);
  if(p&&p.tier===b.tier){const s=await retrieve(p.id);if(s?.status==='open'&&s.livemode===false&&s.metadata?.version==='travel-test-v1'&&s.metadata?.proof===p.proof&&s.metadata?.tier===p.tier&&s.amount_total===travelPrice[p.tier]&&s.currency==='eur'&&typeof s.url==='string'&&s.url.startsWith('https://checkout.stripe.com/'))return res.status(200).json({url:s.url,test:true});if(s?.status==='complete')throw new HttpError(409,'checkout_review_required')}
  const proof=randomBytes(32).toString('hex'),tier=b.tier;
  const origin=appOrigin();if(!origin.startsWith('https://'))throw new HttpError(503,'configuration_missing');
  const session=await stripe('checkout/sessions',{mode:'payment','payment_method_types[0]':'card','line_items[0][price_data][currency]':'eur','line_items[0][price_data][unit_amount]':String(travelPrice[tier]),'line_items[0][price_data][product_data][name]':'Transparent Travel TEST — '+(tier==='standard'?'Complete':'Premium'),'line_items[0][quantity]':'1',success_url:origin+'/travel.html?travel_test_return={CHECKOUT_SESSION_ID}',cancel_url:origin+'/travel.html#planner','metadata[version]':'travel-test-v1','metadata[tier]':tier,'metadata[proof]':proof,locale:b.language==='pt'?'pt':'en'},'tb-travel-test-'+proof);
  if(session?.livemode!==false||!/^cs_test_[a-zA-Z0-9]{10,250}$/.test(session.id||'')||typeof session.url!=='string'||!session.url.startsWith('https://checkout.stripe.com/'))throw new HttpError(502,'payment_service_unavailable');
  res.setHeader('Set-Cookie',cookieLine(pendingName,wrap(pendingName,{id:session.id,proof,tier,expiresAt:now()+86400}),86400));return res.status(200).json({url:session.url,test:true});
 }
 if(b.action==='verify'){
  const p=read(req,pendingName);if(!p||b.sessionId!==p.id)throw new HttpError(403,'invalid_payment');
  const s=await retrieve(p.id);if(!checkTravelSession(s,p))throw new HttpError(402,'payment_pending');
  const ttl=s.created+7*86400-now();
  res.setHeader('Set-Cookie',[cookieLine(accessName,wrap(accessName,{...p,expiresAt:now()+ttl}),ttl),cookieLine(pendingName,'',0)]);
  return res.status(200).json({tier:p.tier,test:true});
 }
 throw new HttpError(400,'invalid_input');
 }catch(e){return respondError(res,e)}
}

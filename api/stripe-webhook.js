import {creditMetadata,settleCredit,failCredit} from '../lib/credit-wallet.js';
import {recordOperation} from '../lib/operations.js';
import {registerFiscalPayment} from '../lib/fiscal.js';
import {sendPurchaseConfirmation} from '../lib/confirmation.js';
import {paymentAmount} from '../lib/promotions.js';
import {createHmac,timingSafeEqual} from 'node:crypto';
import {setup,HttpError,respondError,redis,validSession,validHex,planFor,CURRENCY,RETENTION,stripeMode,assertPaymentMode} from '../lib/server.js';
export const config={api:{bodyParser:false}};
const types=new Set(['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.async_payment_failed','checkout.session.expired']);
const maxBytes=1024*1024;
export function verifyStripeSignature(raw,header,secret,now=Math.floor(Date.now()/1000)){
 if(!Buffer.isBuffer(raw)||typeof header!=='string'||typeof secret!=='string'||!secret.startsWith('whsec_'))return false;
 const parts=header.split(',').map(p=>p.trim()),timestamps=parts.filter(p=>p.startsWith('t='));
 if(timestamps.length!==1||!/^t=\d{1,12}$/.test(timestamps[0]))return false;
 const time=Number(timestamps[0].slice(2));if(!Number.isSafeInteger(time)||Math.abs(now-time)>300)return false;
 const expected=createHmac('sha256',secret).update(String(time)+'.').update(raw).digest();
 return parts.filter(p=>/^v1=[a-f0-9]{64}$/i.test(p)).some(p=>timingSafeEqual(expected,Buffer.from(p.slice(3),'hex')));
}
async function rawBody(req){
 if(Number(req.headers['content-length']||0)>maxBytes)throw new HttpError(413,'payload_too_large');
 // Do not access req.body: verify Stripe's exact raw bytes from the Node request stream.
 const chunks=[];let size=0;
 for await(const part of req){const b=Buffer.isBuffer(part)?part:Buffer.from(part);size+=b.length;if(size>maxBytes)throw new HttpError(413,'payload_too_large');chunks.push(b);}
 return Buffer.concat(chunks,size);
}
export function eventState(event,live){
 if(!event||event.livemode!==live||!types.has(event.type))return null;
 const s=event.data?.object,m=s?.metadata,plan=planFor(m?.tier);
 if(!s||s.object!=='checkout.session'||!validSession(s.id)||s.id.startsWith('cs_live_')!==live||s.mode!=='payment'||m?.version!=='2'||!plan||s.currency!==CURRENCY||!Number.isInteger(s.amount_total)||s.amount_total!==paymentAmount(plan,m)||!validHex(m.proof_hash)||!validHex(m.document_hash))return null;
 if((event.type==='checkout.session.completed'||event.type==='checkout.session.async_payment_succeeded')&&s.status==='complete'&&s.payment_status==='paid')return {id:s.id,state:'paid'};
 if(event.type==='checkout.session.async_payment_failed')return {id:s.id,state:'failed'};
 if(event.type==='checkout.session.expired')return {id:s.id,state:'expired'};
 if(event.type==='checkout.session.completed'&&s.payment_status==='unpaid')return {id:s.id,state:'pending'};
 return null;
}
export default async function handler(req,res){const started=performance.now();try{
 setup(res);if(req.method!=='POST'){res.setHeader('Allow','POST');throw new HttpError(405,'method_not_allowed');}
 const secret=process.env.STRIPE_WEBHOOK_SECRET,key=process.env.STRIPE_SECRET_KEY;if(!secret||!key||stripeMode()==='unknown')throw new HttpError(503,'configuration_missing');assertPaymentMode();
 const raw=await rawBody(req);if(!verifyStripeSignature(raw,req.headers['stripe-signature'],secret))throw new HttpError(400,'invalid_signature');
 let event;try{event=JSON.parse(raw.toString('utf8'));}catch{throw new HttpError(400,'invalid_json');}
 const live=stripeMode()==='live',status=eventState(event,live);
 if(process.env.VERCEL_ENV==='preview'&&!live&&event?.data?.object?.metadata?.version==='travel-test-v1'){await (await import('../lib/travel-checkout.js')).travelWebhook(event);return res.status(200).json({received:true});}
 const credit=event.livemode===live&&types.has(event.type)?creditMetadata(event.data?.object):null;
 if(credit){
  const session=event.data.object;
  if(event.type==='checkout.session.async_payment_failed')await failCredit(session);
  else if(event.type==='checkout.session.expired'||(session.status==='complete'&&session.payment_status==='paid')){
   const record=await settleCredit(session.id,credit.uid);
   if(record.paidAt&&record.state!=='reversed'){await sendPurchaseConfirmation(session,event.created);await registerFiscalPayment(session,live);}
  }
  await recordOperation('webhook',null,performance.now()-started);return res.status(200).json({received:true});
 }
 if((process.env.TB_RECURRING||event?.data?.object?.metadata?.tb_product==='space61'||event?.data?.object?.parent?.subscription_details?.metadata?.tb_product==='space61')&&event.livemode===live)await (await import('../lib/space-billing.js')).spaceWebhook(event);
 if(status){
  // Paid is terminal for the checkout event stream; duplicate/out-of-order notifications cannot downgrade it.
  // Store only technical session ID and state, never the event, document, customer data or report.
  const result=await redis('EVAL',"local old=redis.call('GET',KEYS[1]); if old=='paid' or old==ARGV[1] then return 1 end; if ARGV[1]=='pending' and old then return 1 end; redis.call('SET',KEYS[1],ARGV[1],'EX',ARGV[2]); return 1",1,'tr:v6:payment:'+status.id,status.state,RETENTION);
  if(Number(result)!==1)throw new HttpError(503,'storage_unavailable');
  if(status.state==='paid'){await sendPurchaseConfirmation(event.data.object,event.created);await registerFiscalPayment(event.data.object,live);}
 }
 if(status)await recordOperation('webhook',null,performance.now()-started);return res.status(200).json({received:true});
 }catch(e){await recordOperation('webhook',e,performance.now()-started);return respondError(res,e);}}

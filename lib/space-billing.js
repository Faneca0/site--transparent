// Recurring subscriptions are isolated from the existing pay-per-contract flow.
import {stripeMode,redis} from './server.js';
import {appOrigin,key,must,put,remove,lookup,token,validCode,requireRecent,quota,DAY} from './space-db.js';
const tiers={plus:[499,4990],premium:[999,9990],business:[2999,29990]};
export function products(env=process.env){
 const live=env.VERCEL_ENV==='production';
 if(env.TB_RECURRING!==(live?'approved':'test'))return [];
 return configuredPlans(env);
}
// Retain management and reconciliation for subscribers when new sales are paused.
function configuredPlans(env=process.env){
 const live=env.VERCEL_ENV==='production';
 if(!env.STRIPE_WEBHOOK_SECRET||stripeMode(env)!==(live?'live':'test'))return [];
 const rows=[];
 for(const [tier,charges] of Object.entries(tiers)){
  for(const [index,interval] of ['month','year'].entries()){
   const code=tier+'_'+interval,id=env['TB_PRICE_'+code.toUpperCase()];
   if(/^price_[a-zA-Z0-9]{10,}$/.test(id||''))rows.push({tier,code,interval,id,cents:charges[index]});
  }
 }
 return rows;
}
export async function sdk(){
 const {default:Stripe}=await import('stripe');
 return new Stripe(process.env.STRIPE_SECRET_KEY,{maxNetworkRetries:1,timeout:8500,appInfo:{name:'Transparent.bond',version:'6.1.0',url:'https://transparent.bond'}});
}
const returnTo=()=>appOrigin()+'/espaco.html#conta';
export function description(subscription,items=products()){
 const item=subscription?.items?.data?.[0],price=item?.price;
 const product=items.find(p=>p.id===price?.id);
 if(!product||subscription.items.data.length!==1||item.quantity!==1||price.currency!=='eur'||price.unit_amount!==product.cents||price.recurring?.interval!==product.interval||price.recurring?.interval_count!==1)return null;
 const until=Number(item.current_period_end);
 if(!Number.isSafeInteger(until)||until<=Math.floor(Date.now()/1000)||!['active','trialing'].includes(subscription.status))return null;
 return {code:product.code,tier:product.tier,through:until,ending:!!subscription.cancel_at_period_end};
}
export async function portalConfiguration(stripe,env=process.env){
 const id=env.TB_PORTAL_CONFIG;
 const service=stripe.billingPortal.configurations;
 if(id)must(/^bpc_[A-Za-z0-9]+$/.test(id),503,'portal_off');
 const cfg=id?await service.retrieve(id):(await service.list({is_default:true,active:true,limit:1})).data?.[0];
 const cancel=cfg?.features?.subscription_cancel;
 must(cfg?.id&&cfg.active===true&&cfg.livemode===(stripeMode(env)==='live')&&cancel?.enabled===true&&cancel.mode==='at_period_end'&&cfg.features?.subscription_update?.enabled!==true,503,'portal_off');
 return cfg.id;
}
async function refresh(uid,client){
 const customer=await lookup(key('customer',uid));if(!customer)return null;
 const found=await client.subscriptions.list({customer,status:'all',limit:20});
 const own=found.data.filter(sub=>sub.metadata?.tb_account===uid&&sub.metadata?.tb_product==='space61');
 const plans=configuredPlans();
 const active=own.map(sub=>description(sub,plans)).find(Boolean);
 if(active){await put(key('plan',uid),active,Math.max(1,active.through-Math.floor(Date.now()/1000)));await remove(key('pending',uid))}
 else await remove(key('plan',uid));
 const unresolved=own.some(sub=>!['canceled','incomplete_expired'].includes(sub.status));
 if(unresolved)await put(key('subLive',uid),true,DAY*400);else await remove(key('subLive',uid));
 return {active,unresolved};
}
export async function billing(action,b,s,provided){
 const uid=s.user.uid,custKey=key('customer',uid);
 const items=products();
 if(action==='checkout')must(items.length,503,'billing_off');
 else must(['billingSync','billingPortal'].includes(action)&&stripeMode()===(process.env.VERCEL_ENV==='production'?'live':'test'),503,'billing_off');
 requireRecent(s);await quota(key('paymentLimit',uid),12,600);
 const stripe=provided||await sdk();
 let customer=await lookup(custKey);
 if(action==='billingPortal'){
  must(customer);
  const configuration=await portalConfiguration(stripe);
  const r=await stripe.billingPortal.sessions.create({customer,configuration,return_url:returnTo()});return {url:r.url};
 }
 if(action==='billingSync'){must(customer&&configuredPlans().length,503,'billing_off');await refresh(uid,stripe);return {ok:true}}
 const item=items.find(p=>p.code===b.code);must(item&&b.accept===true&&b.cents===item.cents);
 // Do not open checkout if this customer would have no self-service cancellation path.
 await portalConfiguration(stripe);
 const price=await stripe.prices.retrieve(item.id);
 must(price.active&&price.currency==='eur'&&price.unit_amount===item.cents&&price.recurring?.interval===item.interval&&price.recurring?.interval_count===1&&price.recurring?.usage_type==='licensed'&&price.livemode===(stripeMode()==='live'),503,'billing_off');
 if(!customer){
  const c=await stripe.customers.create({metadata:{tb_account:uid}},{idempotencyKey:'tb-61-customer-'+uid});customer=c.id;await put(custKey,customer);
 }
 const state=await refresh(uid,stripe);
 must(!state?.unresolved,409,'existing');
 const pending=key('pending',uid),previous=await lookup(pending);
 if(previous?.id){
  const old=await stripe.checkout.sessions.retrieve(previous.id);
  if(old.status==='open'&&old.url&&previous.code===item.code)return {url:old.url};
  must(old.status==='expired',409,'pending');await remove(pending);
 }
 const id=token(16),attempt={idempotency:id,code:item.code};
 must(await redis('SET',pending,JSON.stringify(attempt),'EX',2100,'NX')==='OK',409,'pending');
 const metadata={tb_account:uid,tb_product:'space61',integration_identifier:'transparent_bond_ktsfmjve'};
 const checkout=await stripe.checkout.sessions.create({mode:'subscription',customer,line_items:[{price:item.id,quantity:1}],
  client_reference_id:uid,metadata,subscription_data:{metadata},success_url:returnTo(),cancel_url:returnTo(),expires_at:Math.floor(Date.now()/1000)+1860},
  {idempotencyKey:'tb-61-'+id});
 await put(pending,{...attempt,id:checkout.id},1960);
 return {url:checkout.url};
}
export async function spaceWebhook(event){
 if(!configuredPlans().length||event?.livemode!==(stripeMode()==='live'))return;
 const obj=event.data?.object;
 if(!['checkout.session.completed','checkout.session.expired','customer.subscription.created','customer.subscription.updated','customer.subscription.deleted','invoice.paid','invoice.payment_failed'].includes(event.type))return;
 const meta=obj?.metadata?.tb_product?obj.metadata:obj?.parent?.subscription_details?.metadata;
 if(meta?.tb_product!=='space61'||!validCode(meta.tb_account,24))return;
 const uid=meta.tb_account;
 if(!obj.customer||obj.customer!==await lookup(key('customer',uid)))return;
 if(event.type==='checkout.session.expired'){
  const pending=key('pending',uid);if((await lookup(pending))?.id===obj.id)await remove(pending);
  return;
 }
 await refresh(uid,await sdk());
}

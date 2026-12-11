import {recordOperation} from '../lib/operations.js';
import {promotionQuote,paymentAmount,normalizeCode} from '../lib/promotions.js';
import {checkoutFingerprint,journalKey,readRecord,beginCheckout,recordCheckout} from '../lib/checkout-journal.js';
import {post,assertConfigured,checkoutEnabled,assertPaymentMode,requireInput,validHex,validSession,equal,jurisdictions,languages,checkoutLimit,reserveCheckoutCapacity,reserveAiExposure,redis,siteUrl,stripe,planFor,categories,CURRENCY,respondError,HttpError} from '../lib/server.js';
export default async function handler(req,res){const started=performance.now();try{
 const b=post(req,res);assertConfigured();assertPaymentMode();requireInput(validHex(b.documentHash)&&validHex(b.proofHash));requireInput(jurisdictions.includes(b.jurisdiction)&&languages.includes(b.language));const tier=b.tier??'standard',plan=planFor(tier),category=b.category??'auto';requireInput(!!plan&&categories.includes(category));const origin=siteUrl(),deployed=['preview','production'].includes(process.env.VERCEL_ENV);
 await checkoutLimit(req);
 requireInput(b.promotionCode===undefined||(typeof b.promotionCode==='string'&&b.promotionCode.length<=24));const promotionCode=normalizeCode(b.promotionCode);
 const fingerprint=checkoutFingerprint({...b,promotionCode},tier,category),key=journalKey(b.proofHash);
 let resume=b.resumeSession,record;
 if(deployed&&resume===undefined){record=readRecord(await redis('GET',key),fingerprint);resume=record?.sessionId;}
 if(resume===undefined&&b.retryOnly===true)throw new HttpError(409,'checkout_review_required');
 if(resume===undefined&&!checkoutEnabled())throw new HttpError(503,'configuration_missing');
 async function restore(id){
  requireInput(validSession(id),'invalid_session');
  if(deployed&&id.startsWith('cs_live_')!==(process.env.VERCEL_ENV==='production'))throw new HttpError(403,'invalid_payment');
  const previous=await stripe('checkout/sessions/'+encodeURIComponent(id)),m=previous.metadata;
  if(previous.id!==id||(deployed&&previous.livemode!==(process.env.VERCEL_ENV==='production'))||previous.mode!=='payment'||previous.currency!==CURRENCY||!Number.isInteger(previous.amount_total)||previous.amount_total!==paymentAmount(plan,m)||(m?.promotion_code||'')!==promotionCode||(promotionCode&&b.expectedPrice!==previous.amount_total)||m?.version!=='2'||m?.tier!==tier||m?.category!==category||m?.jurisdiction!==b.jurisdiction||m?.language!==b.language||!equal(m?.proof_hash,b.proofHash)||!equal(m?.document_hash,b.documentHash))throw new HttpError(403,'invalid_payment');
  if(previous.status==='complete')return res.status(200).json({sessionId:previous.id,resume:true});
  if(previous.status==='expired')throw new HttpError(410,'checkout_expired');
  if(previous.status==='open'&&typeof previous.url==='string'&&previous.url.startsWith('https://checkout.stripe.com/'))return res.status(200).json({sessionId:previous.id,url:previous.url});
  throw new HttpError(409,'payment_pending');
 }
 if(resume!==undefined)return await restore(resume);
 requireInput(b.startNow===true,'start_consent_required');if(process.env.VERCEL_ENV==='production')requireInput(b.consentAccepted===true,'start_consent_required');
 const quote=promotionQuote(plan,promotionCode);if(!quote||(promotionCode&&b.expectedPrice!==quote.amount))throw new HttpError(400,'promotion_invalid');
 // Mark before contacting Stripe; the same proof is reused after lost responses.
 if(deployed){record=await beginCheckout(key,fingerprint);if(record.sessionId)return await restore(record.sessionId);}
 await reserveCheckoutCapacity();
 await reserveAiExposure(tier,b.proofHash,record?.pending);
 const locale=b.language;
 const consentVersion='2026-12-10';
 const productNames={pt:['Transparent.bond — Análise Completa','Transparent.bond — Análise Premium'],en:['Transparent.bond — Complete analysis','Transparent.bond — Premium analysis'],es:['Transparent.bond — Análisis completo','Transparent.bond — Análisis Premium']};
 const names=productNames[b.language]||productNames.en;
 const brand=process.env.STRIPE_BRANDED_CHECKOUT==='true'?{'branding_settings[display_name]':'Transparent.bond','branding_settings[background_color]':'#edf5ff','branding_settings[button_color]':'#0758d5','branding_settings[border_style]':'pill','branding_settings[font_family]':'default','branding_settings[logo][type]':'url','branding_settings[logo][url]':'https://transparent.bond/assets/logo-v51.png','adaptive_pricing[enabled]':'false',integration_identifier:'transparent-qvmdkzrp'}:{};
 const session=await stripe('checkout/sessions',{...brand,
 mode:'payment','line_items[0][price_data][currency]':CURRENCY,'line_items[0][price_data][unit_amount]':String(quote.amount),'line_items[0][price_data][product_data][name]':names[tier==='premium'?1:0],'line_items[0][quantity]':'1',
 success_url:origin+'/analise_sucesso_1874387298.html?session_id={CHECKOUT_SESSION_ID}',cancel_url:origin+'/analisar.html?cancelado=1',
 ...(quote.code?{'metadata[promotion_code]':quote.code,'metadata[promotion_percent]':String(quote.percent)}:{}),'metadata[version]':'2','metadata[start_now]':'true','metadata[terms_version]':consentVersion,'metadata[tier]':tier,'metadata[category]':category,'metadata[proof_hash]':b.proofHash,'metadata[document_hash]':b.documentHash,'metadata[jurisdiction]':b.jurisdiction,'metadata[language]':b.language,
 locale
 },'tr-v2-'+b.proofHash);
 if(typeof session.url!=='string'||!session.url.startsWith('https://checkout.stripe.com/'))throw new HttpError(502,'payment_service_unavailable');
 if(!validSession(session.id)||(process.env.VERCEL_ENV==='preview'&&!session.id.startsWith('cs_test_'))||(process.env.VERCEL_ENV==='production'&&!session.id.startsWith('cs_live_')))throw new HttpError(502,'payment_service_unavailable');
 if(deployed)await recordCheckout(key,fingerprint,record.pending,session.id);
 await recordOperation('checkout',null,performance.now()-started);return res.status(200).json({url:session.url,sessionId:session.id});
 }catch(e){await recordOperation('checkout',e,performance.now()-started);return respondError(res,e);}}

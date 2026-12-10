import {setup,redis,stripeMode,checkoutEnabled,sha,siteUrl,stripe} from '../lib/server.js';
export const config={maxDuration:120};
export default async function handler(req,res){
 setup(res);if(req.method!=='GET'||process.env.VERCEL_ENV!=='preview'||process.env.TRANSPARENT_LAUNCH_CHECK!=='true'||!checkoutEnabled()||stripeMode()!=='test')return res.status(404).json({error:'not_found'});
 const key='tr:diagnostic:20261210-stripe-errors-v2',prior=await redis('GET',key);
 if(prior){try{return res.status(200).json(JSON.parse(prior));}catch{return res.status(409).json({state:'running'});}}
 if(await redis('SET',key,'running','NX','EX',86400)!=='OK')return res.status(409).json({state:'running'});
 const origin=siteUrl(),out=[];
 const core={mode:'payment','line_items[0][price_data][currency]':'eur','line_items[0][price_data][unit_amount]':'699','line_items[0][price_data][product_data][name]':'Transparent.bond — Análise Completa','line_items[0][quantity]':'1',success_url:origin+'/analise_sucesso_1874387298.html?session_id={CHECKOUT_SESSION_ID}',cancel_url:origin+'/analisar.html?cancelado=1',locale:'pt','metadata[version]':'2','metadata[tier]':'standard','metadata[category]':'services','metadata[proof_hash]':sha('test-diagnostic-proof'),'metadata[document_hash]':sha('test-document'),'metadata[jurisdiction]':'unknown','metadata[language]':'pt'};
 const brand={'branding_settings[display_name]':'Transparent.bond','branding_settings[background_color]':'#edf5ff','branding_settings[button_color]':'#0758d5','branding_settings[border_style]':'pill','branding_settings[font_family]':'default','branding_settings[logo][type]':'url','branding_settings[logo][url]':'https://transparent.bond/assets/logo-v51.png','adaptive_pricing[enabled]':'false',integration_identifier:'transparent-qvmdkzrp'};
 for(const [label,params,version] of [['branded',{...core,...brand},'2026-11-18.endive'],['branded_no_version',{...core,...brand},null],['plain',core,null]]){
  const row={label};let id;
  try{const response=await fetch('https://api.stripe.com/v1/checkout/sessions',{method:'POST',headers:{Authorization:'Bearer '+process.env.STRIPE_SECRET_KEY.trim(),'Content-Type':'application/x-www-form-urlencoded','Idempotency-Key':'tr-diagnostic-20261210-v2-'+label,...(version?{'Stripe-Version':version}:{})},body:new URLSearchParams(params),signal:AbortSignal.timeout(15000)});const data=await response.json();row.status=response.status;row.ok=response.ok;if(response.ok&&data.id?.startsWith('cs_test_')){id=data.id;row.created=true;row.amount=data.amount_total;row.currency=data.currency;row.brandReturned=!!data.branding_settings;}else{const error=data.error||{};row.type=typeof error.type==='string'?error.type.slice(0,100):null;row.code=typeof error.code==='string'?error.code.slice(0,100):null;row.param=typeof error.param==='string'&&/^[a-zA-Z0-9_\[\].-]{1,120}$/.test(error.param)?error.param:null;row.messageCategory=/version/i.test(error.message||'')?'version':/branding|logo|image/i.test(error.message||'')?'branding':/permission|access/i.test(error.message||'')?'permission':/unknown parameter/i.test(error.message||'')?'unknown_parameter':'other';}}
  catch(e){row.error='connection_failed';}
  finally{if(id)try{const expired=await stripe('checkout/sessions/'+encodeURIComponent(id)+'/expire',{});row.expired=expired.status==='expired';}catch{}out.push(row);}
 }
 await redis('SET',key,JSON.stringify(out),'EX',86400);return res.status(200).json(out);
}

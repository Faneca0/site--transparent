import {post,assertConfigured,requireInput,validHex,jurisdictions,languages,checkoutLimit,siteUrl,stripe,planFor,categories,CURRENCY,respondError,HttpError} from '../lib/server.js';
export default async function handler(req,res){try{
 const b=post(req,res);assertConfigured();if(process.env.PAID_LAUNCH_APPROVED!=='true')throw new HttpError(503,'configuration_missing');requireInput(validHex(b.documentHash)&&validHex(b.proofHash));requireInput(jurisdictions.includes(b.jurisdiction)&&languages.includes(b.language));const tier=b.tier??'standard',plan=planFor(tier),category=b.category??'auto';requireInput(!!plan&&categories.includes(category));const origin=siteUrl();await checkoutLimit(req);
 const session=await stripe('checkout/sessions',{
 mode:'payment','line_items[0][price_data][currency]':CURRENCY,'line_items[0][price_data][unit_amount]':String(plan.price),'line_items[0][price_data][product_data][name]':tier==='premium'?'Transparent — Premium contract analysis':'Transparent — Contract analysis','line_items[0][quantity]':'1',
 success_url:origin+'/analise_sucesso_1874387298.html?session_id={CHECKOUT_SESSION_ID}',cancel_url:origin+'/analisar.html?cancelado=1',
 'metadata[version]':'2','metadata[tier]':tier,'metadata[category]':category,'metadata[proof_hash]':b.proofHash,'metadata[document_hash]':b.documentHash,'metadata[jurisdiction]':b.jurisdiction,'metadata[language]':b.language,
 locale:b.language==='auto'?'auto':b.language
 },'tr-v2-'+b.proofHash);
 if(typeof session.url!=='string'||!session.url.startsWith('https://checkout.stripe.com/'))throw new HttpError(502,'payment_service_unavailable');
 return res.status(200).json({url:session.url});
 }catch(e){return respondError(res,e);}}

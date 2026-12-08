import {post,sha,equal,stripe,redis,respondError,HttpError} from '../lib/server.js';
export default async function handler(req,res){try{
 const body=post(req,res);const secret=process.env.TRANSPARENT_ADMIN_TOKEN;
 if(!secret||secret.length<32)throw new HttpError(503,'admin_not_configured');
 if(typeof body.token!=='string'||body.token.length>512||!equal(sha(body.token),sha(secret)))throw new HttpError(403,'invalid_admin');
 const days=30,since=Math.floor(Date.now()/1000)-days*86400;
 let cursor,more=true,scanned=0;const plans={standard:{paid:0,grossCents:0,generated:0},premium:{paid:0,grossCents:0,generated:0}};
 while(more&&scanned<1000){const params=new URLSearchParams({limit:'100','created[gte]':String(since),...(cursor?{starting_after:cursor}:{})});const page=await stripe('checkout/sessions?'+params);if(!Array.isArray(page.data))throw new HttpError(502,'payment_service_unavailable');for(const s of page.data){scanned++;const tier=s.metadata?.tier||'standard';if(s.metadata?.version!=='2'||!Object.hasOwn(plans,tier)||s.payment_status!=='paid'||s.currency!=='eur'||!Number.isInteger(s.amount_total))continue;plans[tier].paid++;plans[tier].grossCents+=s.amount_total;}
 more=page.has_more===true&&page.data.length>0;cursor=page.data.at(-1)?.id;}
 return res.status(200).json({days,scanned,partial:more,plans,notes:'Gross successful checkout amounts before refunds, fees and taxes. No personal data returned. Not profit.'});
 }catch(e){return respondError(res,e);}}

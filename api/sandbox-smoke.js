import checkout from './checkout.js';
import analyse from './analisar.js';
import {setup,redis,stripe,stripeMode,checkoutEnabled,sha,generateReport} from '../lib/server.js';
export const config={maxDuration:120};
const fixture='Contrato fictício para teste de integração Transparent. O serviço custa 25 euros por mês, com renovação automática por períodos de doze meses. O cliente pode cancelar mediante aviso escrito com 30 dias de antecedência.';
const runId='20261210-checkout-smoke-v1';
function response(){return {code:200,body:null,setHeader(){},status(n){this.code=n;return this;},json(b){this.body=b;return this;}};}
function request(body){return {method:'POST',headers:{'content-type':'application/json','x-vercel-forwarded-for':'192.0.2.10'},body};}
export default async function handler(req,res){
 setup(res);
 if(req.method!=='GET'||process.env.VERCEL_ENV!=='preview'||process.env.TRANSPARENT_LAUNCH_CHECK!=='true'||!checkoutEnabled()||stripeMode()!=='test')return res.status(404).json({error:'not_found'});
 const key='tr:diagnostic:'+runId,prior=await redis('GET',key);
 if(prior){try{return res.status(200).json(JSON.parse(prior));}catch{return res.status(409).json({state:'running'});}}
 if(await redis('SET',key,'running','NX','EX',86400)!=='OK')return res.status(409).json({state:'running'});
 const results={mode:'test',checkout:[],report:null};
 for(const [tier,amount] of [['standard',699],['premium',1299]]){
  const r={tier,expectedCents:amount,created:false,priceCorrect:false,unpaidBlocked:false,resumeSame:false,expired:false};let id;
  try{
   const proof=sha(runId+':'+tier),b={documentHash:sha(fixture),proofHash:sha(proof),tier,category:'services',jurisdiction:'unknown',language:'pt'};
   const out=response();await checkout(request(b),out);r.checkoutStatus=out.code;
   if(out.code!==200){r.error=out.body?.error;continue;}
   id=out.body.sessionId;r.created=id.startsWith('cs_test_')&&out.body.url.startsWith('https://checkout.stripe.com/');
   if(!r.created)continue;
   const s=await stripe('checkout/sessions/'+encodeURIComponent(id));
   r.priceCorrect=s.livemode===false&&s.amount_total===amount&&s.currency==='eur'&&s.mode==='payment'&&s.metadata?.tier===tier;
   r.brandSettingsReturned=!!s.branding_settings;
   if(s.branding_settings)r.brandColorsCorrect=s.branding_settings.background_color?.toLowerCase()==='#edf5ff'&&s.branding_settings.button_color?.toLowerCase()==='#0758d5';
   const resume=response();await checkout(request({...b,resumeSession:id}),resume);r.resumeSame=resume.code===200&&resume.body.sessionId===id;
   const blocked=response();await analyse(request({sessionId:id,proof,texto:fixture}),blocked);r.unpaidBlocked=blocked.code===402;
  }catch(e){r.error=e.code||'diagnostic_error';}
  finally{if(id?.startsWith('cs_test_'))try{const expired=await stripe('checkout/sessions/'+encodeURIComponent(id)+'/expire',{});r.expired=expired.status==='expired';}catch{}results.checkout.push(r);}
 }
 try{const report=await generateReport(fixture,{language:'pt',jurisdiction:'unknown',category:'services',tier:'standard'});results.report={generated:true,risk:report.risk,findings:report.findings?.length??0,evidenceVerified:report.findings?.filter(x=>x.evidenceVerified).length??0};}catch(e){results.report={generated:false,error:e.code||'diagnostic_error'};}
 await redis('SET',key,JSON.stringify(results),'EX',86400);
 return res.status(200).json(results);
}

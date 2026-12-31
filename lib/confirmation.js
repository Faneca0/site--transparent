import {confirmationConfig,confirmationEligible,emailAddress} from './email-config.js';
import {merchantPublic} from './merchant.js';
import {redis,HttpError,validSession,planFor,sha} from './server.js';
import {paymentAmount} from './promotions.js';
const TTL=90*86400,RETRY=23*3600;
export const confirmationKey=id=>'tr:v13:confirmation:'+id;
export function confirmationMessage(session,c,merchant){
 const m=session.metadata||{},plan=planFor(m.tier);
 if(!validSession(session.id)||!plan||session.currency!=='eur'||session.amount_total!==paymentAmount(plan,m))return null;
 const to=c.mode==='preview'?c.testTo:emailAddress(session.customer_details?.email);
 if(!to||!merchant)return null;
 const language=['pt','es','en'].includes(m.language)?m.language:m.language==='auto'?'pt':'en';
 const names={pt:['Análise Completa','Análise Premium'],en:['Complete analysis','Premium analysis'],es:['Análisis completo','Análisis Premium']};
 const title=names[language][m.tier==='premium'?1:0],amount=new Intl.NumberFormat(language==='pt'?'pt-PT':language,{style:'currency',currency:'EUR'}).format(session.amount_total/100);
 const ref=typeof session.payment_intent==='string'&&/^pi_[A-Za-z0-9]{8,250}$/.test(session.payment_intent)?session.payment_intent:sha(session.id).slice(0,20);
 const version=typeof m.terms_version==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(m.terms_version)?m.terms_version:'—';
 const lines={
 pt:['Pagamento confirmado — Transparent.bond','Modalidade: '+title,'Valor pago: '+amount+' (pagamento único, sem subscrição).','Referência: '+ref,'Inclui uma análise automatizada e '+plan.questions+' perguntas. Não substitui aconselhamento jurídico.','Regresse ao mesmo separador do navegador para receber o relatório. Guarde-o antes de sair. Se a entrega falhar, não pague novamente; contacte o apoio.','O início imediato não elimina todos os direitos legais de resolução, conformidade ou reembolso.','Versão das condições registada: '+version,'Este email confirma o pagamento, mas não é uma fatura fiscal.'],
 en:['Payment confirmed — Transparent.bond','Plan: '+title,'Amount paid: '+amount+' (one-time payment, no subscription).','Reference: '+ref,'Includes one automated analysis and '+plan.questions+' questions. Not legal advice.','Return to the same browser tab to receive the report. Save it before leaving. If delivery fails, do not pay again; contact support.','Immediate performance does not remove all statutory withdrawal, conformity or refund rights.','Recorded terms version: '+version,'This email confirms payment but is not a tax invoice.'],
 es:['Pago confirmado — Transparent.bond','Modalidad: '+title,'Importe pagado: '+amount+' (pago único, sin suscripción).','Referencia: '+ref,'Incluye un análisis automatizado y '+plan.questions+' preguntas. No sustituye el asesoramiento jurídico.','Vuelva a la misma pestaña para recibir el informe. Guárdelo antes de salir. Si falla la entrega, no vuelva a pagar; contacte con soporte.','El inicio inmediato no elimina todos los derechos legales de desistimiento, conformidad o reembolso.','Versión de condiciones registrada: '+version,'Este correo confirma el pago, pero no es una factura fiscal.']
 }[language];
 if(m.version==='credit-1'){
  lines[1]='Crédito: '+title;
  lines[4]='Inclui uma análise automatizada e '+plan.questions+' perguntas. Crédito disponível na sua conta, sem prazo de validade enquanto não for utilizado. Não substitui aconselhamento jurídico.';
  lines[5]='Entre em https://transparent.bond/espaco.html#conta para consultar os créditos e utilizar um quando precisar. Não tem qualquer subscrição.';
  lines[6]='A análise só começa quando escolher utilizar o crédito.';
 }
 return {from:'Transparent.bond <'+c.from+'>',to:[to],reply_to:merchant.email,subject:(c.mode==='preview'?'[TEST] ':'')+lines[0],text:[...lines.slice(1),'','Transparent.bond — '+merchant.name,merchant.taxId,merchant.address,merchant.email,merchant.phone,'https://transparent.bond/termos.html','https://transparent.bond/privacidade.html','https://transparent.bond/ajuda.html'].join('\n')};
}
export async function sendPurchaseConfirmation(session,eventCreated,env=process.env,now=Math.floor(Date.now()/1000)){
 const c=confirmationConfig(env);
 if(!c.enabled)return 'disabled';
 if(!c.valid)throw new HttpError(503,'configuration_missing');
 if(!confirmationEligible(session,c))return 'ineligible';
 const key=confirmationKey(session.id),message=confirmationMessage(session,c,merchantPublic(env));
 const fresh=Number.isSafeInteger(eventCreated)&&eventCreated<=now+60&&now-eventCreated<RETRY;
 const initial=message&&fresh?'pending:'+now:'manual';
 const current=await redis('EVAL',"local old=redis.call('GET',KEYS[1]); if old then return old end; redis.call('SET',KEYS[1],ARGV[1],'EX',ARGV[2]); return ARGV[1]",1,key,initial,TTL);
 if(current==='accepted'||current==='manual')return current;
 if(typeof current!=='string'||!/^pending:\d+$/.test(current))throw new HttpError(503,'storage_unavailable');
 const started=Number(current.slice(8));
 if(!message||!fresh||started>now+60||now-started>=RETRY){
  const done=await redis('EVAL',"if redis.call('GET',KEYS[1])==ARGV[1] then redis.call('SET',KEYS[1],'manual','EX',ARGV[2]); return 1 end; return 0",1,key,current,TTL);
  if(![0,1,'0','1'].includes(done))throw new HttpError(503,'storage_unavailable');return 'manual';
 }
 try{const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+c.key,'Content-Type':'application/json','Idempotency-Key':'transparent-confirmation-v1/'+sha(session.id)},body:JSON.stringify(message),signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error();const data=await response.json();if(typeof data.id!=='string'||!data.id)throw Error();}catch{throw new HttpError(503,'confirmation_unavailable');}
 if(await redis('SET',key,'accepted','EX',TTL)!=='OK')throw new HttpError(503,'storage_unavailable');
 return 'accepted';
}

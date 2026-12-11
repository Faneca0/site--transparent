import {generateReport,hasEvidence} from './server.js';
import {numericEvidence} from './report-quality.js';
// Fixed synthetic document; no uploaded files, personal data, payments or legal source queries.
export const PROBE_DOCUMENT=[
 'CONTRATO FICTÍCIO DE PRESTAÇÃO DE SERVIÇOS — APENAS PARA TESTE.',
 'O preço mensal do serviço é de 25 euros.',
 'O contrato tem uma duração inicial de 12 meses.',
 'O contrato renova automaticamente por períodos iguais.',
 'O cancelamento deve ser comunicado por escrito com 30 dias de antecedência.',
 'Não existe qualquer taxa de cancelamento.',
 'Este texto é inventado e não identifica pessoas ou empresas.'
].join('\n');
export const PROBE_MAX_OUTPUT=1800;
const explicitNumber=(value,n)=>new RegExp('(?:^|[^0-9])'+n+'(?:[^0-9]|$)').test(String(value||''));
const supported=(item)=>typeof item?.evidence==='string'&&hasEvidence(PROBE_DOCUMENT,item.evidence)&&numericEvidence(item.description,item.evidence);
export function assessProbe(report){
 const facts=Array.isArray(report?.costs)?report.costs:[],deadlines=Array.isArray(report?.deadlines)?report.deadlines:[],findings=Array.isArray(report?.findings)?report.findings:[];
 const checks={
  language:report?.language==='pt'||report?.language==='pt-PT',
  monthlyAmount:facts.some(x=>supported(x)&&explicitNumber(x.description,25)&&/preço mensal/i.test(x.evidence)),
  initialDuration:deadlines.some(x=>supported(x)&&explicitNumber(x.description,12)&&/duração inicial/i.test(x.evidence)),
  cancellationNotice:deadlines.some(x=>supported(x)&&explicitNumber(x.description,30)&&/30 dias de antecedência/i.test(x.evidence)),
  automaticRenewal:findings.some(x=>hasEvidence(PROBE_DOCUMENT,x.evidence)&&/renova automaticamente/i.test(x.evidence)),
  groundedFindings:findings.length>0&&findings.every(x=>x.evidenceVerified===true&&hasEvidence(PROBE_DOCUMENT,x.evidence)&&numericEvidence(x.title+' '+x.explanation,x.evidence)),
  noUnverifiedLaw:Array.isArray(report?.legalReferences)&&report.legalReferences.length===0
 };
 return {checks,passed:Object.values(checks).every(Boolean),omittedUnverified:Number.isSafeInteger(report?.omittedUnverified)?report.omittedUnverified:null};
}
export function modelProbeAllowed(env){
 return env.TRANSPARENT_ALLOW_MODEL_PROBE==='true'&&env.VERCEL_ENV!=='production'&&env.NODE_ENV!=='production'&&typeof env.OPENAI_API_KEY==='string'&&env.OPENAI_API_KEY.trim().length>0;
}
export async function runModelProbe(env=process.env,generate=generateReport){
 const checkedAt=new Date().toISOString();
 if(!modelProbeAllowed(env))return {status:'disabled',checkedAt,requestsAttempted:0,passed:false};
 try{
  const report=await generate(PROBE_DOCUMENT,{tier:'standard',category:'services',language:'pt',jurisdiction:'unknown'},{maxCompletionTokens:PROBE_MAX_OUTPUT,trackUsage:false});
  return {status:'completed',checkedAt,requestsAttempted:1,maxCompletionTokens:PROBE_MAX_OUTPUT,...assessProbe(report)};
 }catch(error){return {status:'failed',checkedAt,requestsAttempted:1,maxCompletionTokens:PROBE_MAX_OUTPUT,passed:false,reason:['analysis_unavailable','invalid_report'].includes(error?.code)?error.code:'probe_failed'};}
}

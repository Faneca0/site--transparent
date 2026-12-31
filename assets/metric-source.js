// Only fixed categories leave the browser. No raw URL or referrer is transmitted.
const campaignSources=['google','bing','instagram','facebook','tiktok','whatsapp','linkedin','youtube','reddit','partner','community'];
export function metricSource(search,referrer,origin){
 const campaign=new URLSearchParams(search).get('utm_source')?.trim().toLowerCase();
 if(campaign==='referral'||campaignSources.includes(campaign))return campaign;
 if(!referrer)return 'direct';
 try{
  const u=new URL(referrer);
  if(u.origin===origin)return 'internal';
  const h=u.hostname.toLowerCase();
  if(h==='youtu.be')return 'youtube';
  if(h==='fb.com'||h.endsWith('.fb.com'))return 'facebook';
  if(h==='wa.me'||h.endsWith('.wa.me'))return 'whatsapp';
  if(h==='lnkd.in'||h.endsWith('.lnkd.in'))return 'linkedin';
  for(const s of campaignSources)if(h===s+'.com'||h.endsWith('.'+s+'.com')||(s==='google'&&/(^|\.)google\.(pt|co\.uk|fr|de|es|it)$/.test(h)))return s;
  return 'other';
 }catch{return 'other';}
}


// Fixed campaign landing categories only, not visitor or tracking identifiers.
export const RELAUNCH_LANDINGS=Object.freeze({
 '01-relancamento':'/ferramentas.html','02-propostas':'/decisao.html',
 '03-faturas':'/comparar-fatura.html','04-contratos':'/preparar-contrato.html',
 '05-auto':'/negociar-auto.html','06-premium':'/exemplo.html','07-viagens':'/viagens.html','08-legalizacao':'/auto.html','09-previa-contratos':'/analisar.html','10-previa-faturas':'/comparar-fatura.html'
});
export function relaunchTopic(search,path){
 const params=new URLSearchParams(search);
 if(params.get('utm_campaign')!=='relancamento_2027'||params.get('utm_medium')!=='organic')return null;
 const topic=params.get('utm_content');
 return Object.hasOwn(RELAUNCH_LANDINGS,topic)&&RELAUNCH_LANDINGS[topic]===path?topic:null;
}

// Fixed January content labels only; never persist or pass arbitrary query values.
export const JANUARY_TOPICS=Object.freeze({"auto_custo_total":"/auto.html","auto_dois_carros":"/auto.html","telecom_24_meses":"/decisao.html","fatura_cobrancas":"/comparar-fatura.html","margem_auto":"/auto.html","documentos_auto":"/guias/comprar-carro-usado.html","usado_verificar":"/guias/comprar-carro-usado.html","instalacao":"/decisao.html","mensal_anual":"/decisao.html","franquia":"/contratos/seguros.html","leitura":"/comparar-fatura.html","cancelamento_prova":"/cancelar.html","energia_termo_fixo":"/decisao.html","arrendamento_condicoes":"/contratos/arrendamento.html","renda_caucao":"/contratos/arrendamento.html","proposta_trabalho":"/contratos/trabalho.html","viagem_total":"/viagens.html","fecho_janeiro":"/","novo_ano":"/","autotuga":"/auto.html","uve":"/auto.html","forumdacasa":"/comparar-fatura.html","literaciafinanceira":"/decisao.html","razaoautomovel":"/auto.html",...RELAUNCH_LANDINGS,...Object.fromEntries(["09","11","12","13","14","16","17","19","20"].map(x=>["legacy_"+x,"/"]))});
export const JANUARY_SOURCES=Object.freeze(['facebook','instagram','tiktok','youtube','reddit','partner','community','linkedin','whatsapp']);
export const FUNNEL_STAGES=Object.freeze(['page','resource_used','plan_click','free_analysis','checkout_open']);
export function januaryContext(search){const p=new URLSearchParams(search),source=p.get('utm_source'),content=p.get('utm_content'),campaign=p.get('utm_campaign');if(p.get('utm_medium')!=='organic'||!JANUARY_SOURCES.includes(source)||typeof content!=='string')return null;const topic=campaign==='janeiro'?'legacy_'+content:content;if(campaign==='janeiro_2027'&&Object.hasOwn(JANUARY_TOPICS,topic)&&!topic.startsWith('legacy_')&&!Object.hasOwn(RELAUNCH_LANDINGS,topic))return {source,topic};if(campaign==='relancamento_2027'&&Object.hasOwn(RELAUNCH_LANDINGS,topic))return {source,topic,campaign,content};if(campaign==='janeiro'&&Object.hasOwn(JANUARY_TOPICS,topic))return {source,topic,campaign,content};return null;}
export function carryJanuary(url,origin,context){if(!context||url.origin!==origin||!['/auto.html','/decisao.html','/comparar-fatura.html','/planos.html','/analisar.html','/cartas.html','/cancelar.html','/negociar-auto.html','/preparar-contrato.html','/exemplo.html','/ferramentas.html','/viagens.html','/planeador-viagem.html','/contratos.html','/guias.html','/guias/comprar-carro-usado.html','/guias/calcular-isv.html','/guias/legalizar-carro-importado.html','/guias/importar-carro-alemanha.html','/contratos/seguros.html','/contratos/trabalho.html','/contratos/arrendamento.html','/'].includes(url.pathname))return null;const out=new URL(url.href);const tags={utm_source:context.source,utm_medium:'organic',utm_campaign:context.campaign||'janeiro_2027',utm_content:context.content||context.topic};for(const [key,value] of Object.entries(tags)){if(out.searchParams.getAll(key).some(existing=>existing!==value))return null;}for(const [key,value] of Object.entries(tags))out.searchParams.set(key,value);return out.href;}

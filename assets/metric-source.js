// Only fixed categories leave the browser. No raw URL or referrer is transmitted.
const campaignSources=['google','bing','instagram','facebook','tiktok','whatsapp','linkedin','youtube'];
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

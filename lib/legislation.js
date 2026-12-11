// Public, allowlisted legislation. Never send the contract, question or user data to these hosts.
const DR='https://diariodarepublica.pt/dr/legislacao-consolidada/';
const entry=(id,title,path,marker)=>({id,title,url:DR+path,marker,article:Number(title.match(/artigo (\d+)/i)?.[1])});
const alternatives=Object.freeze({
 'PT-CC-1098':'https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?artigo_id=775A1095&ficha=1&nid=775&pagina=1&so_miolo=S&tabela=leis',
 'PT-446-19':'https://pgdlisboa.pt/leis/lei_mostra_articulado.php?artigo_id=837A0019&nid=837&nversao=&so_miolo=s&tabela=leis',
 'PT-446-22':'https://pgdlisboa.pt/leis/lei_mostra_articulado.php?artigo_id=837A0022&nid=837&nversao=&so_miolo=s&tabela=leis'
});
const catalog={
 terms19:entry('PT-446-19','Decreto-Lei 446/85 — artigo 19.º','decreto-lei/1985-34436475-175576078','São proibidas'),
 terms22:entry('PT-446-22','Decreto-Lei 446/85 — artigo 22.º','decreto-lei/1985-34436475-58829481','São proibidas, consoante o quadro negocial padronizado'),
 distance:entry('PT-24-10','Decreto-Lei 24/2014 — artigo 10.º','decreto-lei/2014-73222992-208203239','O consumidor tem o direito de resolver o contrato'),
 telecom:entry('PT-16-133','Lei 16/2022 — artigo 133.º','lei/2022-187527517-187528680','não pode exigir ao consumidor titular do contrato'),
 rental:entry('PT-CC-1098','Código Civil — artigo 1098.º','decreto-lei/1966-34509075-122540652','O arrendatário pode impedir a renovação automática'),
 employment:entry('PT-CT-106','Código do Trabalho — artigo 106.º','lei/2009-34546475-211390873','O empregador deve prestar ao trabalhador'),
 credit:entry('PT-133-19','Decreto-Lei 133/2009 — artigo 19.º','decreto-lei/2009-34518975-141458692','O consumidor tem o direito de, a todo o tempo'),
 insurance:entry('PT-72-18','Decreto-Lei 72/2008 — artigo 18.º','decreto-lei/2008-34457275-44946875','cabe ao segurador prestar todos os esclarecimentos exigíveis'),
 eu:{id:'EU-93-13',title:'Diretiva 93/13/CEE — artigo 3.º (consolidação de 28.05.2022)',url:'https://eur-lex.europa.eu/eli/dir/1993/13/2022-05-28/por',article:3,marker:'Uma cláusula contratual que não tenha sido objecto'}
};
export function selectedSources(jurisdiction,category,text=''){
 if(!['PT','ES','FR','DE','IT'].includes(jurisdiction))return [];
 if(jurisdiction!=='PT')return ['employment','business'].includes(category)?[]:[catalog.eu];
 const keys=category==='employment'?['employment']:category==='business'?['terms19']:['terms19','terms22','eu'];
 if(['telecom','rental','credit','insurance'].includes(category))keys.unshift(category);
 if(category==='auto'){if(/fideliza[cç][aã]o|telecom|fibra/i.test(text))keys.unshift('telecom');else if(/arrendamento|senhorio/i.test(text))keys.unshift('rental');else if(/contrato de trabalho|empregador/i.test(text))return [catalog.employment];else if(/taeg|cr[eé]dito ao consumo/i.test(text))keys.unshift('credit');}
 if(!['employment','business','rental','credit','insurance'].includes(category)&&/dist[aâ]ncia|online|fora do estabelecimento|internet|direito de livre resolu[cç][aã]o/i.test(text))keys.push('distance');
 return [...new Set(keys)].slice(0,5).map(k=>catalog[k]);
}
const entities={Aacute:'Á',Atilde:'Ã',Ccedil:'Ç',Eacute:'É',Ecirc:'Ê',Iacute:'Í',Oacute:'Ó',Otilde:'Õ',Uacute:'Ú',agrave:'à',acirc:'â',auml:'ä',ograve:'ò',ldquo:'“',rdquo:'”',lsquo:'‘',rsquo:'’',shy:'',amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',ordm:'º',ordf:'ª',aacute:'á',atilde:'ã',ccedil:'ç',eacute:'é',ecirc:'ê',oacute:'ó',otilde:'õ',iacute:'í',uacute:'ú',ndash:'–',mdash:'—'};
export function htmlToText(html){return String(html).replace(/<!--[\s\S]*?-->/g,' ').replace(/<(script|style|noscript|template|svg)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ').replace(/<[^>]*>/g,' ').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(m,k)=>{if(k[0]==='#'){const n=k[1].toLowerCase()==='x'?parseInt(k.slice(2),16):Number(k.slice(1));return n>0&&n<=0x10ffff?String.fromCodePoint(n):' ';}return entities[k]??m;}).normalize('NFKC').replace(/\s+/g,' ').trim();}
const norm=s=>String(s||'').normalize('NFKC').replace(/\s+/g,' ').trim();
const fold=s=>norm(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
// Match the requested article, not a generic phrase occurring elsewhere in a statute.
// Keep only the article body; never treat a challenge page or neighbouring article as legislation.
export function extractLegalText(html,source){
 const plain=htmlToText(html);
 if(/JavaScript is required|verify that you're not a robot|enable javascript to continue|just a moment\.\.\./i.test(plain))return null;
 const article=source.article;
 if(!Number.isSafeInteger(article)||article<1)return null;
 const headings=[...plain.matchAll(/\bArtigo\s+(\d+)(?:\s*\.?\s*[oº°])?(?![\d-])(?=\s|$)/giu)];
 const marker=fold(source.marker);
 for(let i=0;i<headings.length;i++){
  const h=headings[i];if(Number(h[1])!==article)continue;
  const body=plain.slice(h.index+h[0].length,headings[i+1]?.index??plain.length).trim();
  const normalized=fold(body);
  // Accept current and pre-orthographic spelling of objecto, but do not modify quoted text.
  if(!normalized.includes(marker)&&!normalized.includes(marker.replace('objecto','objeto')))continue;
  if(body.length<180)continue;
  const excerpt=body.slice(0,4200).split(/A versão consolidada não tem valor legal|A presente versão consolidada|Partilhar nas redes sociais|Artigo seguinte|Artigo anterior/i)[0].trim();
  if(excerpt.length>=180)return h[0]+' '+excerpt;
 }
 return null;
}
async function retrieveOne(source,fetcher){
 const checkedAt=new Date().toISOString();let reason='network_or_timeout';
 try{
  const response=await fetcher(source.url,{redirect:'manual',headers:{Accept:'text/html','Accept-Language':'pt-PT,pt;q=0.9'},signal:AbortSignal.timeout(6500)});
  // Allow same approved host redirects only; reject cross-host redirects and unexpected content.
  let final=response;
  if(response.status>=300&&response.status<400){reason='redirect_rejected';const next=new URL(response.headers.get('location')||'',source.url);if(next.protocol!=='https:'||next.hostname!==new URL(source.url).hostname||next.username||next.password||next.href===source.url)throw Error();try{await response.body?.cancel();}catch{}reason='network_or_timeout';final=await fetcher(next.href,{redirect:'error',headers:{Accept:'text/html','Accept-Language':'pt-PT,pt;q=0.9'},signal:AbortSignal.timeout(4500)});}
  if(!final.ok){reason='http_'+final.status;try{await final.body?.cancel();}catch{}throw Error();}if(!String(final.headers.get('content-type')).includes('text/html')){reason='unexpected_content';try{await final.body?.cancel();}catch{}throw Error();}
  const reader=final.body.getReader(),chunks=[];let size=0,html='';
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>3000000){reason='response_too_large';throw Error();}chunks.push(value);}const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}const charset=String(final.headers.get('content-type')).match(/charset\s*=\s*["']?([\w-]+)/i)?.[1]||new TextDecoder().decode(bytes.subarray(0,2048)).match(/charset\s*=\s*["']?([\w-]+)/i)?.[1]||'utf-8';html=new TextDecoder(/^(?:iso-8859-1|windows-1252|latin1)$/i.test(charset)?'windows-1252':'utf-8').decode(bytes);}finally{await reader.cancel().catch(()=>{});}
  reason='text_not_verified';const plain=htmlToText(html);if(/JavaScript is required|verify that you're not a robot|enable javascript to continue/i.test(plain)){reason='interactive_access_required';throw Error();}if(source.provider==='PGDL'&&(!/vers[aã]o actualizada|vers[aã]o atualizada/i.test(plain)||/\(vers[aã]o desactualizada\)|\(vers[aã]o desatualizada\)/i.test(plain))){reason='version_not_verified';throw Error();}const excerpt=extractLegalText(html,source);if(!excerpt)throw Error();
  return {id:source.id,title:source.title,url:source.url,checkedAt,status:'retrieved',excerpt,provider:source.provider||'official',...(source.canonicalUrl?{canonicalUrl:source.canonicalUrl}:{})};
 }catch{return {id:source.id,title:source.title,url:source.url,checkedAt,status:'unavailable',reason};}
}
async function retrieve(source,fetcher){
 const primary=await retrieveOne(source,fetcher);
 if(primary.status==='retrieved'||!Object.hasOwn(alternatives,source.id))return primary;
 const fallback=await retrieveOne({...source,url:alternatives[source.id],canonicalUrl:source.url,provider:'PGDL',title:source.title+' (base legislativa PGDL)'},fetcher);
 if(fallback.status==='retrieved')return fallback;
 return {...primary,alternativeReason:fallback.reason};
}
export async function researchLegislation(jurisdiction,category,text,fetcher=fetch){return Promise.all(selectedSources(jurisdiction,category,text).map(s=>retrieve(s,fetcher)));}
export function verifyLegalReferences(items,sources){const map=new Map(sources.filter(s=>s.status==='retrieved').map(s=>[s.id,s]));return (Array.isArray(items)?items:[]).slice(0,12).flatMap(item=>{const s=map.get(item?.sourceId),quote=norm(item?.quote);if(!s||quote.length<20||quote.length>500||!norm(s.excerpt).includes(quote)||typeof item.relevance!=='string')return [];return [{sourceId:s.id,title:s.title,url:s.url,checkedAt:s.checkedAt,provider:s.provider||'official',...(s.canonicalUrl?{canonicalUrl:s.canonicalUrl}:{}),quote:item.quote,contractQuote:typeof item.contractQuote==='string'?item.contractQuote:'',relevance:item.relevance}];});}

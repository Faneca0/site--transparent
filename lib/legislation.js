// Public, allowlisted legislation. Never send the contract, question or user data to these hosts.
const DR='https://diariodarepublica.pt/dr/legislacao-consolidada/';
const entry=(id,title,path,marker)=>({id,title,url:DR+path,marker});
const catalog={
 terms19:entry('PT-446-19','Decreto-Lei 446/85 — artigo 19.º','decreto-lei/1985-34436475-175576078','São proibidas'),
 terms22:entry('PT-446-22','Decreto-Lei 446/85 — artigo 22.º','decreto-lei/1985-34436475-58829481','São proibidas, consoante o quadro negocial padronizado'),
 distance:entry('PT-24-10','Decreto-Lei 24/2014 — artigo 10.º','decreto-lei/2014-73222992-208203239','O consumidor tem o direito de resolver o contrato'),
 telecom:entry('PT-16-133','Lei 16/2022 — artigo 133.º','lei/2022-187527517-187528680','não pode exigir ao consumidor titular do contrato'),
 rental:entry('PT-CC-1098','Código Civil — artigo 1098.º','decreto-lei/1966-34509075-122540652','O arrendatário pode impedir a renovação automática'),
 employment:entry('PT-CT-106','Código do Trabalho — artigo 106.º','lei/2009-34546475-211390873','O empregador deve prestar ao trabalhador'),
 credit:entry('PT-133-19','Decreto-Lei 133/2009 — artigo 19.º','decreto-lei/2009-34518975-141458692','O consumidor tem o direito de, a todo o tempo'),
 insurance:entry('PT-72-18','Decreto-Lei 72/2008 — artigo 18.º','decreto-lei/2008-34457275-44946875','cabe ao segurador prestar todos os esclarecimentos exigíveis'),
 eu:{id:'EU-93-13',title:'Diretiva 93/13/CEE — cláusulas abusivas',url:'https://eur-lex.europa.eu/legal-content/PT/TXT/HTML/?uri=CELEX:31993L0013',marker:'Uma cláusula contratual que não tenha sido objecto'}
};
export function selectedSources(jurisdiction,category,text=''){
 if(!['PT','ES','FR','DE','IT'].includes(jurisdiction))return [];
 if(jurisdiction!=='PT')return [catalog.eu];
 const keys=category==='employment'?['employment']:category==='business'?['terms19']:['terms19','terms22','eu'];
 if(['telecom','rental','credit','insurance'].includes(category))keys.unshift(category);
 if(category==='auto'){if(/fideliza[cç][aã]o|telecom|fibra/i.test(text))keys.unshift('telecom');else if(/arrendamento|senhorio/i.test(text))keys.unshift('rental');else if(/contrato de trabalho|empregador/i.test(text))return [catalog.employment];else if(/taeg|cr[eé]dito ao consumo/i.test(text))keys.unshift('credit');}
 if(!['employment','business','rental','credit','insurance'].includes(category)&&/dist[aâ]ncia|online|fora do estabelecimento|internet|direito de livre resolu[cç][aã]o/i.test(text))keys.push('distance');
 return [...new Set(keys)].slice(0,5).map(k=>catalog[k]);
}
const entities={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',ordm:'º',ordf:'ª',aacute:'á',atilde:'ã',ccedil:'ç',eacute:'é',ecirc:'ê',oacute:'ó',otilde:'õ',iacute:'í',uacute:'ú',ndash:'–',mdash:'—'};
export function htmlToText(html){return String(html).replace(/<!--[\s\S]*?-->/g,' ').replace(/<(script|style|noscript|template|svg)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ').replace(/<[^>]*>/g,' ').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(m,k)=>{if(k[0]==='#'){const n=k[1].toLowerCase()==='x'?parseInt(k.slice(2),16):Number(k.slice(1));return n>0&&n<=0x10ffff?String.fromCodePoint(n):' ';}return entities[k]??m;}).normalize('NFKC').replace(/\s+/g,' ').trim();}
const norm=s=>String(s||'').normalize('NFKC').replace(/\s+/g,' ').trim();
const fold=s=>norm(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
export function extractLegalText(html,source){
 const plain=htmlToText(html), marker=fold(source.marker), folded=fold(plain);const i=folded.indexOf(marker);
 if(i<0)return null;
 // Find the matching marker in normalized text without relying on HTML layout.
 const pattern=new RegExp(source.marker.split(/\s+/).map(w=>w.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&')).join('\\s+'),'iu');
 const match=pattern.exec(plain);if(!match)return null;
 const begin=Math.max(0,match.index-(source.id==='EU-93-13'?80:250));
 let excerpt=plain.slice(begin,match.index+4200);
 const stop=excerpt.search(/A versão consolidada não tem valor legal|A presente versão consolidada|Partilhar nas redes sociais|Artigo seguinte|Artigo anterior/i);
 if(stop>match.index-begin+source.marker.length+80)excerpt=excerpt.slice(0,stop);
 return excerpt.length>=220?excerpt.trim():null;
}
async function retrieve(source,fetcher){
 const checkedAt=new Date().toISOString();let reason='network_or_timeout';
 try{
  const response=await fetcher(source.url,{redirect:'manual',headers:{Accept:'text/html','Accept-Language':'pt-PT,pt;q=0.9'},signal:AbortSignal.timeout(6500)});
  // Allow same approved host redirects only; reject cross-host redirects and unexpected content.
  let final=response;
  if(response.status>=300&&response.status<400){reason='redirect_rejected';const next=new URL(response.headers.get('location')||'',source.url);if(next.protocol!=='https:'||next.hostname!==new URL(source.url).hostname||next.username||next.password||next.href===source.url)throw Error();try{await response.body?.cancel();}catch{}reason='network_or_timeout';final=await fetcher(next.href,{redirect:'error',headers:{Accept:'text/html','Accept-Language':'pt-PT,pt;q=0.9'},signal:AbortSignal.timeout(4500)});}
  if(!final.ok){reason='http_'+final.status;try{await final.body?.cancel();}catch{}throw Error();}if(!String(final.headers.get('content-type')).includes('text/html')){reason='unexpected_content';try{await final.body?.cancel();}catch{}throw Error();}
  const reader=final.body.getReader(),decoder=new TextDecoder();let size=0,html='';
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>3000000){reason='response_too_large';throw Error();}html+=decoder.decode(value,{stream:true});}html+=decoder.decode();}finally{await reader.cancel().catch(()=>{});}
  reason='text_not_verified';const excerpt=extractLegalText(html,source);if(!excerpt)throw Error();
  return {id:source.id,title:source.title,url:source.url,checkedAt,status:'retrieved',excerpt};
 }catch{return {id:source.id,title:source.title,url:source.url,checkedAt,status:'unavailable',reason};}
}
export async function researchLegislation(jurisdiction,category,text,fetcher=fetch){return Promise.all(selectedSources(jurisdiction,category,text).map(s=>retrieve(s,fetcher)));}
export function verifyLegalReferences(items,sources){const map=new Map(sources.filter(s=>s.status==='retrieved').map(s=>[s.id,s]));return (Array.isArray(items)?items:[]).slice(0,12).flatMap(item=>{const s=map.get(item?.sourceId),quote=norm(item?.quote);if(!s||quote.length<20||quote.length>500||!norm(s.excerpt).includes(quote)||typeof item.relevance!=='string')return [];return [{sourceId:s.id,title:s.title,url:s.url,checkedAt:s.checkedAt,quote:item.quote,contractQuote:typeof item.contractQuote==='string'?item.contractQuote:'',relevance:item.relevance}];});}

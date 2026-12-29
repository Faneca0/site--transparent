export const CAMPAIGN_SOURCES=Object.freeze(['google','bing','instagram','facebook','tiktok','whatsapp','linkedin','youtube']);
export const CAMPAIGN_PAGES=Object.freeze(['/','/analisar.html','/planos.html','/contratos.html','/viagens.html','/planeador-viagem.html','/ferramentas.html','/decisao.html']);
export function campaignLink(source,path){
 if(!CAMPAIGN_SOURCES.includes(source)||!CAMPAIGN_PAGES.includes(path))return null;
 const url=new URL(path,'https://transparent.bond');
 url.searchParams.set('utm_source',source);
 return url.href;
}


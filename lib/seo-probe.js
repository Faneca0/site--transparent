// Fixed public URLs only. No contracts, identifiers, private API calls or external submissions.
export const ORIGIN='https://transparent.bond';
export const PUBLIC_PATHS=Object.freeze(['/','/analisar.html','/planos.html','/como-funciona.html','/contratos.html','/exemplo.html','/ajuda.html','/privacidade.html','/termos.html',...['arrendamento','compra-automovel','credito','seguros','telecomunicacoes','trabalho','energia','ginasio','servicos','empresarial'].map(x=>'/contratos/'+x+'.html'),...["/poupar.html","/cancelar.html","/sms.html","/cartas.html","/auto.html","/simuladores.html","/guias.html","/guias/cancelar-telecomunicacoes.html","/guias/importar-carro-alemanha.html","/guias/calcular-isv.html","/guias/legalizar-carro-importado.html","/guias/comprar-carro-usado.html","/guias/reclamar-fatura-eletricidade.html","/guias/sms-burla.html","/guias/burlas-mb-way.html","/guias/cancelar-subscricoes.html","/guias/fidelizacao.html","/guias/direitos-consumidor.html","/guias/poupanca-domestica.html","/radar-contratos.html","/diagnostico.html","/radar-burlas.html","/direitos.html","/viagens.html"]]);
export function checkSitemap(xml){
 const urls=[...String(xml).matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map(m=>m[1]);
 const expected=PUBLIC_PATHS.map(p=>ORIGIN+p);
 return urls.length===expected.length&&new Set(urls).size===urls.length&&expected.every(u=>urls.includes(u));
}
export function checkPublicHtml(path,html,headers={}){
 const errors=[],head=String(html).split(/<\/head>/i)[0],url=ORIGIN+path;
 if(!PUBLIC_PATHS.includes(path))return ['unknown_route'];
 if(!head.includes('<link rel="canonical" href="'+url+'">'))errors.push('canonical');
 if(!/<title>[^<]+<\/title>/i.test(head))errors.push('title');
 if(!/<meta name="description" content="[^"]+">/i.test(head))errors.push('description');
 if(/noindex/i.test(headers.robots||'')||/<meta\s+name="(?:robots|googlebot)"[^>]*noindex/i.test(head))errors.push('noindex');
 for(const k of ['title','description','image','image:alt'])if(!head.includes('name="twitter:'+k+'"'))errors.push('twitter:'+k);
 if(!head.includes('<meta property="og:url" content="'+url+'">'))errors.push('og:url');
 return errors;
}
export async function inspectPublicSite(fetcher=fetch){
 const checkedAt=new Date().toISOString();
 async function get(path){const r=await fetcher(ORIGIN+path,{redirect:'manual',signal:AbortSignal.timeout(10000),headers:{Accept:'text/html, application/xml, text/plain, image/png'}});if(r.status!==200){try{await r.body?.cancel();}catch{}return {status:r.status};}return r;}
 async function check(path,kind){try{const r=await get(path);if(r.status!==200)return {path,ok:false,errors:['http_'+r.status]};const type=r.headers.get('content-type')||'';let errors=[];
 if(kind==='image'){if(!type.includes('image/png'))errors.push('content_type');try{await r.body?.cancel();}catch{}}
 else{const body=await r.text();if(kind==='sitemap'){if(!checkSitemap(body))errors.push('sitemap_urls');if(!/xml/i.test(type))errors.push('content_type');}
 else if(kind==='robots'){if(!body.includes('Sitemap: '+ORIGIN+'/sitemap.xml')||!body.includes('Disallow: /api/'))errors.push('robots_rules');if(!/text\/plain/i.test(type))errors.push('content_type');}
 else{if(!/text\/html/i.test(type))errors.push('content_type');errors.push(...checkPublicHtml(path,body,{robots:r.headers.get('x-robots-tag')}));}}
 return {path,ok:errors.length===0,errors};}catch{return {path,ok:false,errors:['network_or_timeout']};}}
 const work=[['/robots.txt','robots'],['/sitemap.xml','sitemap'],['/assets/logo-v51.png','image'],...PUBLIC_PATHS.map(p=>[p,'html'])];
 const checks=[];for(let i=0;i<work.length;i+=4)checks.push(...await Promise.all(work.slice(i,i+4).map(([p,k])=>check(p,k))));
 return {checkedAt,ok:checks.every(x=>x.ok),checks,indexingVerified:false};
}


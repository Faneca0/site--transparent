import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {PAGES} from '../lib/metrics.js';
test('each public route has canonical URL and metrics script, and sitemap excludes private pages',async()=>{const sitemap=await readFile('sitemap.xml','utf8');for(const path of PAGES){const html=await readFile(path==='/'?'index.html':path.slice(1),'utf8');assert.ok(sitemap.includes('<loc>https://transparent.bond'+path+'</loc>'),path);assert.ok(html.includes('rel="canonical" href="https://transparent.bond'+path+'"'),path);assert.ok(html.includes('/assets/metrics.js'),path);if(path.startsWith('/contratos/'))assert.ok(html.includes('Checklist antes de assinar'),path);}assert.ok(!sitemap.includes('/admin.html'));assert.ok(!sitemap.includes('/analise_sucesso'));});
import {campaignLink,CAMPAIGN_SOURCES,CAMPAIGN_PAGES} from '../assets/campaign-links.js';
test('all public structured data matches the canonical URL and does not invent reviews or offers',async()=>{for(const path of PAGES){const html=await readFile(path==='/'?'index.html':path.slice(1),'utf8');const match=html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/);assert.ok(match,path);const data=JSON.parse(match[1]);const page=data['@graph'].find(x=>['WebPage','CollectionPage','Article'].includes(x['@type']));assert.ok(page,path);assert.equal(page.url,'https://transparent.bond'+path);assert.ok(!html.includes('"aggregateRating"'));assert.ok(!html.includes('"offers"'));if(path.startsWith('/contratos/')){const breadcrumb=data['@graph'].find(x=>x['@type']==='BreadcrumbList');assert.equal(breadcrumb.itemListElement.at(-1).item,page.url);}}});
test('campaign links only permit known pages and channel labels',()=>{for(const s of CAMPAIGN_SOURCES)for(const p of CAMPAIGN_PAGES)assert.equal(campaignLink(s,p),'https://transparent.bond'+p+'?utm_source='+s);assert.equal(campaignLink('private@example.com','/'),null);assert.equal(campaignLink('instagram','//evil.example'),null);assert.equal(campaignLink('instagram','/admin.html'),null);});

test('all public pages have unique titles and descriptions, consistent social metadata and a public sitemap',async()=>{
 const titles=new Set(),descriptions=new Set(),sitemap=await readFile('sitemap.xml','utf8');
 const urls=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);assert.deepEqual(urls.sort(),PAGES.map(p=>'https://transparent.bond'+p).sort());
 for(const p of PAGES){const html=await readFile(p==='/'?'index.html':p.slice(1),'utf8'),head=html.split('</head>')[0];const title=head.match(/<title>([^<]+)<\/title>/)?.[1],desc=head.match(/<meta name="description" content="([^"]+)">/)?.[1];assert.ok(title&&desc,p);assert.ok(!titles.has(title),p+' duplicate title');assert.ok(!descriptions.has(desc),p+' duplicate description');titles.add(title);descriptions.add(desc);assert.ok(!/<meta name="robots"[^>]*noindex/i.test(head),p);for(const [k,v] of [['title',title],['description',desc],['image','https://transparent.bond/assets/'+(['/','/ferramentas.html','/planos.html','/exemplo.html','/comparar-fatura.html','/decisao.html','/preparar-contrato.html','/negociar-auto.html','/viagens.html'].includes(p)?'social-preview-v1.png':'logo-v51.png')]]){assert.ok(head.includes('<meta name="twitter:'+k+'" content="'+v+'">'),p+' twitter '+k);assert.ok(head.includes('<meta property="og:'+k+'" content="'+v+'">'),p+' og '+k);}assert.ok(head.includes('og:image:alt'),p);assert.ok(head.includes('twitter:image:alt'),p);}
});
test('private HTML is explicitly noindex and not cached; robots allows crawlers to see noindex',async()=>{
 const robots=await readFile('robots.txt','utf8'),config=JSON.parse(await readFile('vercel.json','utf8'));assert.match(robots,/Disallow: \/api\//);for(const path of ['/admin.html','/analise_sucesso_1874387298.html']){assert.ok(!robots.includes('Disallow: '+path));const html=await readFile(path.slice(1),'utf8');assert.match(html,/<meta name="robots" content="noindex,nofollow">/);const h=config.headers.find(x=>x.source===path).headers;assert.ok(h.some(x=>x.key==='X-Robots-Tag'&&x.value.includes('noindex')));assert.ok(h.some(x=>x.key==='Cache-Control'&&x.value.includes('no-store')));}
});


test('home identifies the brand and campaign landings have correct structured breadcrumb and large preview',async()=>{
 const home=await readFile('index.html','utf8'),g=JSON.parse(home.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])['@graph'];
 assert.equal(g.find(x=>x['@type']==='Organization').url,'https://transparent.bond/');
 for(const f of ['comparar-fatura.html','decisao.html','preparar-contrato.html','negociar-auto.html','viagens.html']){
  const html=await readFile(f,'utf8'),graph=JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])['@graph'];
  assert.equal(graph.find(x=>x['@type']==='BreadcrumbList').itemListElement.at(-1).item,'https://transparent.bond/'+f);
  assert.match(html,/twitter:card" content="summary_large_image"/);
 }
 const png=await readFile('assets/social-preview-v1.png');assert.equal(png.readUInt32BE(16),1200);assert.equal(png.readUInt32BE(20),630);
});

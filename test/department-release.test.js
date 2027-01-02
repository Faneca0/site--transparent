import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
const config=JSON.parse(read('vercel.json','utf8'));
const areas={travel:['travel.html','voos.html','explorar-viagens.html','ferramentas-viagem.html'],auto:['auto-portal.html'],contracts:['contracts-portal.html'],consumer:['consumer-portal.html']};
const rules=(host,kind='redirects')=>config[kind].filter(r=>r.has?.some(h=>h.type==='host'&&h.value===host));
test('the four public departments route to their own canonical pages; old URLs remain on apex',()=>{
 const home=read('index.html','utf8');for(const [area,pages] of Object.entries(areas)){
  const host=area+'.transparent.bond';assert.ok(home.includes(`https://${host}/`));assert.ok(rules(host).some(r=>r.source==='/'&&r.destination==='/'+pages[0]&&r.permanent));
  const fallback=rules(host).find(r=>r.source.startsWith('/:path('));assert.ok(fallback);assert.equal(fallback.destination,'https://transparent.bond/:path');
  for(const path of pages){assert.ok(fallback.source.includes(path.replace('.','\\.')+'$'));assert.ok(rules('transparent.bond').some(r=>r.source==='/'+path&&r.destination===`https://${host}/${path}`));}
  assert.ok(rules(host).some(r=>r.source==='/api/:path*'&&r.destination==='/portal-api-unavailable.html'));
 }
 assert.equal([...read('sitemap.xml','utf8').matchAll(/<loc>/g)].length,59);
 assert.equal(config.redirects.find(r=>r.source==='/auto').destination,'/auto.html');
});
test('each public department has its own crawlable canonical URLs and sitemap, with private routes still noindex',()=>{
 for(const [area,pages] of Object.entries(areas)){
  const host=area+'.transparent.bond';const xml=read(`sitemap-${area}.xml`,'utf8');assert.deepEqual([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]),pages.map(f=>`https://${host}/${f}`));
  assert.match(read(`robots-${area}.txt`,'utf8'),/Disallow: \/api\//);assert.ok(read(`robots-${area}.txt`,'utf8').includes(`Sitemap: https://${host}/sitemap-${area}.xml`));
  assert.ok(!rules(host,'headers').some(r=>r.headers.some(h=>h.key==='X-Robots-Tag'&&h.value.includes('noindex'))));
  for(const f of pages){const html=read(f,'utf8');assert.match(html,/<meta name="robots" content="index,follow">/);assert.ok(html.includes(`rel="canonical" href="https://${host}/${f}"`));assert.ok(html.includes(`property="og:url" content="https://${host}/${f}"`));assert.match(html,/twitter:card/);}
 }
 assert.ok(config.headers.some(r=>r.source==='/api/(.*)'&&r.headers.some(h=>h.key==='X-Robots-Tag'&&h.value.includes('noindex'))));
});
test('department navigation preserves campaign fields; standalone Travel is not enabled for real purchases',()=>{
 const js=read('assets/department-v1.js','utf8');assert.ok(js.includes('utm_source'));assert.ok(js.includes('linkURL(new URL(path,apex).href,lang,true)'));
 const api=read('api/status.js','utf8'),webhook=read('api/stripe-webhook.js','utf8');assert.ok(api.includes("if(process.env.VERCEL_ENV==='preview')"));assert.ok(webhook.includes("process.env.VERCEL_ENV==='preview'&&!live"));
 assert.ok(!/Por mais 6\s*€|For €6 more|Por 6\s*€\s*más/i.test(read('planos.html','utf8')+read('assets/upgrade.js','utf8')));
});

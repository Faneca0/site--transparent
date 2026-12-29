import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PAGES,metricFields} from '../lib/metrics.js';
import {prompt,assist} from '../lib/workspace-assistant.js';
const pages=['apoios','casa','comparar-fatura','decisao','energia','familia','ferramentas','fiscalidade','garantias','negociar-auto','negocio','planeador-viagem','preparar-contrato','reparar','trabalho','vida'];
test('new public pages have distinct SEO and aggregate-only metric fields',()=>{
 const sitemap=readFileSync('sitemap.xml','utf8'),titles=new Set(),desc=new Set();
 for(const slug of pages){let path='/'+slug+'.html',html=readFileSync(slug+'.html','utf8');
  assert.ok(PAGES.includes(path));assert.ok(sitemap.includes('<loc>https://transparent.bond'+path+'</loc>'));
  const title=html.match(/<title>(.*?)<\/title>/)[1],description=html.match(/<meta name="description" content="([^"]+)"/)[1];
  assert.ok(!titles.has(title)&&!desc.has(description));titles.add(title);desc.add(description);
  assert.ok(html.includes('rel="canonical" href="https://transparent.bond'+path+'"'));
  const structured=JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
  assert.equal(structured['@graph'][0].url,'https://transparent.bond'+path);
  assert.equal(metricFields({event:'resource_used',page:path,source:'direct',text:'private'}),null);
  assert.deepEqual(metricFields({event:'resource_used',page:path,source:'direct'}),['event:resource_used','resource:'+path]);
 }
});
test('new premium tasks use a fresh current case, reject missing consent',()=>{
 for(const task of ['travelplan','decision']){
 const input={task,text:'CURRENT_CASE_DATA',lang:'pt',consent:true},m=prompt(input);
 assert.match(m[0].content,/previous reports/);assert.match(m[0].content,/Do not invent|do not.*invent/i);
 assert.ok(!m[0].content.includes(input.text));assert.equal(JSON.parse(m[1].content).passage,input.text);
 assert.throws(()=>prompt({...input,consent:false}));assert.throws(()=>prompt({...input,history:'another case'}));
 }
});
test('unpaid requests for new premium tasks never reach AI',async t=>{
 let calls=0;t.mock.method(globalThis,'fetch',async()=>{calls++;throw Error('unexpected network')});
 for(const task of ['travelplan','decision']){let res={code:200,setHeader(){},status(n){this.code=n;return this},json(b){this.body=b;return this}};
 await assist({method:'POST',headers:{origin:process.env.SITE_URL||'https://transparent.bond','sec-fetch-site':'same-origin'},body:{task,text:'test',lang:'pt',consent:true}},res);assert.ok([402,403].includes(res.code));}
 assert.equal(calls,0);
});

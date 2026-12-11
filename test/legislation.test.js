import test from 'node:test';
import assert from 'node:assert/strict';
import {selectedSources,extractLegalText,researchLegislation,verifyLegalReferences} from '../lib/legislation.js';
const source=selectedSources('PT','rental')[0];
const paragraph='O arrendatário pode impedir a renovação automática do contrato mediante comunicação ao senhorio com a antecedência mínima seguinte: a) 120 dias, se o prazo de duração inicial do contrato ou da sua renovação for igual ou superior a seis anos; b) 90 dias, se o prazo de duração inicial do contrato ou da sua renovação for igual ou superior a um ano e inferior a seis anos.';
const html='<html><body><script>hidden test content</script><h1>Artigo 1098.º</h1><p>'+paragraph+'</p></body></html>';
test('selects Portuguese sector articles, not unverified foreign law',()=>{assert.equal(source.id,'PT-CC-1098');assert.equal(selectedSources('unknown','rental').length,0);assert.equal(selectedSources('ES','rental')[0].id,'EU-93-13');});
test('extracts legislative text and rejects unrelated pages',()=>{assert.ok(extractLegalText(html,source).includes(paragraph));assert.ok(!extractLegalText(html,source).includes('hidden test content'));assert.equal(extractLegalText('<html>Access denied</html>',source),null);});
test('retrieves approved URLs without sending contract content',async()=>{const privateText='PRIVATE CONTRACT '+paragraph;const calls=[];const results=await researchLegislation('PT','rental',privateText,async(url,options)=>{calls.push({url,options});return new Response(html,{headers:{'content-type':'text/html'}});});assert.equal(results[0].status,'retrieved');assert.ok(results.slice(1).every(x=>x.status==='unavailable'));assert.ok(calls.every(x=>!x.url.includes('PRIVATE')&&!x.options.body));});
test('rejects invented quotations and unverified sources',()=>{const sources=[{...source,status:'retrieved',excerpt:paragraph,checkedAt:'2026-12-08'}];const items=[{sourceId:source.id,quote:'O arrendatário pode impedir a renovação automática do contrato',relevance:'Review notice.'},{sourceId:source.id,quote:'A fictional quotation never found in the official text.',relevance:'Wrong.'},{sourceId:'fake',quote:paragraph,relevance:'Wrong.'}];assert.equal(verifyLegalReferences(items,sources).length,1);});
test('fails closed if source redirects to another host',async()=>{const results=await researchLegislation('PT','employment','contract',async()=>new Response(null,{status:302,headers:{location:'https://example.com'}}));assert.equal(results[0].status,'unavailable');});

test('unavailable sources distinguish HTTP errors, unexpected content and unverified text without leaking request data',async()=>{for(const [factory,reason] of [[()=>new Response('',{status:403}),'http_403'],[()=>new Response('not html',{headers:{'content-type':'text/plain'}}),'unexpected_content'],[()=>new Response('<html>Access denied</html>',{headers:{'content-type':'text/html'}}),'text_not_verified'],[()=>{throw Error('private data')},'network_or_timeout']]){const rows=await researchLegislation('PT','employment','private contract',async()=>factory());assert.equal(rows[0].reason,reason);assert.ok(!JSON.stringify(rows).includes('private'));}});

test('article extraction rejects adjacent articles and interactive access pages',()=>{
 assert.equal(extractLegalText('<h1>Artigo 1097.º</h1><p>'+paragraph+'</p>',source),null);
 assert.equal(extractLegalText('<h1>JavaScript is required</h1>'+html,source),null);
 const excerpt=extractLegalText(html+'<h2>Artigo 1099.º</h2><p>Unrelated neighbouring article</p>',source);
 assert.ok(excerpt.includes(paragraph));assert.ok(!excerpt.includes('Unrelated neighbouring article'));
});
test('PGDL fallback is limited to fixed URLs, current-version marker and the requested article',async()=>{
 const calls=[];const rows=await researchLegislation('PT','rental','private contract',async url=>{
  calls.push(url);
  if(url.includes('pgdlisboa.pt')&&url.includes('775A1095'))return new Response('<h1>versão actualizada</h1>'+html,{headers:{'content-type':'text/html'}});
  return new Response('JavaScript is required',{headers:{'content-type':'text/html'}});
 });
 assert.equal(rows[0].status,'retrieved');assert.equal(rows[0].provider,'PGDL');assert.equal(rows[0].canonicalUrl,source.url);assert.ok(rows[0].url.includes('pgdlisboa.pt'));assert.ok(calls.every(u=>!u.includes('private')));
 const bad=await researchLegislation('PT','rental','',async url=>new Response(url.includes('pgdlisboa.pt')?html:'JavaScript is required',{headers:{'content-type':'text/html'}}));
 assert.equal(bad[0].status,'unavailable');assert.equal(bad[0].alternativeReason,'version_not_verified');
});
test('foreign employment and business contracts do not default to the consumer directive',()=>{assert.deepEqual(selectedSources('FR','employment'),[]);assert.deepEqual(selectedSources('ES','business'),[]);});

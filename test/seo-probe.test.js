import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PUBLIC_PATHS,ORIGIN,checkSitemap,checkPublicHtml,inspectPublicSite} from '../lib/seo-probe.js';
import {PAGES} from '../lib/metrics.js';
test('probe scope matches all public routes and refuses unexpected sitemap URLs',async()=>{
 assert.deepEqual(PUBLIC_PATHS,PAGES);
 const xml=await readFile('sitemap.xml','utf8');assert.equal(checkSitemap(xml),true);assert.equal(checkSitemap(xml.replace('</urlset>','<url><loc>'+ORIGIN+'/admin.html</loc></url></urlset>')),false);
});
test('public probe detects noindex, canonical errors and missing sharing metadata',async()=>{
 const html=await readFile('index.html','utf8');
 assert.deepEqual(checkPublicHtml('/',html),[]);
 assert.ok(checkPublicHtml('/',html,{robots:'noindex'}).includes('noindex'));
 assert.ok(checkPublicHtml('/planos.html',html).includes('canonical'));
 assert.deepEqual(checkPublicHtml('/admin.html',html),['unknown_route']);
});
test('HTTP probe requests only fixed public resources and never claims index status',async()=>{
 const urls=[];const d=await inspectPublicSite(async(url,opts)=>{urls.push(url);assert.equal(opts.redirect,'manual');return new Response('',{status:503});});
 assert.equal(urls.length,PUBLIC_PATHS.length+3);assert.ok(urls.every(u=>u.startsWith(ORIGIN+'/')&&!u.includes('/api/')&&!u.includes('admin.html')));assert.equal(d.ok,false);assert.equal(d.indexingVerified,false);assert.ok(d.checks.every(c=>c.errors[0]==='http_503'));
});


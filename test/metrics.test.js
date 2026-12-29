import test from 'node:test';import assert from 'node:assert/strict';import {metricFields,metricMode} from '../lib/metrics.js';
test('metrics allow only fixed categories and never raw URLs, identifiers or documents',()=>{assert.deepEqual(metricFields({event:'page',page:'/',source:'google'}),['page:/','source:google']);assert.deepEqual(metricFields({event:'free_analysis',page:'/analisar.html',source:'direct'}),['event:free_analysis']);for(const b of [{event:'page',page:'/admin.html',source:'direct'},{event:'page',page:'/',source:'person@example.com'},{event:'page',page:'/?private=true',source:'google'},{event:'page',page:'/',source:'direct',text:'private'},{event:'checkout_open',page:'/',source:'direct'}])assert.equal(metricFields(b),null);assert.equal(metricMode({VERCEL_ENV:'production'}),'live');assert.equal(metricMode({VERCEL_ENV:'preview'}),'test');});
import {metricSource} from '../assets/metric-source.js';
test('campaign sources are allowlisted; internal visits and shortened social referrals are classified without sending URLs',()=>{
 const origin='https://transparent.bond';
 assert.equal(metricSource('?utm_source=youtube','',origin),'youtube');
 assert.deepEqual(metricFields({event:'page',page:'/viagens.html',source:'youtube'}),['page:/viagens.html','source:youtube']);
 assert.equal(metricSource('?utm_source=Instagram','',origin),'instagram');
 assert.equal(metricSource('?utm_source=private@example.com','',origin),'direct');
 assert.equal(metricSource('','https://transparent.bond/planos.html?secret=private',origin),'internal');
 assert.equal(metricSource('','https://wa.me/12345',origin),'whatsapp');
 assert.equal(metricSource('','https://google.pt.evil.example/search',origin),'other');
 assert.equal(metricSource('','https://www.google.pt/search?q=private',origin),'google');
 assert.deepEqual(metricFields({event:'page',page:'/',source:'internal'}),['page:/','source:internal']);
});

test('resource and plan counters are restricted to allowlisted pages',()=>{assert.deepEqual(metricFields({event:'resource_used',page:'/simuladores.html',source:'direct'}),['event:resource_used','resource:/simuladores.html']);assert.deepEqual(metricFields({event:'plan_click',page:'/guias.html',source:'internal'}),['event:plan_click','plan_from:/guias.html']);assert.equal(metricFields({event:'resource_used',page:'/admin.html',source:'direct'}),null);assert.equal(metricFields({event:'resource_used',page:'/sms.html?text=private',source:'direct'}),null);assert.equal(metricFields({event:'resource_used',page:'/sms.html',source:'direct',text:'private'}),null);});


test('travel metrics never accept form values',()=>{assert.deepEqual(metricFields({event:'resource_used',page:'/viagens.html',source:'direct'}),['event:resource_used','resource:/viagens.html']);assert.equal(metricFields({event:'resource_used',page:'/viagens.html',source:'direct',destination:'PT'}),null);});

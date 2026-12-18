import test from 'node:test';
import assert from 'node:assert/strict';
import {publicPage,canStripQuery,readPreference} from '../assets/metricool.js';
test('external analytics is restricted to public informational pages',()=>{for(const p of ['/', '/index.html','/contratos/trabalho.html','/privacidade.html'])assert.equal(publicPage(p),true);for(const p of ['/admin.html','/analisar.html','/analise_sucesso_1874387298.html','/api/checkout','/contratos/secret.html'])assert.equal(publicPage(p),false);});
test('arbitrary or sensitive query parameters prevent tracking',()=>{assert.equal(canStripQuery('?utm_source=facebook&fbclid=example'),true);assert.equal(canStripQuery('?session_id=private'),false);assert.equal(canStripQuery('?utm_source=facebook&token=private'),false);});
test('consent is explicit and expires',()=>{const now=1700000000000;assert.equal(readPreference(null,now),null);assert.equal(readPreference(JSON.stringify({value:'yes',at:now}),now),'yes');assert.equal(readPreference(JSON.stringify({value:'no',at:now}),now),'no');assert.equal(readPreference(JSON.stringify({value:'yes',at:now-181*864e5}),now),null);});

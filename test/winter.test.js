import test from 'node:test';import assert from 'node:assert/strict';import {winterSeason,WINTER_START,WINTER_END} from '../assets/winter-v568.js';import {readFileSync} from 'node:fs';
test('Christmas season expires automatically after 6 January 2027',()=>{assert.equal(winterSeason(WINTER_START-1),false);assert.equal(winterSeason(WINTER_START),true);assert.equal(winterSeason(WINTER_END-1),true);assert.equal(winterSeason(WINTER_END),false);assert.equal(winterSeason(NaN),false);});
test('Christmas lights and holly remain decorative with a seasonal greeting and motion-safe snow',()=>{
 const js=readFileSync(new URL('../assets/winter-v568.js',import.meta.url),'utf8');
 const css=readFileSync(new URL('../assets/winter-v568.css',import.meta.url),'utf8');
 assert.match(js,/festive-lights/);assert.match(js,/holly-sprig/);assert.match(js,/pinheiro\.png/);
 assert.match(js,/setAttribute\('aria-hidden','true'\)/);assert.match(js,/winter-snowfall/);assert.match(css,/winter-drift/);assert.match(css,/.winter-snowfall\{display:none;pointer-events:none/);
 assert.match(css,/pointer-events:none/);assert.match(css,/@media\(prefers-reduced-motion:no-preference\)/);assert.match(css,/@media print/);
});
test('menu snow and festive bursts use local decorative assets',()=>{
 const js=readFileSync(new URL('../assets/winter-v568.js',import.meta.url),'utf8');
 const css=readFileSync(new URL('../assets/winter-v568.css',import.meta.url),'utf8');
 for(const name of ['winter-cap','menu-holly','year-spark']){
  assert.ok(js.includes(name));assert.ok(css.includes('.'+name));
 }
 for(const asset of ['snowbank.svg','branch-snow.svg','year-spark.svg','holly-573.svg']){
  assert.ok(css.includes('/assets/'+asset));assert.ok(readFileSync(new URL('../assets/'+asset,import.meta.url),'utf8').includes('<svg'));
 }
});

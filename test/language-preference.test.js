import test from 'node:test';import assert from 'node:assert/strict';import {resolveLanguage,preferredLanguage} from '../assets/language-preference.js';
test('first visit follows browser, including Portuguese regional settings',()=>{
 for(const l of ['pt-PT','pt-BR','pt'])assert.equal(resolveLanguage({languages:[l,'en-US']}),'pt');
 assert.equal(resolveLanguage({languages:['en-GB','pt-PT']}),'en');assert.equal(resolveLanguage({languages:['fr-FR','pt-PT']}),'pt');assert.equal(resolveLanguage({languages:['fr-FR']}),'en');
 assert.equal(resolveLanguage({languages:['es-ES'],supported:['pt','en','es']}),'es');
});
test('explicit browser link or manual preference wins and unsupported languages fall back',()=>{
 assert.equal(resolveLanguage({query:'pt',shared:'en',languages:['en-US']}),'pt');assert.equal(resolveLanguage({shared:'pt',manual:'en',languages:['en-US']}),'pt');
 assert.equal(resolveLanguage({query:'bogus',manual:'pt',languages:['en-US']}),'pt');assert.equal(resolveLanguage({query:'es',languages:['pt-PT']}),'pt');
});
test('old automatically saved English does not prevent Portuguese on a fresh preference',t=>{
 Object.defineProperty(globalThis,'localStorage',{value:{getItem:key=>key==='transparent:v2:language'?'en':null},configurable:true});t.after(()=>delete globalThis.localStorage);
 const original=Object.getOwnPropertyDescriptor(globalThis,'navigator');Object.defineProperty(globalThis,'navigator',{value:{languages:['pt-PT'],language:'pt-PT'},configurable:true});t.after(()=>Object.defineProperty(globalThis,'navigator',original));
 assert.equal(preferredLanguage(['pt','en']),'pt');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {accountMessage} from '../lib/space-identity.js';
import {deliverBoth,reminderMessage} from '../lib/space-notifications.js';
test('Account messages and reminders support all portal languages',()=>{
 for(const [lang,verify,reset,notice] of [['pt','confirmação','recuperação','prazos'],['es','confirmación','recuperación','plazos'],['en','verification','recovery','deadlines']]){
  for(const [kind,word] of [['verify',verify],['recover',reset]]){
   const {subject,text}=accountMessage(kind,lang,'sample123');
   assert.ok(text.includes(word)&&text.includes('15')&&text.includes('sample123'));
   assert.ok(!subject.includes('sample123'));
  }
  assert.ok(reminderMessage(lang)[1].includes(notice));
 }
 assert.deepEqual(reminderMessage('unknown'),reminderMessage('pt'));
});
test('A provider outage does not block the other reminder channel',async()=>{
 for(const index of [0,1]){
  const calls=[];
  await assert.rejects(deliverBoth(...[0,1].map(n=>async()=>{calls.push(n);if(n===index)throw Error('offline')})),/offline/);
  assert.deepEqual(calls,[0,1]);
 }
});

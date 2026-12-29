import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {INDEPENDENT_CASE,isolatedPrompt} from '../lib/ai-scope.js';
test('every outbound AI request uses an independent case and disables model storage',()=>{
 assert.match(INDEPENDENT_CASE,/previous reports/);
 assert.match(INDEPENDENT_CASE,/THIS request/);
 assert.equal(isolatedPrompt('Current question'),INDEPENDENT_CASE+'Current question');
 for(const path of ['lib/server.js','api/chat.js','lib/free-beta.js','lib/workspace-assistant.js']){
  const text=readFileSync(new URL('../'+path,import.meta.url),'utf8');
  assert.match(text,/isolatedPrompt\(/,path);
  assert.match(text,/store:false/,path);
  assert.ok(!text.includes('previous_response_id'),path);
 }
});

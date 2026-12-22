import test from 'node:test';
import assert from 'node:assert/strict';
import {questionMessage} from '../assets/questions.js';
import {preAnalyse} from '../assets/local.js';
test('question message uses only fixed prompts and deduplicates selected topics',()=>{
 const r=preAnalyse('O contrato de Maria tem uma renovação automática e um pagamento de 872 euros.');
 const message=questionMessage([...r.topics,'renewal','Maria','__proto__'],'pt');
 assert.match(message,/renovação/);assert.match(message,/custo total/);
 assert.doesNotMatch(message,/Maria|872|cancelar/);assert.equal(message.split('•').length,3);
});
test('empty selection and translations',()=>{
 assert.equal(questionMessage([],'pt'),'');
 assert.match(questionMessage(['notice'],'en'),/How much notice/);
 assert.match(questionMessage(['notice'],'es'),/antelación/);
});

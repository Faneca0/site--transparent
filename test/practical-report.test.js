import test from 'node:test';
import assert from 'node:assert/strict';
import {indexDocument,locateEvidence} from '../assets/evidence-reader.js';
import {buildActionPlan,buildKit,buildPendingMessage} from '../assets/premium-actions.js';
test('reader locates normalized excerpt without modifying the original',()=>{
 const source='Intro. A cobrança\n\t mensal é de 45\u00a0€. Fim.',index=indexDocument(source);
 const bounds=locateEvidence(index,'A cobrança mensal é de 45 €.');
 assert.ok(bounds);assert.equal(source.slice(bounds.start,bounds.end),'A cobrança\n\t mensal é de 45\u00a0€.');
 assert.equal(locateEvidence(index,'A cobrança mensal é de 99 €.'),null);
 assert.equal(locateEvidence(index,'45 €'),null);
 const decomposed='A prestação mensal é de 45 €. Fim.',al=locateEvidence(indexDocument(decomposed),'A prestação mensal é de 45 €.');
 assert.equal(decomposed.slice(al.start,al.end),'A prestação mensal é de 45 €.');
});
const report={findings:[],questions:['Qual o preço final?','Há encargos adicionais?'],actionDrafts:[{kind:'clarification',draft:'Minuta original',evidence:'Excerto verificável do documento.'}]};
test('editable kit distinguishes user-edited draft without changing evidence and gates premium',()=>{
 const kit=buildKit(report,'premium','pt',new Set([0]),['Texto revisto']);
 assert.match(kit,/Texto editado pelo utilizador, não validado/);assert.match(kit,/Texto revisto/);assert.match(kit,/Excerto verificável/);assert.doesNotMatch(kit,/Minuta original/);
 assert.equal(buildKit(report,'standard','pt',new Set(),['Texto revisto']),'');
});
test('pending clarification message includes unresolved questions only',()=>{
 assert.equal(buildActionPlan(report,'premium').length,2);
 const msg=buildPendingMessage(report,'premium','pt',new Set([0]));
 assert.match(msg,/Há encargos adicionais/);assert.doesNotMatch(msg,/Qual o preço final/);
 assert.equal(buildPendingMessage(report,'premium','pt',new Set([0,1])),'');
 assert.equal(buildPendingMessage(report,'standard','pt'),'');
});

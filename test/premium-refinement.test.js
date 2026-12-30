import test from 'node:test';
import assert from 'node:assert/strict';
import {documentMarkers,traceReport} from '../lib/report-quality.js';
import {groundReport} from '../lib/server.js';
const a='A mensalidade indicada será de 45 euros.',b='A mensalidade indicada será de 60 euros.';
test('document markers use only supplied exact normalized evidence',()=>{
 assert.deepEqual(documentMarkers([a,b],a),['A']);
 assert.deepEqual(documentMarkers([a,b],b),['B']);
 assert.deepEqual(documentMarkers([a,b],'mensalidade indicada'),['A','B']);
 assert.deepEqual(documentMarkers([a,b],'999 euros'),[]);
});
test('transparent check counts only retained facts, and labels two-document comparison',()=>{
 const r=groundReport({risk:'low',summary:'',conclusion:'',findings:[{title:'Mensalidade',explanation:'45 euros',action:'Confirme por escrito',risk:'medium',evidence:a},{title:'Inventado',explanation:'999 euros',action:'',risk:'critical',evidence:a}],costs:[{description:'45 euros',evidence:a}],deadlines:[],obligations:[],questions:['Confirmar prazo'],limitations:[],attachments:[],comparison:[{description:'45 euros contra 60 euros',evidenceA:a,evidenceB:b}],contradictions:[],missingClauses:[],negotiationDraft:'',terminationCalculation:{description:'',evidence:''}},JSON.stringify({documentA:a,documentB:b}),true);
 assert.equal(r.risk,'medium');assert.equal(r.transparentCheck.findings,1);assert.equal(r.transparentCheck.excluded,1);assert.equal(r.transparentCheck.documents,2);assert.equal(r.transparentCheck.comparisons,1);assert.deepEqual(r.comparison[0].evidenceDocumentsB,['B']);assert.deepEqual(r.costs[0].evidenceDocuments,['A']);
 const q=traceReport({...r,legalReferences:[{contractQuote:a}]},[a,b],1);assert.equal(q.transparentCheck.legalReferences,1);assert.deepEqual(q.legalReferences[0].evidenceDocuments,['A']);
});

import {numericEvidence} from '../lib/report-quality.js';
test('numeric evidence preserves sign and whole grouped values, avoiding unsupported fragments',()=>{
 assert.equal(numericEvidence('1000,50 €','Preço total: 1 000,50 €'),true);
 assert.equal(numericEvidence('1000,50 €','Preço total: 1.000,50 €'),true);
 assert.equal(numericEvidence('1000,50 €','Preço total: 1,000.50 €'),true);
 assert.equal(numericEvidence('1 €','Preço total: 1 000,50 €'),false);
 assert.equal(numericEvidence('100 €','Acerto: -100 €'),false);
 assert.equal(numericEvidence('-100 €','Acerto: -100 €'),true);
 assert.equal(numericEvidence('1000 €','Preço total: 1.000 €'),false);
});

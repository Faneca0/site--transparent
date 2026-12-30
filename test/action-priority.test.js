import test from 'node:test';
import assert from 'node:assert/strict';
import {groundReport} from '../lib/server.js';
test('Unverified numeric action is removed without deleting a supported finding',()=>{
 const text='A mensalidade indicada será de 45 euros.';
 const finding={title:'Mensalidade',explanation:'45 euros',action:'Cancelar em 30 dias',risk:'medium',evidence:text};
 const report={risk:'medium',summary:'',conclusion:'',findings:[finding],costs:[],deadlines:[],obligations:[],questions:[],limitations:[],attachments:[]};
 const result=groundReport(report,text);
 assert.equal(result.findings.length,1);assert.equal(result.findings[0].action,'');assert.equal(result.findings[0].evidenceVerified,true);
 assert.equal(groundReport({...report,findings:[{...finding,action:'Peça a confirmação de 45 euros'}]},text).findings[0].action,'Peça a confirmação de 45 euros');
});

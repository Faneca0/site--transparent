import test from 'node:test';
import assert from 'node:assert/strict';
import {calculate} from '../assets/simuladores.js';
import {compareCars,importDecision} from '../assets/auto-decision.js';
test('change fee break-even is exact to the cent, with out-of-horizon flag',()=>{
 const r=calculate('fidelizacao',{current:.3,alternative:.1,months:2,fee:.6});
 assert.equal(r.breakdown[2][1],'3 meses (fora do período indicado)');
 assert.equal(r.tone,'bad');
 const z=calculate('fidelizacao',{current:5,alternative:5,months:6,fee:0});
 assert.equal(z.breakdown[2][1],'Sem encargos de mudança');
 assert.throws(()=>calculate('fidelizacao',{current:10,alternative:null,months:1,fee:0}));
 assert.throws(()=>calculate('fidelizacao',{current:10,alternative:5,months:1.5,fee:0}));
});
test('auto estimates exclude incomplete rows and avoid ranking overlapping intervals',()=>{
 const a={name:'A',min:100000,max:110000,complete:true},b={name:'B',min:120000,max:130000,complete:true},c={name:'C',min:50000,max:60000,complete:false};
 assert.deepEqual(compareCars([a,b,c]),{state:'clear',count:2,name:'A',gap:10000});
 assert.equal(compareCars([a,{...b,min:109000}]).state,'overlap');
 assert.equal(compareCars([a,c]).state,'pending');
 assert.equal(compareCars([a]).state,'info');
});
test('historical tax scenarios cannot recommend a current import',()=>{
 const params={price:1000000,pt:2000000,min:1200000,max:1300000};
 assert.equal(importDecision(params).state,'good');
 assert.equal(importDecision({...params,historical:true}).state,'pending');
 assert.match(importDecision({...params,historical:true}).title,/histórica/);
});

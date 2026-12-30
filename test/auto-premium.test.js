import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildAutoPlan} from '../lib/auto-plan.js';
test('exclusive auto plans require a paid tier and separate negotiation',()=>{
 assert.throws(()=>buildAutoPlan('free'),/paid_required/);
 const standard=buildAutoPlan('standard'),premium=buildAutoPlan('premium');
 assert.equal(standard.stages.length,4);assert.equal(premium.stages.length,4);
 assert.equal(standard.negotiation,undefined);assert.ok(premium.negotiation.includes('[valor]'));
 for(const step of standard.stages){assert.ok(step.items.length);assert.match(step.source,/^https:\/\//);}
});

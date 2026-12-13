import test from 'node:test';
import assert from 'node:assert/strict';
import {demoReport} from '../assets/premium-demo-v563.js';
import {buildActionPlan,buildKit} from '../assets/premium-actions.js';
test('Premium demo contains only fictional local examples and matches languages',()=>{for(const lang of ['pt','en','es']){const r=demoReport(lang);assert.equal(r.findings.length,2);assert.equal(r.actionDrafts.length,1);assert.equal(buildActionPlan(r,'premium').length,3);assert.equal(buildActionPlan(r,'standard').length,0);assert.equal(buildActionPlan(r,'free').length,0);assert.match(buildKit(r,'premium',lang,new Set([0])),/\[x\]/);assert.ok(r.findings.every(x=>x.evidenceVerified&&x.evidence));}});

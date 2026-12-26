import test from 'node:test'
import assert from 'node:assert/strict'
import {importDecision as d} from '../assets/auto-decision.js'
test('conservative estimate and negotiation ceiling',()=>{const r=d({price:1400000,pt:2000000,min:1700000,max:1750000});assert.equal(r.state,'good');assert.equal(r.rows[1][1],250000);assert.equal(r.rows[3][1],1550000)})
test('no verdict with unknown CO2',()=>assert.equal(d({price:1400000,pt:2000000,min:1700000,max:1750000,unknownTax:true}).state,'pending'))
test('no positive verdict with incomplete fees',()=>{const r=d({price:1400000,pt:2000000,min:1600000,max:1700000,incomplete:true});assert.equal(r.state,'pending');assert.equal(r.rows[4][1],200000)})
test('small saving or excessive costs',()=>{assert.equal(d({price:1400000,pt:2000000,min:1900000,max:1950000}).state,'pending');assert.equal(d({price:1400000,pt:2000000,min:2050000,max:2150000}).state,'bad')})
test('no comparison without price',()=>assert.equal(d({price:0,pt:0,min:100000,max:100000}).state,'info'))

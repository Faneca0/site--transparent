import test from 'node:test';
import assert from 'node:assert/strict';
import {governingLawHint} from '../assets/document-hints.js';
test('only explicit governing-law context suggests a jurisdiction; address or language does not',()=>{assert.equal(governingLawHint('Contrato escrito em Portugal, pagamento em euros.'),null);assert.equal(governingLawHint('O presente contrato rege-se pela lei portuguesa.').id,'PT');assert.equal(governingLawHint('This agreement is governed by English law.').id,'GB');assert.equal(governingLawHint('The applicable law is Portuguese law; Spanish law may also apply.'),null);});

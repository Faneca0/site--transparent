import test from 'node:test';
import assert from 'node:assert/strict';
import {ticketCards} from '../assets/travel-ticket-cards.js';
test('each of seven destinations has selected products and verified affiliate-marked Tiqets URLs',()=>{assert.equal(Object.keys(ticketCards).length,7);assert.equal(Object.values(ticketCards).flat().length,26);for(const list of Object.values(ticketCards)){assert.ok(list.length>=3);for(const p of list){const u=new URL(p.url);assert.equal(u.origin,'https://www.tiqets.com');assert.ok(u.searchParams.get('tq_campaign').endsWith('-834653'));assert.equal(u.searchParams.get('partner'),'travelpayouts.com');assert.ok(p.en&&p.pt&&!Object.hasOwn(p,'price'))}}});

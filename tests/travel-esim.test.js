import test from 'node:test';
import assert from 'node:assert/strict';
import {parseFeed,affiliateLink} from '../lib/travel-esim.js';
const item=(title,url,price,id='123')=>'<item><g:id>'+id+'</g:id><g:title>'+title+'</g:title><g:link>'+url+'</g:link><g:price>'+price+'</g:price></item>';
test('select valid Airalo data and preserve currency and affiliate link',()=>{let a=parseFeed('<rss>'+item('1 GB &amp; 7 days','https://www.airalo.com/portugal-esim/plan','5.00 USD')+item('bad','https://evil.example/portugal-esim/x','3 EUR')+'</rss>');assert.equal(a.length,1);assert.equal(a[0].title,'1 GB & 7 days');assert.equal(a[0].currency,'USD');assert.equal(a[0].amount,5);assert.equal(new URL(a[0].link).searchParams.get('u'),'https://www.airalo.com/portugal-esim/plan')});
test('refuse unsafe feed and non-provider link',()=>{assert.throws(()=>parseFeed('<!DOCTYPE rss SYSTEM "x">'));assert.throws(()=>affiliateLink('http://www.airalo.com/portugal-esim/x'));assert.equal(parseFeed(item('bad','https://www.airalo.com/portugal-esim/x','not price')).length,0)});

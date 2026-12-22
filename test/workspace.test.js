import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bill,scan,cents,statement,alerts,calendar,annual,parseDate,nextDate,budget,offer,summary} from '../assets/workspace-core.js';
import {empty,derive,random,validate,seal,unseal} from '../assets/workspace-store.js';
import {readDocument} from '../assets/workspace-reader.js';
import {metricFields,TOOL_EVENTS} from '../lib/metrics.js';
import {homeCards} from '../assets/workspace-info.js';
import {readFileSync,existsSync} from 'node:fs';

test('cents respect decimal commas, decimal points and strict grouping',()=>{
 for(const a of ['1.256,83 €','1,256.83','1256,83','1 256,83'])assert.equal(cents(a),125683);
 for(const a of ['1,23.5','0,0000','','NaN','€','3e2','1.2.3'])assert.equal(cents(a),null);
 assert.equal(cents('-13,1'),-1310);
});
test('bills extract qualified totals, dates and fee lines, leaving ambiguity for the user',()=>{
 const b=bill('Eletricidade\nTaxa de serviço 2,00 €\nIVA 3,00 €\nTotal a pagar 34,44 €\nPagar até 03/01/2027');
 assert.equal(b.amount,3444);assert.equal(b.date,'2027-01-03');assert.equal(b.lines.length,2);
 assert.equal(b.category,1);assert.deepEqual(b.currencies,['EUR']);
 assert.equal(bill('Total 20,00\nTotal a pagar 22,00').ambiguous,true);
 assert.equal(bill('Total 20,00\nTotal a pagar 22,00').amount,null);
 assert.equal(bill('Total sem IVA 23,99').amount,null);
 assert.equal(bill('Total: -12,30 €').amount,null);
 assert.equal(bill('Amount due: $25.20 or €23.10').amount,null);
 assert.equal(bill('Importe total: 14,30').amount,1430);
 assert.equal(bill('Total a pagar R$ 45,90').amount,4590);
});
test('message checker never requests a URL and can express uncertainty',()=>{
 const report=scan('URGENTE! Insira o código SMS da encomenda agora em http://bit.ly/abc');
 assert.deepEqual(report.domains,['bit.ly']);assert.ok(report.strong);
 for(const name of ['secret','urgency','http','short'])assert.ok(report.hits.includes(name));
 assert.ok(scan('https://unrelated.example@www.example.org').strong);
 assert.equal(scan('Encontro às cinco no parque').hits.length,0);
 assert.equal(scan('a'.repeat(25000)).hits.length,0);
});
test('CSV supports quoted descriptions and does not silently coerce invalid dates or money',()=>{
 const {rows,invalid}=statement('Data;Descrição;Montante\n05-02-2026;Salário;1100,00\n06/02/2026;"Lidl; Porto";-5,95\n31/02/2026;Taxi;-9,00');
 assert.equal(rows[1].category,2);assert.equal(invalid,1);
 const b=budget({entries:rows},'2026-02','2026-02-14');
 assert.equal(b.balance,109405);assert.equal(b.forecast,1190);assert.equal(b.income,110000);
 assert.equal(budget({entries:rows},'2026-03').spent,0);
 assert.throws(()=>statement('Date;Description\n2026-01-01;Invalid'));
});
test('recurring dates preserve end-of-month and trial periods expire',()=>{
 assert.equal(parseDate('29-02-2025'),'');
 assert.equal(nextDate('2026-01-31',1,'2026-02-01'),'2026-02-28');
 assert.equal(nextDate('2026-01-31',1,'2026-03-01'),'2026-03-31');
 assert.equal(nextDate('2024-02-29',12,'2028-02-01'),'2028-02-29');
 const p=empty();p.subs=[{name:'Streaming',amount:995,every:3,date:'2026-12-01',days:4,trial:true}];
 p.reminders.push({name:'Other',date:'2026-11-24',done:true});
 assert.equal(annual(p.subs),3980);assert.equal(alerts(p,'2026-11-02')[0].type,'trial');
 const rows=alerts(p,'2026-12-02');assert.equal(rows.length,1);assert.equal(rows[0].type,'sub');
 const ics=calendar(rows);assert.match(ics,/TRIGGER:-P4D/);assert.match(ics,/DTSTART;VALUE=DATE:20270301/);
});
test('compare one-off charges and promotional periods over a common horizon',()=>{
 const example={monthly:3500,fee:3000,discount:1000,forMonths:3};
 assert.equal(offer(example,12),42000);
 assert.throws(()=>offer(example,2));assert.throws(()=>offer({...example,discount:4000},12));
 assert.match(summary('Renova automaticamente após 12 meses.\nCusto 20 €.'),/12 meses/);
});
test('encrypted backups restore state and reject the wrong password',async()=>{
 const state=empty();state.name='Exemplo família';state.people=['Teste'];
 const password='sample-only-2026',salt=random(16),key=await derive(password,salt);
 const box=await seal(state,key,salt);
 assert.equal(JSON.stringify(box).includes(state.name),false);
 assert.deepEqual((await unseal(JSON.parse(JSON.stringify(box)),password)).state,state);
 await assert.rejects(()=>unseal(box,'outra chave comprida'),/unlock/);
 await assert.rejects(()=>derive('123456',salt),/password/);
 assert.throws(()=>validate({...state,currency:'???'}));
});
test('text reader accepts a local file, rejecting empties and unsupported types',async()=>{
 const s='Total a pagar 25,50 €';
 assert.equal(await readDocument(new File([s],'fatura.txt',{type:'text/plain'})),s);
 await assert.rejects(()=>readDocument(new File([''],'file.txt')));
 await assert.rejects(()=>readDocument(new File([s],'file.exe')));
});
test('only fixed action labels can be recorded from the private area',()=>{
 for(const event of TOOL_EVENTS){
  const b={event,page:'/espaco.html',source:'referral'};
  assert.deepEqual(metricFields(b),['event:'+event]);
  assert.equal(metricFields({...b,amount:123}),null);assert.equal(metricFields({...b,page:'/'}),null);
 }
 assert.equal(metricFields({event:'page',page:'/espaco.html',source:'direct'}),null);
 assert.doesNotMatch(readFileSync('espaco.html','utf8'),/metricool|google-analytics/);
});
test('all launchers have public destinations in three languages',()=>{
 for(const lang of ['pt','en','es']){
  const links=[...homeCards(lang).matchAll(/href="\/([^"#?]+)/g)];assert.equal(links.length,8);
  for(const [,path] of links)assert.ok(existsSync(path));
 }
});
test('a photo batch rejects bad signatures, mixed files and empty selections',async()=>{
 const txt=new File(['message'],'message.txt',{type:'text/plain'});
 const fake=new File(['message'],'message.png',{type:'image/png'});
 for(const batch of [[],[txt],[fake],[fake,txt]])await assert.rejects(readDocument(batch),/readError/);
});
test('photo limits apply to the whole selection before any decoding',async()=>{
 const page={name:'page.jpg',size:1024};
 await assert.rejects(readDocument(Array(26).fill(page)),/readError/);
 await assert.rejects(readDocument([page,{...page,size:20*1024*1024}]),/readError/);
});
test('message evidence retains accents and omits the actual code and URL parameters',()=>{
 const r=scan('📦 Urgente! Mudei de número. Faça uma transferência. Código SMS 672012 em https://exemplo.invalid/?token=privado');
 assert.equal(r.evidence.impersonation,'Mudei de número');
 assert.equal(r.evidence.pay,'transferência');
 assert.equal(r.evidence.secret,'Código SMS');
 assert.ok(r.strong);
 assert.doesNotMatch(JSON.stringify(r),/672012|privado/);
});
test('unknown number requests and ordinary uses of agora are distinguished',()=>{
 assert.deepEqual(scan('Cheguei agora ao café').hits,[]);
 for(const message of ['Este é o meu novo número. Envia dinheiro','This is my new number, send money','He cambiado de número, envía dinero']){
  const r=scan(message);assert.ok(r.strong);assert.ok(r.hits.includes('impersonation'));
 }
 assert.ok(scan('Pague nos próximos 15 minutos').hits.includes('urgency'));
});
test('scanning continues after the display limit and handles invisible breaks',()=>{
 const r=scan(Array.from({length:15},(_,i)=>'https://a'+i+'.example').join(' ')+' http://tinyurl.com/example pa\u200bgamento');
 assert.equal(r.domains.length,12);
 assert.ok(r.hits.includes('short')&&r.hits.includes('http'));
 assert.equal(r.evidence.pay,'pagamento');
});
import {offerTimeline,timelineCsv} from '../assets/workspace-core.js';
test('monthly comparison handles fees, a tie and a change of leader',()=>{
 const a={monthly:4000,fee:0,discount:2000,forMonths:3},b={monthly:3000,fee:2000,discount:0,forMonths:0};
 const {rows,periods}=offerTimeline(a,b,12);
 assert.deepEqual(periods.map(p=>[p.start,p.end,p.lead]),[[1,7,'A'],[8,8,'='],[9,12,'B']]);
 assert.deepEqual(rows[0].charges,[2000,5000]);assert.deepEqual(rows[3].charges,[4000,3000]);
 assert.deepEqual(rows[11].totals,[offer(a,12),offer(b,12)]);
 assert.equal(rows[11].diff,4000);
 assert.match(timelineCsv(rows,'pt','EUR'),/1;20,00;50,00;20,00;50,00;-30,00/);
 assert.match(timelineCsv(rows,'en','EUR'),/12,40.00,30.00,420.00,380.00,40.00/);
});
test('a short window does not end a longer promotion',()=>{
 const p={monthly:1001,fee:100,discount:101,forMonths:12,name:'=secret'};
 const {rows,periods}=offerTimeline(p,p,6);
 assert.equal(rows[5].totals[0],5500);assert.deepEqual(periods,[{start:1,end:6,lead:'='}]);
 assert.ok(!timelineCsv(rows,'es','EUR').includes('secret'));
 for(const n of [0,121,1.5,NaN])assert.throws(()=>offerTimeline(p,p,n));
 assert.throws(()=>offerTimeline({...p,forMonths:121},p,24));
 assert.throws(()=>offerTimeline({...p,discount:1002},p,12));
 assert.throws(()=>timelineCsv(rows,'en','=1+1'));
 assert.equal(offerTimeline(p,p,120).rows.length,120);
});

import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import assert from 'node:assert/strict';
const root=process.cwd();
const config=JSON.parse(await readFile('vercel.json','utf8'));
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://127.0.0.1').pathname;
  const file=resolve(root,'.'+(path==='/'?'/index.html':path));if(!file.startsWith(root+sep)){res.writeHead(403);res.end();return;}
  const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml'};
  const data=await readFile(file);for(const h of config.headers[0].headers)res.setHeader(h.key,h.value);res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');res.end(data);
 }catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true});await mkdir('browser-results',{recursive:true});
try{
 for(const [name,viewport] of Object.entries({desktop:{width:1440,height:1000},mobile:{width:390,height:844}})){
  const context=await browser.newContext({viewport,locale:'pt-PT',isMobile:name==='mobile',hasTouch:name==='mobile'});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  let checkoutBody,analysisBody,analysisCalls=0,checkoutCalls=0;
  await context.route('**/api/checkout',async route=>{checkoutCalls++;checkoutBody=route.request().postDataJSON();await route.fulfill({json:{url:'https://checkout.stripe.com/c/pay/mock'}});});
  await context.route('https://checkout.stripe.com/**',route=>route.fulfill({status:302,headers:{location:origin+'/analise_sucesso_1874387298.html?session_id=cs_test_1234567890123456789'}}));
  await context.route('**/api/analisar',async route=>{const b=route.request().postDataJSON();if(b.ack)return route.fulfill({json:{acknowledged:true}});analysisBody=b;analysisCalls++;await route.fulfill({json:{tier:'standard',questions:3,report:{language:'pt',risk:'high',summary:'Rever o prazo de renovação.',documentType:'Contrato de teste',obligations:[],costs:[],deadlines:[{description:'Doze meses',evidence:'por períodos de doze meses'}],findings:[{title:'Renovação',risk:'high',evidence:'renova automaticamente',evidenceVerified:true,explanation:'Texto inerte <img src="bad">',action:'Confirmar prazo.'}],questions:['Qual o prazo?'],limitations:['Exemplo de teste.'],conclusion:'Rever antes de assinar.'}}});});
  let chatCalls=0;await context.route('**/api/chat',async route=>{const b=route.request().postDataJSON();if(b.status)return route.fulfill({json:{remaining:3-chatCalls}});chatCalls++;await new Promise(r=>setTimeout(r,350));await route.fulfill({json:{answer:'Confirme a renovação.',evidence:'renova automaticamente',remaining:3-chatCalls}});});
  await context.route('**/api/status',route=>route.fulfill({json:{paidAvailable:true}}));await page.goto(origin);await page.locator('#ui-language').selectOption('pt');
  await page.locator('h1').waitFor();assert.equal(await page.locator('#analysis-form').count(),0);assert.equal(await page.locator('.pricing-table').count(),0);assert.equal(await page.locator('.home-tile').count(),6);assert.ok(!await page.locator('#navigation-loader').isVisible());assert.equal(await page.locator('link[rel=stylesheet]').count(),1);assert.equal(await page.locator('script[src="/assets/app.js"]').count(),0);await page.emulateMedia({colorScheme:'light'});const light=await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--paper').trim());await page.emulateMedia({colorScheme:'dark'});const dark=await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--paper').trim());assert.notEqual(light,dark);assert.equal(dark,'#050b15');assert.equal(light,'#edf5ff');assert.equal(await page.locator('.home-hero-art').count(),1);assert.ok(await page.locator('.premium-strip').isVisible());assert.ok(await page.locator('.home-hero-art').evaluate(img=>img.complete&&img.naturalWidth>0));assert.ok(await page.locator('.premium-strip img').evaluate(img=>img.complete&&img.naturalWidth>0));await page.screenshot({path:'browser-results/'+name+'-dark.png',fullPage:true});await page.emulateMedia({colorScheme:'light'});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' has horizontal overflow');
  await page.screenshot({path:'browser-results/'+name+'-landing.png',fullPage:true});
  await page.locator('#ui-language').selectOption('en');assert.equal(await page.locator('h1').textContent(),"Know what you're signing.");
  await page.locator('#ui-language').selectOption('pt');await page.evaluate(()=>{window.addEventListener('click',e=>e.preventDefault(),{once:true});document.querySelector('.home-tile[href="/planos.html"]').click();});await page.locator('#navigation-loader').waitFor({state:'visible',timeout:1500});await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')));await page.locator('#navigation-loader').waitFor({state:'hidden'});await page.locator('.home-tile[href="/planos.html"]').click();await page.waitForURL('**/planos.html');await page.locator('#navigation-loader').waitFor({state:'hidden'});assert.equal(await page.locator('.premium-card [data-plan-link="premium"]').count(),1);await page.locator('.compare-disclosure summary').click();assert.ok(await page.locator('.pricing-table').isVisible());await page.locator('[data-help="Law"]').click();assert.ok(await page.locator('#feature-dialog').isVisible());assert.match(await page.locator('#feature-dialog-text').textContent(),/fontes oficiais/);await page.locator('#feature-dialog-close').click();assert.ok(!await page.locator('#feature-dialog').isVisible());assert.equal(await page.locator('[data-help]').count(),12);await page.locator('[data-plan-link="free"]').click();await page.waitForURL('**/analisar.html?plano=free');assert.equal(await page.locator('#plan-select').inputValue(),'free');assert.equal(await page.locator('.pricing-table').count(),0);
  await page.locator('#file-input').setInputFiles({name:'contrato.txt',mimeType:'text/plain',buffer:Buffer.from('Este contrato de serviços renova automaticamente por períodos de doze meses.')});
  await page.waitForFunction(()=>document.querySelector('#contract-text').value.includes('renova automaticamente'));
  await page.locator('#plan-select').selectOption('free');
  await page.locator('#checkout-button').click();await page.locator('#free-result').waitFor({state:'visible'});assert.ok(await page.locator('#free-result mark').filter({hasText:'renova automaticamente'}).isVisible());assert.equal(await page.locator('#free-result [data-topic="renewal"]').count(),1);assert.equal(await page.locator('#free-result [data-topic="fees"]').count(),0);assert.equal(await page.locator('#free-result [data-topic="cancel"]').count(),0);assert.equal(await page.locator('#local-ai').count(),0);assert.equal(checkoutCalls,0);assert.equal(analysisCalls,0);
  await page.locator('#plan-select').selectOption('premium');assert.ok(await page.locator('#second-contract').isVisible());assert.match(await page.locator('#checkout-button').textContent(),/12,99/);
  await page.locator('#plan-select').selectOption('standard');assert.ok(!await page.locator('#second-contract').isVisible());
  await page.locator('#jurisdiction').selectOption('PT');await page.locator('#consent').check();
  await page.locator('#checkout-button').click();
  await page.locator('#report').waitFor({state:'visible',timeout:15000});
  assert.equal(checkoutBody.jurisdiction,'PT');assert.equal(checkoutBody.tier,'standard');assert.equal(checkoutBody.documentHash.length,64);assert.ok(!('texto' in checkoutBody));
  assert.ok(analysisBody.texto.includes('renova automaticamente'));assert.equal(analysisCalls,1);assert.ok(await page.getByText('Antes de assinar',{exact:true}).isVisible());await page.locator('#report-body .keyword-locate').first().click();assert.ok(await page.locator('.document-reader mark').isVisible());await page.locator('.document-reader button').click();
  assert.equal(await page.locator('img[src="bad"]').count(),0);
  assert.ok(await page.getByText('Texto inerte <img src="bad">',{exact:true}).isVisible());
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('transparent:v2:draft')),null);assert.ok(await page.getByText('Operador Digital',{exact:true}).isVisible());await page.locator('.chat-box textarea').fill('Qual é a renovação?');await page.locator('.chat-box button[type="submit"]').click();await page.locator('.operator-status').waitFor({state:'visible'});await page.locator('.operator-message').waitFor({state:'visible'});assert.equal(chatCalls,1);assert.ok(await page.locator('.operator-message').getByText('Confirme a renovação.').isVisible());assert.ok(!await page.locator('.operator-status').isVisible());
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' report overflows');
  await page.screenshot({path:'browser-results/'+name+'-report.png',fullPage:true});
  if(name==='desktop'){const pdf=await page.pdf({path:'browser-results/report.pdf',format:'A4',printBackground:true});assert.equal(pdf.subarray(0,4).toString(),'%PDF');}
  const downloadEvent=page.waitForEvent('download');await page.locator('#download').click();const downloaded=await downloadEvent;assert.equal(downloaded.suggestedFilename(),'transparent-relatorio.html');await downloaded.saveAs('browser-results/'+name+'-report.html');page.on('dialog',d=>d.accept());await page.reload();await page.locator('#failure').waitFor({state:'visible'});assert.equal(analysisCalls,1);
  assert.deepEqual(errors,[]);await context.close();console.log(name+' browser journey passed');
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}

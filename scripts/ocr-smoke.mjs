import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import assert from 'node:assert/strict';
import {scannedPdf} from './pdf-test-fixture.mjs';
const root=process.cwd(),config=JSON.parse(await readFile('vercel.json','utf8'));
// Only in this local test server: swap CDN transport for the exact installed code.
// No recognition output is stubbed. Worker, WASM and trained data stay local.
const assets={
 '/ocr-test/tesseract.min.js':'node_modules/tesseract.js/dist/tesseract.min.js',
 '/ocr-test/worker.min.js':'node_modules/tesseract.js/dist/worker.min.js'
};
const allowedCore=/^\/ocr-test\/core\/(tesseract-core(?:-simd)?(?:-lstm)?(?:\.wasm\.js|\.wasm|\.js))$/;
const allowedLang=/^\/ocr-test\/lang\/(por|eng|spa)\.traineddata\.gz$/;
const allowedPdf=/^\/ocr-test\/pdf\/(pdf(?:\.worker)?\.mjs)$/;
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://127.0.0.1').pathname;
  if(path==='/api/status'){res.setHeader('Content-Type','application/json');return res.end('{"paidAvailable":false}');}
  if(path==='/api/metrics'){res.setHeader('Content-Type','application/json');return res.end('{"accepted":true}');}
  const core=allowedCore.exec(path),lang=allowedLang.exec(path),pdf=allowedPdf.exec(path);
  const local=assets[path]||(core?'node_modules/tesseract.js-core/'+core[1]:lang?'node_modules/@tesseract.js-data/'+lang[1]+'/4.0.0_best_int/'+lang[1]+'.traineddata.gz':pdf?'node_modules/pdfjs-dist/legacy/build/'+pdf[1]:null);
  if(!local&&(path.startsWith('/ocr-test/')||path.startsWith('/node_modules/')||path.startsWith('/api/'))){res.writeHead(404);return res.end();}
  const file=resolve(root,local||'.'+(path==='/'?'/index.html':path));if(!file.startsWith(root+sep)){res.writeHead(403);return res.end();}
  let data=await readFile(file);
  if(path==='/assets/app.js'){
   const source=data.toString('utf8');
   data=Buffer.from(source.replaceAll('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/','/ocr-test/pdf/').replaceAll('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/','/ocr-test/').replace("corePath:'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1',","corePath:location.origin+'/ocr-test/core',langPath:location.origin+'/ocr-test/lang',workerBlobURL:false,"));
  }
  for(const h of config.headers[0].headers)res.setHeader(h.key,h.value);
  const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.wasm':'application/wasm','.gz':'application/octet-stream'};
  res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');res.end(data);
 }catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true});await mkdir('browser-results',{recursive:true});
try{
 for(const [name,viewport] of Object.entries({desktop:{width:1440,height:1000},mobile:{width:390,height:844}})){
  const context=await browser.newContext({viewport,locale:'pt-PT',isMobile:name==='mobile',hasTouch:name==='mobile'});
  const page=await context.newPage(),errors=[],forbidden=[];
  page.on('pageerror',e=>errors.push(e.message));
  // The fictitious document must never leave the browser for analysis or checkout.
  await context.route('**/*',async route=>{
   const url=route.request().url();
   if(url.startsWith(origin+'/')&&!/\/api\/(analisar|checkout|chat|verificar)(?:\?|$)/.test(url))return route.continue();
   forbidden.push(url.startsWith(origin+'/')?new URL(url).pathname:'external');return route.abort();
  });
  await page.goto(origin+'/analisar.html?plano=free');
  await page.locator('#ui-language').selectOption('pt');
  const images=await page.evaluate(()=>{
   const c=document.createElement('canvas');c.width=1400;c.height=1000;const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.fillStyle='black';g.font='36px Arial, sans-serif';
   const lines=['CONTRATO FICTICIO PARA TESTE','O valor mensal do servico e de 25 euros.','O contrato renova automaticamente.','Leia todas as clausulas antes de assinar.','Documento sem valor juridico.'];
   for(let i=0;i<lines.length;i++)g.fillText(lines[i],80,130+i*76);
   const png=c.toDataURL('image/png').split(',')[1],jpg=c.toDataURL('image/jpeg',0.94).split(',')[1];g.fillStyle='white';g.fillRect(0,0,c.width,c.height);return {png,jpg,blank:c.toDataURL('image/png').split(',')[1],width:c.width,height:c.height};
  });
  const fixtures=[['ocr-image.png','image/png',Buffer.from(images.png,'base64')],['ocr-photo.jpg','image/jpeg',Buffer.from(images.jpg,'base64')],['ocr-scan.pdf','application/pdf',scannedPdf(Buffer.from(images.jpg,'base64'),images.width,images.height)]];
  for(const [file,mimeType,buffer] of fixtures){
   await page.locator('#file-input').setInputFiles({name:file,mimeType,buffer});
   await page.locator('#file-input').evaluate(e=>e.disabled); 
   const deadline=Date.now()+165000;let accepted=false;
   while(Date.now()<deadline){
    const status=await page.locator('#file-status').textContent();
    if(await page.locator('#form-error').isVisible()){throw Error(name+' '+file+' '+await page.locator('#form-error').textContent());}
    if(status.includes(file)&&!(await page.locator('#file-input').isDisabled())){accepted=true;break;}
    await new Promise(r=>setTimeout(r,200));
   }
   assert.ok(accepted,name+' '+file+' timed out');
   const extracted=await page.locator('#contract-text').inputValue();
   assert.match(extracted,/25\s+euros/i);assert.match(extracted,/renova\s+automaticamente/i);
   assert.ok(extracted.length>80);console.log(name+' '+file+' real OCR passed');
  }
  const last=await page.locator('#contract-text').inputValue();
  await page.locator('#file-input').setInputFiles({name:'blank.png',mimeType:'image/png',buffer:Buffer.from(images.blank,'base64')});
  await page.locator('#form-error').waitFor({state:'visible',timeout:165000});
  assert.equal(await page.locator('#contract-text').inputValue(),last);
  assert.equal(await page.locator('#file-status').textContent().then(x=>x.includes('ocr-scan.pdf')),true);
  assert.deepEqual(forbidden,[]);assert.deepEqual(errors,[]);
  await page.screenshot({path:'browser-results/'+name+'-ocr.png',fullPage:true});
  await context.close();console.log(name+' OCR journey passed');
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}

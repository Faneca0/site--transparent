import {rememberLanguage} from './language-preference.js';
import {photoQueue} from './photos.js';
import {BETA_KEY,BETA_MAX_TEXT,betaText} from './free-beta.js';
import {renderWorkflow} from './workflow-v540.js';
import {latestTask} from './debounce.js';
import {installAccessibility,updateAccessibility} from './accessibility.js';
import {inspectFile,scaledDimensions,documentDeadline,choosePageText,detectFileExtension} from './file-safety.js';
import {preAnalyse,redact,combineDocuments} from './local.js';
import {governingLawHint,likelyBlankPage} from './document-hints.js';
import {setupUpgrade,updateUpgrade,v3} from './upgrade.js?v=656';
import {copy,getLanguage,translate,SESSION_KEY,request} from './i18n.js';
const $=id=>document.getElementById(id);
const form=$('analysis-form'),input=$('file-input'),drop=$('drop-zone'),text=$('contract-text'),progress=$('progress'),status=$('file-status'),button=$('checkout-button'),error=$('form-error');
let walletAccount=null;
const walletButton=$('wallet-use'),walletHint=$('wallet-hint');
function currentWalletDraft(){try{return JSON.parse(sessionStorage.getItem(SESSION_KEY)||'null')?.wallet===true}catch{return false}}
function walletState(){const tier=$('plan-select').value,walletDraft=currentWalletDraft();const count=walletAccount?.wallet?.available?.[tier]||0;const show=tier!=='free'&&!!walletAccount&&(walletDraft||count>0);walletButton.hidden=!show;walletHint.hidden=!(show||walletDraft);walletButton.disabled=busy||pending||promoBusy||primary.count>0||(tier==='premium'&&secondary.count>0)||(!walletDraft&&existingCheckout());walletButton.textContent=walletDraft?'Retomar análise com crédito':'Utilizar crédito '+(tier==='premium'?'Premium':'Completa')+' ('+count+' '+(count===1?'disponível':'disponíveis')+')';if(walletDraft){button.hidden=true;}else{button.hidden=false;if(tier!=='free'&&walletAccount?.wallet?.enabled&&!existingCheckout()&&!promo&&!pending&&!busy&&paidAvailable===true)button.textContent='Comprar '+(tier==='premium'?'1 crédito Premium · 12,99 €':'1 crédito Completa · 6,99 €');}}
const originals=new Map([...document.querySelectorAll('[data-i18n]')].map(e=>[e,e.textContent]));
let freePickerRequested=false;let activeFileName='';let freeBetaAvailable=false;let testMode=false,promotionsAvailable=false,promo=null,promoBusy=false;let activeFileStatus=status;let lawHint=null;let paidAvailable=null;let lang=getLanguage(),busy=false,pending=false,pdfPromise,tessPromise,worker=null;
const t=k=>translate(lang,k);
function setLang(value){lang=Object.hasOwn(copy,value)?value:'pt';document.documentElement.lang=lang==='pt'?'pt-PT':lang;$('ui-language').value=lang;for(const [el,original] of originals){el.textContent=lang==='pt'?original:copy[lang][el.dataset.i18n]||original;}try{localStorage.setItem('transparent:v2:language',lang)}catch{}updateCount();updateUpgrade(lang);updateAccessibility(lang);input.setAttribute('aria-label',t('chooseFile'));}
let hintSource=null;
function updateLawHint(){const value=text.value;if(hintSource!==value){hintSource=value;lawHint=governingLawHint(value);}const hint=$('law-hint');hint.hidden=true;hint.textContent=lawHint?v3(lang,'lawHint')+' '+lawHint.label:'';}
const hintTask=latestTask(updateLawHint,180);
function updateCount(deferred=false){$('char-count').textContent=text.value.length.toLocaleString(lang)+' / 100 000';if(deferred===true){$('law-hint').hidden=true;hintTask.defer();}else hintTask.run();}
function showError(key){error.hidden=false;error.textContent=betaText(lang,key)||t(key);}
function clearError(){error.hidden=true;error.textContent='';}
function setStatus(key,value){activeFileStatus.hidden=false;activeFileStatus.textContent=(activeFileName?activeFileName+' · ':'')+t(key);progress.hidden=value==null;if(value!=null)progress.value=Math.max(0,Math.min(100,value));}
function existingCheckout(){try{const d=JSON.parse(sessionStorage.getItem(SESSION_KEY)||'null');return !!(d?.proof&&d.texto&&d.tier===$('plan-select').value);}catch{return false;}}
function state(){const resume=existingCheckout();reviewState(resume);const beta=freeBetaAvailable&&!resume&&$('plan-select').value!=='free';const promoField=$('promotion-field'),promoTier=$('plan-select').value;promoField.hidden=promoTier==='free'||(!promotionsAvailable&&!promo);$('promotion-code').disabled=pending||busy||resume||promoBusy;$('promotion-apply').disabled=pending||busy||resume||promoBusy;$('test-example').disabled=busy||pending||resume||!!text.value;input.disabled=busy||pending;for(const b of document.querySelectorAll('.photo-actions button'))b.disabled=busy||pending||!!resume;$('second-file').disabled=busy||pending;text.readOnly=busy||pending;button.disabled=primary.count>0||($('plan-select').value==='premium'&&secondary.count>0)||busy||pending||promoBusy||($('plan-select').value!=='free'&&paidAvailable!==true&&!resume&&!beta);$('clear-draft').disabled=busy||pending;$('jurisdiction').disabled=pending;$('report-language').disabled=pending;$('consent').disabled=pending;$('start-now').disabled=pending;const tier=$('plan-select').value;$('checkout-note').hidden=tier==='free'||beta;button.textContent=pending?t('pending'):v3(lang,resume?'resumeCheckout':tier==='free'?'freeCta':tier==='premium'?'premiumPay':'standardPay');if(promo&&promo.tier===tier){const price=new Intl.NumberFormat(lang==='pt'?'pt-PT':lang,{style:'currency',currency:'EUR'}).format(promo.amount/100);$('active-price').textContent=price;if(!pending&&!resume)button.textContent=v3(lang,'promotionPay')+' '+price;}$('plan-select').disabled=pending||busy;$('second-contract').readOnly=pending||busy;$('category').disabled=pending||busy;$('preflight').disabled=pending||busy;$('redact').disabled=pending||busy;form.setAttribute('aria-busy',String(busy||pending));$('beta-notice').hidden=!freeBetaAvailable;$('beta-notice-text').textContent=betaText(lang,'notice');$('beta-example').textContent=betaText(lang,'sample');$('beta-example').disabled=busy||pending||resume||!!text.value;$('beta-consent-label').hidden=!beta;$('beta-consent').required=beta;$('beta-consent').disabled=pending;$('beta-consent-text').textContent=betaText(lang,'consent');$('beta-links').hidden=!beta;$('consent-label').hidden=tier==='free'||beta;$('start-now-label').hidden=tier==='free'||beta;$('purchase-terms').hidden=tier==='free'||beta;$('consent').required=tier!=='free'&&!beta;$('start-now').required=tier!=='free'&&!beta;for(const value of ['standard','premium'])$('plan-select').querySelector('option[value='+value+']').textContent=freeBetaAvailable?betaText(lang,value):v3(lang,value+'Option');if(beta){$('active-price').textContent='0 €';button.textContent=betaText(lang,'start');document.querySelector('.price-once').textContent=betaText(lang,'label');}else document.querySelector('.price-once').textContent=tier==='free'?({pt:'Grátis',en:'Free',es:'Gratis'})[lang]:t('once');if(busy)button.textContent=t('reading');else if(!pending&&tier!=='free'&&paidAvailable!==true&&!resume&&!beta)button.textContent=({pt:'Indisponível',en:'Unavailable',es:'No disponible'}[lang]||'Indisponível');renderWorkflow(lang,{busy,pending,length:text.value.trim().length,tier,paidAvailable:freeBetaAvailable?true:paidAvailable,resume});walletState();}
function loadPdf(){if(!pdfPromise)pdfPromise=documentDeadline(import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/pdf.mjs'),30000).then(p=>{p.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/pdf.worker.mjs';return p;}).catch(e=>{pdfPromise=null;throw e;});return pdfPromise;}
function loadTess(){if(window.Tesseract)return Promise.resolve(window.Tesseract);if(!tessPromise)tessPromise=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';s.async=true;const timer=setTimeout(()=>{s.remove();reject(Error('readError'));},30000);s.onload=()=>{clearTimeout(timer);window.Tesseract?resolve(window.Tesseract):reject(Error());};s.onerror=()=>{clearTimeout(timer);s.remove();reject(Error('readError'));};document.head.append(s);}).catch(e=>{tessPromise=null;throw e;});return tessPromise;}
let ocrBase=0,ocrRange=100,ocrConfidence=0;
async function getWorker(){if(worker)return worker;const tess=await loadTess();const langs=['por','eng','spa'];let current=true;try{worker=await documentDeadline(tess.createWorker(langs,1,{workerPath:'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js',corePath:'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1',logger:m=>{if(current&&m.status==='recognizing text')setStatus('ocr',ocrBase+ocrRange*(m.progress||0));}}),90000,w=>w.terminate());return worker;}catch(e){current=false;throw e;}}
async function recognize(source,base,range){ocrBase=base;ocrRange=range;ocrConfidence=0;setStatus('ocr',base);const w=await getWorker();const r=await documentDeadline(w.recognize(source),60000);ocrConfidence=Number(r.data.confidence||0);return r.data.text||'';}
async function readPhoto(file,checked,base,range){let result='';const dimensions=scaledDimensions(checked.width,checked.height);let bitmap,canvas;
 try{if(typeof createImageBitmap==='function'){try{bitmap=await createImageBitmap(file,{resizeWidth:dimensions.width,resizeHeight:dimensions.height,resizeQuality:'high'});}catch{}}
 if(bitmap){const safe=scaledDimensions(bitmap.width,bitmap.height);canvas=document.createElement('canvas');canvas.width=safe.width;canvas.height=safe.height;const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);result=await recognize(canvas,base,range);}else{if(checked.width*checked.height>6000000)throw Error('unreadablePage');result=await recognize(file,base,range);}if(ocrConfidence<40||result.trim().length<12)throw Error('unreadablePage');}finally{bitmap?.close();if(canvas){canvas.width=0;canvas.height=0;}}return result;}
async function extract(file,target=text,previewAfter=false,batch=null){if(!file||busy||pending)return;clearError();const fileStatus=target===text?status:$('second-file-status');const previousValue=target.value,previousStatus=fileStatus.textContent,previousHidden=fileStatus.hidden;$('consent').checked=false;$('start-now').checked=false;$('beta-consent').checked=false;$('free-result').hidden=true;fileStatus.textContent='';fileStatus.hidden=true;updateCount();const extension=detectFileExtension(file);const name='document.'+extension;activeFileName=file.name||t('chooseFile');if(file.size>20*1024*1024||!extension){showError(file.size>20*1024*1024?'sizeError':'typeError');error.focus({preventScroll:true});error.scrollIntoView({block:'center'});fileStatus.textContent=previousStatus;fileStatus.hidden=previousHidden;activeFileName='';input.value='';$('second-file').value='';return;}activeFileStatus=fileStatus;busy=true;state();setStatus('reading',0);let result='',pageCount=0,readSucceeded=false;
try{
 const header=new Uint8Array(await documentDeadline(file.slice(0,extension==='jpg'||extension==='jpeg'?file.size:1024).arrayBuffer(),15000));const checked=inspectFile(header,extension);if(!checked.ok)throw Error('readError');
 if(name.endsWith('.pdf')){const pdfjs=await loadPdf();const loading=pdfjs.getDocument({data:await documentDeadline(file.arrayBuffer(),15000),isEvalSupported:false,stopAtErrors:false});let pdf;try{pdf=await documentDeadline(loading.promise,30000,p=>p.destroy());}catch(e){try{await documentDeadline(loading.destroy(),5000);}catch{}throw e;}try{if(pdf.numPages>25)throw Error('pagesError');pageCount=pdf.numPages;const pages=[];let total=0;for(let i=1;i<=pdf.numPages;i++){const page=await documentDeadline(pdf.getPage(i),15000,p=>p.cleanup());const content=await documentDeadline(page.getTextContent(),20000);let pageText=content.items.map(x=>(x.str||'')+(x.hasEOL?'\n':' ')).join('').trim();const base=(i-1)/pdf.numPages*100,range=100/pdf.numPages;
 let needsOcr=pageText.length<120;if(needsOcr&&preAnalyse(pageText).readable){const ops=await documentDeadline(page.getOperatorList(),15000);const imageOps=new Set([pdfjs.OPS.paintImageXObject,pdfjs.OPS.paintInlineImageXObject,pdfjs.OPS.paintImageMaskXObject,pdfjs.OPS.paintImageXObjectRepeat,pdfjs.OPS.paintInlineImageXObjectGroup].filter(Number.isInteger));needsOcr=ops.fnArray.some(op=>imageOps.has(op));}if(needsOcr){const view=page.getViewport({scale:1});const dimensions=scaledDimensions(view.width*2.5,view.height*2.5);const scale=Math.min(dimensions.width/view.width,dimensions.height/view.height);const viewport=page.getViewport({scale});const canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);try{const task=page.render({canvasContext:canvas.getContext('2d',{alpha:false}),viewport});try{await documentDeadline(task.promise,20000);}catch(e){try{task.cancel();}catch{}throw e;}if(!likelyBlankPage(canvas)){let recognized='';try{recognized=await recognize(canvas,base,range);}catch{throw Error('unreadablePage');}pageText=choosePageText(pageText,recognized,ocrConfidence);}}finally{canvas.width=0;canvas.height=0;}}
 pages.push(pageText);total+=pageText.length+2;if(total>100000)throw Error('lengthError');page.cleanup();setStatus('reading',i/pdf.numPages*100);}result=pages.join('\n\n');}finally{try{await documentDeadline(pdf.destroy(),5000);}catch{}}
 }else if(/\.(jpg|jpeg|png)$/.test(name)){const photos=batch||[file];pageCount=photos.length;
 const pages=[];
 for(const [i,page] of photos.entries()){
  const ext=detectFileExtension(page);
  if(!['jpg','jpeg','png'].includes(ext))throw Error('readError');
  activeFileName=(i+1)+' / '+photos.length+' · '+page.name;
  const info=i===0?checked:inspectFile(new Uint8Array(await documentDeadline(page.arrayBuffer(),15000)),ext);
  if(!info.ok)throw Error('unreadablePage');
  pages.push(await readPhoto(page,info,i*100/photos.length,100/photos.length));
  if(pages.join('\n\n').length>100000)throw Error('lengthError');
 }
 result=pages.join('\n\n');
 }else{result=await documentDeadline(file.text(),15000);}
 if(result.length>100000)throw Error('lengthError');if(!preAnalyse(result).readable)throw Error('shortError');target.value=result.trim();if(target===text){$('free-result').hidden=true;text.dispatchEvent(new Event('input',{bubbles:true}));}updateCount();$('consent').checked=false;$('start-now').checked=false;$('beta-consent').checked=false;fileStatus.hidden=false;fileStatus.textContent=(file.name||t('chooseFile'))+' · '+t('ready')+(pageCount?' · '+pageCount+' '+v3(lang,pageCount===1?'onePage':'manyPages'):'');readSucceeded=true;
}catch(e){showError(['pagesError','lengthError','shortError','unreadablePage'].includes(e.message)?e.message:'readError');target.value=previousValue;fileStatus.textContent=previousStatus;fileStatus.hidden=previousHidden;updateCount();}finally{if(worker){try{await documentDeadline(worker.terminate(),5000)}catch{}worker=null;}busy=false;activeFileStatus=status;activeFileName='';progress.hidden=true;state();input.value='';$('second-file').value='';if(readSucceeded)(target===text?primary:secondary).reset();if(readSucceeded&&previewAfter&&target===text&&$('plan-select').value==='free')$('preflight').click();else if(!readSucceeded&&!error.hidden){error.focus({preventScroll:true});error.scrollIntoView({block:'center'});}}}
function queueFor(tray,target){
 return photoQueue(tray,{onRead:files=>extract(files[0],target,false,files),state,locked:()=>busy||pending||!!existingCheckout(),clearError,
 showError:key=>{showError(key);error.scrollIntoView({block:'center'})}});
}
const primary=queueFor($('photo-actions'),text);
const secondary=queueFor($('second-photos'),$('second-contract'));
new MutationObserver(()=>{primary.refresh();secondary.refresh();state()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
input.addEventListener('click',()=>{if(!busy&&!pending)input.value='';});
input.addEventListener('change',()=>{const preview=freePickerRequested;freePickerRequested=false;void extract(input.files[0],text,preview);});
input.addEventListener('cancel',()=>{freePickerRequested=false;});
$('second-file').addEventListener('change',()=>extract($('second-file').files[0],$('second-contract')));
for(const event of ['dragenter','dragover'])drop.addEventListener(event,e=>{e.preventDefault();if(!busy&&!pending)drop.classList.add('drag');});
for(const event of ['dragleave','drop'])drop.addEventListener(event,e=>{e.preventDefault();drop.classList.remove('drag');});
drop.addEventListener('drop',e=>extract(e.dataTransfer.files[0]));
text.addEventListener('input',()=>{updateCount(true);clearError();$('consent').checked=false;$('start-now').checked=false;$('beta-consent').checked=false;state();});
$('ui-language').addEventListener('change',e=>{rememberLanguage(e.target.value);setLang(e.target.value);state();});
$('clear-draft').addEventListener('click',()=>{try{if(sessionStorage.getItem(SESSION_KEY)&&!confirm(t('clear_checkout_warning')))return;}catch{}primary.reset();secondary.reset();text.value='';$('second-contract').value='';text.dispatchEvent(new Event('input',{bubbles:true}));$('free-result').hidden=true;input.value='';status.textContent='';$('second-file-status').textContent='';$('second-file-status').hidden=true;$('consent').checked=false;$('start-now').checked=false;$('beta-consent').checked=false;clearError();updateCount();try{sessionStorage.removeItem(SESSION_KEY);sessionStorage.removeItem(BETA_KEY);localStorage.removeItem('contrato_texto')}catch{}promo=null;$('promotion-code').value='';$('promotion-status').textContent='';updateUpgrade(lang);state();});
async function digest(s){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');}
function randomProof(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');}
form.addEventListener('submit',async e=>{e.preventDefault();if(busy||pending||promoBusy)return;clearError();const tier=$('plan-select').value,buyWallet=tier!=='free'&&e.submitter!==walletButton&&!existingCheckout()&&!promo&&walletAccount?.wallet?.enabled===true,useWallet=e.submitter===walletButton||currentWalletDraft()||buyWallet;if(tier==='free'){if(!preAnalyse(text.value).readable){if(text.value.trim()){showError('shortError');return}freePickerRequested=true;input.click();return;}$('preflight').click();return;}const beta=freeBetaAvailable&&!existingCheckout();if(!useWallet&&paidAvailable!==true&&!existingCheckout()&&!beta)return;if(!preAnalyse(text.value).readable){showError('shortError');return;}const category=existingCheckout()?$('category').value:'auto',second=tier==='premium'?$('second-contract').value:'';if(second.trim()&&!preAnalyse(second).readable){showError('shortError');return;}const value=combineDocuments(text.value,second);if(text.value.trim().length<40){showError('shortError');return;}if(value.length>100000){showError('lengthError');return;}if(beta){if(!$('beta-consent').checked)return;if(value.length>BETA_MAX_TEXT){showError('beta_document_limit');return;}try{if(sessionStorage.getItem(SESSION_KEY))throw Error('checkout_existing');sessionStorage.setItem(BETA_KEY,JSON.stringify({beta:true,proof:randomProof(),texto:value,tier,category,jurisdiction:'unknown',language:'auto',uiLanguage:lang,consentAccepted:true}));location.assign('/analise_sucesso_1874387298.html?beta=1');}catch(e){showError(e.message==='checkout_existing'?'checkout_existing':'storageError');}return;}if(!$('consent').checked||!$('start-now').checked)return;
 const entered=$('promotion-code').value.trim().toUpperCase();if(!useWallet&&entered&&(!promo||promo.code!==entered||promo.tier!==tier)){showError('promotion_invalid');return;}
 pending=true;state();
 try{
  if(!window.isSecureContext||!crypto.subtle)throw Error('storageError');
  const documentHash=await digest(value),jurisdiction=existingCheckout()?$('jurisdiction').value:'unknown',language=existingCheckout()?$('report-language').value:'auto';
  let previous;try{previous=JSON.parse(sessionStorage.getItem(SESSION_KEY)||'null');}catch{}
  const same=previous?.proof&&previous.texto===value&&previous.tier===tier&&previous.category===category&&previous.jurisdiction===jurisdiction&&previous.language===language&&!!previous.wallet===useWallet&&(previous.promotionCode||'')===(useWallet?'':promo?.code||'');
  if(previous?.proof&&!same)throw Error('checkout_existing');
  if(useWallet&&(!walletAccount||(!same&&!confirm((buyWallet?'Comprar 1 crédito '+(tier==='premium'?'Premium por 12,99 €':'Completa por 6,99 €')+'? Pagamento único. Depois do pagamento, utilize o crédito na sua conta.':'Utilizar 1 crédito '+(tier==='premium'?'Premium':'Completa')+'? A análise começa agora.')+' O relatório ficará cifrado na ficha do cliente até o apagar. O documento original não será guardado.'))))throw Error('wallet_cancel');
  const retryOnly=!!(same&&!previous.sessionId&&Date.now()-previous.createdAt>=23*3600000);
  const proof=same?previous.proof:randomProof(),proofHash=await digest(proof);
  const draft={proof,texto:value,tier,category,jurisdiction,language,uiLanguage:lang,createdAt:same?previous.createdAt:Date.now(),...(useWallet?{wallet:true,...(buyWallet?{walletPurchase:randomProof().slice(0,32)}:{})}:promo?{promotionCode:promo.code,promotionAmount:promo.amount,promotionPercent:promo.percent}:{}),...(same&&previous.sessionId?{sessionId:previous.sessionId}:{})};
  try{sessionStorage.setItem(SESSION_KEY,JSON.stringify(draft));}catch{throw Error('storageError');}
  if(buyWallet){
   const purchase=await request('/api/status?workspace=account',{action:'walletCheckout',uid:walletAccount.uid,tier,purchase:draft.walletPurchase,accept:true});
   if(purchase.url){const url=new URL(purchase.url);if(url.protocol!=='https:'||url.hostname!=='checkout.stripe.com')throw Error('checkoutError');document.dispatchEvent(new CustomEvent('transparent:metric',{detail:'checkout_open'}));location.assign(url.href);return;}
   if(purchase.pending||purchase.confirmed){location.assign('/espaco.html#conta');return;}throw Error('checkoutError');
  }
  const result=useWallet?(draft.sessionId?{sessionId:draft.sessionId,resume:true}:await request('/api/status?workspace=account',{action:'walletRedeem',uid:walletAccount.uid,documentHash,proofHash,jurisdiction,language,tier,category,accept:true})):await request('/api/checkout',{documentHash,proofHash,jurisdiction,language,tier,category,startNow:true,consentAccepted:true,...(promo?{promotionCode:promo.code,expectedPrice:promo.amount}:{}),...(retryOnly?{retryOnly:true}:{}),...(draft.sessionId?{resumeSession:draft.sessionId}:{})});
  if(typeof result.sessionId!=='string'||!(/^(?:cs_(?:test|live)_[A-Za-z0-9]{10,250}|gc_(?:test|live)_[A-Za-z0-9_-]{24}_[a-f0-9]{32})$/.test(result.sessionId)))throw Error('checkoutError');
  try{sessionStorage.setItem(SESSION_KEY,JSON.stringify({...draft,sessionId:result.sessionId}));}catch{throw Error('storageError');}
  if(result.resume===true){location.assign('/analise_sucesso_1874387298.html?session_id='+encodeURIComponent(result.sessionId));return;}
  if(typeof result.url!=='string'||!result.url.startsWith('https://checkout.stripe.com/'))throw Error('checkoutError');document.dispatchEvent(new CustomEvent('transparent:metric',{detail:'checkout_open'}));location.assign(result.url);
 }catch(e){const key=e.message;if(key==='checkout_expired'){try{sessionStorage.removeItem(SESSION_KEY)}catch{}}if(key==='wallet_cancel'){clearError()}else if(key==='no_credit'){error.hidden=false;error.textContent='Não existe um crédito disponível neste plano. Consulte a sua ficha de cliente para confirmar ou comprar um crédito.';}else showError(copy.pt[key]?key:'checkoutError');pending=false;state();}
});
function restore(){try{const draft=JSON.parse(sessionStorage.getItem(SESSION_KEY)||'null');if(draft?.texto&&draft?.proof&&Date.now()-draft.createdAt<7*86400000){let docs;try{docs=draft.tier==='premium'?JSON.parse(draft.texto):null}catch{}text.value=docs?.documentA??draft.texto;$('second-contract').value=docs?.documentB||'';$('plan-select').value=draft.tier||'standard';$('category').value=draft.category||'auto';$('jurisdiction').value=draft.jurisdiction||'unknown';$('report-language').value=draft.language||'auto';if(draft.promotionCode&&Number.isInteger(draft.promotionAmount)){promo={code:draft.promotionCode,amount:draft.promotionAmount,percent:draft.promotionPercent,tier:draft.tier};$('promotion-code').value=promo.code;$('promotion-field').open=true;}status.textContent=t('restored');$('second-file-status').hidden=!$('second-contract').value;$('second-file-status').textContent=$('second-contract').value?t('ready'):'';updateCount();return true;}else if(draft)sessionStorage.removeItem(SESSION_KEY);}catch{}}


// Only expose the draft in a user-opened dialog. Discard its buffer on every close.
const review=$('text-review'),buffer=$('review-value');
const words={
 pt:['Colar texto','Rever texto','Contrato','Segundo contrato','Cole o texto ou corrija a leitura. Confirme os valores, os prazos e os dados pessoais antes de avançar.','Cancelar','Usar texto','Texto revisto','O texto precisa de pelo menos 40 caracteres legíveis.','Limite de 100 000 caracteres ultrapassado.','Retirar segundo contrato'],
 en:['Paste text','Review text','Contract','Second contract','Paste or correct the text. Check amounts, dates and personal details before continuing.','Cancel','Use text','Text reviewed','Enter at least 40 readable characters.','The 100,000 character limit has been exceeded.','Remove second contract'],
 es:['Pegar texto','Revisar texto','Contrato','Segundo contrato','Pega o corrige el texto. Revisa importes, fechas y datos personales antes de continuar.','Cancelar','Usar texto','Texto revisado','Introduce al menos 40 caracteres legibles.','Se ha superado el límite de 100 000 caracteres.','Quitar segundo contrato']
};
let editing=null;
function reviewState(resume){
 const copy=words[lang]||words.pt;
 for(const [id,target,queue] of [['review-main',text,primary],['review-second',$('second-contract'),secondary]]){
  const trigger=$(id);
  trigger.hidden=!!resume||!!queue.count;
  trigger.disabled=busy||pending;
  trigger.textContent=copy[target.value?1:0];
  trigger.setAttribute('aria-label',trigger.textContent+' · '+copy[target===text?2:3]);
 }
}
function refreshReview(){
 const copy=words[lang]||words.pt,remove=editing!==text&&!buffer.value.trim()&&editing?.value;
 $('review-size').textContent=buffer.value.length.toLocaleString(lang)+' / 100 000';
 $('review-save').textContent=copy[remove?10:6];
 $('review-error').textContent='';
}
function openReview(target){
 if(pending||busy||existingCheckout())return;
 const copy=words[lang]||words.pt;
 editing=target;buffer.value=target.value;
 $('review-title').textContent=copy[target===text?2:3];
 $('review-guide').textContent=copy[4];$('review-back').textContent=copy[5];
 refreshReview();review.showModal();buffer.setSelectionRange(0,0);buffer.scrollTop=0;
}
$('review-main').onclick=()=>openReview(text);
$('review-second').onclick=()=>openReview($('second-contract'));
$('review-back').onclick=()=>review.close();
review.onclose=()=>{buffer.value='';editing=null};
buffer.oninput=refreshReview;
review.querySelector('form').onsubmit=e=>{
 e.preventDefault();
 if(!editing||busy||pending||existingCheckout())return;
 const copy=words[lang]||words.pt,value=buffer.value.trim();
 const pair=$('plan-select').value==='premium';
 const total=combineDocuments(editing===text?value:text.value,pair?(editing===text?$('second-contract').value:value):'');
 if(total.length>100000||(!preAnalyse(value).readable&&(editing===text||value||!editing.value))){
  $('review-error').textContent=copy[total.length>100000?9:8];return;
 }
 if(editing.value!==value){
  editing.value=value;editing.dispatchEvent(new Event('input',{bubbles:true}));
  const file=editing===text?status:$('second-file-status');
  file.hidden=!value;file.textContent=value?copy[7]:'';
  for(const id of ['consent','start-now','beta-consent'])$(id).checked=false;
  clearError();updateCount();state();
 }
 review.close();
};
setupUpgrade({getLang:()=>lang,refresh:state,updateCount,clearError,showError});setLang(lang);installAccessibility(lang);try{localStorage.removeItem('contrato_texto')}catch{}const restoredDraft=restore();const selectedPlan=new URLSearchParams(location.search).get('plano');if(!restoredDraft&&['free','standard','premium'].includes(selectedPlan))$('plan-select').value=selectedPlan;const categoryParam=new URLSearchParams(location.search).get('tipo');if(!restoredDraft&&categoryParam&&['auto','telecom','rental','employment','credit','vehicle','insurance','energy','gym','services','business'].includes(categoryParam))$('category').value=categoryParam;updateUpgrade(lang);updateCount();state();
$('jurisdiction').addEventListener('change',updateCount);
window.addEventListener('pageshow',()=>{pending=false;state();});

fetch('/api/status?workspace=account',{cache:'no-store',credentials:'same-origin'}).then(r=>r.ok?r.json():null).then(s=>{walletAccount=s?.account||null;state()}).catch(()=>{});
fetch('/api/status',{cache:'no-store',signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(12000):undefined}).then(r=>r.ok?r.json():Promise.reject()).then(s=>{paidAvailable=s.paidAvailable===true;freeBetaAvailable=false;promotionsAvailable=s.promotionsAvailable===true;testMode=s.testMode===true&&paidAvailable;$('test-banner').hidden=!testMode;state();if(testMode&&!restoredDraft&&new URLSearchParams(location.search).get('demo')==='1'){const url=new URL(location.href);url.searchParams.delete('demo');history.replaceState(null,'',url.pathname+url.search+url.hash);void loadTestExample(selectedPlan==='premium'?'premium':'standard');}}).catch(()=>{paidAvailable=false;freeBetaAvailable=false;state();});

$('share-site').addEventListener('click',async()=>{const url=location.origin+'/';try{if(navigator.share)await navigator.share({title:'Transparent',url});else if(navigator.clipboard)await navigator.clipboard.writeText(url);else window.open('https://wa.me/?text='+encodeURIComponent(url),'_blank','noopener,noreferrer');}catch{}});

async function loadTestExample(tier='standard'){if(!testMode||busy||pending||text.value)return;try{if(sessionStorage.getItem(SESSION_KEY))return;}catch{return;}const sample='CONTRATO FICTÍCIO — APENAS PARA TESTE. O serviço custa 25 euros por mês. O contrato renova automaticamente por períodos de doze meses. O cliente pode cancelar mediante aviso escrito com 30 dias de antecedência. O contrato rege-se pela lei portuguesa.';$('plan-select').value=tier;$('plan-select').dispatchEvent(new Event('change',{bubbles:true}));$('report-language').value='auto';await extract(new File([sample],'contrato-teste.txt',{type:'text/plain'}));}
$('test-example').addEventListener('click',()=>void loadTestExample());
$('beta-example').addEventListener('click',()=>{if(!freeBetaAvailable||busy||pending||text.value)return;const sample='CONTRATO FICTÍCIO DE PRESTAÇÃO DE SERVIÇOS — APENAS PARA DEMONSTRAÇÃO. O preço mensal é de 25 euros. O contrato tem duração inicial de 12 meses e renova automaticamente por períodos iguais. O cancelamento exige aviso escrito com 30 dias de antecedência. Não existe taxa de cancelamento.';if($('plan-select').value==='free'){$('plan-select').value='premium';$('plan-select').dispatchEvent(new Event('change',{bubbles:true}));}void extract(new File([sample],'contrato-ficticio.txt',{type:'text/plain'}));});
$('second-contract').addEventListener('input',()=>{$('beta-consent').checked=false;});$('plan-select').addEventListener('change',()=>{$('beta-consent').checked=false;});

$('promotion-code').addEventListener('input',()=>{promo=null;$('promotion-status').textContent='';updateUpgrade(lang);state();});
$('plan-select').addEventListener('change',()=>{if(!existingCheckout()){promo=null;$('promotion-code').value='';$('promotion-status').textContent='';updateUpgrade(lang);state();}});
$('promotion-apply').addEventListener('click',async()=>{if(promoBusy||existingCheckout()||!promotionsAvailable)return;const tier=$('plan-select').value,code=$('promotion-code').value.trim().toUpperCase();promoBusy=true;promo=null;updateUpgrade(lang);state();try{const q=await request('/api/promotion',{tier,code});if($('plan-select').value!==tier)return;promo={...q,tier};$('promotion-code').value=q.code;$('promotion-status').textContent=v3(lang,'promotionApplied')+' −'+q.percent+'%';$('consent').checked=false;$('start-now').checked=false;$('beta-consent').checked=false;}catch{$('promotion-status').textContent=t('promotion_invalid');}finally{promoBusy=false;updateUpgrade(lang);state();}});

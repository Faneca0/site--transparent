import {preAnalyse,redact,combineDocuments} from './local.js';
import {setupUpgrade,updateUpgrade,v3} from './upgrade.js';
import {copy,getLanguage,translate,SESSION_KEY,request} from './i18n.js';
const $=id=>document.getElementById(id);
const form=$('analysis-form'),input=$('file-input'),drop=$('drop-zone'),text=$('contract-text'),progress=$('progress'),status=$('file-status'),button=$('checkout-button'),error=$('form-error');
const originals=new Map([...document.querySelectorAll('[data-i18n]')].map(e=>[e,e.textContent]));
let activeFileStatus=status;let paidAvailable=null;let lang=getLanguage(),busy=false,pending=false,pdfPromise,tessPromise,worker=null;
const t=k=>translate(lang,k);
function setLang(value){lang=copy[value]?value:'pt';document.documentElement.lang=lang==='pt'?'pt-PT':lang;$('ui-language').value=lang;for(const [el,original] of originals){el.textContent=lang==='pt'?original:copy[lang][el.dataset.i18n]||original;}try{localStorage.setItem('transparent:v2:language',lang)}catch{}updateCount();updateUpgrade(lang);}
function updateCount(){$('char-count').textContent=text.value.length.toLocaleString(lang)+' / 100 000';}
function showError(key){error.hidden=false;error.textContent=t(key);}
function clearError(){error.hidden=true;error.textContent='';}
function setStatus(key,value){activeFileStatus.hidden=false;activeFileStatus.textContent=t(key);progress.hidden=value==null;if(value!=null)progress.value=Math.max(0,Math.min(100,value));}
function state(){input.disabled=busy||pending;$('second-file').disabled=busy||pending;text.readOnly=busy||pending;button.disabled=busy||pending||($('plan-select').value!=='free'&&paidAvailable!==true);$('clear-draft').disabled=busy||pending;$('jurisdiction').disabled=pending;$('report-language').disabled=pending;$('consent').disabled=pending;const tier=$('plan-select').value;$('paid-status').hidden=tier==='free'||paidAvailable!==false;$('checkout-note').hidden=tier==='free';button.textContent=pending?t('pending'):v3(lang,tier==='free'?'freeCta':tier==='premium'?'premiumPay':'standardPay');$('plan-select').disabled=pending||busy;$('second-contract').readOnly=pending||busy;$('category').disabled=pending||busy;$('preflight').disabled=pending||busy;$('redact').disabled=pending||busy;}
function loadPdf(){if(!pdfPromise)pdfPromise=import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.mjs').then(p=>{p.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.mjs';return p;}).catch(e=>{pdfPromise=null;throw e;});return pdfPromise;}
function loadTess(){if(window.Tesseract)return Promise.resolve(window.Tesseract);if(!tessPromise)tessPromise=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';s.async=true;s.onload=()=>window.Tesseract?resolve(window.Tesseract):reject(Error());s.onerror=reject;document.head.append(s);}).catch(e=>{tessPromise=null;throw e;});return tessPromise;}
let ocrBase=0,ocrRange=100;
async function getWorker(){if(worker)return worker;const tess=await loadTess();const chosen=$('report-language').value;const map={fr:'fra',de:'deu',it:'ita',es:'spa',en:'eng',pt:'por'};const langs=[...new Set(['por','eng','spa',map[chosen]].filter(Boolean))];worker=await tess.createWorker(langs,1,{workerPath:'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js',logger:m=>{if(m.status==='recognizing text')setStatus('ocr',ocrBase+ocrRange*(m.progress||0));}});return worker;}
async function recognize(source,base,range){ocrBase=base;ocrRange=range;setStatus('ocr',base);const w=await getWorker();const r=await w.recognize(source);return r.data.text||'';}
async function extract(file,target=text){if(!file||busy||pending)return;clearError();const fileStatus=target===text?status:$('second-file-status');target.value='';$('consent').checked=false;$('free-result').hidden=true;fileStatus.textContent='';fileStatus.hidden=true;updateCount();const name=file.name.toLowerCase();if(file.size>20*1024*1024){showError('sizeError');return;}if(!/\.(pdf|jpg|jpeg|png|txt)$/.test(name)){showError('typeError');return;}activeFileStatus=fileStatus;busy=true;state();setStatus('reading',0);let result='';
try{
 if(name.endsWith('.pdf')){const pdfjs=await loadPdf();const pdf=await pdfjs.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,stopAtErrors:false}).promise;try{if(pdf.numPages>25)throw Error('pagesError');const pages=[];let total=0;for(let i=1;i<=pdf.numPages;i++){const page=await pdf.getPage(i);const content=await page.getTextContent();let pageText=content.items.map(x=>(x.str||'')+(x.hasEOL?'\n':' ')).join('').trim();const base=(i-1)/pdf.numPages*100,range=100/pdf.numPages;
 if(pageText.length<40){const view=page.getViewport({scale:1});const scale=Math.min(2.2,2200/Math.max(view.width,view.height));const viewport=page.getViewport({scale});const canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);try{await page.render({canvasContext:canvas.getContext('2d',{alpha:false}),viewport}).promise;const recognized=await recognize(canvas,base,range);if(recognized.trim().length>pageText.length)pageText=recognized;}finally{canvas.width=0;canvas.height=0;}}
 pages.push(pageText);total+=pageText.length+2;if(total>100000)throw Error('lengthError');page.cleanup();setStatus('reading',i/pdf.numPages*100);}result=pages.join('\n\n');}finally{await pdf.destroy();}
 }else if(/\.(jpg|jpeg|png)$/.test(name)){result=await recognize(file,0,100);}else{result=await file.text();}
 if(result.length>100000)throw Error('lengthError');if(result.trim().length<40)throw Error('shortError');target.value=result.trim();if(target===text){$('free-result').hidden=true;text.dispatchEvent(new Event('input',{bubbles:true}));}updateCount();$('consent').checked=false;fileStatus.hidden=false;fileStatus.textContent=file.name+' · '+t('ready');
}catch(e){showError(['pagesError','lengthError','shortError'].includes(e.message)?e.message:'readError');fileStatus.textContent='';fileStatus.hidden=true;}finally{if(worker){try{await worker.terminate()}catch{}worker=null;}busy=false;activeFileStatus=status;progress.hidden=true;state();input.value='';$('second-file').value='';}}
input.addEventListener('change',()=>extract(input.files[0]));
$('second-file').addEventListener('change',()=>extract($('second-file').files[0],$('second-contract')));
for(const event of ['dragenter','dragover'])drop.addEventListener(event,e=>{e.preventDefault();if(!busy&&!pending)drop.classList.add('drag');});
for(const event of ['dragleave','drop'])drop.addEventListener(event,e=>{e.preventDefault();drop.classList.remove('drag');});
drop.addEventListener('drop',e=>extract(e.dataTransfer.files[0]));
text.addEventListener('input',()=>{updateCount();clearError();$('consent').checked=false;});
$('ui-language').addEventListener('change',e=>{setLang(e.target.value);state();});
$('clear-draft').addEventListener('click',()=>{try{if(sessionStorage.getItem(SESSION_KEY)&&!confirm(t('clear_checkout_warning')))return;}catch{}text.value='';$('second-contract').value='';text.dispatchEvent(new Event('input',{bubbles:true}));$('free-result').hidden=true;input.value='';status.textContent='';$('second-file-status').textContent='';$('second-file-status').hidden=true;$('consent').checked=false;clearError();updateCount();try{sessionStorage.removeItem(SESSION_KEY);localStorage.removeItem('contrato_texto')}catch{}});
async function digest(s){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');}
function randomProof(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');}
form.addEventListener('submit',async e=>{e.preventDefault();if(busy||pending)return;clearError();const tier=$('plan-select').value;if(tier==='free'){$('preflight').click();return;}if(paidAvailable!==true)return;if(!preAnalyse(text.value).readable){showError('shortError');return;}const category=$('category').value,second=tier==='premium'?$('second-contract').value:'';if(second.trim()&&!preAnalyse(second).readable){showError('shortError');return;}const value=combineDocuments(text.value,second);if(text.value.trim().length<40){showError('shortError');return;}if(value.length>100000){showError('lengthError');return;}if(!$('consent').checked)return;
 pending=true;state();
 try{
  if(!window.isSecureContext||!crypto.subtle)throw Error('storageError');
  const documentHash=await digest(value),jurisdiction=$('jurisdiction').value,language=$('report-language').value;
  let previous;try{previous=JSON.parse(sessionStorage.getItem(SESSION_KEY)||'null');}catch{}
  const same=previous?.proof&&previous.texto===value&&previous.tier===tier&&previous.category===category&&previous.jurisdiction===jurisdiction&&previous.language===language;
  if(previous?.proof&&!same)throw Error('checkout_existing');
  const proof=same?previous.proof:randomProof(),proofHash=await digest(proof);
  const draft={proof,texto:value,tier,category,jurisdiction,language,uiLanguage:lang,createdAt:same?previous.createdAt:Date.now(),...(same&&previous.sessionId?{sessionId:previous.sessionId}:{})};
  try{sessionStorage.setItem(SESSION_KEY,JSON.stringify(draft));}catch{throw Error('storageError');}
  const result=await request('/api/checkout',{documentHash,proofHash,jurisdiction,language,tier,category,...(draft.sessionId?{resumeSession:draft.sessionId}:{})});
  if(typeof result.sessionId!=='string'||!/^cs_(test|live)_[A-Za-z0-9]{10,250}$/.test(result.sessionId))throw Error('checkoutError');
  try{sessionStorage.setItem(SESSION_KEY,JSON.stringify({...draft,sessionId:result.sessionId}));}catch{throw Error('storageError');}
  if(result.resume===true){location.assign('/analise_sucesso_1874387298.html?session_id='+encodeURIComponent(result.sessionId));return;}
  if(typeof result.url!=='string'||!result.url.startsWith('https://checkout.stripe.com/'))throw Error('checkoutError');location.assign(result.url);
 }catch(e){const key=e.message;if(key==='checkout_expired'){try{sessionStorage.removeItem(SESSION_KEY)}catch{}}showError(copy.pt[key]?key:'checkoutError');pending=false;state();}
});
function restore(){try{const draft=JSON.parse(sessionStorage.getItem(SESSION_KEY)||'null');if(draft?.texto&&draft?.proof&&Date.now()-draft.createdAt<7*86400000){let docs;try{docs=draft.tier==='premium'?JSON.parse(draft.texto):null}catch{}text.value=docs?.documentA??draft.texto;$('second-contract').value=docs?.documentB||'';$('plan-select').value=draft.tier||'standard';$('category').value=draft.category||'auto';$('jurisdiction').value=draft.jurisdiction||'unknown';$('report-language').value=draft.language||'auto';status.textContent=t('restored');$('second-file-status').hidden=!$('second-contract').value;$('second-file-status').textContent=$('second-contract').value?t('ready'):'';updateCount();return true;}else if(draft)sessionStorage.removeItem(SESSION_KEY);}catch{}}

setupUpgrade({getLang:()=>lang,refresh:state,updateCount,clearError,showError});setLang(lang);try{localStorage.removeItem('contrato_texto')}catch{}const restoredDraft=restore();const selectedPlan=new URLSearchParams(location.search).get('plano');if(!restoredDraft&&['free','standard','premium'].includes(selectedPlan))$('plan-select').value=selectedPlan;const categoryParam=new URLSearchParams(location.search).get('tipo');if(categoryParam&&[...$('category').options].some(o=>o.value===categoryParam))$('category').value=categoryParam;updateUpgrade(lang);state();
window.addEventListener('pageshow',()=>{pending=false;state();});

const paidStatus=$('paid-status');fetch('/api/status',{cache:'no-store'}).then(r=>r.ok?r.json():Promise.reject()).then(s=>{paidAvailable=s.paidAvailable===true;paidStatus.hidden=paidAvailable;paidStatus.textContent=paidAvailable?'':v3(lang,'paidUnavailable');state();}).catch(()=>{paidAvailable=false;paidStatus.hidden=false;paidStatus.textContent=v3(lang,'paidUnavailable');state();});
$('ui-language').addEventListener('change',()=>{if(paidAvailable===false)paidStatus.textContent=v3(lang,'paidUnavailable');});
$('share-site').addEventListener('click',async()=>{const url=location.origin+'/';try{if(navigator.share)await navigator.share({title:'Transparent',url});else if(navigator.clipboard)await navigator.clipboard.writeText(url);else window.open('https://wa.me/?text='+encodeURIComponent(url),'_blank','noopener,noreferrer');}catch{}});

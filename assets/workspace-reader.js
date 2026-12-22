// Reuse the contract reader's file checks and pinned OCR/PDF modules. No uploads.
import {inspectFile,scaledDimensions,documentDeadline,choosePageText,detectFileExtension} from './file-safety.js';
import {preAnalyse} from './local.js';
import {likelyBlankPage} from './document-hints.js';
export async function readDocument(input,progress=()=>{}){
 const batch=Array.isArray(input)?input:[input],file=batch[0];
 if(!file||batch.length>25||batch.reduce((sum,page)=>sum+page.size,0)>20*1024*1024)throw Error('readError');
 if(Array.isArray(input)&&batch.some(page=>!['jpg','jpeg','png'].includes(detectFileExtension(page))))throw Error('readError');

 let worker=null,pdfPromise,tessPromise,result='',pageCount=0;
 const setStatus=(k,n)=>progress(n), extension=detectFileExtension(file),name='document.'+extension;
 if(!extension||file.size>20*1024*1024)throw Error('readError');
function loadPdf(){if(!pdfPromise)pdfPromise=documentDeadline(import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/pdf.mjs'),30000).then(p=>{p.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/pdf.worker.mjs';return p;}).catch(e=>{pdfPromise=null;throw e;});return pdfPromise;}
function loadTess(){if(window.Tesseract)return Promise.resolve(window.Tesseract);if(!tessPromise)tessPromise=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';s.async=true;const timer=setTimeout(()=>{s.remove();reject(Error('readError'));},30000);s.onload=()=>{clearTimeout(timer);window.Tesseract?resolve(window.Tesseract):reject(Error());};s.onerror=()=>{clearTimeout(timer);s.remove();reject(Error('readError'));};document.head.append(s);}).catch(e=>{tessPromise=null;throw e;});return tessPromise;}
let ocrBase=0,ocrRange=100,ocrConfidence=0;
async function getWorker(){if(worker)return worker;const tess=await loadTess();const langs=['por','eng','spa'];let current=true;try{worker=await documentDeadline(tess.createWorker(langs,1,{workerPath:'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js',corePath:'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1',logger:m=>{if(current&&m.status==='recognizing text')setStatus('ocr',ocrBase+ocrRange*(m.progress||0));}}),90000,w=>w.terminate());return worker;}catch(e){current=false;throw e;}}
async function recognize(source,base,range){ocrBase=base;ocrRange=range;ocrConfidence=0;setStatus('ocr',base);const w=await getWorker();const r=await documentDeadline(w.recognize(source),60000);ocrConfidence=Number(r.data.confidence||0);return r.data.text||'';}
async function readPhoto(file,checked,base,range){let result='';const dimensions=scaledDimensions(checked.width,checked.height);let bitmap,canvas;
 try{if(typeof createImageBitmap==='function'){try{bitmap=await createImageBitmap(file,{resizeWidth:dimensions.width,resizeHeight:dimensions.height,resizeQuality:'high'});}catch{}}
 if(bitmap){const safe=scaledDimensions(bitmap.width,bitmap.height);canvas=document.createElement('canvas');canvas.width=safe.width;canvas.height=safe.height;const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);result=await recognize(canvas,base,range);}else{if(checked.width*checked.height>6000000)throw Error('unreadablePage');result=await recognize(file,base,range);}if(ocrConfidence<40||!result.trim())throw Error('unreadablePage');}finally{bitmap?.close();if(canvas){canvas.width=0;canvas.height=0;}}return result;}
try{
 const header=new Uint8Array(await documentDeadline(file.slice(0,extension==='jpg'||extension==='jpeg'?file.size:1024).arrayBuffer(),15000));const checked=inspectFile(header,extension);if(!checked.ok)throw Error('readError');
 if(name.endsWith('.pdf')){const pdfjs=await loadPdf();const loading=pdfjs.getDocument({data:await documentDeadline(file.arrayBuffer(),15000),isEvalSupported:false,stopAtErrors:false});let pdf;try{pdf=await documentDeadline(loading.promise,30000,p=>p.destroy());}catch(e){try{await documentDeadline(loading.destroy(),5000);}catch{}throw e;}try{if(pdf.numPages>25)throw Error('pagesError');pageCount=pdf.numPages;const pages=[];let total=0;for(let i=1;i<=pdf.numPages;i++){const page=await documentDeadline(pdf.getPage(i),15000,p=>p.cleanup());const content=await documentDeadline(page.getTextContent(),20000);let pageText=content.items.map(x=>(x.str||'')+(x.hasEOL?'\n':' ')).join('').trim();const base=(i-1)/pdf.numPages*100,range=100/pdf.numPages;
 let needsOcr=pageText.length<120;if(needsOcr&&preAnalyse(pageText).readable){const ops=await documentDeadline(page.getOperatorList(),15000);const imageOps=new Set([pdfjs.OPS.paintImageXObject,pdfjs.OPS.paintInlineImageXObject,pdfjs.OPS.paintImageMaskXObject,pdfjs.OPS.paintImageXObjectRepeat,pdfjs.OPS.paintInlineImageXObjectGroup].filter(Number.isInteger));needsOcr=ops.fnArray.some(op=>imageOps.has(op));}if(needsOcr){const view=page.getViewport({scale:1});const dimensions=scaledDimensions(view.width*2.5,view.height*2.5);const scale=Math.min(dimensions.width/view.width,dimensions.height/view.height);const viewport=page.getViewport({scale});const canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);try{const task=page.render({canvasContext:canvas.getContext('2d',{alpha:false}),viewport});try{await documentDeadline(task.promise,20000);}catch(e){try{task.cancel();}catch{}throw e;}if(!likelyBlankPage(canvas)){let recognized='';try{recognized=await recognize(canvas,base,range);}catch{throw Error('unreadablePage');}pageText=choosePageText(pageText,recognized,ocrConfidence);}}finally{canvas.width=0;canvas.height=0;}}
 pages.push(pageText);total+=pageText.length+2;if(total>100000)throw Error('lengthError');page.cleanup();setStatus('reading',i/pdf.numPages*100);}result=pages.join('\n\n');}finally{try{await documentDeadline(pdf.destroy(),5000);}catch{}}
 }else if(/\.(jpg|jpeg|png)$/.test(name)){const pages=[];
 for(const [i,page] of batch.entries()){
  const info=i===0?checked:inspectFile(new Uint8Array(await documentDeadline(page.arrayBuffer(),15000)),detectFileExtension(page));
  if(!info.ok)throw Error('readError');
  pages.push(await readPhoto(page,info,i*100/batch.length,100/batch.length));
  if(pages.join('\n\n').length>100000)throw Error('readError');
 }
 result=pages.join('\n\n');
 }else{result=await documentDeadline(file.text(),15000);}
 
 if(!result.trim()||result.length>100000)throw Error('readError');
 return result.trim();
 }finally{if(worker)try{await documentDeadline(worker.terminate(),5000)}catch{}}
}

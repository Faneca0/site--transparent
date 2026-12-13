// File signatures and image dimensions are checked locally before starting PDF/OCR workers.
export const MAX_IMAGE_PIXELS=40000000;
export function inspectFile(bytes,extension){
 const a=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes),v=new DataView(a.buffer,a.byteOffset,a.byteLength);
 if(extension==='pdf')return {ok:new TextDecoder().decode(a.subarray(0,1024)).includes('%PDF-')};
 if(extension==='txt')return {ok:!a.includes(0)};
 let width=0,height=0;
 if(extension==='png'){
  if(a.length<24||![137,80,78,71,13,10,26,10].every((n,i)=>a[i]===n)||String.fromCharCode(...a.subarray(12,16))!=='IHDR')return {ok:false};
  width=v.getUint32(16);height=v.getUint32(20);
 }else if(extension==='jpg'||extension==='jpeg'){
  if(a[0]!==255||a[1]!==216)return {ok:false};
  let i=2;while(i+3<a.length){
   if(a[i++]!==255)return {ok:false};while(a[i]===255)i++;
   const marker=a[i++];if(marker===217||marker===218)break;
   if(marker===1||marker>=208&&marker<=215)continue;
   if(i+2>a.length)break;const len=v.getUint16(i);if(len<2||i+len>a.length)break;
   if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)&&len>=8){height=v.getUint16(i+3);width=v.getUint16(i+5);break;}
   i+=len;
  }
 }else return {ok:false};
 return {ok:width>0&&height>0&&width*height<=MAX_IMAGE_PIXELS,width,height};
}
export function scaledDimensions(width,height,maxEdge=2600,maxPixels=6000000){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)throw Error('unreadablePage');
 const scale=Math.min(1,maxEdge/Math.max(width,height),Math.sqrt(maxPixels/width/height));
 return {width:Math.max(1,Math.floor(width*scale)),height:Math.max(1,Math.floor(height*scale))};
}

// Bound asynchronous document work. Late resources are disposed, not reused by a later upload.
export function documentDeadline(work,ms,onLate=()=>{},schedule=setTimeout,cancel=clearTimeout){
 return new Promise((resolve,reject)=>{
  let expired=false;
  const timer=schedule(()=>{expired=true;reject(Error('readError'));},ms);
  Promise.resolve(work).then(value=>{if(expired){Promise.resolve().then(()=>onLate(value)).catch(()=>{});return;}cancel(timer);resolve(value);},error=>{if(!expired){cancel(timer);reject(error);}});
 });
}
export function choosePageText(nativeText,ocrText,confidence,blank=false){
 const native=String(nativeText||'').trim(),scanned=String(ocrText||'').trim();
 if(blank)return native;
 // Sparse PDF text is often a header over a scanned body. Do not silently accept it after failed OCR.
 if(!Number.isFinite(confidence)||confidence<40||scanned.length<12)throw Error('unreadablePage');
 return scanned.length>native.length?scanned:native;
}

// Browser document pickers sometimes omit the suffix; validate the detected format by signature afterwards.
export function detectFileExtension(file){const name=String(file?.name||'').toLowerCase(),suffix=/\.(pdf|jpe?g|png|txt)$/.exec(name);if(suffix)return suffix[1];if(/\.[a-z0-9]{1,10}$/.test(name))return '';const types={'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png','text/plain':'txt'},mime=String(file?.type||'').toLowerCase();return Object.hasOwn(types,mime)?types[mime]:'';}

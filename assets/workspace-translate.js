// Progressive enhancement: browser-provided, device-local translation only.
export const pairs=[['pt','Português'],['en','English'],['es','Español'],['fr','Français'],['de','Deutsch'],['it','Italiano']];
export const supported=()=>typeof globalThis.Translator?.create==='function';
export async function translate(text,from,to,progress,engine=globalThis.Translator){
 if(!engine||!text.trim()||text.length>10000||from===to||![from,to].every(v=>pairs.some(([k])=>k===v)))throw Error('translation');
 const options={sourceLanguage:from,targetLanguage:to};
 let session;
 try{
  if(await engine.availability(options)==='unavailable')throw Error('translation');
  session=await engine.create({...options,monitor(m){m.addEventListener('downloadprogress',event=>progress(Math.round(event.loaded*100)))}});
  const result=await session.translate(text);
  if(!result.trim())throw Error('translation');
  return result;
 }catch{throw Error('translation')}finally{session?.destroy?.()}
}

// Prefer a local, browser-managed model when the user explicitly asks for it.
export const summarySupported=()=>typeof globalThis.Summarizer?.create==='function';
export async function deviceSummary(text,lang,progress,engine=globalThis.Summarizer){
 if(!engine||!text?.trim()||text.length>10000||!['pt','en','es'].includes(lang))throw Error('aiLocal');
 const options={type:'key-points',format:'plain-text',length:'medium',outputLanguage:lang};
 let session;
 try{
  if(await engine.availability(options)==='unavailable')throw Error();
  session=await engine.create({...options,monitor:m=>m.addEventListener('downloadprogress',e=>progress(Math.round(e.loaded*100)))});
  const result=await session.summarize(text);
  if(!result?.trim())throw Error();
  return result.trim();
 }catch{throw Error('aiLocal')}finally{session?.destroy?.()}
}

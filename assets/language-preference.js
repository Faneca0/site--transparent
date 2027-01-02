// A language chosen by the visitor is a functional preference, not analytics.
// v2 values were written automatically even when the visitor never chose a language.
const KEY='transparent:v3:language-choice', COOKIE='tb_ui_language_v3';
const normalize=(value,supported)=>{const code=String(value||'').trim().toLowerCase().split(/[-_]/)[0];return supported.includes(code)?code:null};
export function resolveLanguage({query,manual,shared,languages=[],supported=['pt','en'],fallback='en'}={}){
 for(const value of [query,shared,manual,...languages]){const code=normalize(value,supported);if(code)return code;}
 return supported.includes(fallback)?fallback:supported[0];
}
export function preferredLanguage(supported=['pt','en'],fallback='en'){
 let manual,shared,query,languages=[];
 try{query=new URLSearchParams(location.search).get('lang')}catch{}
 try{manual=localStorage.getItem(KEY)}catch{}
 try{shared=document.cookie.split(';').map(c=>c.trim()).find(c=>c.startsWith(COOKIE+'='))?.split('=')[1]}catch{}
 try{languages=[...(navigator.languages||[]),navigator.language]}catch{}
 return resolveLanguage({query,manual,shared,languages,supported,fallback});
}
export function rememberLanguage(value){
 const lang=normalize(value,['pt','en','es']);if(!lang)return;
 try{localStorage.setItem(KEY,lang)}catch{}
 try{const h=location.hostname.toLowerCase();if(h==='transparent.bond'||h.endsWith('.transparent.bond'))document.cookie=COOKIE+'='+lang+'; Domain=transparent.bond; Path=/; Max-Age=31536000; SameSite=Lax; Secure'}catch{}
 // A previously propagated query must not win over the new explicit choice after refresh.
 try{const u=new URL(location.href);if(u.searchParams.has('lang')){u.searchParams.set('lang',lang);history.replaceState(null,'',u.href)}}catch{}
}

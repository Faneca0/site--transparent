// Aggregate only; no storage, cookies, unique identifiers, raw referrers or query strings.
import {metricSource,relaunchTopic} from './metric-source.js?v=657';
const path=location.pathname==='/index.html'?'/':location.pathname;
const source=()=>metricSource(location.search,document.referrer,location.origin);
const optedOut=()=>navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'||window.doNotTrack==='1';
export function metric(event){if(optedOut())return;fetch('/api/metrics',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({event,page:path,source:source(),...(event==='page'&&relaunchTopic(location.search,path)?{campaign:relaunchTopic(location.search,path)}:{})}),credentials:'omit',referrerPolicy:'no-referrer',keepalive:true}).catch(()=>{});}
metric('page');
document.addEventListener('transparent:metric',e=>{if(['free_analysis','checkout_open','resource_used'].includes(e.detail))metric(e.detail);});

// Count only explicit plan navigation; no form contents, personal data or cross-page identifiers.
document.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(!a)return;try{const u=new URL(a.href,location.href);if(u.origin!==location.origin)return;if(u.pathname==='/planos.html'||(u.pathname==='/analisar.html'&&['standard','premium'].includes(u.searchParams.get('plano'))))metric('plan_click');}catch{}});


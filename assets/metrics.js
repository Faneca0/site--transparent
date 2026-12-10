// Aggregate only; no storage, cookies, unique identifiers, raw referrers or query strings.
const allowed=['direct','google','bing','instagram','facebook','tiktok','whatsapp','linkedin','other'];
const path=location.pathname==='/index.html'?'/':location.pathname;
function source(){const s=new URLSearchParams(location.search).get('utm_source')?.toLowerCase();if(allowed.includes(s))return s;try{const u=new URL(document.referrer);if(u.origin===location.origin)return 'other';const h=u.hostname.toLowerCase();for(const x of ['google','bing','instagram','facebook','tiktok','whatsapp','linkedin'])if(h===x+'.com'||h.endsWith('.'+x+'.com')||(x==='google'&&/(^|\.)google\.(pt|co\.uk|fr|de|es|it)$/.test(h)))return x;return 'other';}catch{return 'direct';}}
const optedOut=()=>navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'||window.doNotTrack==='1';
export function metric(event){if(optedOut())return;fetch('/api/metrics',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({event,page:path,source:source()}),credentials:'omit',referrerPolicy:'no-referrer',keepalive:true}).catch(()=>{});}
metric('page');
document.addEventListener('transparent:metric',e=>{if(['free_analysis','checkout_open'].includes(e.detail))metric(e.detail);});

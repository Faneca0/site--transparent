const host=location.hostname.toLowerCase(), area=document.body.dataset.area;
const apex='https://transparent.bond';
const hosts={travel:'travel.transparent.bond',auto:'auto.transparent.bond',contracts:'contracts.transparent.bond',consumer:'consumer.transparent.bond'};
export const customHost=Object.values(hosts).includes(host);
const onApex=host==='transparent.bond'||host==='www.transparent.bond';
const real=onApex||customHost;
const qs=new URLSearchParams(location.search);
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const languageKey='transparent:v2:language';
function initialLanguage(){let stored;try{stored=localStorage.getItem(languageKey)}catch{}return ['en','pt'].includes(qs.get('lang'))?qs.get('lang'):['en','pt'].includes(stored)?stored:'en'}
let lang=initialLanguage();
const tabs=$$('[data-portal-tab]'), views=$$('[data-portal-view]'), subs=$$('[data-portal-subtab]'), subviews=$$('[data-portal-subview]');
const travelHashes={planner:'plan',budget:'plan',tickets:'explore',esim:'explore',partners:'explore',testcheckout:'plan'};
const defaultTab=tabs[0]?.dataset.portalTab;
function linkURL(u,language,carry=false){const url=new URL(u,location.href);url.searchParams.set('lang',language);if(carry){for(const k of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','utm_id']){const v=qs.get(k);if(v&&v.length<=120&&!/[\r\n]/.test(v))url.searchParams.set(k,v)}}return url.href}
function languageLinks(){for(const a of $$('[data-platform]')){const k=a.dataset.platform;if(!Object.hasOwn(hosts,k))continue;if(!a.dataset.original)a.dataset.original=a.getAttribute('href');a.href=linkURL(real?'https://'+hosts[k]+'/':a.dataset.original,lang,true)}for(const a of $$('[data-root]'))a.href=linkURL(real?apex+'/':'/',lang,true);for(const a of $$('[data-apex]')){if(!a.dataset.original)a.dataset.original=a.getAttribute('href');if(customHost){const path=a.dataset.original;if(area==='travel'&&['/voos.html','/explorar-viagens.html','/ferramentas-viagem.html'].includes(path)){a.href=linkURL(path,lang,true);continue;}if(!path.startsWith('/')||path.startsWith('//'))continue;a.href=linkURL(new URL(path,apex).href,lang,true)}else a.href=a.dataset.original}}
function renderLanguage(value){lang=value==='pt'?'pt':'en';document.documentElement.lang=lang==='pt'?'pt-PT':'en';try{localStorage.setItem(languageKey,lang)}catch{}for(const n of $$('[data-en][data-pt]'))n.textContent=n.dataset[lang];const b=$('#lang');if(b){b.textContent=lang==='pt'?'EN':'PT';b.setAttribute('aria-label',lang==='pt'?'English':'Português')}languageLinks()}
if(area!=='travel'){$('#lang')?.addEventListener('click',()=>renderLanguage(lang==='en'?'pt':'en'));renderLanguage(lang)}
else{renderLanguage(lang);document.addEventListener('transparent:travel-language',e=>renderLanguage(e.detail))}
function selectFromHash(){
 const raw=location.hash.slice(1).toLowerCase();const hash=raw.replace(/[^a-z]/g,'');const target=views.some(x=>x.dataset.portalView===hash)?hash:(area==='travel'?travelHashes[hash]:null)||defaultTab;if(!target)return;
 for(const x of views)x.hidden=x.dataset.portalView!==target;
 for(const x of tabs){if(x.dataset.portalTab===target)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current')}
 if(target==='explore'){const selected=subs.some(x=>x.dataset.portalSubtab===hash)?hash:'tickets';for(const x of subviews)x.hidden=x.dataset.portalSubview!==selected;for(const x of subs){if(x.dataset.portalSubtab===selected)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current')}}
 if(hash==='budget')$('.portal-budget-details')?.setAttribute('open','');
}
for(const a of [...tabs,...subs])a.addEventListener('click',e=>{e.preventDefault();const href=a.getAttribute('href');if(location.hash!==href)history.pushState(null,'',href);selectFromHash()});
window.addEventListener('hashchange',selectFromHash);window.addEventListener('popstate',selectFromHash);selectFromHash();
if(area==='hub'){
 const old={'#analisar':'/analisar.html','#planos':'/planos.html','#como-funciona':'/como-funciona.html','#exemplo':'/exemplo.html','#faq':'/ajuda.html','#privacidade':'/privacidade.html','#termos':'/termos.html','#tipos-contrato':'/contratos.html'};
 const route=old[location.hash]||(qs.has('tipo')||qs.has('cancelado')?'/analisar.html':'');if(route)location.replace(route+location.search);
 // Root marketing consent and aggregate funnel remain on the canonical origin only.
 if(onApex){import('./metrics.js?v=655').catch(()=>{});import('./metricool.js').catch(()=>{})}
}
const today=new Date(),dateISO=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
const flight=$('#portal-flightform');if(flight){const from=flight.elements.origin,to=flight.elements.destination,dep=flight.elements.depart,ret=flight.elements.return;dep.min=dateISO;dep.value=dateISO;ret.min=dateISO;dep.addEventListener('change',()=>{ret.min=dep.value;if(ret.value&&ret.value<dep.value)ret.value=''});flight.addEventListener('submit',e=>{e.preventDefault();const origin=from.value.trim().toUpperCase(),destination=to.value.trim().toUpperCase();const status=$('#flight-message');if(!/^[A-Z]{3}$/.test(origin)||!/^[A-Z]{3}$/.test(destination)||origin===destination||dep.value<dateISO||(ret.value&&ret.value<dep.value)){status.textContent=lang==='pt'?'Confirma os aeroportos e as datas.':'Check your airport codes and dates.';return}const url=new URL('https://voos.transparent.bond/');url.search=new URLSearchParams({depart_date:dep.value,return_date:ret.value,origin_iata:origin,destination_iata:destination,currency:'eur',language:lang.toUpperCase(),with_request:'true',locale:lang.toUpperCase()});location.assign(url.href)})}
const ownership=$('#ownership');if(ownership)ownership.addEventListener('submit',e=>{e.preventDefault();const v=Object.fromEntries(new FormData(ownership));const n=Object.values(v).map(Number);if(n.some(x=>!Number.isFinite(x)||x<0||x>1000000))return;const total=+v.purchase+5*(+v.running + +v.insurance + +v.maintenance)-v.resale;$('#ownership-result').textContent=(lang==='pt'?'Custo líquido estimado: ':'Estimated net cost: ')+new Intl.NumberFormat(lang==='pt'?'pt-PT':'en-IE',{style:'currency',currency:'EUR'}).format(total)});

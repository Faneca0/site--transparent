import {renderPremiumDemo} from './premium-demo-v563.js';
import {renderSample} from './report-layout-v560.js';
import {installAvailability} from './availability-v540.js';
import {installAccessibility,updateAccessibility} from './accessibility.js';
import {renderLegal} from './legal-copy.js';
import {copy,getLanguage} from './i18n.js';
import {updateUpgrade,setupPricingHelp} from './upgrade.js';
const oldRoutes={'#analisar':'/analisar.html','#planos':'/planos.html','#como-funciona':'/como-funciona.html','#exemplo':'/exemplo.html','#faq':'/ajuda.html','#privacidade':'/privacidade.html','#termos':'/termos.html','#tipos-contrato':'/contratos.html'};
if(location.pathname==='/'||location.pathname==='/index.html'){const params=new URLSearchParams(location.search);const route=oldRoutes[location.hash]||(params.has('tipo')||params.has('cancelado')?'/analisar.html':'');if(route)location.replace(route+location.search);}
const select=document.getElementById('ui-language'),originals=new Map([...document.querySelectorAll('[data-i18n]')].map(e=>[e,e.textContent]));let lang=getLanguage();const renderAvailability=installAvailability(()=>lang);function render(value){lang=Object.hasOwn(copy,value)?value:'pt';document.documentElement.lang=lang==='pt'?'pt-PT':lang;select.value=lang;for(const [el,original] of originals)el.textContent=lang==='pt'?original:copy[lang][el.dataset.i18n]||original;updateUpgrade(lang);renderLegal(lang);updateAccessibility(lang);renderAvailability();renderSample(document.getElementById('lux-sample-body'),lang);renderPremiumDemo(document.getElementById('premium-demo'),lang);try{localStorage.setItem('transparent:v2:language',lang)}catch{}}
select.addEventListener('change',()=>render(select.value));render(lang);installAccessibility(lang);setupPricingHelp(()=>lang);
document.getElementById('share-site')?.addEventListener('click',async()=>{const url=location.origin+'/';try{if(navigator.share)await navigator.share({title:'Transparent',url});else if(navigator.clipboard)await navigator.clipboard.writeText(url);else window.open('https://wa.me/?text='+encodeURIComponent(url),'_blank','noopener,noreferrer');}catch{}});

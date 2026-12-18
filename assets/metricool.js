// Optional marketing-page analytics only. No external code on document or payment pages.
const KEY='transparent:metricool:consent:v1';
const MAX_AGE=180*864e5;
const HASH='886576b6c6f1d1e3a9e0f23f46025956';
const ALLOWED=new Set(["/","/ajuda.html","/como-funciona.html","/contratos.html","/contratos/arrendamento.html","/contratos/compra-automovel.html","/contratos/credito.html","/contratos/empresarial.html","/contratos/energia.html","/contratos/ginasio.html","/contratos/seguros.html","/contratos/servicos.html","/contratos/telecomunicacoes.html","/contratos/trabalho.html","/exemplo.html","/index.html","/planos.html","/privacidade.html","/termos.html"]);
const CAMPAIGN_KEYS=new Set(['utm_source','utm_medium','utm_campaign','utm_content','utm_term','utm_id','fbclid','gclid','igshid','igsh']);
const ROUTE_HASHES=new Set(['#analisar','#planos','#como-funciona','#exemplo','#faq','#privacidade','#termos','#tipos-contrato']);
export function publicPage(path){return ALLOWED.has(path);}
export function canStripQuery(search){return [...new URLSearchParams(search).keys()].every(key=>CAMPAIGN_KEYS.has(key));}
export function readPreference(raw,now=Date.now()){try{const p=JSON.parse(raw);return p&&['yes','no'].includes(p.value)&&Number.isFinite(p.at)&&p.at<=now&&now-p.at<MAX_AGE?p.value:null;}catch{return null;}}
const optedOut=()=>navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'||window.doNotTrack==='1';
function safeStorage(){
  try{
    // Never load a third-party script when a contract, report or access key could be in browser storage.
    if(localStorage.getItem('contrato_texto'))return false;
    for(let i=0;i<sessionStorage.length;i++){const key=sessionStorage.key(i);if(!key||!/^transparent:(?:(?:v\d+:)?(?:language|navigation|nav|opening|winter))(?::[\w-]+)?$/.test(key))return false;}
    return true;
  }catch{return false;}
}
const COPY={
 pt:{message:'Ajude-nos a melhorar o site permitindo estatísticas de visitas via Metricool (sem cookies).',yes:'Aceitar estatísticas',no:'Recusar',privacy:'Privacidade',allowed:'Estatísticas autorizadas.',denied:'Estatísticas recusadas.',blocked:'Estatísticas desativadas pelas suas preferências de privacidade.',change:'Retirar autorização'},
 en:{message:'Help us improve the site by allowing visit statistics via Metricool (no cookies).',yes:'Accept statistics',no:'Decline',privacy:'Privacy',allowed:'Statistics enabled.',denied:'Statistics declined.',blocked:'Statistics disabled by your privacy preferences.',change:'Withdraw permission'},
 es:{message:'Ayúdenos a mejorar el sitio permitiendo estadísticas de visitas mediante Metricool (sin cookies).',yes:'Aceptar estadísticas',no:'Rechazar',privacy:'Privacidad',allowed:'Estadísticas autorizadas.',denied:'Estadísticas rechazadas.',blocked:'Estadísticas desactivadas por sus preferencias de privacidad.',change:'Retirar autorización'}
};
let started=false,tag=null;
function start(){
  if(started||optedOut()||!safeStorage()||location.hostname!=='transparent.bond'||!publicPage(location.pathname)||!canStripQuery(location.search))return;
  // Legacy home routing is handled by the site itself. Never transmit arbitrary URL parameters.
  if((location.pathname==='/'||location.pathname==='/index.html')&&ROUTE_HASHES.has(location.hash))return;
  try{
    if(location.hash){const id=decodeURIComponent(location.hash.slice(1));if(!document.getElementById(id))return;}
    // First-party grouped metrics have already read the campaign source; don't send click IDs or other query values to Metricool.
    if(location.search)history.replaceState(history.state,'',location.pathname+location.hash);
  }catch{return;}
  started=true;
  tag=document.createElement('script');
  tag.src='https://tracker.metricool.com/resources/be.js';
  tag.async=true;tag.referrerPolicy='no-referrer';
  tag.onload=()=>{try{if(!optedOut()&&preference()==='yes'&&safeStorage())window.beTracker?.t({hash:HASH});}catch{}};
  tag.onerror=()=>{started=false;tag?.remove();tag=null;};
  document.head.appendChild(tag);
}
const preference=()=>{try{return readPreference(localStorage.getItem(KEY));}catch{return null;}};
const setPreference=value=>{try{localStorage.setItem(KEY,JSON.stringify({value,at:Date.now()}));return preference()===value;}catch{return false;}};
const add=(parent,tagName,text,cls)=>{const n=document.createElement(tagName);if(text)n.textContent=text;if(cls)n.className=cls;parent.appendChild(n);return n;};
function initialize(){
  if(!publicPage(location.pathname))return;
  const settings=document.getElementById('metricool-preferences'),main=document.querySelector('main');
  if(!main&&!settings)return;
  let notice=null;
  function refresh(){
    notice?.remove();notice=null;
    const lang=(document.documentElement.lang||'pt').slice(0,2),c=COPY[lang]||COPY.pt,p=preference();
    if(settings){
      settings.replaceChildren();
      add(settings,'p',optedOut()?c.blocked:p==='yes'?c.allowed:p==='no'?c.denied:c.message);
      if(!optedOut())buttons(settings,c,p);
    }
    if(!settings&&!optedOut()&&!p&&main){
      notice=document.createElement('aside');notice.className='metricool-consent shell';notice.setAttribute('aria-label',c.privacy);
      add(notice,'p',c.message);
      buttons(notice,c,p);
      const link=add(notice,'a',c.privacy);link.href='/privacidade.html#estatisticas-metricool';
      main.prepend(notice);
    }
  }
  function choose(value){
    const wasStarted=started;
    if(!setPreference(value))return;
    if(value==='no'&&wasStarted){tag?.remove();location.reload();return;}
    refresh();if(value==='yes')start();
  }
  function buttons(parent,c,p){
    const row=add(parent,'div',null,'metricool-buttons');
    if(p!=='yes'){const b=add(row,'button',c.yes,'metricool-button');b.type='button';b.addEventListener('click',()=>choose('yes'));}
    if(p!=='no'){const b=add(row,'button',p==='yes'?c.change:c.no,'metricool-button');b.type='button';b.addEventListener('click',()=>choose('no'));}
  }
  refresh();
  document.getElementById('ui-language')?.addEventListener('change',()=>queueMicrotask(refresh));
  window.addEventListener('storage',e=>{if(e.key===KEY){if(started&&preference()!=='yes'){location.reload();return;}refresh();if(preference()==='yes')start();}});
  if(preference()==='yes')start();
}
if(typeof window!=='undefined'){
  if(document.readyState==='complete')initialize();else window.addEventListener('load',initialize,{once:true});
}

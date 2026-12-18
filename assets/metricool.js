// Optional marketing-page analytics only. No external code on document or payment pages.
const KEY='transparent:metricool:consent:v1';
const COOKIE='__Host-tb_metricool';
const MAX_AGE=180*864e5;
const HASH='886576b6c6f1d1e3a9e0f23f46025956';
const ALLOWED=new Set(["/","/ajuda.html","/como-funciona.html","/contratos.html","/contratos/arrendamento.html","/contratos/compra-automovel.html","/contratos/credito.html","/contratos/empresarial.html","/contratos/energia.html","/contratos/ginasio.html","/contratos/seguros.html","/contratos/servicos.html","/contratos/telecomunicacoes.html","/contratos/trabalho.html","/exemplo.html","/index.html","/planos.html","/privacidade.html","/termos.html"]);
const CAMPAIGN_KEYS=new Set(['utm_source','utm_medium','utm_campaign','utm_content','utm_term','utm_id','fbclid','gclid','igshid','igsh']);
const ROUTE_HASHES=new Set(['#analisar','#planos','#como-funciona','#exemplo','#faq','#privacidade','#termos','#tipos-contrato']);
export function publicPage(path){return ALLOWED.has(path);}
export function canStripQuery(search){return [...new URLSearchParams(search).keys()].every(key=>CAMPAIGN_KEYS.has(key));}
function record(raw,now=Date.now()){try{const p=JSON.parse(raw);return p&&['yes','no'].includes(p.value)&&Number.isFinite(p.at)&&p.at<=now&&now-p.at<MAX_AGE?p:null;}catch{return null;}}
export function readPreference(raw,now=Date.now()){return record(raw,now)?.value??null;}
export function readCookie(cookies){try{const part=cookies.split(';').map(x=>x.trim()).find(x=>x.startsWith(COOKIE+'='));return part?decodeURIComponent(part.slice(COOKIE.length+1)):null;}catch{return null;}}
export function resolvePreference(local,cookie,now=Date.now()){const a=record(local,now),b=record(cookie,now);if(!a)return b;if(!b)return a;if(a.at===b.at)return a.value==='no'?a:b;return a.at>b.at?a:b;}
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
 pt:{title:'Cookies e privacidade',message:'Utilizamos armazenamento necessário para o funcionamento do site. Com a tua autorização, o Metricool ajuda-nos a perceber que páginas são visitadas e a melhorar a Transparent.bond. As estatísticas são opcionais e não incluem o conteúdo dos contratos.',remember:'Um cookie de preferência guarda a tua escolha durante 180 dias. Podes alterá-la em qualquer momento na Política de Privacidade.',yes:'Aceitar estatísticas',no:'Continuar sem estatísticas',privacy:'Política de Privacidade',allowed:'Estatísticas autorizadas.',denied:'Estatísticas recusadas.',blocked:'Estatísticas desativadas pelas tuas preferências de privacidade.',change:'Retirar autorização'},
 en:{title:'Cookies and privacy',message:'We use storage necessary for the website to work. With your permission, Metricool helps us understand which pages are visited and improve Transparent.bond. Statistics are optional and do not include contract contents.',remember:'A preference cookie remembers your choice for 180 days. You can change it at any time in the Privacy Policy.',yes:'Accept statistics',no:'Continue without statistics',privacy:'Privacy Policy',allowed:'Statistics enabled.',denied:'Statistics declined.',blocked:'Statistics disabled by your privacy preferences.',change:'Withdraw permission'},
 es:{title:'Cookies y privacidad',message:'Utilizamos el almacenamiento necesario para que funcione el sitio. Con tu autorización, Metricool nos ayuda a conocer qué páginas se visitan y a mejorar Transparent.bond. Las estadísticas son opcionales y no incluyen el contenido de los contratos.',remember:'Una cookie de preferencias recuerda tu elección durante 180 días. Puedes cambiarla en cualquier momento en la Política de Privacidad.',yes:'Aceptar estadísticas',no:'Continuar sin estadísticas',privacy:'Política de Privacidad',allowed:'Estadísticas autorizadas.',denied:'Estadísticas rechazadas.',blocked:'Estadísticas desactivadas por tus preferencias de privacidad.',change:'Retirar autorización'}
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
let volatileChoice=null;
function saved(){
  let local=null,cookie=null;
  try{local=localStorage.getItem(KEY);}catch{}
  try{cookie=readCookie(document.cookie);}catch{}
  return resolvePreference(local,cookie);
}
const preference=()=>volatileChoice??saved()?.value??null;
function writeCookie(p){
  const remaining=Math.max(0,Math.floor((p.at+MAX_AGE-Date.now())/1000));
  try{document.cookie=COOKIE+'='+encodeURIComponent(JSON.stringify(p))+'; Max-Age='+remaining+'; Path=/; Secure; SameSite=Lax';}catch{}
}
function migratePreference(){const p=saved();if(p){writeCookie(p);}}
function setPreference(value){
  const p={value,at:Date.now()};
  try{localStorage.setItem(KEY,JSON.stringify(p));}catch{}
  writeCookie(p);
  // Failure to store must never prevent access to the site; fail closed for analytics.
  const stored=saved()?.value===value;
  volatileChoice=stored?null:'no';
  return stored;
}
const add=(parent,tagName,text,cls)=>{const n=document.createElement(tagName);if(text)n.textContent=text;if(cls)n.className=cls;parent.appendChild(n);return n;};
function initialize(){
  if(!publicPage(location.pathname))return;
  const settings=document.getElementById('metricool-preferences'),main=document.querySelector('main');
  if(!main&&!settings)return;
  let notice=null;
  function closeNotice(){
    if(!notice)return;
    if(notice.open&&typeof notice.close==='function')notice.close();
    notice.remove();notice=null;
  }
  function refresh(){
    closeNotice();
    const lang=(document.documentElement.lang||'pt').slice(0,2),c=COPY[lang]||COPY.pt,p=preference();
    if(settings){
      settings.replaceChildren();
      add(settings,'p',optedOut()?c.blocked:p==='yes'?c.allowed:p==='no'?c.denied:c.message);
      if(!optedOut())buttons(settings,c,p);
    }
    if(!settings&&!optedOut()&&!p&&main){
      notice=document.createElement('dialog');
      notice.className='metricool-consent';notice.setAttribute('aria-labelledby','metricool-title');notice.setAttribute('aria-describedby','metricool-description');
      const logo=add(notice,'img',null,'metricool-logo');logo.src='/assets/logo-v51.png';logo.alt='Transparent.bond';logo.width=90;logo.height=60;
      const title=add(notice,'h2',c.title);title.id='metricool-title';title.tabIndex=-1;
      const desc=add(notice,'p',c.message);desc.id='metricool-description';
      add(notice,'p',c.remember,'metricool-detail');
      buttons(notice,c,p);
      const link=add(notice,'a',c.privacy,'metricool-policy');link.href='/privacidade.html#estatisticas-metricool';link.target='_blank';link.rel='noopener noreferrer';
      notice.addEventListener('cancel',e=>{e.preventDefault();choose('no');});
      document.body.appendChild(notice);
      if(typeof notice.showModal==='function'){try{notice.showModal();}catch{notice.setAttribute('open','');}}else notice.setAttribute('open','');
      title.focus({preventScroll:true});
    }
  }
  function choose(value){
    const wasStarted=started;
    const stored=setPreference(value);
    if(value==='no'&&wasStarted){tag?.remove();location.reload();return;}
    refresh();if(value==='yes'&&stored)start();
  }
  function buttons(parent,c,p){
    const row=add(parent,'div',null,'metricool-buttons');
    if(p!=='yes'){const b=add(row,'button',c.yes,'metricool-button');b.type='button';b.addEventListener('click',()=>choose('yes'));}
    if(p!=='no'){const b=add(row,'button',p==='yes'?c.change:c.no,'metricool-button');b.type='button';b.addEventListener('click',()=>choose('no'));}
  }
  migratePreference();
  refresh();
  document.getElementById('ui-language')?.addEventListener('change',()=>queueMicrotask(refresh));
  window.addEventListener('storage',e=>{if(e.key===KEY){volatileChoice=null;if(started&&preference()!=='yes'){location.reload();return;}refresh();if(preference()==='yes')start();}});
  if(preference()==='yes')start();
}
if(typeof window!=='undefined'){
  if(document.readyState==='complete')initialize();else window.addEventListener('load',initialize,{once:true});
}

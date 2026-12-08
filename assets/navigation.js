(()=>{'use strict';
let timer,expiry;
const loader=()=>document.getElementById('navigation-loader');
function hide(){clearTimeout(timer);clearTimeout(expiry);document.documentElement.classList.remove('initial-loading');const el=loader();if(el)el.hidden=true;}
function pending(){clearTimeout(timer);clearTimeout(expiry);timer=setTimeout(()=>{const el=loader();if(el)el.hidden=false;},180);expiry=setTimeout(hide,12000);}
if(document.readyState==='loading'){document.documentElement.classList.add('initial-loading');expiry=setTimeout(hide,4000);}else hide();
window.addEventListener('pageshow',hide);
window.addEventListener('pagehide',hide);
document.addEventListener('DOMContentLoaded',hide,{once:true});
document.addEventListener('click',e=>{if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;const a=e.target.closest?.('a[href]');if(!a||a.target&&a.target!=='_self'||a.hasAttribute('download'))return;let url;try{url=new URL(a.href,location.href);}catch{return;}if(url.origin!==location.origin||url.pathname===location.pathname&&url.search===location.search)return;if(document.querySelector('body.analysis-page #contract-text')?.value)return;pending();});
})();
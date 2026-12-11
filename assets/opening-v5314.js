(()=>{'use strict';
if(location.hash||location.search||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
const key='transparent:opening:v51';
try{if(sessionStorage.getItem(key))return;sessionStorage.setItem(key,'1');}catch{}
const root=document.documentElement;root.classList.add('brand-opening');
let ended=false,watchdog,observer,logoTimeout;
function close(){if(ended)return;ended=true;root.classList.remove('brand-opening');clearTimeout(watchdog);clearTimeout(logoTimeout);observer?.disconnect();document.removeEventListener('keydown',escape);window.removeEventListener('pagehide',close);}
function escape(e){if(e.key==='Escape')close();}
document.addEventListener('keydown',escape);window.addEventListener('pagehide',close,{once:true});
watchdog=setTimeout(close,4500);
function start(){if(ended)return;const logo=document.querySelector('#navigation-loader .opening-logo');if(!logo)return;observer?.disconnect();let started=false;function show(){if(started||ended)return;started=true;clearTimeout(logoTimeout);requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(close,1500)));}if(logo.complete)show();else{logo.addEventListener('load',show,{once:true});logo.addEventListener('error',show,{once:true});logoTimeout=setTimeout(show,1000);}}
observer=new MutationObserver(start);observer.observe(root,{childList:true,subtree:true});start();
})();
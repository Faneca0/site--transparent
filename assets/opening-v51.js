(()=>{'use strict';
if(location.hash||location.search)return;
const key='transparent:opening:v51';
try{if(sessionStorage.getItem(key))return;sessionStorage.setItem(key,'1');}catch{}
const root=document.documentElement;root.classList.add('brand-opening');
let ended=false,watchdog;
function close(){if(ended)return;ended=true;root.classList.remove('brand-opening');clearTimeout(watchdog);document.removeEventListener('keydown',escape);window.removeEventListener('pagehide',close);}
function escape(e){if(e.key==='Escape')close();}
document.addEventListener('keydown',escape);window.addEventListener('pagehide',close,{once:true});
watchdog=setTimeout(close,4500);
function start(){if(ended)return;const logo=document.querySelector('#navigation-loader .opening-logo');let started=false;function show(){if(started||ended)return;started=true;requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(close,1500)));}if(!logo||logo.complete)show();else{logo.addEventListener('load',show,{once:true});logo.addEventListener('error',show,{once:true});setTimeout(show,1000);}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
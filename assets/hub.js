import {tr,copy,homeCards} from './workspace-info.js';
const more=document.getElementById('more-tools');
function showTools(){
 if(!more)return;
 const expanded=more.getAttribute('aria-expanded')==='true';
 more.hidden=false;
 more.textContent=tr(expanded?copy.showLess:copy.showAll,document.documentElement.lang.slice(0,2));
 for(const item of document.querySelectorAll('#tb-tools a:nth-child(n+5)'))item.hidden=!expanded;
}
more?.addEventListener('click',()=>{
 more.setAttribute('aria-expanded',String(more.getAttribute('aria-expanded')!=='true'));
 showTools();
 if(more.getAttribute('aria-expanded')==='true')document.querySelector('#tb-tools a:nth-child(5)')?.focus();
 else more.scrollIntoView({block:'nearest'});
});
function update(){
 const lang=document.documentElement.lang.slice(0,2);
 for(const el of document.querySelectorAll('[data-hub]'))el.textContent=tr(copy[el.dataset.hub],lang);
 const tools=document.querySelector('#tb-tools');if(tools)tools.innerHTML=homeCards(lang);showTools();
}
update();
new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});

const sample=document.querySelector('#sample-view');
if(sample?.showModal){
 const trigger=document.querySelector('.example-open');
 trigger?.setAttribute('aria-haspopup','dialog');
 trigger?.addEventListener('click',event=>{
  if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  event.preventDefault();sample.showModal();
 });
 sample.addEventListener('click',event=>{if(event.target===sample)sample.close()});
}

// The paper stack and the full example share the same selection.
const lens=document.querySelector('.lens');
if(lens){
 const buttons=[...lens.querySelectorAll('button')];
 const stage=lens.querySelector('.lens-stage');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const group=sample.querySelector('.folio-topics');
 function paint(){
  const tabs=[...group.querySelectorAll('button')];
  const i=tabs.findIndex(el=>el.getAttribute('aria-pressed')==='true');
  if(i<0)return;
  buttons.forEach((b,j)=>{
   b.textContent=tabs[j].textContent;
   b.setAttribute('aria-pressed',String(j===i));
  });
  const value=sample.querySelector('.folio-clause').children[1].textContent;
  lens.querySelector('.paper b').textContent=sample.querySelector('[data-f="example"]').textContent;
  lens.querySelector('.letterhead i').textContent='0'+(i+1)+' / 03';
  lens.querySelector('.reading span').textContent=value;
  lens.querySelector('.sr-only').textContent=sample.querySelector('.folio-insight p').textContent;
  if(!motion.matches&&lens.dataset.step!==String(i)){
   lens.querySelector('.paper').animate([{transform:'rotateY(-48deg) translateZ(40px)',opacity:.3},{transform:'rotateY(0)',opacity:1}],{duration:540,easing:'cubic-bezier(.15,.7,.2,1)'});
   lens.querySelector('.reading').animate([{opacity:0,translate:'0 18px'},{opacity:1,translate:'0 0'}],{duration:400});
   lens.querySelector('.scan').animate([{top:'12%',opacity:0},{opacity:1},{top:'90%',opacity:0}],{duration:850});
  }
  lens.dataset.step=i;
 }
 buttons.forEach((b,i)=>b.onclick=()=>group.querySelectorAll('button')[i]?.click());
 new MutationObserver(paint).observe(group,{subtree:true,attributes:true,childList:true});
 paint();
 let start=null;
 stage.addEventListener('touchstart',e=>{start=e.touches[0].clientX},{passive:true});
 stage.addEventListener('touchend',e=>{
  const dx=e.changedTouches[0].clientX-start;
  if(start!==null&&Math.abs(dx)>55)buttons[(Number(lens.dataset.step)+(dx<0?1:2))%3].click();
  start=null;
 });
 const stack=lens.querySelector('.sheets');
 function tilt(x,y){
  stack.style.setProperty('--tilt',x+'deg');stack.style.setProperty('--pitch',y+'deg');
 }
 stage.onpointermove=e=>{
  if(motion.matches||e.pointerType!=='mouse')return;
  const r=stage.getBoundingClientRect();
  tilt(((e.clientX-r.left)/r.width-.5)*24,(.5-(e.clientY-r.top)/r.height)*18);
 };
 stage.onpointerleave=()=>tilt(0,0);
 let queued=false;
 function scrollScene(){
  queued=false;
  const r=stage.getBoundingClientRect();
  const t=motion.matches?0:Math.min(1,Math.max(0,scrollY/(r.height*1.6)));
  stage.style.setProperty('--turn',t*26+'deg');
  stage.style.setProperty('--lift',t*34+'px');
 }
 window.addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(scrollScene)}},{passive:true});
 scrollScene();
}

// Give the bottom of the viewport back to the form and footer on mobile.
const dock=document.querySelector('nav.glass-tabbar');
if(dock&&'IntersectionObserver' in window){
 const visible=new Set();
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
   if(entry.isIntersecting)visible.add(entry.target);
   else visible.delete(entry.target);
  }
  dock.classList.toggle('dock-away',visible.size>0);
 },{rootMargin:'0px 0px 32px 0px'});
 document.querySelectorAll('.page-footer,#checkout-button,#photo-actions').forEach(el=>observer.observe(el));
}

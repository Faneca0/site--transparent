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

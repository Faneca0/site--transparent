import {tr,copy,homeCards} from './workspace-info.js';
function update(){
 const lang=document.documentElement.lang.slice(0,2);
 for(const el of document.querySelectorAll('[data-hub]'))el.textContent=tr(copy[el.dataset.hub],lang);
 const tools=document.querySelector('#tb-tools');if(tools)tools.innerHTML=homeCards(lang);
}
update();
new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});

"use strict";
const formulas=[(a,b,c,d,e)=>a*12+b+c+d+e,(a,b,c,d,e)=>(a+b+c+d+e)*12,(a,b,c,d,e)=>12*(a*(b-c)+d-e),(a,b,c,d,e)=>a*b/100*c,(a,b,c,d,e)=>(a-b)*c-d,(a,b,c,d,e)=>a+b+c+d+e];
const labels=["Custo anual","Custo anual","Poupança anual estimada","Custo adicional","Poupança líquida estimada","Custo total estimado"];
const eur=new Intl.NumberFormat("pt-PT",{style:"currency",currency:"EUR"});
document.querySelectorAll("form[data-calc]").forEach(form=>form.addEventListener("submit",event=>{event.preventDefault();if(!form.reportValidity())return;const i=Number(form.dataset.calc);const values=Array.from(form.querySelectorAll("input"),input=>input.valueAsNumber);if(values.some(v=>!Number.isFinite(v)||v<0))return;const result=formulas[i](...values);form.querySelector("output").textContent=labels[i]+": "+eur.format(result); }));

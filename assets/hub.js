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
  lens.querySelector('.takeaway').textContent=sample.querySelector('.folio-insight p').textContent;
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

// Short fictional cases. Answers stay on this page and never enter analytics.
const challenge=document.getElementById('challenge');
if(challenge){
 const cases=[
  {
   question:'Quanto custa o primeiro ano?|How much is the first year?|¿Cuánto cuesta el primer año?',
   summary:'A mensalidade anunciada é de 15 € nos primeiros 3 meses. Depois sobe para 30 €. Não há outras taxas.|The advertised fee is €15 a month for the first 3 months, then €30 a month. There are no other fees.|La cuota anunciada es de 15 € al mes los primeros 3 meses. Después sube a 30 €. No hay otros cargos.',
   choices:['180 €|€180|180 €','315 €|€315|315 €','360 €|€360|360 €'],answer:1,
   result:'São 315 € no primeiro ano.|The first year costs €315.|El primer año cuesta 315 €.',
   why:'São 45 € nos três meses de promoção e 270 € nos nove seguintes. Procure a data em que o desconto termina.|That’s €45 for the promotional period and €270 for the next nine months. Check when the discount ends.|Son 45 € durante la promoción y 270 € los nueve meses siguientes. Busca cuándo termina el descuento.',
   action:'Analisar o meu contrato|Review my contract|Analizar mi contrato',url:'/analisar.html?plano=free'
  },
  {
   question:'Pagava para receber a encomenda?|Would you pay for this delivery?|¿Pagarías para recibir el paquete?',
   summary:'Recebe um SMS inesperado. “A entrega está suspensa. Pague 1,99 € nesta ligação nos próximos 15 minutos.”|An unexpected text says “Delivery on hold. Pay €1.99 using this link in the next 15 minutes.”|Recibes un SMS inesperado. «Entrega suspendida. Paga 1,99 € en este enlace en los próximos 15 minutos».',
   choices:['Pagar já|Pay now|Pagar ya','Verificar na aplicação oficial|Check the official app|Verificar en la app oficial'],answer:1,
   result:'Confirme junto da transportadora.|Check with the delivery company.|Consulta con la empresa de transporte.',
   why:'A urgência e o pedido de pagamento são sinais de alerta. Abra a aplicação oficial diretamente, sem tocar na ligação do SMS.|The tight deadline and payment request are warning signs. Open the official app directly, without using the link in the text.|La urgencia y la solicitud de pago son señales de alerta. Abre la aplicación oficial sin pulsar el enlace del SMS.',
   action:'Verificar uma mensagem|Check a message|Verificar un mensaje',url:'/espaco.html#proteger'
  },
  {
   question:'Qual é o último dia para avisar?|When is the notice deadline?|¿Cuál es el último día para avisar?',
   summary:'Neste exemplo, o serviço renova a 31 de maio. O aviso tem de chegar pelo menos 30 dias seguidos antes da renovação.|In this example, the service renews on 31 May. Notice must arrive at least 30 calendar days before renewal.|En este ejemplo, el servicio se renueva el 31 de mayo. El aviso debe llegar al menos 30 días naturales antes.',
   choices:['1 de maio|1 May|1 de mayo','15 de maio|15 May|15 de mayo','30 de maio|30 May|30 de mayo'],answer:0,
   result:'O aviso tem de chegar até 1 de maio.|Notice must arrive by 1 May.|El aviso debe llegar el 1 de mayo como máximo.',
   why:'Entre 1 e 31 de maio há 30 dias. Neste exemplo conta a receção do aviso. Confirme no seu contrato o prazo e o meio de envio.|There are 30 days between 1 May and 31 May. Here the date of receipt counts. Check the notice period and delivery method in your contract.|Del 1 al 31 de mayo hay 30 días. Aquí cuenta la recepción. Revisa el plazo y la forma de envío en tu contrato.',
   action:'Explorar o relatório de exemplo|View sample report|Ver informe de ejemplo',url:'/exemplo.html'
  }
 ];
 const routes=['#desafio-preco','#desafio-burlas','#desafio-prazos'];
 let current=Math.max(0,routes.indexOf(location.hash)),picked=null;
 const find=key=>challenge.querySelector(key);
 const label=s=>tr(s,document.documentElement.lang.slice(0,2));
 function drawCase(){
  const item=cases[current],result=find('.case-result');
  find('.case-share').textContent=label('Partilhar desafio|Share challenge|Compartir reto');
  find('.case-status').replaceChildren();
  find('.case-index').textContent='0'+(current+1)+' / 03';
  find('#case-question').textContent=label(item.question);
  find('.case-summary').textContent=label(item.summary);
  find('.case-options').replaceChildren(...item.choices.map((choice,i)=>{
   const b=document.createElement('button');b.type='button';b.textContent=label(choice);
   if(picked!==null){
    b.disabled=true;
    if(i===item.answer){b.className='correct';b.textContent='✓ '+b.textContent}
    else if(i===picked){b.className='miss';b.textContent='× '+b.textContent}
   }
   b.onclick=()=>{picked=i;drawCase();result.focus({preventScroll:true});result.scrollIntoView({block:'nearest'})};
   return b;
  }));
  result.hidden=picked===null;
  find('.case-result strong').textContent=(picked===item.answer?label('Acertou! |Correct! |¡Correcto! '):'')+label(item.result);
  find('.case-result p').textContent=label(item.why);
  find('.case-result a').textContent=label(item.action)+' →';find('.case-result a').href=item.url;
 }
 find('.case-next').onclick=()=>{
  current=(current+1)%cases.length;picked=null;drawCase();find('#case-question').focus({preventScroll:true});
  challenge.scrollIntoView({block:'nearest'});
 };
 find('.case-share').onclick=async()=>{
  const url=location.origin+'/'+routes[current],title=label(cases[current].question);
  const status=find('.case-status');
  try{
   if(navigator.share){await navigator.share({title,url});return}
   await navigator.clipboard.writeText(url);
   status.textContent=label('Ligação copiada|Link copied|Enlace copiado');
  }catch(e){
   if(e.name==='AbortError')return;
   const field=document.createElement('input');field.readOnly=true;field.value=url;
   field.setAttribute('aria-label',label('Ligação do desafio|Challenge link|Enlace del reto'));
   status.replaceChildren(field);field.focus();field.select();
  }
 };
 drawCase();challenge.hidden=false;
 function linkedCase(){
  const index=routes.indexOf(location.hash);
  if(index<0)return;
  current=index;picked=null;drawCase();
  requestAnimationFrame(()=>challenge.scrollIntoView({block:'start',behavior:'instant'}));
 }
 window.addEventListener('hashchange',linkedCase);
 if(document.readyState==='complete')linkedCase();else window.addEventListener('load',linkedCase,{once:true});
 new MutationObserver(drawCase).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
}

// Keep the visitor's figures separate from the illustrative contract.
function installCostPreview(dialog){
 const reference=dialog?.querySelector('.folio-more');
 if(!reference)return;
 const panel=document.createElement('details');
 panel.className='tb-cost';
 panel.innerHTML='<summary></summary><div class="cost-body"><div class="cost-fields">'+
  '<label><span></span><input inputmode="decimal" value="25" maxlength="10"></label>'+
  '<label><span></span><input inputmode="numeric" value="12" maxlength="3"></label>'+
  '<label><span></span><input inputmode="decimal" value="0" maxlength="10"></label>'+
  '</div><div class="cost-result" role="status" aria-atomic="true"><span></span><strong></strong><small></small></div>'+
  '<button type="button"></button></div>';
 const fields=[...panel.querySelectorAll('input')];
 const labels=panel.querySelectorAll('label span');
 const reset=panel.querySelector('button');
 const [title,total,detail]=panel.querySelector('.cost-result').children;
 const language=()=>document.documentElement.lang.slice(0,2);
 const t=value=>tr(value,language());
 function cents(value){
  const match=/^(\d{1,7})(?:[,.](\d{1,2}))?$/.exec(value.trim());
  return match?Number(match[1])*100+Number((match[2]||'').padEnd(2,'0')):null;
 }
 function calculate(){
  const price=cents(fields[0].value), fee=cents(fields[2].value);
  const duration=fields[1].value.trim();
  const months=/^\d{1,3}$/.test(duration)?Number(duration):0;
  const valid=[price!==null,months>=1&&months<=120,fee!==null];
  fields.forEach((field,i)=>field.setAttribute('aria-invalid',String(!valid[i])));
  if(valid.includes(false)){
   total.textContent='';
   detail.textContent=!valid[1]?t('Indique entre 1 e 120 meses.|Enter 1 to 120 months.|Indique entre 1 y 120 meses.'):
    t('Use valores de 0 a 9999999,99 €, com até duas casas decimais.|Enter €0 to €9999999.99 with up to two decimals.|Use importes de 0 a 9999999,99 € con hasta dos decimales.');
   return;
  }
  const format=new Intl.NumberFormat(({pt:'pt-PT',en:'en-IE',es:'es-ES'})[language()]||'pt-PT',{style:'currency',currency:'EUR'});
  const euros=n=>format.format(n/100);
  total.textContent=euros(price*months+fee);
  detail.textContent=months+' × '+euros(price)+(fee?' + '+euros(fee):'');
 }
 function translate(){
  panel.querySelector('summary').textContent=t('Quanto vou pagar no total?|How much will I pay in total?|¿Cuánto pagaré en total?');
  labels[0].textContent=t('Mensalidade (€)|Monthly fee (€)|Cuota mensual (€)');
  labels[1].textContent=t('Meses|Months|Meses');
  labels[2].textContent=t('Custo inicial (€)|Upfront fee (€)|Coste inicial (€)');
  title.textContent=t('Total estimado|Estimated total|Total estimado');
  reset.textContent=t('Repor valores do exemplo|Reset example values|Restablecer el ejemplo');
  calculate();
 }
 panel.addEventListener('input',calculate);
 reset.onclick=()=>{fields.forEach(field=>field.value=field.defaultValue);calculate()};
 translate();
 reference.before(panel);
 new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
}
installCostPreview(sample);

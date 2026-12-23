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
 const controls=lens.querySelector('.lens-controls');
 controls.setAttribute('role','group');
 controls.addEventListener('keydown',event=>{
  const i=buttons.indexOf(event.target);
  if(i<0||event.altKey||event.metaKey||event.ctrlKey)return;
  const next=({ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:buttons.length-1})[event.key];
  if(next===undefined)return;
  event.preventDefault();
  const target=buttons[(next+buttons.length)%buttons.length];
  target.focus();target.click();
 });
 const startFree=document.createElement('a');
 startFree.className='sample-start';startFree.href='/analisar.html?plano=free';
 sample.querySelector('.folio-more')?.after(startFree);
 function translateControls(){
  const lang=document.documentElement.lang.slice(0,2);
  controls.setAttribute('aria-label',tr('Temas do contrato de exemplo|Sample contract topics|Temas del contrato de ejemplo',lang));
  startFree.textContent=tr('Analisar o meu contrato grátis|Check my contract for free|Analizar mi contrato gratis',lang);
 }
 translateControls();
 new MutationObserver(translateControls).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 const stage=lens.querySelector('.lens-stage');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const reduced=()=>motion.matches||document.documentElement.classList.contains('read-still');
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
  if(!reduced()&&lens.dataset.step!==String(i)){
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
  if(reduced()||e.pointerType!=='mouse')return;
  const r=stage.getBoundingClientRect();
  tilt(((e.clientX-r.left)/r.width-.5)*24,(.5-(e.clientY-r.top)/r.height)*18);
 };
 stage.onpointerleave=()=>tilt(0,0);
 let queued=false;
 function scrollScene(){
  queued=false;
  const r=stage.getBoundingClientRect();
  const t=reduced()?0:Math.min(1,Math.max(0,scrollY/(r.height*1.6)));
  stage.style.setProperty('--turn',t*26+'deg');
  stage.style.setProperty('--lift',t*34+'px');
 }
 window.addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(scrollScene)}},{passive:true});
 function resetEffects(){
  tilt(0,0);
  if(reduced())stage.getAnimations?.({subtree:true}).forEach(a=>a.cancel());
  scrollScene();
 }
 window.addEventListener('tb-reading-change',resetEffects);
 motion.addEventListener?.('change',resetEffects);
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
 const follow=document.createElement('a');
 follow.href='https://www.instagram.com/transparent.bond/';
 follow.target='_blank';follow.rel='noopener noreferrer';
 find('.case-result').append(document.createElement('br'),follow);
 function drawCase(){
  follow.textContent=label('Siga a Transparent.bond no Instagram para mais desafios ↗|Follow Transparent.bond on Instagram for more quizzes ↗|Sigue a Transparent.bond en Instagram para más retos ↗');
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
function campaignCosts(){
 const q=new URLSearchParams(location.search);
 if(q.get('utm_campaign')!=='janeiro'||!['facebook','instagram','tiktok'].includes(q.get('utm_source')?.toLowerCase()))return;
 return new Map([['01',[8,12,0]],['05',[10,12,0]],['07',['4,50',12,0]],['10',[7,12,0]],['19',[3,3,52]],['20',[25,24,300]]]).get(q.get('utm_content'));
}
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
 const values=campaignCosts();
 const weekly=!!values&&new URLSearchParams(location.search).get('utm_content')==='19';
 if(values)fields.forEach((f,i)=>{f.defaultValue=f.value=String(values[i])});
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
   detail.textContent=weekly?t('Indique o preço, 1 a 120 compras por semana e 1 a 53 semanas.|Enter price, 1–120 purchases per week and 1–53 weeks.|Indique el precio, 1–120 compras por semana y 1–53 semanas.'):!valid[1]?t('Indique entre 1 e 120 meses.|Enter 1 to 120 months.|Indique entre 1 y 120 meses.'):
    t('Use valores de 0 a 9999999,99 €, com até duas casas decimais.|Enter €0 to €9999999.99 with up to two decimals.|Use importes de 0 a 9999999,99 € con hasta dos decimales.');
   return;
  }
  const format=new Intl.NumberFormat(({pt:'pt-PT',en:'en-IE',es:'es-ES'})[language()]||'pt-PT',{style:'currency',currency:'EUR'});
  const euros=n=>format.format(n/100);
  if(weekly){
   if(!/^\d+$/.test(fields[2].value)||fee<100||fee>5300){
    fields[2].setAttribute('aria-invalid','true');total.textContent='';
    detail.textContent=t('Indique entre 1 e 53 semanas.|Enter 1 to 53 weeks.|Indique entre 1 y 53 semanas.');return;
   }
   total.textContent=euros(price*months*(fee/100));
   detail.textContent=euros(price)+' × '+months+' × '+(fee/100);return;
  }
  total.textContent=euros(price*months+fee);
  detail.textContent=months+' × '+euros(price)+(fee?' + '+euros(fee):'');
 }
 function translate(){
  panel.querySelector('summary').textContent=t('Quanto vou pagar no total?|How much will I pay in total?|¿Cuánto pagaré en total?');
  labels[0].textContent=t('Mensalidade (€)|Monthly fee (€)|Cuota mensual (€)');
  labels[1].textContent=t('Meses|Months|Meses');
  labels[2].textContent=t('Custo inicial (€)|Upfront fee (€)|Coste inicial (€)');
  if(weekly){
   labels[0].textContent=t('Por compra (€)|Per purchase (€)|Por compra (€)');
   labels[1].textContent=t('Vezes por semana|Times per week|Veces por semana');
   labels[2].textContent=t('Semanas|Weeks|Semanas');
  }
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

// The checklist lasts for this page visit only. No account or API calls.
function installDecisionGuide(){
 const heading=document.querySelector('#ferramentas .tb-tools-title');
 if(!heading||!window.HTMLDialogElement?.prototype.showModal)return;
 const situations=[
  ['M3 10 12 3l9 7v11h-7v-7h-4v7H3Z','Arrendar casa|Rent a home|Alquilar una vivienda',
   'Quanto pago à entrada, incluindo a caução e as rendas adiantadas?|How much is due upfront, including the deposit and advance rent?|¿Cuánto pago al entrar, incluida la fianza y las rentas anticipadas?',
   'Que despesas e reparações ficam a meu cargo?|Which bills and repairs will I pay for?|¿Qué gastos y reparaciones me corresponden?',
   'Quando se renova o contrato e como posso avisar que quero sair?|When does the lease renew and how can I give notice?|¿Cuándo se renueva el contrato y cómo puedo avisar de que me voy?'],
  ['M3 10l3-6h12l3 6v8H3ZM3 10h18M6 14h2m8 0h2M5 18v2m14-2v2','Comprar um carro|Buy a car|Comprar un coche',
   'O preço inclui o registo, a entrega e os extras acordados?|Does the price include registration, delivery and agreed extras?|¿El precio incluye matriculación, entrega y extras acordados?',
   'A matrícula, a quilometragem e o estado do carro constam da proposta?|Does the offer list the registration number, mileage and condition?|¿Figuran la matrícula, el kilometraje y el estado del coche en la oferta?',
   'O que cobre a garantia e a quem devo recorrer em caso de avaria?|What does the warranty cover and who handles breakdowns?|¿Qué cubre la garantía y a quién acudo en caso de avería?'],
  ['M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2ZM10 18h4','Mudar de operadora|Switch providers|Cambiar de operador',
   'Quanto pago por mês depois de terminar a promoção?|What will I pay each month after the promotion ends?|¿Cuánto pagaré al mes al terminar la promoción?',
   'Qual é o período de fidelização e quanto custa sair mais cedo?|How long is the commitment and what does early cancellation cost?|¿Cuánto dura la permanencia y cuánto cuesta cancelar antes?',
   'Há custos de instalação ou equipamentos a devolver?|Are there installation fees or devices to return?|¿Hay gastos de instalación o equipos que devolver?'],
  ['M3 7h18v13H3ZM8 7V4h8v3M3 12q9 4 18 0M12 12v4','Assinar contrato de trabalho|Start a new job|Firmar un contrato laboral',
   'Que salário base, subsídios e componentes variáveis estão por escrito?|Which salary, allowances and variable payments are in writing?|¿Qué salario base, complementos y pagos variables figuran por escrito?',
   'O horário, o local e as funções coincidem com a proposta?|Do the hours, location and duties match the offer?|¿Coinciden el horario, el lugar y las funciones con la oferta?',
   'Qual é a duração do contrato e do período experimental?|How long are the contract and the probation period?|¿Cuánto duran el contrato y el periodo de prueba?'],
  ['M2 9l10-6 10 6ZM5 12v6m7-6v6m7-6v6M3 21h18','Pedir crédito|Take out a loan|Pedir un crédito',
   'Quanto recebo e quanto vou pagar no total, incluindo juros e comissões?|How much will I receive and repay in total, including interest and fees?|¿Cuánto recibiré y cuánto pagaré en total, con intereses y comisiones?',
   'A prestação pode mudar? Em que condições?|Can the instalment change? Under what conditions?|¿Puede cambiar la cuota? ¿En qué condiciones?',
   'Que seguros ou outros produtos estão incluídos na proposta?|Which insurance policies or other products are included?|¿Qué seguros u otros productos incluye la oferta?'],
  ['M12 2 3 6v6q0 6 9 10 9-4 9-10V6ZM12 8v5m0 3v.1','Mensagem suspeita|Suspicious message|Mensaje sospechoso',
   'Estava à espera desta mensagem ou deste pedido de pagamento?|Was I expecting this message or payment request?|¿Esperaba este mensaje o esta solicitud de pago?',
   'Pedem-me códigos, dados pessoais ou uma resposta urgente?|Am I being asked for codes, personal details or an urgent reply?|¿Me piden códigos, datos personales o una respuesta urgente?',
   'Consegui confirmar o pedido por um contacto oficial independente da mensagem?|Have I verified the request through an official channel separate from the message?|¿He confirmado la solicitud por un canal oficial independiente del mensaje?']
 ];
 const t=s=>tr(s,document.documentElement.lang.slice(0,2));
 const make=(tag,label='',cls='')=>{
  const e=document.createElement(tag);e.className=cls;e.textContent=label;
  if(tag==='button')e.type='button';
  return e;
 };
 const name='Antes de decidir|Before you decide|Antes de decidir';
 const open=make('button','','decision-open');
 const box=make('dialog');box.id='decision-guide';
 box.setAttribute('aria-labelledby','decision-title');
 open.setAttribute('aria-haspopup','dialog');open.setAttribute('aria-controls',box.id);
 const head=make('div','','dg-head'),caption=make('div'),title=make('h2'),close=make('button','×');
 title.id='decision-title';title.tabIndex=-1;
 head.append(caption,title,close);
 const body=make('div','','dg-body');
 box.append(head,body);document.body.append(box);heading.append(open);
 const done=situations.map(()=>new Set());
 let current=-1;
 function render(index,focus=true){
  current=index;
  open.textContent=t(name)+'  ↗';
  close.setAttribute('aria-label',t('Fechar|Close|Cerrar'));
  caption.textContent=t(name);
  body.replaceChildren();
  if(index<0){
   title.textContent=t('Qual é a sua situação?|What are you planning?|¿Cuál es su situación?');
   const choices=make('div','','dg-options');
   situations.forEach(([path,label],i)=>{
    const choice=make('button');
    choice.innerHTML='<svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
    choice.append(make('span',t(label)));choice.onclick=()=>render(i);choices.append(choice);
   });
   body.append(choices,make('p',t('Escolha uma opção para ver três perguntas antes de avançar.|Choose an option to see three questions to consider.|Elija una opción para ver tres preguntas antes de continuar.')));
   if(focus)choices.firstChild.focus();
  }else{
   const row=situations[index],checked=done[index],fraud=index===5;
   title.textContent=t(row[1]);
   const back=make('button',t('← Mudar de situação|← Change situation|← Cambiar de situación'),'dg-back');
   back.onclick=()=>{render(-1,false);body.querySelectorAll('button')[index].focus()};
   const count=make('span');count.setAttribute('role','status');
   const bar=make('div','','dg-bar');bar.append(back,count);body.append(bar);
   const progress=make('div','','dg-progress');
   progress.setAttribute('aria-hidden','true');
   for(let i=0;i<3;i++)progress.append(make('i'));
   bar.after(progress);
   const actions=make('div','','dg-actions');
   const preview=make('button','','dg-preview');
   const note=make('p','','dg-feedback');
   note.setAttribute('role','status');
   const tools=make('div','','dg-tools');
   const copyText=make('button',t('Copiar|Copy|Copiar'));
   const share=make('button',t('Partilhar|Share|Compartir'));
   const draft=make('textarea');
   draft.readOnly=true;
   draft.rows=6;
   draft.setAttribute('aria-label',t(fraud?'Lista pessoal|Personal checklist|Lista personal':'Mensagem|Message|Mensaje'));
   const pane=make('div','','dg-pane');
   pane.id='dg-draft';
   preview.setAttribute('aria-controls',pane.id);
   tools.append(copyText);
   if(navigator.share)tools.append(share);
   pane.append(draft,tools,note);
   actions.append(preview,pane);
   let revision=0;
   function expand(show){
    pane.hidden=!show;
    preview.setAttribute('aria-expanded',String(show));
    note.textContent='';
   }
   preview.onclick=()=>{
    expand(pane.hidden);
    if(!pane.hidden)pane.scrollIntoView({block:'nearest'});
   };
   function selectText(){
    draft.focus();draft.select();draft.setSelectionRange(0,draft.value.length);
    note.textContent=t('Selecione Copiar no menu do dispositivo.|Choose Copy on your device.|Elija Copiar en el menú del dispositivo.');
   }
   copyText.onclick=async()=>{
    const version=revision;
    try{
     await navigator.clipboard.writeText(draft.value);
     if(version===revision)note.textContent=t('Texto copiado.|Text copied.|Texto copiado.');
    }catch{if(version===revision&&draft.isConnected)selectText()}
   };
   share.onclick=async()=>{
    const version=revision;
    try{await navigator.share({text:draft.value})}
    catch(error){if(error.name!=='AbortError'&&version===revision)note.textContent=t('Use Copiar para guardar o texto.|Use Copy to save the text.|Use Copiar para guardar el texto.')}
   };
   function updateCount(){
    revision++;
    count.textContent=checked.size+' / 3 '+t('revistas|reviewed|revisadas');
    Array.from(progress.children).forEach((part,i)=>part.classList.toggle('filled',i<checked.size));
    const remaining=row.slice(2).filter((_,i)=>!checked.has(i));
    const all=remaining.length===0;
    const questions=(all?row.slice(2):remaining).map((q,i)=>(i+1)+'. '+t(q)).join('\n\n');
    const intro=t('Olá, antes de avançar, agradecia que me esclarecesse por escrito sobre o seguinte.|Hello, before I proceed, could you please clarify the following in writing?|Hola, antes de continuar, agradecería que me aclarase por escrito lo siguiente.');
    draft.value=fraud?title.textContent+' — '+t('Verificação pessoal|Personal checklist|Verificación personal')+'\n\n'+questions:
     intro+'\n\n'+questions+'\n\n'+t('Agradeço desde já a ajuda.|Thank you for your help.|Gracias de antemano.');
    preview.textContent=fraud?t(all?'Ver lista completa|View full checklist|Ver lista completa':'Ver lista pendente|View remaining checks|Ver lista pendiente'):
     t(all?'Preparar mensagem com as 3 perguntas|Draft a message with all 3 questions|Preparar mensaje con las 3 preguntas':'Preparar mensagem com as dúvidas pendentes|Draft a message with remaining questions|Preparar mensaje con las dudas pendientes');
    expand(false);
   }
   updateCount();
   row.slice(2).forEach((q,i)=>{
    const label=make('label'),input=make('input');input.type='checkbox';input.checked=checked.has(i);
    input.onchange=()=>{if(input.checked)checked.add(i);else checked.delete(i);updateCount()};
    label.append(input,make('span',t(q)));body.append(label);
   });
   const link=make('a',t(fraud?'Verificar mensagem|Check message|Verificar mensaje':'Analisar contrato grátis|Review contract for free|Analizar contrato gratis')+' →');
   link.href=fraud?'/espaco.html#proteger':'/analisar.html?plano=free';
   body.append(make('p',t(fraud?'Assinale as perguntas que já reviu. A lista não confirma a autenticidade da mensagem.|Tick each question you reviewed. This list cannot verify authenticity.|Marque las preguntas revisadas. La lista no confirma la autenticidad del mensaje.':'Assinale cada pergunta depois de a rever. As marcações desaparecem ao recarregar a página.|Tick questions as you review them. Reloading clears your selections.|Marque las preguntas revisadas. Al recargar se borran las marcas.')),link);
   link.before(actions);
   if(focus)title.focus();
  }
  box.scrollTop=0;
 }
 open.onclick=()=>{render(-1,false);box.showModal();body.querySelector('button').focus()};
 close.onclick=()=>box.close();
 box.onclick=e=>{if(e.target===box)box.close()};
 new MutationObserver(()=>render(current,false)).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 render(-1,false);
}
installDecisionGuide();


// Keep campaign attribution limited to the network. Never forward arbitrary query strings.
function socialEntry(){
 const q=new URLSearchParams(location.search);
 const source=q.get('utm_source')?.toLowerCase();
 if(!['facebook','instagram','tiktok'].includes(source))return;
 const post=q.get('utm_campaign')==='janeiro'?q.get('utm_content'):null;
 const action=document.querySelector('.tb-start a');
 const preview=document.querySelector('.example-open');
 const field=k=>document.querySelector('.tb-message [data-hub="'+k+'"]');
 if(!action||!preview||!field('lead'))return;
 const topics=new Map([
 ['01','Uma subscrição de 8 € por mês custa 96 € por ano. Faça a conta com a sua mensalidade.'],
 ['02','Recebeu um SMS sobre uma encomenda? Verifique a mensagem sem abrir a ligação.'],
 ['03','O aviso tem de ser enviado ou recebido até à data indicada? Procure o verbo na cláusula de cancelamento.'],
 ['04','A fatura subiu? Compare o preço base, os extras e os consumos com os do mês anterior.'],
 ['05','Canais a 6 € e dados a 4 € por mês somam 120 € por ano. Quanto custam os seus extras?'],
 ['06','Três meses a 25 € e nove a 35 € somam 390 €. Confirme no contrato quando termina o desconto.'],
 ['07','Uma comissão de 4,50 € por mês custa 54 € por ano. Calcule o total das suas comissões.'],
 ['08','Um número novo pediu dinheiro com urgência? Ligue primeiro para o contacto que já conhecia.'],
 ['09','Procure a data de renovação e o prazo de aviso. Marque um lembrete antes da data limite.'],
 ['10','Duas aplicações fazem o mesmo? Uma mensalidade de 7 € representa 84 € por ano.'],
 ['11','Antes de mudar de operadora, confirme quando acaba a fidelização e quando o serviço será desligado.'],
 ['12','Antes de arrendar, identifique o valor da caução e as rendas pagas antecipadamente.'],
 ['13','Na fatura da luz, distinga a potência contratada em kVA da energia consumida em kWh.'],
 ['14','Recebeu um aviso de bloqueio da conta? Contacte o banco pelo número oficial e evite a ligação da mensagem.'],
 ['15','Compare o salário, o horário, o local e a duração escritos na proposta com o que ficou combinado.'],
 ['16','Dois seguros incluem assistência em viagem? Compare as pessoas cobertas, os destinos e as exclusões.'],
 ['17','Vai reclamar? Reúna o nome da empresa, a referência, as datas, as provas e o pedido. Verifique o que ficou escrito no contrato.'],
 ['18','Uma loja desconhecida pede pagamento imediato? Verifique o endereço antes de avançar.'],
 ['19','Uma compra de 3 €, três vezes por semana, soma 468 € em 52 semanas. Faça a conta com os seus valores.'],
 ['20','25 € por mês durante 24 meses mais 300 € de instalação dão 900 €. Compare com 720 € a 30 € por mês sem instalação.']
 ]);
 const scam=['02','08','14','18'].includes(post);
 const values=campaignCosts();
 const guides=new Map([['04','telecomunicacoes'],['06','telecomunicacoes'],['11','telecomunicacoes'],['12','arrendamento'],['13','energia'],['15','trabalho'],['16','seguros']]);
 const free='/analisar.html?plano=free&utm_source='+source;
 function adapt(){
  const pt=document.documentElement.lang.startsWith('pt');
  if(pt&&topics.has(post))field('lead').textContent=topics.get(post);
  action.href=free;
  if(pt&&scam){
   field('first').textContent='Parece uma burla?';
   field('second').textContent='Verifique primeiro.';
   field('contract').textContent='Verificar grátis';
   field('privacy').textContent='Não introduza palavras-passe nem códigos de acesso.';
   action.href='/espaco.html?utm_source='+source+'#proteger';
  }else if(pt&&values){
   field('first').textContent='Quanto custa';
   field('second').textContent='no total?';
   preview.textContent='Fazer a conta';
  }else if(pt&&guides.has(post)){
   field('first').textContent='Antes de decidir,';
   field('second').textContent='veja os detalhes.';
   preview.textContent='Ler o guia';
  }
  preview.href=pt&&guides.has(post)?'/contratos/'+guides.get(post)+'.html?utm_source='+source:'/exemplo.html';
  if(pt&&guides.has(post))preview.removeAttribute('aria-haspopup');
  else preview.setAttribute('aria-haspopup','dialog');
  for(const a of document.querySelectorAll('a[href^="/analisar.html?"],#tb-tools a,.case-result a')){
   const url=new URL(a.href);
   if(url.origin!==location.origin)continue;
   url.searchParams.set('utm_source',source);a.href=url.href;
  }
 }
 adapt();
 new MutationObserver(adapt).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 challenge?.addEventListener('click',adapt);
 preview.addEventListener('click',e=>{
  if(!document.documentElement.lang.startsWith('pt'))return;
  if(guides.has(post)){e.stopImmediatePropagation();return}
  if(!values||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const panel=sample?.querySelector('.tb-cost');
  if(!panel)return;
  panel.open=true;
  requestAnimationFrame(()=>{if(sample.open){panel.querySelector('summary').focus();panel.scrollIntoView({block:'center',behavior:'instant'})}});
 },true);
}
socialEntry();

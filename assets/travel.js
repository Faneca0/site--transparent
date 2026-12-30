const $=id=>document.getElementById(id);
const metric=()=>document.dispatchEvent(new CustomEvent('transparent:metric',{detail:'resource_used'}));
const money=new Intl.NumberFormat('pt-PT',{style:'currency',currency:'EUR'});
const topics=[...document.querySelectorAll('.travel-topic')],cards=[...document.querySelectorAll('.travel-grid a')];
function selectTopic(){
 const id=location.hash.slice(1),selected=topics.find(el=>el.id===id);
 topics.forEach(el=>{el.hidden=el!==selected;});
 cards.forEach(el=>{if(el.hash==='#'+id)el.setAttribute('aria-current','true');else el.removeAttribute('aria-current');});
 if(id==='diagnostico-viagem'){
  $('travel-diagnosis-details').open=true;
  requestAnimationFrame(()=>$('diagnostico-viagem').scrollIntoView({block:'start'}));
 }else if(selected){
  requestAnimationFrame(()=>{selected.querySelector('h2')?.focus({preventScroll:true});selected.scrollIntoView({block:'start'});});
 }else if(id==='ferramentas-viagem'){
  requestAnimationFrame(()=>{$('travel-tools-heading').focus({preventScroll:true});$('ferramentas-viagem').scrollIntoView({block:'start'});});
 }
}
cards.forEach(card=>card.addEventListener('click',()=>{if(location.hash===card.hash)selectTopic();}));
window.addEventListener('hashchange',selectTopic);selectTopic();
function list(id,items){$(id).replaceChildren(...items.map(text=>{const el=document.createElement('li');el.textContent=text;return el;}));}
function display(id){const result=$(id);result.hidden=false;requestAnimationFrame(()=>{const bounds=result.getBoundingClientRect();if(bounds.bottom>innerHeight&&bounds.top>innerHeight*.45)result.scrollIntoView({block:'nearest'});});}
function val(form,key){return Number(form.elements[key].value);}
function validInt(n,max){return Number.isInteger(n)&&n>=1&&n<=max;}
function onForm(id,fn){const form=$(id),result=({ 'trip-diagnosis':'trip-diagnosis-result','trip-cost':'trip-cost-result','flight-form':'flight-result','payment-form':'payment-result','roaming-form':'roaming-result'})[id];const invalidate=()=>{if(result)$(result).hidden=true};form.addEventListener('input',invalidate);form.addEventListener('change',invalidate);form.addEventListener('reset',invalidate);form.addEventListener('submit',e=>{e.preventDefault();invalidate();if(e.currentTarget.reportValidity())fn(e.currentTarget);});}
onForm('trip-diagnosis',f=>{
 const region=f.elements.region.value,days=val(f,'days'),people=val(f,'people'),car=f.elements.car.value;
 if(!validInt(days,365)||!validInt(people,100))return;
 const rec=[];
 if(region==='pt')rec.push('Confirme as condições de cancelamento do alojamento e dos transportes, incluindo taxas locais.');
 else if(region==='eu')rec.push('Confirme documentos de viagem e, se elegível, obtenha o CESD para cada pessoa. Verifique a utilização razoável do roaming.');
 else if(region==='ch')rec.push('Confirme documentos de entrada, a elegibilidade do CESD e o tarifário de roaming: a Suíça pode não estar incluída no seu contrato.');
 else if(region==='uk')rec.push('Verifique no portal oficial os requisitos de entrada da sua nacionalidade, cobertura de saúde e tarifário de roaming do Reino Unido.');
 else rec.push('Consulte os requisitos de entrada e avisos oficiais do destino, seguro de saúde/repatriamento e encargos de roaming antes de reservar.');
 if(car==='rent')rec.push('Antes de pagar o aluguer, confirme caução, franquia, cartão aceite, combustível e autorização de fronteiras.');
 if(car==='own')rec.push('Confirme a validade do seguro e da carta de condução, portagens e regras locais; verifique assistência em viagem.');
 rec.push('Para '+people+' '+(people===1?'pessoa':'pessoas')+' durante '+days+' '+(days===1?'dia':'dias')+', some as despesas totais e reserve margem para imprevistos.');
 if(days>=15)rec.push('Para uma estadia mais longa, confirme limites de utilização do seguro, do roaming e das condições de entrada.');
 if(people>1)rec.push('Verifique documentos e coberturas de cada viajante, incluindo requisitos especiais se viajarem menores.');
 rec.push('Guarde reservas, comprovativos e contactos de assistência num local acessível sem internet.');
 $('trip-cost').elements.days.value=days;$('trip-cost').elements.people.value=people;$('roaming-form').elements.region.value=region;$('trip-cost-result').hidden=true;$('roaming-result').hidden=true;list('diagnosis-advice',rec);display('trip-diagnosis-result');metric();
});
onForm('trip-cost',f=>{
 const days=val(f,'days'),people=val(f,'people'),keys=['transport','stay','food','local','extra','reserve'];
 if(!validInt(days,365)||!validInt(people,100))return;
 const values=keys.map(k=>val(f,k));if(values.some(n=>!Number.isFinite(n)||n<0||n>1000000))return;
 const total=values.reduce((sum,n)=>sum+Math.round(n*100),0)/100;
 $('trip-total').textContent=money.format(total);$('trip-person').textContent=money.format(total/people);$('trip-day').textContent=money.format(total/days/people);
 const labels=['Transporte','Alojamento','Alimentação','Deslocações','Outras despesas','Imprevistos'],missing=keys.flatMap((k,i)=>f.elements[k].value.trim()===''?[labels[i]]:[]);
 $('trip-total').previousElementSibling.textContent=missing.length?'Total parcial':'Total previsto';
 $('trip-cost-tip').textContent=missing.length?'Total parcial — por confirmar: '+missing.join(', ')+'. Use 0 apenas quando souber que não existe despesa.':total===0?'Indicou todas as despesas a zero; confirme que não existem outros encargos.':values[5]===0?'Inclua uma margem para imprevistos se ainda não o fez, e confirme bagagem, taxas locais e câmbios.':'Confirme se incluiu bagagem, taxas locais e câmbios. A margem para imprevistos já faz parte do total.';
 display('trip-cost-result');metric();
});
onForm('flight-form',f=>{
 const scope=f.elements.scope.value,event=f.elements.event.value;
 let advice=[],heading='';
 if(scope==='unknown'){heading='Confirme a regra aplicável';advice.push('A proteção europeia depende do trajeto e, nos voos de entrada, da transportadora efetiva. Consulte a fonte oficial antes de concluir.');}
 else if(scope==='outside'){heading='Verifique as regras do trajeto';advice.push('As regras europeias podem não se aplicar. Confirme a legislação aplicável e as condições da companhia.');}
 else{heading='Pode haver direitos ao abrigo das regras europeias';
 if(event==='cancel')advice.push('Peça informação sobre reembolso ou transporte alternativo e assistência. A indemnização depende da antecedência do aviso, da alternativa, da causa e das regras aplicáveis na data do voo.');
 if(event==='late3')advice.push('Um atraso à chegada de pelo menos três horas pode justificar indemnização, dependendo da causa, trajeto e regras em vigor. Confirme as condições oficiais.');
 if(event==='late5')advice.push('Um atraso à partida de pelo menos cinco horas pode dar direito a reembolso caso decida não viajar. Confirme assistência e eventual indemnização em função do atraso à chegada.');
 if(event==='denied')advice.push('Se tinha reserva válida, chegou a tempo e não cedeu o lugar voluntariamente, pode ter direito a assistência, transporte alternativo/reembolso e indemnização. Há exceções.');
 if(event==='bag')advice.push('Comunique a ocorrência à companhia imediatamente, peça o comprovativo no aeroporto e confirme os prazos e requisitos da reclamação de bagagem.');
 if(event==='other')advice.push('Confirme a duração do atraso, distância da viagem e tipo de assistência previsto na fonte oficial.');
 }
 if(event==='bag'&&scope!=='covered')advice.push('Registe a ocorrência de bagagem e confirme os prazos da companhia e as regras internacionais aplicáveis.');
 advice.push('Guarde reservas, avisos de alteração, cartões de embarque e recibos. Reclame primeiro junto da companhia por escrito.');
 $('flight-title').textContent=heading;list('flight-advice',advice);display('flight-result');metric();
});
onForm('payment-form',f=>{
 const bank=val(f,'bank'),local=val(f,'local');if(!Number.isFinite(bank)||!Number.isFinite(local)||bank<=0||local<=0)return;
 const cents=Math.round(bank*100)-Math.round(local*100);
 $('payment-value').textContent=cents===0?'As duas opções têm o mesmo custo.':(cents>0?'A opção B':'A opção A')+' custa menos '+money.format(Math.abs(cents)/100)+'.';
 display('payment-result');metric();
});
onForm('roaming-form',f=>{
 const r=f.elements.region.value;let msg=r==='eu'?'Num tarifário elegível, o roaming na UE/EEE funciona geralmente como em casa, com limites de utilização razoável. Confirme os dados disponíveis e chamadas para números especiais.':r==='pt'?'Em Portugal, confirme os limites do seu plano. Em zonas fronteiriças, verifique a rede a que se liga.':'Confirme a cobertura e o preço do operador antes de ativar dados. Não presuma que o seu tarifário cobre o destino; compare um passe de roaming ou eSIM, se compatível.';
 $('roaming-advice').textContent=msg;display('roaming-result');metric();
});
for(const box of document.querySelectorAll('[data-checklist]')){
 const checks=[...box.querySelectorAll('input[type=checkbox]')],status=box.querySelector('[data-status]'),progress=box.querySelector('progress');
 function update(){const done=checks.filter(c=>c.checked).length;status.textContent=done+' de '+checks.length+(box.dataset.checklist==='scam'?' sinais assinalados':' pontos confirmados');if(progress)progress.value=done;}
 checks.forEach(c=>c.addEventListener('change',update));box.querySelector('button').addEventListener('click',()=>{update();metric();if(box.dataset.checklist==='scam'){box.querySelector('[data-advice]').textContent=checks.some(c=>c.checked)?'Há sinais que merecem confirmação. Não pague nem partilhe códigos antes de verificar a reserva por um canal independente.':'Não identificou estes sinais, mas isso não garante que a oferta seja segura. Confirme a entidade e as condições antes de pagar.';}else{box.querySelector('[data-advice]').textContent=checks.every(c=>c.checked)?'Concluiu esta lista. Confirme as condições finais e guarde os comprovativos.':'Ainda há pontos por confirmar. Resolva-os antes de contratar ou viajar.';}});update();
}

// Enable controls only after every local submit handler is in place.
for(const el of document.querySelectorAll('form [disabled]'))el.disabled=false;

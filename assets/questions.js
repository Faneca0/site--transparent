// Fixed prompts only. No document text, amounts or identifiers enter the message.
const prompts={
 renewal:['Como funciona a renovação e como posso recusá-la?','How does renewal work and how can I opt out?','¿Cómo se renueva el contrato y cómo puedo evitar la renovación?'],
 payment:['Qual é o custo total, incluindo impostos e despesas iniciais?','What is the total cost, including taxes and upfront expenses?','¿Cuál es el coste total, incluidos los impuestos y gastos iniciales?'],
 cancel:['Como posso cancelar e que custos posso ter?','How can I cancel and what might it cost?','¿Cómo puedo cancelar y qué costes puede haber?'],
 commitment:['Existe um período mínimo de permanência? Quando termina?','Is there a minimum commitment? When does it end?','¿Hay un período mínimo de permanencia? ¿Cuándo termina?'],
 fees:['Que encargos adicionais podem surgir e como são calculados?','What extra charges could apply and how are they calculated?','¿Qué gastos adicionales puede haber y cómo se calculan?'],
 notice:['Com que antecedência devo avisar e por que meio?','How much notice must I give and how should I send it?','¿Con qué antelación debo avisar y por qué medio?'],
 changes:['Que condições podem mudar e como me avisam?','Which terms can change and how will you notify me?','¿Qué condiciones pueden cambiar y cómo me avisarán?'],
 liability:['Que responsabilidades assume cada parte em caso de incumprimento?','What is each party responsible for if the agreement is breached?','¿Qué responsabilidades asume cada parte en caso de incumplimiento?'],
 duration:['Em que datas começa e termina o contrato?','When does the contract start and end?','¿Cuándo empieza y termina el contrato?'],
 warranty:['O que cobre a garantia e durante quanto tempo?','What does the warranty cover and for how long?','¿Qué cubre la garantía y durante cuánto tiempo?'],
 privacy:['Para que fins serão usados os meus dados e por quanto tempo serão guardados?','How will my data be used and how long will it be kept?','¿Para qué se usarán mis datos y cuánto tiempo se conservarán?']
};
const labels=[
 ['Perguntas antes de assinar','Escolha o que quer esclarecer. A mensagem inclui apenas as perguntas selecionadas e uma saudação.','Olá! Antes de assinar, podem esclarecer estas questões por escrito?','Copiar mensagem','Mensagem copiada.','Selecione e copie a mensagem abaixo.'],
 ['Questions before signing','Choose what to clarify. The message includes only your selected questions and a greeting.','Hello! Before I sign, could you please answer these questions in writing?','Copy message','Message copied.','Select and copy the message below.'],
 ['Preguntas antes de firmar','Elija qué desea aclarar. El mensaje solo incluye las preguntas elegidas y un saludo.','¡Hola! Antes de firmar, ¿podrían responder por escrito a estas preguntas?','Copiar mensaje','Mensaje copiado.','Seleccione y copie el mensaje de abajo.']
];
function locale(lang){return lang==='en'?1:lang==='es'?2:0}
export function questionMessage(keys,lang){
 const i=locale(lang);
 const rows=[...new Set(keys)].filter(k=>Object.hasOwn(prompts,k)).map(k=>prompts[k][i]);
 return rows.length?labels[i][2]+'\n\n'+rows.map(q=>'• '+q).join('\n'):'';
}
export function questionPanel(keys,lang){
 const i=locale(lang),words=labels[i];
 const el=(tag,text='')=>{const node=document.createElement(tag);node.textContent=text;return node};
 const panel=el('details');panel.className='tb-questions';
 const summary=el('summary',words[0]),body=el('div'),action=el('button'),status=el('span'),fallback=el('textarea');
 action.type='button';action.className='copy-questions';
 status.setAttribute('role','status');fallback.readOnly=true;fallback.hidden=true;fallback.setAttribute('aria-label',words[3]);
 body.append(el('p',words[1]));
 const available=[...new Set(keys)].filter(k=>Object.hasOwn(prompts,k));
 const chosen=new Set(available.slice(0,3));
 let revision=0;
 const update=()=>{
  revision++;status.textContent='';fallback.hidden=true;fallback.value='';
  action.disabled=!chosen.size;action.textContent=words[3]+' ('+chosen.size+')';
 };
 for(const key of available){
  const button=el('button',prompts[key][i]);button.type='button';button.className='question-pick';
  button.setAttribute('aria-pressed',String(chosen.has(key)));
  button.addEventListener('click',()=>{
   if(chosen.has(key))chosen.delete(key);else chosen.add(key);
   button.setAttribute('aria-pressed',String(chosen.has(key)));update();
  });
  body.append(button);
 }
 action.addEventListener('click',async()=>{
  const message=questionMessage(available.filter(k=>chosen.has(k)),lang);
  const current=++revision;
  try{
   await navigator.clipboard.writeText(message);
   if(current===revision){status.textContent=words[4];fallback.hidden=true}
  }catch{
   if(current!==revision)return;
   status.textContent=words[5];fallback.value=message;fallback.hidden=false;fallback.focus();fallback.select();
  }
 });
 update();body.append(action,status,fallback);panel.append(summary,body);return panel;
}

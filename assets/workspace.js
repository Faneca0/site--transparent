import {rememberLanguage} from './language-preference.js';
import {photoQueue} from './photos.js';
import {mountPortal,afterSave,dayList,fetchLinked} from './portal.js?v=658';
import {translate,supported,pairs,summarySupported,deviceSummary} from './workspace-translate.js';
import {catalogue,icon,tr,link,copy,planLabels,planCost,canOpen,toolPlans} from './workspace-info.js';
import {today,providerTrends,recurring,markDuplicates,plusDays,fold,cents,statement,budget,guessCategory,alerts,annual,nextDate,calendar,scan,offer,offerTimeline,timelineCsv,bill,summary,parseDate} from './workspace-core.js';
import {empty,validate,seal,unseal,derive,encode,decode,random,profiles,getBox,storeBox,saveFile} from './workspace-store.js';
import {readDocument} from './workspace-reader.js';
import {redact} from './local.js';
import {getLanguage} from './i18n.js';
import {inspectFile,detectFileExtension} from './file-safety.js';
import {metricSource} from './metric-source.js';
const $=s=>document.querySelector(s),view=$('#view'),dialog=$('#modal');
let lang=getLanguage(),data=empty(),profile=null,ids=[],month=today().slice(0,7),route='resumo',timeout,locking,editor='',pending=[],busy=false,epoch=0;
const t=s=>tr(s,lang),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>new Intl.NumberFormat({pt:'pt-PT',es:'es-ES',en:'en-GB'}[lang],{style:'currency',currency:data.currency}).format(n/100);
const date=d=>d?new Date(d+'T12:00:00').toLocaleDateString({pt:'pt-PT',en:'en-GB',es:'es-ES'}[lang]):'';
const local=n=>typeof n==='number'?(n/100).toFixed(2).replace('.',lang==='en'?'.':','):'';
const id=()=>crypto.randomUUID();
const field=(label,key,value='',type='text',extra='')=>`<label>${t(label)}<input name="${key}" type="${type}" value="${esc(value)}" ${type==='text'?'maxlength="100"':''} ${extra}></label>`;
const num=(label,key,v,req=true)=>field(t(label)+' · '+data.currency,key,local(v),'text','inputmode="decimal" placeholder="0,00" '+(req?'required':''));
const dated=(label,key,value='',req=true)=>field(label,key,value,'date','min="1900-01-01" max="2200-12-31" '+(req?'required':''));
const opt=(values,selected)=>values.map((item,k)=>{const [key,label]=Array.isArray(item)?item:[k,t(item)];return `<option value="${esc(key)}" ${String(key)===String(selected)?'selected':''}>${esc(label)}</option>`}).join('');
const select=(label,key,values,selected)=>`<label>${t(label)}<select name="${key}">${opt(values,selected)}</select></label>`;
const people=(value='')=>data.people.length?select('Pessoa|Person|Persona','person',[[ '',t('Todos|Everyone|Todos')],...data.people.map(s=>[s,s])],value):'';
const textBox=(label,name='text',limit=25000)=>`<label>${t(label)}<textarea name="${name}" maxlength="${limit}" spellcheck="false"></textarea></label>`;
const checkbox=(label,key,checked=false,req=false)=>`<label class="row"><input type="checkbox" name="${key}" ${checked?'checked':''} ${req?'required':''}>${t(label)}</label>`;
const btn=(a,label,cls='secondary',key='')=>`<button type="button" class="${cls}" data-action="${a}" data-id="${esc(key)}">${t(label)}</button>`;
const submit=label=>`<button type="submit">${t(label)}</button>`;
const actions=s=>`<div class="actions">${s}</div>`;
const card=s=>`<section class="card stack">${s}</section>`;
const head=(s,buttons='')=>`<div class="split"><h2>${t(s)}</h2>${buttons}</div>`;
const grid=(s,cl='')=>`<div class="grid ${cl}">${s}</div>`;
const note=s=>`<p class="note">${t(s)}</p>`;
const kpi=(title,v,sub='')=>`<div class="metric"><small>${t(title)}</small><strong>${esc(v)}</strong>${sub?note(sub):''}</div>`;
const form=(a,s)=>`<form id="${a}" class="stack" autocomplete="off">${s}<p class="form-error" role="alert"></p></form>`;
const loc=(key,label=catalogue[key][0],cls='btn secondary')=>`<a class="${cls}" href="${link(key)}">${icon(key)}${t(label)}</a>`;
const title=(key,actions='')=>`<div class="titleline"><div class="title"><h1>${t(catalogue[key][0])}</h1><p>${t(key==='resumo'&&!paid()?'Escolha uma ferramenta ou consulte o que já guardou.|Choose a tool or view your saved records.|Elija una herramienta o consulte sus datos guardados.':catalogue[key][1])}</p></div>${actions}</div>`;
const print=()=>btn('print','Imprimir / PDF|Print / PDF|Imprimir / PDF','secondary minor');
const save='Guardar|Save|Guardar',cancel='Cancelar|Cancel|Cancelar',remove='Apagar|Delete|Borrar',loadExample='Usar exemplo|Try example|Usar ejemplo',details='Detalhes|Details|Detalles';
const demo=()=>btn('example',loadExample,'secondary minor');
const add=(k,label)=>btn('add',label,'',k);
const controls=(k,x)=>btn('edit','Editar|Edit|Editar','secondary',k+':'+x.id)+btn('delete',remove,'remove',k+':'+x.id);
const item=(name,info,value='',buttons='')=>`<div class="item"><div class="grow"><strong>${esc(name)}</strong><small>${esc(info)}</small></div>${value?`<span class="amount">${esc(value)}</span>`:''}${buttons?actions(buttons):''}</div>`;
const list=(s,msg='Ainda sem registos.|No records yet.|Todavía no hay registros.')=>s?`<div class="list">${s}</div>`:`<p class="note">${t(msg)}</p>`;
const bar=(label,n,total)=>`<div class="bar"><span>${esc(label)}</span><progress value="${Math.max(n,0)}" max="${Math.max(n,total,1)}" aria-label="${esc(label)}"></progress><span>${money(n)}</span></div>`;
const billCats=['Outros|Other|Otros','Eletricidade|Electricity|Electricidad','Gás|Gas|Gas','Água|Water|Agua','Telecomunicações|Telecoms|Telecomunicaciones','Seguros|Insurance|Seguros'];
const categories=['Outros|Other|Otros','Casa|Home|Hogar','Alimentação|Food|Comida','Transporte|Transport|Transporte','Serviços|Utilities|Servicios','Saúde|Health|Salud','Lazer|Leisure|Ocio'];
const docCats=['Outros|Other|Otros','Garantia|Warranty|Garantía','Contrato|Contract|Contrato','Seguro|Insurance|Seguro','Fatura|Bill|Factura','Relatório|Report|Informe'];
const cycles=['Mensal|Monthly|Mensual','Trimestral|Quarterly|Trimestral','Semestral|Half-yearly|Semestral','Anual|Yearly|Anual'];
const daysInput=(value=7)=>field('Avisar antes (dias)|Days in advance|Avisar antes (días)','days',value,'number','min="0" max="365" required');
const renew=x=>nextDate(x.date,x.every);
const cal=(k,x)=>btn('calendar','Calendário|Calendar|Calendario','secondary',k+':'+x.id);
const moneyVal=(val,optional=false)=>{const v=optional&&!String(val??'').trim()?0:cents(val);if(v==null||v<0)throw Error('amount');return v};
const clean=(s,n=100)=>{if(!s?.trim()||s.length>n)throw Error('invalid');return s.trim()};
const uid=()=>crypto.randomUUID();
function message(s){const el=$('#notice');clearTimeout(timeout);el.textContent=t(s);el.hidden=false;timeout=setTimeout(()=>el.hidden=true,4700)}
const errors={
 aiLocal:'O resumo local não ficou disponível. Experimente um trecho mais curto ou escolha Extrair trechos importantes.|Local summary unavailable. Shorten the passage or use Extract key passages.|Resumen local no disponible. Acorte el fragmento o use Extraer fragmentos clave.',
 amount:'Confirme os valores e use até duas casas decimais.|Check amounts and use up to two decimal places.|Revise los importes y use hasta dos decimales.',
 csv:'Use um CSV com Data, Descrição e Valor. Até 1 000 linhas.|Use a CSV with Date, Description and Amount. Up to 1,000 rows.|Use un CSV con Fecha, Descripción e Importe. Máximo 1.000 filas.',
 unlock:'Palavra-passe errada ou cópia inválida.|Incorrect password or invalid backup.|Contraseña incorrecta o copia no válida.',
 full:'Espaço insuficiente. Reduza o tamanho dos ficheiros.|Space limit reached. Try smaller files.|Espacio insuficiente. Use archivos más pequeños.',
 storage:'Não foi possível guardar neste navegador. Exporte uma cópia antes de sair.|Unable to save here. Export a copy before leaving.|No se pudo guardar. Exporte una copia antes de salir.',
 conflict:'Este perfil foi alterado noutra janela. Volte a desbloqueá-lo.|This profile changed in another window. Unlock it again.|El perfil cambió en otra ventana. Vuelva a abrirlo.',
 password:'Use pelo menos 12 caracteres e confirme a mesma palavra-passe.|Use at least 12 characters and confirm the same password.|Use al menos 12 caracteres y confirme la contraseña.',
 translation:'Não foi possível traduzir. Verifique os idiomas e o limite de 10 000 caracteres.|Translation failed. Check the languages and 10,000 character limit.|No se pudo traducir. Revise los idiomas y el límite de 10 000 caracteres.',
 consent:'Selecione até 2500 caracteres e confirme a autorização.|Use up to 2,500 characters and authorise sending.|Use hasta 2500 caracteres y autorice el envío.',
 readError:'Não foi possível ler o ficheiro. Tente colar o texto ou introduzir os dados.|Unable to read the file. Paste text or enter the details.|No se pudo leer el archivo. Pegue el texto o introduzca los datos.',
 invalid:'Verifique os campos e tente novamente.|Check your entries and try again.|Revise los campos e inténtelo de nuevo.',
 session:'Esta ação requer um perfil desbloqueado.|Unlock a profile first.|Abra un perfil primero.',
 daily_limit:'O limite diário do assistente online foi atingido. Pode usar as ferramentas locais ou voltar amanhã.|The daily online assistant limit has been reached. Use the local tools or return tomorrow.|Se ha alcanzado el límite diario del asistente en línea. Utilice las herramientas locales o vuelva mañana.',
 limit:'Limite de utilização atingido. Tente mais tarde.|Usage limit reached. Try again later.|Límite alcanzado. Inténtelo más tarde.',
 unavailable:'Serviço indisponível. Tente mais tarde.|Service unavailable. Try again later.|Servicio no disponible. Inténtelo más tarde.'
};
function fail(e,f){
 const el=f?.querySelector('.form-error')||dialog.querySelector('.form-error'),s=errors[e.message]||errors.invalid;
 if(el?.isConnected){el.textContent=t(s);el.scrollIntoView({block:'nearest'})}else message(s);
}
function pop(content){
 dialog.innerHTML=content;if(!dialog.open)dialog.showModal();
}
function close(){dialog.close();dialog.replaceChildren();editor='';pending=[]}
function confirmAction(label,info,act,key='',danger=false){
 pop(`<div class="stack"><h2>${t(label)}</h2>${note(info)}${actions(btn('close',cancel)+btn(act,label,danger?'remove':'',key))}<p class="form-error" role="alert"></p></div>`);
}
function counted(action){
 if(navigator.globalPrivacyControl||navigator.doNotTrack==='1'||window.doNotTrack==='1')return;
 const source=metricSource(location.search,document.referrer,location.origin);
 fetch('/api/metrics',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},body:JSON.stringify({event:action,page:'/espaco.html',source}),keepalive:true}).catch(()=>{});
}
function activity(){
 clearTimeout(locking);
 if(profile)locking=setTimeout(()=>{if(busy)return activity();lock();message('Perfil bloqueado por inatividade.|Profile locked due to inactivity.|Perfil bloqueado por inactividad.')},600000);
}
async function commit(change,event){
 const next=structuredClone(data);change(next);validate(next);
 if(profile){
  const payload=await seal(next,profile.key,profile.salt);
  profile.revision=await storeBox(profile.id,payload,profile.revision);
  if(topTier())afterSave(profile,payload,next,message);
 }
 data=next;close();render(false);if(event)counted(event);
}
function alertList(all=false){
 const rows=alerts(data).filter(x=>all||x.date>=today()).slice(0,all?10000:4);
 const labels={rem:'Lembrete|Reminder|Aviso',bill:'Pagamento|Payment|Pago',trial:'Fim do teste|End of trial|Fin de prueba',sub:'Renovação|Renewal|Renovación',doc:'Validade|Expiry|Vencimiento'};
 return list(rows.map(x=>{
  const k=({rem:'reminders',doc:'docs',sub:'subs',trial:'subs',bill:'bills'})[x.type];
  const info=t(labels[x.type])+' · '+date(x.date)+(x.date<today()?' · '+t('Data passada|Past due|Fecha pasada'):plusDays(x.date,-(x.days??7))<=today()?' · '+t('Rever agora|Review now|Revisar ahora'):'');
  return item(x.name,info,x.amount!=null?money(x.amount):'',cal(k,x)+(all?(k==='reminders'?controls(k,x):k==='bills'||k==='docs'?btn('done','Concluir|Done|Completar','secondary',k+':'+x.id):btn('edit','Editar|Edit|Editar','secondary',k+':'+x.id)):''));
 }).join(''),'Sem prazos registados. Adicione a primeira data para receber um aviso no calendário.|No deadlines yet. Add a date for a calendar reminder.|Sin fechas. Añada una para recibir un aviso en el calendario.');
}
let access={tier:'free',expiresAt:null},expiryTimer,accessReady=false;
const paid=()=>access.tier!=='free'&&access.expiresAt>Date.now()/1000;
const topTier=()=>paid()&&access.tier==='premium';
const level=()=>paid()?access.tier:'free';
const planBadge=tier=>`<span class="tb-level is-${tier}">${t(planLabels[tier])}</span>`;
const lockedIcon=`<svg class="plan-lock" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="7" width="10" height="8" rx="2"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/></svg>`;
const plansLink=()=>`<a class="btn secondary" href="/planos.html">${t(copy.comparePlans)}</a>`;
function accessTile(tier){
 const features=tier==='premium'?copy.planPremium:copy.planStandard;
 const next=tier==='premium'?'Escolher Premium|Choose Premium|Elegir Premium':'Escolher Completa|Choose Complete|Elegir Completa';
 return `<section class="card stack review-offer">${planBadge(tier)}<h2>${planCost(tier,lang)} <small>${t('por análise|per review|por análisis')}</small></h2><p>${t(features)}</p><a class="btn" href="/analisar.html?plano=${tier}">${t(next)}${icon('up')}</a></section>`;
}
function freeDashboard(){
 const hero=`<section class="card stack" id="wallet-hero"><div class="stack">${planBadge('free')}<h2>${t('Antes de assinar ou responder|Before signing or replying|Antes de firmar o responder')}</h2><p>${t(copy.planFree)}</p>${actions(loc('contratos',copy.contract,'btn')+loc('proteger',copy.bill))}</div></section>`;
 return title('resumo',plansLink())+hero+grid(accessTile('standard')+accessTile('premium'),'wide')+note(copy.planWindow)+archive();
}
function archive(){
 if(!profile&&!hasRows())return '';
 const sections=[['bills','faturas'],['subs','subscricoes'],['entries','financas'],['docs','cofre'],['reminders','alertas'],['history','assistente']];
 const rows=sections.map(([key,label])=>data[key]?.length?`<details><summary>${t(catalogue[label][0])} · ${data[key].length}</summary>${list(data[key].map(x=>item(x.name||x.file||'', [x.date||x.month,x.person,x.notes].filter(Boolean).join(' · '),Number.isSafeInteger(x.amount)?money(x.amount):'',(x.file&&key==='docs'?btn('download','Descarregar|Download|Descargar','secondary',x.id):'')+(key==='history'?btn('readHistory','Ler|Read|Leer','secondary',x.id):'')+btn('delete',remove,'remove',key+':'+x.id))).join(''))}</details>`:'').join('');
 return card(head('Registos guardados|Saved records|Registros guardados')+note('Pode sempre consultar, exportar e eliminar os dados que já guardou.|You can always view, export and remove existing data.|Siempre puede revisar, exportar y eliminar los datos guardados.')+rows+(profile?actions(btn('export',backup)):''));
}
function lockedFeature(key){
 const min=toolPlans[key];
 return title(key)+`<section class="card stack review-gate"><span class="tb-sign">${icon(key)}</span>${planBadge(min)}<h2>${t(min==='premium'?'Incluído na Premium|Included in Premium|Incluido en Premium':'Incluído na Completa e na Premium|Included in Complete and Premium|Incluido en Completo y Premium')}</h2>${note(copy.planWindow)}${actions((key==='comparar'?btn('costDemo','Experimentar com valores fictícios|Try sample prices|Probar con precios ficticios',''):'')+plansLink()+loc('resumo','Voltar à área pessoal|Back to my space|Volver a mi espacio'))}</section>`+
 grid((min==='standard'?accessTile('standard'):'')+accessTile('premium'),min==='standard'?'wide':'full')+
 (key==='equipa'||key==='alertas'?portal():'')+(key==='cofre'?(profile?archive():card(actions(loc('conta','Abrir perfil e recuperar dados|Open profile and recover data|Abrir perfil y recuperar datos')))):'');
}
function accessPanel(){
 if(!paid())return card(head('O meu plano|My plan|Mi plan',planBadge('free'))+note(copy.planFree)+actions(plansLink()));
 return card(head('O meu plano|My plan|Mi plan',planBadge(level()))+note(topTier()?copy.planPremium:copy.planStandard)+note(copy.planWindow)+`<strong>${t('Acesso até|Access until|Acceso hasta')} ${new Date(access.expiresAt*1000).toLocaleString(document.documentElement.lang)}</strong>`+actions(btn('forgetReview','Remover acesso deste navegador|Remove access on this browser|Quitar acceso en este navegador','remove')));
}
async function loadAccess(){
 let a;
 try{
  const r=await fetch('/api/status?workspace=access',{cache:'no-store',credentials:'same-origin',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6000)});
  if(r.ok)a=await r.json();
 }catch{}
 const current=access;
 if(a&&['standard','premium'].includes(a.tier)&&Number.isSafeInteger(a.expiresAt)&&a.expiresAt>Date.now()/1000)access=a;
 else if(a?.tier==='free'||!paid())access={tier:'free',expiresAt:null};
 const refresh=!accessReady||access.tier!==current.tier||access.expiresAt!==current.expiresAt;
 accessReady=true;clearTimeout(expiryTimer);
 if(paid())expiryTimer=setTimeout(()=>{if(busy)return void loadAccess();close();render(false);loadAccess()},Math.min(604800000,Math.max(500,access.expiresAt*1000-Date.now()+30)));
 if(refresh&&!busy){close();render(false)}
 else if(!busy&&paid()&&route==='assistente'&&$('#online'))setupAssistant();
}
function dashboard(){
 if(!paid())return freeDashboard();
 const b=budget(data,today().slice(0,7)),rec=annual(data.subs);
 const hero=`<section class="card" id="wallet-hero"><div class="stack"><h2>${profile?esc(data.name):t('Comece pelo que tem em mãos.|Start with what you have.|Empiece por lo que tiene a mano.')}</h2>${actions(loc('faturas',copy.bill,'btn')+loc('proteger','Verificar mensagem|Check a message|Verificar mensaje'))}</div><img src="/assets/folder-v6.webp" alt=""></section>`;
 return title(route,print())+hero+grid(kpi('Despesas do mês|Monthly spending|Gastos del mes',money(b.spent))+kpi('Subscrições / mês|Subscriptions / month|Suscripciones / mes',money(rec/12))+kpi('Prazos nos próximos 30 dias|Due in 30 days|Próximos 30 días',alerts(data).filter(x=>x.date>=today()&&x.date<=plusDays(today(),30)).length),'three')+
 card(head('Próximas datas|Coming up|Próximas fechas',loc('alertas','Ver todas|See all|Ver todas','btn secondary minor'))+alertList()+
 actions(add('reminders','Criar lembrete|Add reminder|Crear aviso')+add('subs','Adicionar subscrição|Add subscription|Añadir suscripción')))+
 card(head('Ferramentas|Tools|Herramientas')+actions(Object.keys(catalogue).filter(x=>x!=='resumo').map(k=>loc(k)).join('')))+
 (data.history.length?card(head('Resultados guardados|Saved results|Resultados guardados')+list(data.history.map(x=>item(x.name,date(x.date),'',btn('readHistory','Abrir|Read|Abrir','secondary',x.id)+btn('delete',remove,'remove','history:'+x.id))).join(''))):'');
}
function reader(key){
 return `<label class="drop">${icon(key)}<strong>${t(key==='proteger'?'Carregue uma captura de ecrã ou mensagem|Choose a screenshot or message|Sube una captura o un mensaje':'Escolha um ficheiro ou arraste-o para aqui|Choose or drop a file here|Elija un archivo o arrástrelo aquí')}</strong><small>PDF, JPG, PNG, TXT · 20 MB · ${t('até 25 páginas|up to 25 pages|hasta 25 páginas')}</small><span class="pick-caption">${t('Escolher ficheiro|Choose file|Elegir archivo')}</span><input type="file" id="reader" accept=".pdf,.jpg,.jpeg,.png,.txt"></label><document-photos></document-photos>`;
}
function toolText(key,button){
 if(key==='proteger')return title(key,btn('messageCase','Ver exemplos|View examples|Ver ejemplos','secondary minor','0'))+card(form('tool',reader(key)+textBox('Mensagem ou ligação para verificar|Message or link to check|Mensaje o enlace para verificar','text',paid()?25000:5000)+actions(submit(button)+btn('clear','Limpar|Clear|Limpiar'))+note('Verificação por regras neste dispositivo. Não abrimos os links.|Local checks on this device. Links are never opened.|Comprobación local en el dispositivo. No abrimos los enlaces.')))+'<div id="output" hidden tabindex="-1"></div>';
 return title(key,demo())+card(form('tool',reader(key)+textBox('Ou cole o texto aqui|Or paste the text here|O pegue el texto aquí','text',100000)+actions(submit(button)+btn('clear','Limpar|Clear|Limpiar'))+note('Leitura local no navegador. Remova dados pessoais desnecessários.|Read locally in your browser. Remove unnecessary personal details.|Lectura local en el navegador. Elimine los datos personales innecesarios.')))+`<div id="output" hidden tabindex="-1"></div>`;
}
function output(html,event){
 const out=$('#output');out.innerHTML=card(html);out.hidden=false;out.focus({preventScroll:true});out.scrollIntoView({block:'nearest',behavior:'instant'});if(event)counted(event);
}
function billFields(x={}){
 return field('Fornecedor|Provider|Proveedor','name',x.name,'text','required')+grid(select('Tipo de fatura|Bill type|Tipo de factura','category',billCats,x.category)+num('Total a pagar|Amount due|Total a pagar','amount',x.amount))+grid(field('Mês da fatura|Billing month|Mes de factura','month',x.month||today().slice(0,7),'month','required min="1900-01" max="2200-12"')+dated('Pagar até (opcional)|Due date (optional)|Pagar antes de (opcional)','date',x.date,false))+checkbox('Já está paga|Already paid|Ya pagada','done',x.done);
}
function bills(){
 const rows=[...data.bills].sort((a,b)=>b.month.localeCompare(a.month));
 const totals=new Map();
 for(const x of rows)totals.set(x.month,(totals.get(x.month)||0)+x.amount);
 const max=Math.max(1,...totals.values()),trends=providerTrends(rows);
 return toolText(route,'Ler fatura|Read bill|Leer factura')+
 (trends.length?card(head('Evolução por fornecedor|Changes by provider|Cambios por proveedor')+
 note('Diferença entre os dois últimos meses com registos da mesma categoria.|Change between the last two recorded months in each category.|Cambio entre los dos últimos meses con registros de la misma categoría.')+
 list(trends.map((v,i)=>item(v.name,[t(billCats[v.category]),v.from+' → '+v.to].join(' · '),(v.difference>0?'+':'')+money(v.difference),(topTier()?btn('negotiate','Pedir revisão|Request a review|Solicitar revisión','secondary',String(i)):loc('comparar','Comparar · Premium|Compare · Premium|Comparar · Premium','btn secondary minor')))).join(''))):'')+card(head('Faturas registadas|Saved bills|Facturas guardadas',add('bills','Introduzir à mão|Enter manually|Introducir a mano'))+
 (rows.length?`<div class="chart">${[...totals].slice(0,6).reverse().map(([m,n])=>bar(m,n,max)).join('')}</div>`:'')+
 list(rows.map(x=>item(x.name,[x.month,t(billCats[x.category]),x.done?t('Paga|Paid|Pagada'):date(x.date)].filter(Boolean).join(' · '),money(x.amount),(!x.done&&x.date?cal('bills',x):'')+controls('bills',x))).join(''))+note('Registar uma fatura não cria um movimento no orçamento. Assim pode importar o extrato sem duplicar a despesa.|Bills are separate from budget transactions so you can import a statement without double counting.|Las facturas se separan del presupuesto para no duplicar los gastos del extracto.'));
}
function readBill(text,sample){
 const b=bill(text),name=sample?t('Luz Exemplo|Example Power|Luz Ejemplo'):'';
 const wrongCurrency=!sample&&b.currencies.some(c=>c!==data.currency);
 if(wrongCurrency)b.amount=null;
 const result=(wrongCurrency?'A moeda detetada difere da do espaço. Verifique a moeda na conta antes de registar o valor.|Detected currency differs from your workspace. Check account currency first.|La divisa no coincide con su espacio. Revise la moneda de la cuenta antes de guardar.':b.ambiguous?'Encontrei vários totais. Confirme o valor.|Several totals found. Confirm the amount.|Hay varios totales. Confirme el importe.':b.amount===null?'Não consegui identificar o total. Introduza-o manualmente.|No clear total. Enter it manually.|No se identificó el total. Introdúzcalo a mano.':'Verifique os valores extraídos antes de guardar.|Check the extracted values before saving.|Compruebe los importes antes de guardar.');
 output(head(sample?'Exemplo fictício|Fictional example|Ejemplo ficticio':'Rever a fatura|Review bill|Revisar factura')+note(result)+
 (b.lines.length?`<details open><summary>${t('Taxas, serviços e descontos detetados|Fees, services and discounts found|Tasas, servicios y descuentos detectados')}</summary><p class="report">${esc(b.lines.join('\n'))}</p></details>`:'')+
 form('bill',billFields({...b,name})+num('Total anterior (opcional)|Previous total (optional)|Total anterior (opcional)','previous',sample?3200:null,false)+`<div id="delta" aria-live="polite"></div>`+actions(submit('Guardar fatura|Save bill|Guardar factura')+btn('compareBill',topTier()?'Comparar propostas|Compare offers|Comparar ofertas':'Comparar · Premium|Compare · Premium|Comparar · Premium'))),'tool_bill');
 delta();
}
function delta(){
 const f=$('#bill');if(!f)return;
 const x=Object.fromEntries(new FormData(f)),current=cents(x.amount);
 const prev=data.bills.filter(b=>fold(b.name)===fold(x.name)&&b.month<x.month&&b.category===Number(x.category)).sort((a,b)=>b.month.localeCompare(a.month))[0];
 const before=x.previous?cents(x.previous):prev?.amount,el=$('#delta');el.replaceChildren();if(current==null||before==null||before<0||current<0)return;
 const n=current-before;el.innerHTML=grid(kpi('Anterior|Previous|Anterior',money(before))+kpi('Diferença|Difference|Diferencia',(n>0?'+':'')+money(n),before?((n/before)*100).toFixed(1)+'%':''));
}
const riskText={
 impersonation:'O remetente apresenta um novo número. Confirme se é mesmo a pessoa que conhece.|The sender claims a new number. Check their identity independently.|El remitente indica un nuevo número. Confirme su identidad por otra vía.',
 urgency:'Pressão para agir imediatamente ou ameaça de bloqueio.|Pressure to act quickly or threats of suspension.|Presión para actuar o amenaza de bloqueo.',
 secret:'Referências a códigos de acesso ou dados bancários.|Mentions login codes or bank details.|Menciona códigos o datos bancarios.',
 pay:'Pedido de pagamento ou referência a transferências.|Payment or transfer language.|Petición de pago o transferencia.',
 lure:'Promessas de prémio, reembolso ou entrega.|Mentions prizes, refunds or deliveries.|Menciones de premios, reembolsos o envíos.',
 remote:'Instalação de aplicações ou acesso remoto.|Software installation or remote access.|Instalación de aplicaciones o acceso remoto.',
 off:'Sugestão de pagamento antecipado ou fora da plataforma.|Requests advance or off-platform payment.|Sugiere un pago previo o fuera de la plataforma.',
 http:'Ligação HTTP sem HTTPS.|Unencrypted HTTP link.|Enlace HTTP sin HTTPS.',
 host:'Endereço atípico. Confirme se o domínio pertence à entidade.|Unusual address. Check the domain belongs to the sender.|Dirección atípica. Confirme a quién pertenece el dominio.',
 short:'Ligação encurtada que oculta o destino.|Shortened link that hides the destination.|Enlace acortado que oculta el destino.'
};
const messageCases=[
 ['Encomenda|Delivery|Paquete','A sua encomenda está suspensa. Pague 1,99 € nos próximos 15 minutos em http://envio.example|Delivery suspended. Pay now within 15 minutes at http://delivery.example|Su paquete está suspendido. Pague 1,99 € en los próximos 15 minutos en http://envio.example'],
 ['Novo número|New number|Nuevo número','Olá, mãe! Mudei de número. Preciso de uma transferência urgente. Podes ajudar?|Hi Mum, this is my new number. I need an urgent wire transfer. Can you help?|Hola mamá, he cambiado de número. Necesito una transferencia urgente. ¿Me ayudas?'],
 ['Venda online|Online sale|Venta online','Quero comprar. Para receber o pagamento por MB WAY, envie o código SMS fora da plataforma.|I want to buy it. To receive your wire transfer, send me the verification code off-platform.|Quiero comprarlo. Para recibir la transferencia, envíame el código SMS fuera de la plataforma.']
];
function signalAdvice(hits){
 if(hits.includes('remote'))return 'Não instale a aplicação nem dê acesso ao seu ecrã. Contacte o apoio pelo canal oficial.|Do not install the app or allow screen access. Contact support through its official channel.|No instale la aplicación ni dé acceso a su pantalla. Contacte con el soporte oficial.';
 if(hits.includes('impersonation'))return 'Telefone para o número que já tinha guardado antes de responder ou transferir dinheiro.|Call the number you already had saved before replying or transferring money.|Llame al número que ya tenía guardado antes de responder o transferir dinero.';
 if(hits.includes('off'))return 'Mantenha a conversa e o pagamento na plataforma. Não forneça códigos para receber dinheiro.|Keep messages and payment on the platform. Never give a code to receive money.|Mantenga la conversación y el pago en la plataforma. No facilite códigos para recibir dinero.';
 if(hits.includes('secret'))return 'Não envie códigos nem palavras-passe. Abra a aplicação oficial diretamente para verificar o pedido.|Do not share codes or passwords. Open the official app directly to check the request.|No envíe códigos ni contraseñas. Abra la aplicación oficial para verificar la solicitud.';
 if(hits.includes('pay'))return 'Antes de pagar, confirme o valor e o destinatário por um contacto que já conheça.|Before paying, confirm the amount and recipient through a contact you already know.|Antes de pagar, confirme el importe y el destinatario con un contacto conocido.';
 return 'Verifique o pedido diretamente com a entidade, sem usar os contactos ou ligações da mensagem.|Check with the organisation directly, without using the links or contact details in the message.|Verifique la solicitud directamente con la entidad sin usar los enlaces ni los contactos del mensaje.';
}
const caseLinks=['proteger/encomenda','proteger/novo-numero','proteger/venda'];
async function shareCase(index){
 const path=caseLinks[index];if(!path)return;
 const url=location.origin+'/espaco.html#'+path,title=t('Detetor de burlas|Scam check|Detector de estafas')+' · '+t(messageCases[index][0]);
 const result=dialog.querySelector('.share-status');
 try{
  if(navigator.share){await navigator.share({title,url});return}
  await navigator.clipboard.writeText(url);
  result.textContent=t('Ligação copiada|Link copied|Enlace copiado');
 }catch(e){
  if(e.name==='AbortError')return;
  const field=document.createElement('input');field.value=url;field.readOnly=true;
  field.setAttribute('aria-label',title);result.replaceChildren(field);field.select();
 }
}
function openCases(i=0){
 const text=t(messageCases[i][1]);
 pop('<div class="stack case-lab">'+head('Exemplo fictício|Fictional example|Ejemplo ficticio',btn('close','Fechar|Close|Cerrar','secondary minor'))+
 '<div class="actions">'+messageCases.map(([label],n)=>btn('messageCase',label,n===i?'minor':'secondary minor',n)).join('')+'</div>'+
 '<blockquote>'+esc(text)+'</blockquote>'+signalReport(text,true)+actions(btn('tryMessage','Verificar a minha mensagem|Check my message|Verificar mi mensaje','')+
 btn('shareCase','Partilhar exemplo|Share example|Compartir ejemplo','secondary',i))+'<span class="share-status" role="status"></span></div>');
 dialog.scrollTop=0;
}
function signalReport(text,sample){
 const {domains,hits,strong,evidence}=scan(text);
 const title=strong?'Sinais de alerta importantes|Important warning signs|Señales de alerta importantes':hits.length?'Pontos a confirmar|Worth checking|Puntos que revisar':'Sem sinais nas regras usadas|No matches in these checks|Sin coincidencias en las reglas';
 const result='<section class="signals'+(strong?' caution':'')+'">'+
 '<div class="signal-heading">'+icon('proteger')+'<h2>'+t(title)+'</h2></div>'+
 (hits.length?'<ul>'+hits.map(key=>'<li>'+(evidence[key]?'<mark dir="auto">'+esc(evidence[key])+'</mark>':'')+'<span data-flag>'+t(riskText[key])+'</span></li>').join('')+'</ul>':'')+
 (domains.length?'<div class="domains"><strong>'+t('Domínios encontrados|Domains found|Dominios encontrados')+'</strong>'+domains.map(d=>'<code>'+esc(d)+'</code>').join('')+'</div>':'')+
 '<div class="signal-next"><strong>'+t('O que fazer agora|What to do next|Qué hacer ahora')+'</strong><p>'+t(signalAdvice(hits))+'</p></div>'+
 note('As regras podem falhar. A ausência de alertas não garante segurança. Não abrimos ligações nem confirmamos a identidade do remetente.|Rules can miss scams. No alerts does not guarantee safety. We do not open links or verify the sender’s identity.|Las reglas pueden fallar. La ausencia de alertas no garantiza seguridad. No abrimos enlaces ni verificamos la identidad del remitente.')+'</section>';
 return result+(sample?'':paid()?actions(btn('history','Guardar só os sinais|Save flags only|Guardar solo las señales')+print()):'');
}
function checkMessage(text,sample){
 output(signalReport(text,sample),'tool_scam');
}
function compare(){
 const fieldset=k=>card(head('Proposta '+k+'|Offer '+k+'|Oferta '+k)+referencePhoto('name'+k)+field('Nome|Name|Nombre','name'+k,k)+num('Preço mensal|Monthly price|Precio mensual','price'+k)+num('Taxas únicas|One-off fees|Cargos únicos','fee'+k,0)+num('Desconto por mês|Monthly discount|Descuento mensual','off'+k,0)+field('Meses de desconto|Discounted months|Meses con descuento','promo'+k,0,'number','min="0" max="120" required')+field('Condições a rever|Terms to check|Condiciones a revisar','terms'+k));
 return title(route,demo())+form('offers',card(select('Comparar|Compare|Comparar','kind',['Serviços|Services|Servicios','Telecomunicações|Telecoms|Telecomunicaciones','Seguros|Insurance|Seguros','Emprego|Job offers|Empleo'],0)+field('Horizonte em meses|Period in months|Periodo en meses','months',12,'number','min="1" max="120" required')+`<p id="method" class="note"></p>`)+grid(fieldset('A')+fieldset('B'),'wide')+actions(submit('Comparar propostas|Compare offers|Comparar ofertas')+btn('clear','Limpar|Clear|Limpiar')))+`<div id="output" hidden tabindex="-1"></div>`+card(head('Tem os dois contratos?|Have both contracts?|¿Tiene los dos contratos?')+note('A análise Premium compara também as cláusulas dos documentos. Pagamento único.|Premium also compares contract terms. One-time payment.|El análisis Premium compara las cláusulas. Pago único.')+actions(`<a class="btn secondary" href="/analisar.html?plano=premium">${t('Comparar contratos|Compare contracts|Comparar contratos')}</a>`));
}
function compareMode(){
 const job=$('#offers').elements.kind.value==='3';
 $('#method').textContent=t(job?'Use o mesmo tipo de salário em ambas as propostas. Introduza apenas valores comparáveis. Não calculamos impostos.|Use the same salary basis for both offers. Only enter comparable amounts. Taxes are excluded.|Use la misma base salarial para ambas ofertas. No calculamos impuestos.':'Calcule o custo de duas propostas com os preços que recebeu. Não pesquisamos ofertas do mercado.|Calculate the cost of offers you received. No live market lookup.|Calcule el coste de sus ofertas. No buscamos tarifas del mercado.');
 for(const k of ['A','B'])for(const [field,a,b] of [['price','Preço mensal|Monthly price|Precio mensual','Salário mensal|Monthly salary|Salario mensual'],['fee','Taxas únicas|One-off fees|Cargos únicos','Prémios e extras no período|Extras over period|Extras del periodo'],['off','Desconto por mês|Monthly discount|Descuento mensual','Despesas por mês|Monthly costs|Gastos mensuales'],['promo','Meses de desconto|Discounted months|Meses con descuento','Meses com despesas|Months with costs|Meses con gastos']]){
 const el=$('#offers').elements[field+k];el.parentElement.firstChild.textContent=t(job?b:a)+(field==='promo'?'':' · '+data.currency);
 }
}
function costView(plans,months,demoMode=false){
 const fmt=demoMode?n=>new Intl.NumberFormat({pt:'pt-PT',es:'es-ES',en:'en-GB'}[lang],{style:'currency',currency:'EUR'}).format(n/100):money;
 const model=offerTimeline(plans[0],plans[1],months);
 const {rows,periods}=model;
 const box=document.createElement('section');
 box.className='cost-view';
 const month=t('Mês|Month|Mes'),tie=t('Empate|Tie|Empate');
 const label=lead=>lead==='='?tie:t('Proposta |Offer |Oferta ')+lead;
 const peak=Math.max(1,...rows.map(r=>Math.abs(r.diff)));
 const step=600/months;
 const columns=rows.map(({diff,month,lead})=>{
  const h=diff===0?2:Math.max(3,Math.abs(diff)*82/peak);
  return `<rect x="${(month-1)*step+step*.1}" width="${step*.8}" y="${diff<0?90-h:diff===0?89:90}" height="${h}" rx="${Math.min(4,step*.2,h/2)}" class="series-${lead==='='?'tie':lead}"/>`;
 }).join('');
 const summary=periods.map(p=>`<button type="button" class="cost-period" data-month="${p.start}"><span>${p.start===p.end?month:t('Meses|Months|Meses')} ${p.start}${p.start!==p.end?'–'+p.end:''}</span> <b>${label(p.lead)}</b></button>`).join('');
 const promo=plans.map((p,i)=>p.discount&&p.forMonths&&p.forMonths<months?
  `<p><b>${i?'B':'A'} · ${month} ${p.forMonths+1}</b> · ${fmt(p.monthly-p.discount)} → ${fmt(p.monthly)}</p>`:'').join('');
 box.innerHTML=`
 <div class="cost-top"><h2>${t('Qual fica mais barata?|Which costs less?|¿Cuál cuesta menos?')}</h2>${demoMode?'<small>'+t('Exemplo fictício|Fictional example|Ejemplo ficticio')+'</small>':''}</div>
 ${demoMode?'<p>'+t('A custa 20 € por mês nos primeiros 3 meses e depois 40 €. B custa 30 € por mês, com uma taxa inicial de 20 €.|A costs €20 a month for 3 months, then €40. B costs €30 a month plus a €20 upfront fee.|A cuesta 20 € al mes durante 3 meses y después 40 €. B cuesta 30 € al mes más una cuota inicial de 20 €.')+'</p>':''}
 <div class="cost-chart">
 <div class="cost-readout" aria-live="polite"></div>
 <div class="cost-key"><span>A · ${t('mais barata|costs less|más barata')}</span><span>B · ${t('mais barata|costs less|más barata')}</span></div>
 <svg viewBox="0 0 600 180" preserveAspectRatio="none" aria-hidden="true"><path d="M0 90H600" stroke="currentColor" opacity=".38"/>${columns}<line class="focus-month" stroke="currentColor" stroke-width="2" y1="0" y2="180" /></svg>
 <input type="range" min="1" max="${months}" step="1" value="${months}" aria-label="${t('Comparar até ao mês|Compare through month|Comparar hasta el mes')}" ${months===1?'disabled':''}>
 <div class="cost-axis"><span>${month} 1</span><span>${months>1?month+' '+months:''}</span></div></div>
 <div class="cost-stages">${summary}</div>
 ${promo&&!demoMode?'<div class="cost-promos"><b>'+t('Fim dos descontos|When promotions end|Fin de los descuentos')+'</b>'+promo+'</div>':''}
 <small>${t('As barras mostram a diferença acumulada. As taxas únicas entram no primeiro mês.|Bars show the cumulative gap. One-off fees are charged in month one.|Las barras indican la diferencia acumulada. Los cargos únicos se aplican el primer mes.')}</small>
 ${demoMode?'':'<button type="button" class="secondary minor cost-csv">'+t('Descarregar mês a mês (CSV)|Download monthly breakdown (CSV)|Descargar detalle mensual (CSV)')+'</button>'}`;
 const slider=box.querySelector('input'),line=box.querySelector('line');
 function draw(){
  const row=rows[Number(slider.value)-1],index=row.month;
  const verdict=month+' '+index+' · '+label(row.lead)+(row.diff?' '+t('poupa |saves |ahorra ')+fmt(Math.abs(row.diff)):'');
  const total=t('Total até aqui|Total so far|Total hasta ahora'),due=t('Neste mês|This month|Este mes');
  box.querySelector('.cost-readout').innerHTML=`<strong>${verdict}</strong><div><span>${total}</span><b>A · ${fmt(row.totals[0])}</b><b>B · ${fmt(row.totals[1])}</b><span>${due}</span><b>A · ${fmt(row.charges[0])}</b><b>B · ${fmt(row.charges[1])}</b></div>`;
  slider.setAttribute('aria-valuetext',verdict);
  for(const key of ['x1','x2'])line.setAttribute(key,(index-.5)*step);
  box.querySelectorAll('rect').forEach((el,i)=>el.style.opacity=i<index?'1':'.27');
  box.querySelectorAll('.cost-period').forEach((el,i)=>el.setAttribute('aria-pressed',String(index>=periods[i].start&&index<=periods[i].end)));
 }
 slider.oninput=draw;
 box.querySelector('svg').onclick=e=>{
  const r=e.currentTarget.getBoundingClientRect();slider.value=1+Math.floor((e.clientX-r.left)*months/r.width);draw();
 };
 for(const button of box.querySelectorAll('.cost-period'))button.onclick=()=>{slider.value=button.dataset.month;draw()};
 const csv=box.querySelector('.cost-csv');
 if(csv)csv.onclick=()=>saveFile(timelineCsv(rows,lang,data.currency),'Transparent-comparacao.csv','text/csv;charset=utf-8');
 draw();return box;
}
function sampleCosts(){
 const demo=costView([{monthly:4000,fee:0,discount:2000,forMonths:3},{monthly:3000,fee:2000,discount:0,forMonths:0}],12,true);
 pop('<div class="stack">'+actions(btn('close','Fechar|Close|Cerrar','secondary minor'))+'</div>');
 dialog.firstElementChild.append(demo);
 dialog.scrollTop=0;
}
function compareResult(x){
 const job=x.kind==='3',months=Number(x.months);
 const rows=['A','B'].map(k=>{
  const monthly=moneyVal(x['price'+k]),fee=moneyVal(x['fee'+k]),discount=moneyVal(x['off'+k]),forMonths=Number(x['promo'+k]);
  const total=offer({monthly,fee,discount,forMonths:job?forMonths:Math.min(months,forMonths)},months);
  return {name:x['name'+k].trim()||k,terms:x['terms'+k],total,monthly,fee,discount,forMonths};
 });
 const chart=job?null:costView(rows,months);
 const d=rows[0].total-rows[1].total,winner=rows[(job?d>0:d<0)?0:1];
 output(head('Comparação|Comparison|Comparativa',print())+
 grid(rows.map((r,i)=>kpi((r.name===(i?'B':'A')?'':(i?'B · ':'A · '))+esc(r.name).replaceAll('|','&#124;'),money(r.total),money(r.total/months)+' / '+t('mês|month|mes'))).join(''))+
 `<div class="notice"><strong>${d===0?t('O total é igual.|Equal totals.|Los totales son iguales.'):esc(winner.name)+' · '+money(Math.abs(d))+' '+(job?t('a mais|more|más'):t('a menos|less|menos'))}</strong></div>`+
 rows.filter(r=>r.terms).map(r=>`<p><b>${esc(r.name)}</b> · ${esc(r.terms)}</p>`).join('')+
 note('Confirme duração, exclusões e custos de saída antes de decidir.|Review term, exclusions and exit fees before deciding.|Confirme duración, exclusiones y costes de salida.')+
 actions(btn('history','Guardar comparação|Save comparison|Guardar comparación')), 'tool_compare');
 if(chart){$('#output .notice').after(chart);$('#output').scrollIntoView({block:'start'})}
}
function predictions(){
 const candidates=recurring(data.entries,data.subs);
 return candidates.length?card(head('Possíveis pagamentos recorrentes|Possible recurring payments|Posibles pagos recurrentes')+
 note('Mesmo valor e descrição em dois meses consecutivos. Confirme se é uma subscrição e reveja a data de cobrança.|Same amount and description two months running. Confirm the subscription and review the billing date.|Mismo importe y descripción dos meses seguidos. Confirme la suscripción y la fecha.')+
 list(candidates.map(x=>item(x.name,date(x.date),money(x.amount),btn('fromEntry','Rever subscrição|Review subscription|Revisar suscripción','secondary','entries:'+x.id))).join(''))):'';
}
function simulate(){
 const selected=new Set([...document.querySelectorAll('#sim input:checked')].map(e=>e.value));
 const amount=annual(data.subs.filter(x=>selected.has(x.id)));
 $('#saving').innerHTML=grid(kpi('Poupança anual|Annual savings|Ahorro anual',money(amount))+kpi('Novo total mensal|New monthly cost|Nuevo coste mensual',money((annual(data.subs)-amount)/12)));
}
function subscriptions(){
 const total=annual(data.subs),duplicates=data.subs.filter((x,i,a)=>a.findIndex(y=>fold(y.name)===fold(x.name))<i);
 return title(route,add('subs','Adicionar subscrição|Add subscription|Añadir suscripción'))+grid(kpi('Média mensal|Monthly average|Media mensual',money(total/12))+kpi('Custo anual|Annual cost|Coste anual',money(total))+kpi('Serviços|Services|Servicios',data.subs.length),'three')+
 card(head('Serviços ativos|Active services|Servicios activos',print())+
 (duplicates.length?`<p class="warn">${t('Possíveis duplicados|Possible duplicates|Posibles duplicados')} · ${esc(duplicates.map(x=>x.name).join(', '))}</p>`:'')+
 list([...data.subs].sort((a,b)=>renew(a).localeCompare(renew(b))).map(x=>item(x.name,[x.person,t(cycles[[1,3,6,12].indexOf(x.every)]),x.trial&&x.date>=today()?t('Fim do teste|Trial ends|Fin de prueba'):t('Renovação|Renewal|Renovación'),date(renew(x))].filter(Boolean).join(' · '),money(x.amount),cal('subs',x)+btn('cancelSub','Minuta de cancelamento|Draft cancellation|Carta de cancelación','secondary','subs:'+x.id)+controls('subs',x))).join(''),'Adicione o ginásio, o streaming ou o tarifário para calcular o custo anual.|Add your gym, streaming or phone plan to see yearly cost.|Añada gimnasio, streaming o teléfono para calcular su coste anual.')+
 note('Projeção de 12 meses ao preço normal após o teste. Apagar aqui não cancela o serviço junto do fornecedor.|12-month estimate at the post-trial price. Removing an entry does not cancel the provider’s service.|Proyección a 12 meses tras la prueba. Borrar no cancela el servicio con el proveedor.')+
 actions(loc('alertas')+btn('draft','Preparar cancelamento|Draft cancellation|Preparar cancelación')))+predictions()+
 (data.subs.length?card(head('E se cancelar?|What if I cancel?|¿Y si cancelo?')+note('Escolha serviços para estimar a poupança a preços constantes, sem eventuais penalizações. A simulação não altera os registos.|Select services to estimate savings at current rates, excluding exit fees. Your records stay unchanged.|Elija servicios para estimar el ahorro al precio actual, sin penalizaciones. Sus registros no cambian.')+
 `<div id="sim">${list(data.subs.map(x=>`<label class="row"><input type="checkbox" value="${x.id}">${esc(x.name)} · ${money(x.amount)}</label>`).join(''))}</div><div id="saving" aria-live="polite"></div>`):'');
}
function finance(){
 const b=budget(data,month),rows=[...b.rows].sort((a,b)=>b.date.localeCompare(a.date));
 return title(route,actions(print()+btn('report','Exportar resumo|Export summary|Exportar resumen','secondary minor')))+
 card(grid(field('Mês|Month|Mes','period',month,'month','id="period" min="1900-01" max="2200-12"')+`<div class="actions">${add('entries','Novo movimento|Add transaction|Nuevo movimiento')}${btn('csv','Importar CSV|Import CSV|Importar CSV')}</div>`,'wide')+
 grid(kpi('Receitas|Income|Ingresos',money(b.income))+kpi('Despesas|Spending|Gastos',money(b.spent))+kpi('Saldo|Balance|Saldo',money(b.balance)),'three')+
 (b.rows.length?`<div class="chart">${b.by.map((n,i)=>n?bar(t(categories[i]),n,b.spent):'').join('')}</div>`:'')+
 (month===today().slice(0,7)&&b.spent?note(t('Projeção de despesa ao ritmo diário atual|Projected spending at the current daily rate|Proyección al ritmo diario actual')+' · '+money(b.forecast)):'')+
 note('Os cálculos consideram apenas os movimentos registados.|Totals include recorded transactions only.|Solo se incluyen movimientos registrados.'))+
 card(head('Objetivos mensais|Monthly goals|Metas mensuales',btn('goals','Definir objetivos|Set goals|Fijar metas','secondary minor'))+
 (data.budget?bar(t('Despesas|Spending|Gastos'),b.spent,data.budget)+note(t(b.spent>data.budget?'Acima do limite|Over budget|Por encima del límite':'Disponível|Available|Disponible')+' · '+money(Math.abs(data.budget-b.spent))):'')+
 (data.goal?bar(t('Poupança|Savings|Ahorro'),Math.max(0,b.balance),data.goal)+note(t('Meta de poupança|Savings goal|Meta de ahorro')+' · '+money(data.goal)):'')+
 (!data.budget&&!data.goal?note('Escolha um limite de despesa ou uma meta de poupança.|Choose a spending limit or savings target.|Elija un límite de gasto o una meta de ahorro.'):'')+
 (data.people.length?`<div class="chart">${data.people.map(p=>bar(p,rows.filter(x=>x.person===p&&!x.income).reduce((a,x)=>a+x.amount,0),b.spent)).join('')}</div>`:''))+
 portal()+predictions()+card(head('Movimentos|Transactions|Movimientos')+list(rows.map(x=>item(x.name,[date(x.date),x.person,x.income?t('Receita|Income|Ingreso'):t(categories[x.category])].filter(Boolean).join(' · '),(x.income?'+':'−')+money(x.amount),controls('entries',x))).join('')));
}
function reminders(){
 return title(route,add('reminders','Criar lembrete|Add reminder|Crear aviso'))+portal()+
 card(head('Calendário de prazos|Due dates|Calendario',alerts(data).length?btn('allCal','Exportar tudo (.ics)|Export all (.ics)|Exportar todo (.ics)','secondary minor'):'')+alertList(true)+note('Importe o ficheiro .ics no seu calendário para ter avisos fora do site. As alterações posteriores não são sincronizadas. Os testes são projetados ao preço normal a partir da primeira cobrança.|Import the .ics file into your calendar for alerts outside the site. Later edits do not sync. Trials are projected at the regular rate from the first charge.|Importe el archivo .ics en su calendario. Los cambios posteriores no se sincronizan. Las pruebas se proyectan al precio normal desde el primer cobro.')+
 (typeof Notification==='function'&&alerts(data).length?actions(btn('notify','Avisos neste separador|Alerts in this tab|Avisos en esta pestaña'))+note('Apenas enquanto esta página estiver aberta e desbloqueada.|Only while this page is open and unlocked.|Solo con la página abierta y desbloqueada.'):''));
}
function vault(){
 return title(route,profile?add('docs','Guardar documento|Add document|Guardar documento'):'')+
 (profile?card(head('Documentos e garantias|Documents and warranties|Documentos y garantías')+
 field('Pesquisar por nome, ficheiro ou notas|Search names, files and notes|Buscar por nombre, archivo o notas','filter','','search','id="filter"')+
 `<div id="documents">${docList('')}</div>`+note('Até 5 MB por ficheiro. Exporte uma cópia cifrada regularmente para evitar perdas.|Up to 5 MB per file. Export an encrypted backup regularly.|Hasta 5 MB por archivo. Exporte una copia cifrada regularmente.')+actions(btn('export','Exportar cópia cifrada|Export encrypted backup|Exportar copia cifrada'))):
 card(head('Escolha uma palavra-passe para o cofre|Choose a vault password|Elija una contraseña para la caja')+note(copy.about)+actions(loc('conta','Criar ou desbloquear perfil|Create or unlock profile|Crear o desbloquear perfil','btn'))));
}
function docList(q){
 return list(data.docs.filter(x=>fold([x.name,x.file,x.notes,t(docCats[x.category])].join(' ')).includes(fold(q))).map(x=>item(x.name,[t(docCats[x.category]),x.file,date(x.date),x.notes].filter(Boolean).join(' · '),'',(x.file?btn('download','Descarregar|Download|Descargar','secondary',x.id)+btn('analyseDoc','Ler|Read|Leer','secondary',x.id):'')+(x.date?cal('docs',x):'')+controls('docs',x))).join(''),'Sem documentos a apresentar.|No matching documents.|Sin documentos que mostrar.');
}
function translateBox(){
 if(!paid()||!supported())return '';
 return `<details><summary>${t('Traduzir no dispositivo|Translate on this device|Traducir en este dispositivo')}</summary><div class="stack">`+
 note('Até 10 000 caracteres. O navegador pode precisar de descarregar um modelo de idioma. Confirme a tradução antes de a usar.|Up to 10,000 characters. Your browser may download a language model. Review the translation before using it.|Hasta 10 000 caracteres. El navegador puede descargar un modelo de idioma. Revise la traducción.')+
 grid(select('De|From|De','source',pairs,lang==='en'?'pt':'en')+select('Para|To|A','target',pairs,lang))+
 actions(btn('translate','Traduzir o texto acima|Translate text above|Traducir el texto anterior'))+'<span id="download" role="status"></span></div></details>';
}
function deviceBox(){
 if(!summarySupported())return '';
 return `<details><summary>${t('Resumo com o assistente no dispositivo|On-device summary assistant|Resumen con el asistente en el dispositivo')}</summary><div class="stack">`+
 note('Até 10 000 caracteres. O texto fica no dispositivo. O navegador pode descarregar um modelo de vários GB. Use Wi-Fi e confirme os valores e prazos no original.|Up to 10,000 characters. Text stays on your device. The browser may download a model of several GB. Use Wi-Fi and check amounts and dates against the original.|Hasta 10 000 caracteres. El texto queda en el dispositivo. El navegador puede descargar un modelo de varios GB. Use wifi y confirme importes y plazos en el original.')+
 actions(btn('deviceSummary','Resumir neste dispositivo|Summarise on this device|Resumir en este dispositivo'))+'<span id="summary-progress" role="status"></span></div></details>';
}
function advanced(status){
 const usage=`<strong class="question-balance">${status.remaining} / ${status.limit} ${t('perguntas disponíveis|questions available|preguntas disponibles')}</strong>`;
 if(status.remaining===0)return usage+note('As perguntas desta análise terminaram. Pode continuar a usar as ferramentas locais.|All questions for this review have been used. Local tools remain available.|Se han agotado las preguntas de este análisis. Puede seguir usando las herramientas locales.');

 return `<details><summary>${t('Assistente online|Online assistant|Asistente en línea')}</summary><div class="stack">`+
 usage+note('Cada envio utiliza uma das perguntas incluídas na análise paga, partilhadas com o relatório.|Each request uses one question from your paid review, shared with the report.|Cada envío utiliza una pregunta del análisis de pago, compartida con el informe.')+
 note('Apenas o excerto acima, até 2500 caracteres, será enviado para o nosso servidor e para a OpenAI. Remova dados pessoais. Pode haver erros. Confirme sempre o resultado.|Only the passage above, up to 2,500 characters, goes to our server and OpenAI. Remove personal data and verify the result, as errors are possible.|Solo el fragmento anterior, hasta 2500 caracteres, se envía al servidor y a OpenAI. Quite los datos personales y revise la respuesta, puede contener errores.')+
 grid(select('Objetivo|Task|Objetivo','taskAI',[['explain',t('Explicar|Explain|Explicar')],['summarize',t('Resumir|Summarise|Resumir')],['translate',t('Traduzir|Translate|Traducir')],...(topTier()?[['negotiate',t('Negociar|Negotiate|Negociar')]]:[])],'explain')+
 select('Idioma da resposta|Answer language|Idioma de respuesta','langAI',[...pairs,['pt-BR','Português (Brasil)']],lang))+
 checkbox('Autorizo o envio deste excerto à OpenAI.|I agree to send this passage to OpenAI.|Autorizo el envío de este fragmento a OpenAI.','consent')+
 actions(btn('askAI','Enviar excerto|Send passage|Enviar fragmento'))+'</div></details>';
}
function setupAssistant(){
 const el=$('#online');
 fetch('/api/status?workspace=assistant',{cache:'no-store',credentials:'same-origin',referrerPolicy:'origin'}).then(r=>r.ok?r.json():{}).then(s=>{if(s.enabled===true&&el?.isConnected){
  const balance=el.querySelector('.question-balance');
  if(balance&&s.remaining>0&&el.querySelector('details'))balance.textContent=s.remaining+' / '+s.limit+' '+t('perguntas disponíveis|questions available|preguntas disponibles');
  else el.innerHTML=advanced(s);
 }}).catch(()=>{});
}
function assistant(){
 return title(route,demo())+card(form('write',select('O que quer preparar?|What do you need?|¿Qué necesita?','task',['Extrair trechos importantes|Extract key passages|Extraer fragmentos clave','Reclamação|Complaint|Reclamación','Pedido de esclarecimento|Request information|Solicitud de información','Pedido de cancelamento|Cancellation request|Solicitud de cancelación',...(topTier()?['Email de negociação|Negotiation email|Correo de negociación']:[])],0)+
 reader(route)+textBox('Texto ou descrição da situação|Text or description of the situation|Texto o descripción de la situación','text',100000)+
 actions(submit('Preparar texto|Prepare text|Preparar texto')+btn('redact','Ocultar dados comuns|Mask common identifiers|Ocultar datos comunes')+btn('clear','Limpar|Clear|Limpiar'))+note('Ferramenta local de excertos e minutas. Reveja o texto antes de o utilizar. Nada é enviado ao destinatário.|Local extracts and templates. Review before use. Nothing is sent to the recipient.|Extractos y plantillas locales. Revise el texto antes de usarlo. No se envía al destinatario.')+deviceBox()+translateBox()+'<div id="online"></div>'))+
 '<div id="output" hidden tabindex="-1"></div>'+card(head('Perguntas sobre um contrato|Questions about a contract|Preguntas sobre un contrato')+note('O relatório e o assistente partilham as 3 perguntas da Completa ou as 8 da Premium.|The report and the assistant share the 3 questions in Complete or the 8 in Premium.|El informe y el asistente comparten las 3 preguntas de Completo o las 8 de Premium.')+actions(loc('contratos',copy.contract)));
}
function draft(x){
 const text=clean(x.text,100000);
 if(x.task==='4'&&!topTier())throw Error('invalid');
 if(x.task==='0')return summary(text)||text.slice(0,450);
 const subject=t(['','Reclamação sobre o serviço|Service complaint|Reclamación sobre el servicio','Esclarecimento de condições|Clarification of terms|Aclaración de condiciones','Pedido de cancelamento|Cancellation request|Solicitud de cancelación','Revisão das condições comerciais|Request for revised terms|Revisión de condiciones comerciales'][x.task]);
 const ask=t(['','Solicito que verifiquem a situação descrita e me indiquem, por escrito, como propõem resolvê-la.|Please investigate and confirm in writing how you propose to resolve the matter.|Les solicito que revisen el caso y me indiquen por escrito cómo resolverlo.','Podem esclarecer estes pontos por escrito e indicar as cláusulas em que se baseia a resposta?|Could you clarify these points in writing and identify the applicable clauses?|¿Pueden aclarar estos puntos por escrito e indicar las cláusulas pertinentes?','Solicito o cancelamento do serviço. Peço que confirmem por escrito a data de cessação e o detalhe de quaisquer valores a pagar.|Please cancel the service and confirm the end date and any fees in writing.|Solicito la cancelación del servicio. Confirmen por escrito la fecha y los posibles gastos.','Podem enviar-me uma proposta revista com o custo total, duração e condições de saída?|Could you send a revised offer including total cost, duration and cancellation terms?|¿Pueden enviarme una oferta revisada con el coste total, duración y condiciones de salida?'][x.task]);
 return [subject,t('Exmos. Senhores,|Dear team,|Estimado equipo,'),text,ask,t('Com os melhores cumprimentos,|Kind regards,|Un saludo,'),t('[Nome]|[Name]|[Nombre]')].join('\n\n');
}
function showText(s){
 output(head('Texto para rever|Review your text|Texto para revisar')+`<textarea id="draft" rows="10" aria-label="${t('Texto|Text|Texto')}">${esc(s)}</textarea>`+actions(btn('copy','Copiar|Copy|Copiar','')+btn('txt','Descarregar .txt|Download .txt|Descargar .txt')+btn('history','Guardar texto|Save text|Guardar texto')),'tool_assistant');
}
const passField=(label,key='password')=>field(label,key,'','password','minlength="12" maxlength="256" required autocomplete="'+(key==='current'?'current-password':'new-password')+'"');
const pass='Palavra-passe|Password|Contraseña',lockingText='Bloquear|Lock|Bloquear',backup='Exportar cópia cifrada|Export encrypted backup|Exportar copia cifrada';
function hasRows(){return ['subs','entries','docs','history','bills','reminders','people'].some(k=>data[k].length)||data.goal||data.budget}
let offlineReady=false;
function offlineSettings(){
 if(!navigator.serviceWorker||!('caches' in window))return '';
 return card(head('No telemóvel e sem rede|On mobile and offline|En el móvil y sin conexión')+
 note('Pode adicionar esta página ao ecrã principal pelo menu do navegador. Para a abrir sem rede, guarde os ficheiros da aplicação antes de sair.|You can add this page to your home screen from the browser menu. To open offline, save the app files first.|Puede añadir esta página a la pantalla de inicio desde el menú del navegador. Para abrirla sin conexión, guarde primero los archivos de la aplicación.')+
 note('O modo offline permite consultar registos e usar as ferramentas de texto e cálculo. PDF, fotografias, análises online e pagamentos podem exigir internet.|Offline mode covers records, text tools and calculations. PDFs, photos, online reviews and payments may require internet.|El modo sin conexión permite consultar registros, usar texto y hacer cálculos. PDF, fotos, análisis en línea y pagos pueden requerir internet.')+
 `<div id="offline-state">${offlineControl()}</div>`);
}
function offlineControl(){
 return actions(offlineReady?btn('offlineRemove','Retirar cópia da aplicação|Remove offline app files|Retirar copia de la aplicación'):btn('offline','Ativar modo offline|Enable offline mode|Activar modo sin conexión',''));
}
async function configureOffline(install){
 if(install){
  const registration=await navigator.serviceWorker.register('/espaco-worker.js',{scope:'/espaco.html',updateViaCache:'none'});
  const worker=registration.installing||registration.waiting||registration.active;
  if(!worker)throw Error('storage');
  if(worker.state!=='activated')await new Promise((ok,fail)=>{
   const timer=setTimeout(()=>fail(Error('storage')),45000);
   const check=()=>{if(worker.state==='activated'){clearTimeout(timer);ok()}else if(worker.state==='redundant'){clearTimeout(timer);fail(Error('storage'))}};
   worker.addEventListener('statechange',check);check();
  });
 }else{
  const r=await navigator.serviceWorker.getRegistration('/espaco.html');
  if(r?.scope===location.origin+'/espaco.html')await r.unregister();
  for(const key of await caches.keys())if(key.startsWith('tb-espaco-static-'))await caches.delete(key);
 }
 offlineReady=install;
 if($('#offline-state'))$('#offline-state').innerHTML=offlineControl();
 message(install?'Ficheiros da aplicação guardados.|Application files saved.|Archivos de aplicación guardados.':'Modo offline removido. Os perfis foram mantidos.|Offline app removed. Profiles have been retained.|Se ha retirado el modo sin conexión. Se conservan los perfiles.');
}
function account(){
 const passkey=passField('Palavra-passe (12 ou mais caracteres)|Password (12 or more characters)|Contraseña (12 caracteres o más)')+passField('Confirmar palavra-passe|Confirm password|Confirmar contraseña','confirm');
 const profileIntro=note('O perfil fica neste dispositivo até ativar a sincronização. Guarde uma cópia e memorize a palavra-passe do cofre. O perfil bloqueia após dez minutos de inatividade.|Your profile stays on this device until you enable sync. Keep a backup and remember the vault password. The profile locks after ten idle minutes.|El perfil permanece en este dispositivo hasta que active la sincronización. Guarde una copia y recuerde la contraseña de la caja. Se bloquea tras diez minutos de inactividad.');
 const unlocked=profile?card(head('Perfil local|Local profile|Perfil local',btn('lock',lockingText))+
 `<div class="notice"><strong>${esc(data.name)}</strong>${esc(profile.id.slice(0,8))} · ${data.currency}</div>`+profileIntro+actions(btn('export',backup,'')+btn('pass','Alterar palavra-passe|Change password|Cambiar contraseña')+btn('wipe','Eliminar perfil|Delete profile|Eliminar perfil','remove'))):'';
 const sign=ids.length&&!profile?card(head('Desbloquear perfil|Unlock profile|Desbloquear perfil')+form('enter',select('Perfil local|Local profile|Perfil local','key',ids.map(k=>[k,'ID · '+k.slice(0,8)]),ids[0])+passField(pass,'current')+actions(submit('Desbloquear|Unlock|Desbloquear')))):'';
 const create=!profile?card(head('Criar perfil local|Create local profile|Crear perfil local')+profileIntro+
 form('create',field('Nome do perfil|Profile name|Nombre del perfil','name','','text','required')+grid(passkey,'wide')+
 (hasRows()?note('Os registos temporários atuais passam para o novo perfil.|Current temporary records will be added to this profile.|Los registros temporales se añadirán al perfil.'):'')+actions(submit('Criar e guardar|Create and save|Crear y guardar')))):'';
 const restore=!profile?card(`<details><summary>${t('Importar cópia cifrada de outro dispositivo|Import an encrypted backup|Importar copia cifrada')}</summary>${form('restore','<input type="file" name="file" accept=".tb6,.json" required>'+passField(pass,'current')+actions(submit('Importar|Import|Importar')))}</details>`):'';
 const currency=card(head('Moeda do espaço|Workspace currency|Moneda del espacio')+(hasMoney()?note('Moeda definida pelos registos existentes. Use outro perfil para uma moeda diferente.|The currency is fixed while records exist. Use another profile for a different currency.|Los movimientos fijan la moneda. Use otro perfil para otra moneda.')+'<strong>'+data.currency+'</strong>':form('currency',select('Moeda|Currency|Moneda','currency',['EUR','BRL','USD','GBP'].map(c=>[c,c]),data.currency)+actions(submit(save)))));
 const sharing=card(head('Orçamento familiar|Family budget|Presupuesto familiar')+note('Associe cada movimento a uma pessoa neste perfil. Não partilhe a sua palavra-passe.|Assign transactions to people in this profile. Keep your password private.|Asigne movimientos a personas en este perfil. No comparta su contraseña.')+
 form('family',field('Nome ou alcunha|Name or nickname|Nombre o apodo','name','','text','required')+actions(submit('Adicionar pessoa|Add person|Añadir persona')))+
 (data.people.length?list(data.people.map((p,i)=>item(p,'','',btn('person',remove,'remove',String(i)))).join('')):''));
 return title(route)+accessPanel()+portal()+unlocked+sign+(paid()?create:'')+restore+(paid()?currency+sharing:archive())+offlineSettings()+
 card(head('Os meus dados|My data|Mis datos')+note(copy.about)+actions((!profile&&hasRows()?btn('reset','Limpar sessão|Clear session|Borrar sesión','remove'):'')+btn('share','Recomendar a um amigo|Tell a friend|Recomendar a un amigo')));
}
function hasMoney(){return data.budget||data.goal||data.entries.length||data.bills.length||data.subs.length||data.history.length}
const portal=()=>'<div id="portal" class="stack" hidden></div>';
const renderers={equipa:()=>title('equipa')+portal(),resumo:dashboard,faturas:bills,proteger:()=>toolText('proteger','Verificar mensagem|Check message|Verificar mensaje'),comparar:compare,subscricoes:subscriptions,financas:finance,alertas:reminders,cofre:vault,assistente:assistant,conta:account};
function render(scroll=true){
 epoch++;const current=location.hash.slice(1)==='conta-erro'?'conta':location.hash.slice(1);
 const linked=caseLinks.indexOf(current),showCosts=current==='comparar/exemplo';
 route=showCosts?'comparar':linked>=0?'proteger':Object.hasOwn(renderers,current)?current:'resumo';
 document.title=t(catalogue[route][0])+' | Transparent.bond';
 document.documentElement.lang=lang==='pt'?'pt-PT':lang;
 $('#lang').value=lang;$('#go-home').textContent=t('Início|Home|Inicio');$('#go-contracts').textContent=t(catalogue.contratos[0]);
 $('#profile').innerHTML=icon('conta')+t(profile?'Perfil|Profile|Perfil':'Conta|Account|Cuenta');
 $('#privacy').textContent=t('Privacidade|Privacy|Privacidad');$('#terms').textContent=t('Condições|Terms|Condiciones');$('#help').textContent=t('Ajuda|Help|Ayuda');
 const nav=$('#nav');nav.setAttribute('aria-label',t(copy.tools));
 const entry=k=>`<a href="#${k}" ${k===route?'aria-current="page"':''}>${icon(k)}<span>${t(catalogue[k][0])}</span>${!canOpen(level(),k)?lockedIcon:''}</a>`;
 const groups=[
  ['Documentos|Documents|Documentos',['proteger','comparar','assistente','cofre']],
  ['Finanças|Finances|Finanzas',['faturas','subscricoes','financas']],
  ['Organização|Planning|Organización',['alertas','equipa','conta']]
 ];
 nav.innerHTML=entry('resumo')+groups.map(([name,keys])=>`<details name="tools" ${keys.includes(route)?'class="selected"':''}><summary>${t(name)}</summary><div>${keys.map(entry).join('')}</div></details>`).join('');
 nav.onclick=e=>{if(e.target.closest('a'))nav.querySelectorAll('details').forEach(el=>el.open=false)};
 $('#storage-note').innerHTML=profile?`<span>${esc(data.name)} · ${data.currency}</span> ${btn('lock',lockingText,'secondary minor')}`:
 `<span>${t('Sessão temporária|Temporary session|Sesión temporal')} · ${data.currency}</span><a href="#conta">${t(paid()?'Guardar neste dispositivo|Save on this device|Guardar en este dispositivo':'Abrir perfil guardado|Open saved profile|Abrir perfil guardado')}</a>`;
 const allowed=canOpen(level(),route);
 $('#storage-note').insertAdjacentHTML('afterbegin',planBadge(level()));
 view.innerHTML=allowed?renderers[route]():lockedFeature(route);
 if($('#portal')){
  const start=epoch,pid=profile?.id;
  mountPortal($('#portal'),{route,tier:level(),pid,localRevision:profile?.revision,currency:data.currency,days:dayList(data),notify:message,
   backup:async()=>{if(!pid||pid!==profile?.id||start!==epoch)throw Error('unlock');return seal(data,profile.key,profile.salt)},
   restore:async(box,password)=>{
    if(!askSwitch())return;
    const unpacked=await unseal(box,password);if(epoch!==start||busy)throw Error('conflict');
    const id=uid(),revision=await storeBox(id,box);
    if(epoch!==start)return;
    data=unpacked.state;ids=await profiles();profile={id,revision,key:unpacked.key,salt:unpacked.salt};
    history.replaceState(null,'','#resumo');render();return id;
   },
   importCsv:(csv,n,more)=>importStatement(csv,n,more),
   lockIfOpen:()=>{if(profile)lock()}
  });
 }
 if(route==='comparar'&&$('#offers'))compareMode();
 if(route==='subscricoes'&&$('#sim'))simulate();
 if(route==='assistente'&&$('#online'))setupAssistant();
 if(scroll){window.scrollTo(0,0);view.focus({preventScroll:true})}
 if(showCosts){history.replaceState(null,'',location.pathname+location.search+'#comparar');sampleCosts()}
 if(linked>=0){
  history.replaceState(null,'',location.pathname+location.search+'#proteger');
  openCases(linked);
 }
 activity();
}
function lock(){
 epoch++;data=empty();profile=null;editor='';pending=[];month=today().slice(0,7);close();clearTimeout(locking);$('#notice').hidden=true;
 try{history.replaceState(null,'','#conta')}catch{}render();
}
function edit(kind,existing=''){
 editor=existing;
 const x=data[kind]?.find(r=>r.id===existing)||{},now=today();
 const name=field('Nome|Name|Nombre','name',x.name,'text','required');
 let inputs='',heading='';
 if(kind==='bills'){inputs=billFields(x);heading=catalogue.faturas[0]}
 if(kind==='subs'){
  heading=catalogue.subscricoes[0];inputs=name+grid(num('Preço por cobrança|Price per charge|Precio por cobro','amount',x.amount)+select('Frequência|Frequency|Frecuencia','every',cycles.map((a,i)=>[[1,3,6,12][i],t(a)]),x.every||1),'wide')+
  grid(dated('Data de cobrança|Billing date|Fecha de cobro','date',x.date||now)+daysInput(x.days),'wide')+
  checkbox('Período de teste até à primeira cobrança|Free trial until first charge|Prueba hasta el primer cobro','trial',x.trial)+people(x.person);
 }
 if(kind==='reminders'){heading=catalogue.alertas[0];inputs=name+grid(dated('Data|Date|Fecha','date',x.date||plusDays(now,7))+daysInput(x.days),'wide')}
 if(kind==='entries'){
  heading='Movimento|Transaction|Movimiento';
  inputs=name+grid(select('Tipo|Type|Tipo','income',['Despesa|Expense|Gasto','Receita|Income|Ingreso'],x.income?1:0)+num('Valor|Amount|Importe','amount',x.amount),'wide')+
  grid(dated('Data|Date|Fecha','date',x.date||(now.startsWith(month)?now:month+'-01'))+select('Categoria|Category|Categoría','category',[['auto',t('Automática|Automatic|Automática')],...categories.map((s,i)=>[i,t(s)])],x.category??'auto'),'wide')+people(x.person);
 }
 if(kind==='docs'){
  if(!profile)throw Error('session');heading=catalogue.cofre[0];
  inputs=name+select('Tipo|Type|Tipo','category',docCats,x.category)+dated('Validade (opcional)|Expiry (optional)|Vencimiento (opcional)','date',x.date,false)+
  `<label>${t('Ficheiro opcional · 5 MB|Optional file · 5 MB|Archivo opcional · 5 MB')}<input type="file" name="file" accept=".pdf,.txt,.png,.jpeg,.jpg"></label>${x.file?esc(x.file)+checkbox('Retirar ficheiro guardado|Remove saved file|Quitar archivo guardado','detach'):''}<label>${t('Notas|Notes|Notas')}<textarea name="notes" maxlength="3000">${esc(x.notes)}</textarea></label>`;
 }
 pop(form('edit',head(heading)+referencePhoto('name')+`<input type="hidden" name="kind" value="${kind}">`+inputs+actions(submit(save)+btn('close',cancel))));
}
async function editRow(x){
 const k=x.kind||'bills',old=data[k].find(r=>r.id===editor),row={name:clean(x.name),id:old?.id||id(),date:x.date||''};
 if(x.amount!=null)row.amount=moneyVal(x.amount);
 if(x.days!=null)row.days=Number(x.days);
 if(x.category!=null)row.category=x.category==='auto'?guessCategory(row.name):+x.category;
 if(x.person)row.person=x.person;
 if(k==='bills'){row.done=!!x.done;row.month=x.month;if(!parseDate(x.month+'-01'))throw Error('invalid')}
 if(k==='subs'){row.trial=!!x.trial;row.every=+x.every}
 if(k==='entries'){row.income=x.income==='1';month=x.date.slice(0,7)}
 if(k==='docs'){
  if(!profile)throw Error('session');
  row.notes=x.notes;row.done=old?.date===row.date&&old.done;
  if(x.file?.size){
   if(x.file.size>5242880)throw Error('full');
   const ext=detectFileExtension(x.file),bytes=new Uint8Array(await x.file.arrayBuffer());
   if(!ext||!inspectFile(bytes,ext).ok)throw Error('readError');
   row.file=x.file.name.replace(/[\\/\u0000-\u001f]/g,'-').slice(-180);
   row.content=encode(bytes);
  }else if(!x.detach&&old?.file){row.file=old.file;row.content=old.content}
 }
 await commit(d=>{if(old)d[k][d[k].findIndex(x=>x.id===row.id)]=row;else d[k].unshift(row)},({subs:'tool_subscription',entries:'tool_budget',docs:'tool_vault',reminders:'tool_alert'})[k]);
 saved();
}
function saved(){message(profile?'Guardado neste dispositivo.|Saved on this device.|Guardado en este dispositivo.':'Guardado até sair ou recarregar. Crie um perfil para manter os registos.|Saved until you leave or reload. Create a profile to keep your data.|Guardado hasta salir o recargar. Cree un perfil para conservar sus datos.')}
function askSwitch(){
 return profile||!hasRows()||confirm(t('Substituir os registos temporários pelo perfil escolhido? Estes registos serão perdidos.|Replace temporary data with this profile? Temporary records will be lost.|¿Reemplazar los registros temporales? Estos datos se perderán.'));
}
async function openProfile(action,x){
 if((action==='enter'||action==='restore')&&!askSwitch())return;
 const create=action==='create',existing=action==='enter',update=action==='password';
 let p,next,info='';
 if(create||update){
  if(x.password!==x.confirm)throw Error('password');
  const salt=random(16),key=await derive(x.password,salt);
  next={...data,name:create?clean(x.name,64):data.name};
  p={key,salt,id:create?uid():profile.id,revision:update?profile.revision:0};
 }else{
  if(action==='restore'&&(!x.file?.size||x.file.size>37000000))throw Error('unlock');
  let box;
  try{box=existing?await getBox(x.key):JSON.parse(await x.file.text())}catch{throw Error('unlock')}
  let unpacked=await unseal(box,x.current);
  if(existing){
   try{
    const remote=topTier()?await fetchLinked(x.key,box.revision):null;
    if(remote){
     if(remote.box.salt!==box.salt)throw Error('conflict');
     const updated=await unseal(remote.box,x.current);
     if(!remote.current())throw Error('conflict');
     const revision=await storeBox(x.key,remote.box,box.revision);
     box={...remote.box,revision};unpacked=updated;
     remote.applied(revision);
     info='Perfil atualizado e desbloqueado.|Profile updated and unlocked.|Perfil actualizado y desbloqueado.';
    }
   }catch{
    info='Abriu a cópia local. Reveja a sincronização em Conta e dados.|Local copy opened. Check sync under Account & data.|Copia local abierta. Revise la sincronización en Cuenta y datos.';
   }
  }
  next=unpacked.state;
  p={id:existing?x.key:uid(),key:unpacked.key,salt:unpacked.salt,revision:existing?box.revision:0};
 }
 if(!existing){
  const payload=await seal(validate(next),p.key,p.salt);
  p.revision=await storeBox(p.id,payload,p.revision);
  if(update&&topTier())afterSave(p,payload,next,message);
 }
 profile=p;data=next;ids=await profiles();close();history.replaceState(null,'','#resumo');render();message(info||'Perfil desbloqueado.|Profile unlocked.|Perfil desbloqueado.');
}
function importStatement(text,n=0,more=false){
 const {rows,invalid}=statement(text);
 const flagged=markDuplicates(data.entries,rows);
 pending=rows;
 const selected=pending.length,skipped=flagged.filter(x=>x.duplicate).length;
 pop(form('import',head('Confirmar movimentos|Confirm transactions|Confirmar movimientos')+
 note('Confirme os sinais. Positivos são receitas e negativos são despesas. Desmarque linhas repetidas.|Check the signs. Positive is income and negative is spending. Uncheck duplicates.|Verifique los signos. Positivo indica ingreso y negativo gasto. Desmarque las repeticiones.')+
 `<p>${t('Possíveis repetições, desmarcadas|Possible repeats, unselected|Posibles repeticiones, desmarcadas')} · ${skipped} &nbsp; ${t('Inválidos|Invalid|No válidos')} · ${invalid+n} ${more?t(' · Há mais movimentos no banco.| · More transactions are available at the bank.| · Hay más movimientos en el banco.'):''}</p>`+
 list(pending.map((x,i)=>`<label class="row"><input type="checkbox" name="r${i}" ${flagged[i].duplicate?'':'checked'}>${flagged[i].duplicate?'↺ ':''}${date(x.date)} · ${esc(x.name)} · ${x.income?'+':'−'}${money(x.amount)}</label>`).join(''))+actions((selected?submit('Importar|Import|Importar'):'')+btn('close',cancel))));
}

function example(){
 if(route==='comparar'){
  const f=$('#offers');
  if(f.elements.priceA.value||f.elements.priceB.value||f.querySelector('.photo-actions li'))return sampleCosts();
  f.reset();compareMode();
  for(const [key,val] of Object.entries({priceA:40,priceB:30,feeA:0,feeB:20,offA:20,promoA:3}))f.elements[key].value=val;
 }else{
  const area=view.querySelector('textarea[name=text]');
  area.value=t(({faturas:'Luz Exemplo\nEletricidade\nConsumo 26,00 €\nTaxa de serviço 2,00 €\nIVA 6,44 €\nTotal a pagar 34,44 €\nPagar até |Example Power\nElectricity 26.00 €\nService fee 2.00 €\nVAT 6.44 €\nTotal due 34.44 €\nDue date |Energía Ejemplo\nElectricidad 26,00 €\nTasa de servicio 2,00 €\nIVA 6,44 €\nTotal a pagar 34,44 €\nVencimiento ',proteger:'Urgente! A sua encomenda está bloqueada. Pague uma taxa de entrega e confirme o código SMS em http://envio.example|Urgent! Your delivery is on hold. Pay now and enter your verification code at http://delivery.example|¡Urgente! Su paquete está bloqueado. Pague y confirme el código SMS en http://envio.example',assistente:'O contrato tem uma duração de 12 meses. A mensalidade é de 25 €. A renovação é automática. O cancelamento exige 30 dias de aviso prévio.|The contract lasts 12 months. The fee is €25 per month. It automatically renews. Cancellation requires 30 days notice.|El contrato dura 12 meses. El coste es de 25 € al mes. Se renueva automáticamente. La cancelación exige 30 días de aviso.'})[route]);
  if(route==='assistente')$('#write').elements.task.value='0';
  if(route==='faturas')area.value=area.value.replaceAll('€',data.currency)+plusDays(today(),12);
  if($('#write')?.elements.consent)$('#write').elements.consent.checked=false;
  area.dataset.sample='1';
 }
 view.querySelector('form').requestSubmit();
}
let alertsEnabled=false,lastAlert='';
function notifyNow(){
 if(!alertsEnabled||Notification.permission!=='granted')return;
 const now=today(),due=alerts(data).filter(x=>x.date>=now&&plusDays(x.date,-(x.days??7))<=now);
 if(lastAlert!==now&&due.length){
  try{new Notification('Transparent.bond',{body:t('Tem prazos a rever.|You have upcoming deadlines.|Tiene fechas por revisar.'),tag:'transparent-due'});lastAlert=now}catch{alertsEnabled=false;message('Use o calendário para receber avisos neste dispositivo.|Use calendar reminders on this device.|Utilice el calendario en este dispositivo.')}
 }
}
setInterval(notifyNow,60000);
// The picker owns its URLs. Discard its result if the visitor changes page or locks the vault.
class DocumentPhotos extends HTMLElement {
 connectedCallback(){
  const target=this.getAttribute('target');
  const reference=!!target;
  this.innerHTML='<div class="photo-actions"></div><p class="photo-status" role="status"></p>';
  const tray=this.firstElementChild,info=this.lastElementChild;
  const form=this.closest('form');
  const input=form?.querySelector('#reader');
  const submitBtn=form?.querySelector('[type=submit]');
  const area=reference?document.createElement('textarea'):form.elements.text;
  let reading=false;
  if(reference){
   const review=document.createElement('div'),paste=document.createElement('button'),label=document.createElement('label');
   review.hidden=true;review.className='stack';
   label.textContent=t('Selecione o trecho a utilizar ou edite o texto antes de o inserir.|Select the part to use or edit the text before inserting it.|Selecciona el fragmento o edita el texto antes de insertarlo.');
   area.rows=4;area.autocomplete='off';label.append(area);
   paste.type='button';paste.className='secondary minor';

   paste.onclick=()=>{
    const field=form.elements.namedItem(destination.value);
    let value=(area.value.substring(area.selectionStart,area.selectionEnd)||area.value).trim().replace(/\s+/g,' ');
    if(!value||!field)return;
    if(field.type==='date'){
     value=value.replace(/^(\d{2})[./-](\d{2})[./-](\d{4})$/,'$3-$2-$1');
     if(!parseDate(value)||value<field.min||value>field.max){info.textContent=t('Selecione uma data válida (dd/mm/aaaa).|Select a valid date (dd/mm/yyyy).|Selecciona una fecha válida (dd/mm/aaaa).');return}
    }
    if(field.inputMode==='decimal'){
     value=value.replace(/[€$£\s]/g,'');
     if(!/^\d+([.,]\d{1,2})?$/.test(value)){info.textContent=t('Selecione apenas o valor.|Select only the amount.|Selecciona solo el importe.');return}
    }
    if(field.maxLength>0&&value.length>field.maxLength){info.textContent=t('Selecione um trecho mais curto.|Select a shorter passage.|Selecciona un fragmento más corto.');return}
    field.value=value;field.dispatchEvent(new Event('input',{bubbles:true}));field.focus();
   };
   const destination=document.createElement('select');
   destination.setAttribute('aria-label',t('Campo de destino|Destination field|Campo de destino'));
   const fields=Array.from(form.elements).filter(el=>el.name&&(el.type==='text'||el.type==='date'||el.name==='notes')&&(form.id!=='offers'||el.name.endsWith(target.slice(-1))));
   for(const el of fields)destination.add(new Option(el.labels?.[0]?.firstChild?.textContent?.trim()||el.name,el.name));
   destination.value=target;
   paste.textContent=t('Inserir no campo escolhido|Insert into selected field|Insertar en el campo elegido');
   review.append(label,destination,paste);this.append(review);
  }
  const state=()=>{
   if(!this.isConnected)return;
   for(const b of tray.querySelectorAll('button'))b.disabled=reading;
   if(!reference){
    input.disabled=area.readOnly=reading;
    submitBtn.disabled=reading||queue.count>0;
   }
  };
  const error=()=>{info.textContent=t('Use JPG ou PNG, até 25 páginas e 20 MB no total.|Use JPG or PNG, up to 25 pages and 20 MB total.|Usa JPG o PNG, hasta 25 páginas y 20 MB en total.')};
  const load=async file=>{
   if(!file||reading||busy||!this.isConnected)return;
   reading=true;state();info.textContent=t('A ler no dispositivo…|Reading on this device…|Leyendo en el dispositivo…');
   try{
    const raw=await readDocument(file,n=>{if(Number.isFinite(n))info.textContent=Math.floor(n)+'%'});
    if(!this.isConnected||this.queue!==queue)return;
    if(area.maxLength>0&&raw.length>area.maxLength){
     info.textContent=t('Texto demasiado longo. Leia menos páginas de cada vez.|Text too long. Read fewer pages at once.|Texto demasiado largo. Lee menos páginas a la vez.');return;
    }
    area.value=raw;area.dispatchEvent(new Event('input',{bubbles:true}));
    if(reference)this.lastElementChild.hidden=false;
    if(form?.elements.kind?.value==='docs')this.firstRead=queue.first;
    queue.reset();
    info.textContent=t('Confirme o texto extraído antes de continuar.|Check the extracted text before continuing.|Revisa el texto extraído antes de continuar.');
    area.scrollIntoView({block:'nearest'});
   }catch{info.textContent=t(errors.readError)}
   finally{reading=false;if(input)input.value='';state()}
  };
  const queue=this.queue=photoQueue(tray,{onRead:load,state,locked:()=>reading||busy,showError:error,clearError:()=>info.textContent=''});
  if(!reference)this.read=load;
  if(form?.elements.kind?.value==='docs'&&form.elements.file){
   const attach=document.createElement('button');
   attach.type='button';attach.className='secondary minor';
   attach.textContent=t('Anexar a primeira foto ao cofre (até 5 MB)|Attach the first photo to the vault (up to 5 MB)|Adjuntar la primera foto a la caja (hasta 5 MB)');
   attach.onclick=()=>{
    const file=queue.first||this.firstRead;
    if(!file||file.size>5242880){info.textContent=t('Escolha uma fotografia até 5 MB.|Choose a photo up to 5 MB.|Elige una foto de hasta 5 MB.');return}
    const dt=new DataTransfer();dt.items.add(file);form.elements.file.files=dt.files;
    info.textContent=t('Foto anexada. Confirme antes de guardar.|Photo attached. Review before saving.|Foto adjunta. Revisa antes de guardar.');
   };
   this.append(attach);
  }
 }
 disconnectedCallback(){this.queue?.dispose();this.queue=null;this.firstRead=null}
}
customElements.define('document-photos',DocumentPhotos);
function referencePhoto(target){return '<document-photos target="'+target+'"></document-photos>'}
function readFile(file){view.querySelector('document-photos')?.read?.(file)}
function report(){
 const b=budget(data,month);
 saveFile(['Transparent.bond · '+month,t('Receitas|Income|Ingresos')+' '+money(b.income),t('Despesas|Spending|Gastos')+' '+money(b.spent),t('Saldo|Balance|Saldo')+' '+money(b.balance),'',...b.by.map((n,i)=>t(categories[i])+' '+money(n)),'',...b.rows.map(x=>[x.date,x.name,(x.income?'+':'−')+money(x.amount),x.person||''].join(' · '))].join('\n'),'Transparent-'+month+'.txt');
}
async function action(a,key){
 const [k,rid]=key.split(':'),row=data[k]?.find?.(x=>x.id===rid);
 switch(a){
  case 'forgetReview':{
   if(!confirm(t('O acesso pago neste navegador será removido. Guarde os seus dados antes de continuar. Remover agora?|Paid access on this browser will be removed. Save your data first. Remove now?|Se eliminará el acceso de pago de este navegador. Guarde sus datos primero. ¿Continuar?')))break;
   const r=await fetch('/api/status?workspace=access',{method:'POST',referrerPolicy:'origin',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'forget'})});
   if(!r.ok)throw Error('unavailable');
   access={tier:'free',expiresAt:null};if(profile)lock();else render(false);break}
  case 'offline':case 'offlineRemove':await configureOffline(a==='offline');break;
  case 'close':close();break;
  case 'add':edit(key);break;
  case 'edit':edit(k,rid);break;
  case 'delete':confirmAction(remove,'Eliminar este registo?|Delete this entry?|¿Eliminar este registro?','erase',key,true);break;
  case 'erase':await commit(d=>d[k]=d[k].filter(x=>x.id!==rid));break;
  case 'done':await commit(d=>d[k].find(x=>x.id===rid).done=true);break;
  case 'calendar':case 'allCal':{
   const items=a==='allCal'?alerts(data):[{...row,date:k==='subs'?renew(row):row.date}];
   saveFile(calendar(items),'Transparent.ics','text/calendar;charset=utf-8');break}
  case 'notify':{
   if(await Notification.requestPermission()==='granted'){
    alertsEnabled=true;message('Avisos ativados enquanto este separador estiver aberto.|Alerts enabled while this tab is open.|Avisos activados en esta pestaña.');notifyNow();
   }else message('Permissão recusada. Use o calendário.|Permission denied. Use the calendar.|Permiso denegado. Use el calendario.');break}
  case 'example':example();break;
  case 'costDemo':sampleCosts();break;
  case 'messageCase':openCases(Number(key));break;
  case 'shareCase':await shareCase(Number(key));break;
  case 'tryMessage':close();$('#tool textarea')?.focus();break;
  case 'clear':render(false);break;
  case 'compareBill':{
   if(!topTier()){location.hash='comparar';break}
   const form=$('#bill'),n=form.elements.amount.value,name=form.elements.name.value;
   history.pushState(null,'','#comparar');render();$('#offers').elements.priceA.value=n;$('#offers').elements.nameA.value=name||'A';break}
  case 'history':{
   const body=$('#draft')?.value||$('#output').innerText;
   const content=route==='proteger'?[...view.querySelectorAll('#output [data-flag]')].map(e=>e.textContent).join('\n')||t('Sem correspondências|No matches|Sin coincidencias'):body;
   await commit(d=>{d.history.unshift({id:id(),date:today(),name:t(catalogue[route][0]),content:content.slice(0,20000)});d.history=d.history.slice(0,100)});saved();break}
  case 'readHistory':pop(`<div class="stack"><div class="report">${esc(data.history.find(x=>x.id===key).content)}</div>${btn('close','Fechar|Close|Cerrar')}</div>`);break;
  case 'fromEntry':{
   edit('subs');const f=$('#edit').elements;f.namedItem('name').value=row.name;f.amount.value=local(row.amount);f.date.value=nextDate(row.date,1,plusDays(row.date,1)>today()?plusDays(row.date,1):today());if(f.person&&row.person)f.person.value=row.person;break}
  case 'cancelSub':case 'negotiate':{
   if(a==='negotiate'&&!topTier())throw Error('invalid');
   const aBill=a==='negotiate'?providerTrends(data.bills)[Number(key)]:null;
   const body=aBill?aBill.name+' · '+aBill.to+' · '+money(aBill.amount)+'\n'+t('Variação face a |Change since |Variación desde ')+aBill.from+' · '+(aBill.difference>0?'+':'')+money(aBill.difference):row.name+' · '+t('Próxima cobrança|Next charge|Próximo cobro')+' '+date(renew(row))+' · '+money(row.amount);
   history.pushState(null,'','#assistente');render();
   const w=$('#write');w.elements.task.value=aBill?'4':'3';w.elements.text.value=body;
   showText(draft({task:w.elements.task.value,text:body}));break}
  case 'draft':history.pushState(null,'','#assistente');render();$('#write').elements.task.value='3';break;
  case 'print':window.print();break;
  case 'report':report();break;
  case 'goals':pop(form('limits',head('Objetivos mensais|Monthly goals|Metas mensuales')+num('Limite de despesa|Spending limit|Límite de gasto','budget',data.budget)+num('Poupança|Savings|Ahorro','goal',data.goal)+actions(submit(save)+btn('close',cancel))));break;
  case 'csv':pop(form('csv',head('Importar extrato|Import statement|Importar extracto')+note('Ficheiro CSV até 1 MB. São aceites vírgulas, pontos e vírgulas e tabulações. Os débitos devem ser negativos.|CSV up to 1 MB. Comma, semicolon or tab separated. Use negative amounts for debits.|CSV hasta 1 MB. Comas, punto y coma o tabulador. Débitos en negativo.')+`<p class="report">${t('Data;Descrição;Valor|Date;Description;Amount|Fecha;Descripción;Importe')}\n${today()};Internet;-25,00</p><input type="file" name="file" accept=".csv,text/csv" required>`+actions(submit('Rever|Review|Revisar')+btn('close',cancel))));break;
  case 'export':{
   if(!profile)throw Error('session');const b=await seal(data,profile.key,profile.salt);
   saveFile(JSON.stringify(b),'Transparent-'+today()+'.tb6','application/octet-stream');break}
  case 'person':await commit(d=>{const [person]=d.people.splice(Number(key),1);for(const r of [...d.subs,...d.entries])if(r.person===person)delete r.person});break;
  case 'reset':confirmAction('Limpar sessão|Clear session|Borrar sesión','Perde todos os registos temporários.|This will remove all temporary records.|Perderá los registros temporales.','lock','',true);break;
  case 'lock':lock();break;
  case 'pass':pop(form('password',head('Nova palavra-passe|New password|Nueva contraseña')+passField(pass)+passField('Confirmar|Confirm|Confirmar','confirm')+note('As cópias anteriores mantêm a palavra-passe antiga.|Existing backups keep the old password.|Las copias anteriores conservan la contraseña antigua.')+actions(submit(save)+btn('close',cancel))));break;
  case 'wipe':confirmAction('Eliminar perfil|Delete profile|Eliminar perfil','Apaga definitivamente todos os dados deste perfil neste navegador.|Permanently deletes this browser’s profile and its data.|Borra de forma permanente los datos locales de este perfil.','wipeNow','',true);break;
  case 'wipeNow':await storeBox(profile.id,null,profile.revision);ids=ids.filter(x=>x!==profile.id);lock();break;
  case 'translate':{
   const w=$('#write').elements,el=$('#download'),start=epoch;
   el.textContent=t('A preparar tradução…|Preparing translation…|Preparando traducción…');
   try{
    const text=await translate(w.text.value,w.source.value,w.target.value,n=>{el.textContent=n+'%'});
    if(start===epoch)showText(text);
   }finally{el.textContent=''}break}
  case 'deviceSummary':{
   const w=$('#write').elements,el=$('#summary-progress'),start=epoch;
   el.textContent=t('A preparar o resumo…|Preparing summary…|Preparando el resumen…');
   try{
    const text=await deviceSummary(clean(w.text.value,10000),lang,n=>{el.textContent=n+'%'});
    if(start===epoch)showText(text);
   }finally{el.textContent=''}break}
  case 'askAI':{
   const w=$('#write').elements,start=epoch,text=w.text.value;
   if(!w.consent.checked||!text.trim()||text.length>2500)throw Error('consent');
   w.consent.checked=false;
   const r=await fetch('/api/status?workspace=assistant',{method:'POST',credentials:'same-origin',referrerPolicy:'origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({task:w.taskAI.value,lang:w.langAI.value,text,consent:true}),signal:AbortSignal.timeout(44000)});
   const result=await r.json().catch(()=>({}));
   if(start===epoch)setupAssistant();
   if(!r.ok||!result.text)throw Error(r.status===429?(result.error==='daily_limit'?'daily_limit':'limit'):'unavailable');
   if(start===epoch)showText(result.text);break}
  case 'redact':{const area=$('#write textarea');if($('#write').elements.consent)$('#write').elements.consent.checked=false;area.value=redact(area.value);$('#output').hidden=true;message('Reveja o resultado. Podem restar dados pessoais.|Check the result. Personal data may remain.|Revise el resultado. Pueden quedar datos personales.');break}
  case 'copy':try{await navigator.clipboard.writeText($('#draft').value);message('Copiado|Copied|Copiado')}catch{$('#draft').select()}break;
  case 'txt':saveFile($('#draft').value,'Transparent.txt');break;
  case 'download':case 'analyseDoc':{
   if(!profile)throw Error('session');
   const doc=data.docs.find(x=>x.id===key),bytes=decode(doc.content);
   if(a==='download'){saveFile(bytes,doc.file,'application/octet-stream');break}
   history.pushState(null,'','#assistente');render();await readFile(new File([bytes],doc.file));break}
  case 'share':{
   const url='https://transparent.bond/?utm_source=referral';
   if(navigator.share){try{await navigator.share({title:'Transparent.bond',url});break}catch(e){if(e.name==='AbortError')break}}
   try{await navigator.clipboard.writeText(url);message('Ligação copiada|Link copied|Enlace copiado')}catch{pop(`<div class="stack">${field('Ligação|Link|Enlace','link',url)}${btn('close','Fechar|Close|Cerrar')}</div>`)}break}
 }
}
async function submitForm(f){
 const x=Object.fromEntries(new FormData(f));
 switch(f.id){
  case 'enter':case 'create':case 'restore':case 'password':return openProfile(f.id,x);
  case 'currency':return commit(d=>{if(!hasMoney())d.currency=x.currency});
  case 'family':return commit(d=>{const name=clean(x.name,60);if(d.people.some(p=>fold(p)===fold(name))||d.people.length>=20)throw Error('invalid');d.people.push(name)});
  case 'edit':case 'bill':return editRow(x);
  case 'tool':{
   const text=clean(x.text,100000);const sample=!!f.elements.text.dataset.sample;
   return route==='faturas'?readBill(text,sample):checkMessage(text,sample)}
  case 'write':return showText(draft(x));
  case 'offers':return compareResult(x);
  case 'limits':return commit(d=>{d.budget=moneyVal(x.budget);d.goal=moneyVal(x.goal)});
  case 'csv':if(!x.file?.size||x.file.size>1048576)throw Error('csv');return importStatement(await x.file.text());
  case 'import':{
   const selected=pending.filter((_,i)=>x['r'+i]).map(r=>({...r,id:id()}));
   if(!selected.length)throw Error('invalid');
   month=selected.map(r=>r.date).sort().at(-1).slice(0,7);
   await commit(d=>d.entries.unshift(...selected),'tool_budget');saved();break}
 }
}
async function run(button,fn){
 if(busy)return;
 busy=true;const f=button?.closest('form');
 const err=f?.querySelector('.form-error');if(err)err.textContent='';
 if(button)button.disabled=true;
 try{await fn()}catch(e){fail(e,f)}finally{busy=false;if(button)button.disabled=false}
}
document.addEventListener('submit',e=>{e.preventDefault();run(e.submitter,()=>submitForm(e.target))});
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-action]');
 if(!b)return;
 if(b.dataset.action==='example'){if(!busy)example();return}
 run(b,()=>action(b.dataset.action,b.dataset.id||''));
});
document.addEventListener('input',e=>{
 if(e.target.closest('#bill'))delta();
 if(e.target.id==='filter')$('#documents').innerHTML=docList(e.target.value);
 if(e.target.closest('#tool,#write,#offers')){
  if(route==='proteger')$('#output').replaceChildren();
  if(e.target.tagName==='TEXTAREA')delete e.target.dataset.sample;
  if(e.target.closest('#write')&&e.target.name!=='consent'&&$('#write').elements.consent)$('#write').elements.consent.checked=false;
  $('#output').hidden=true;
 }
});
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.closest('#sim'))simulate();
 if(el.id==='period'&&parseDate(el.value+'-01')){month=el.value;render(false)}
 if(el.name==='kind'&&el.closest('#offers'))compareMode();
 if(el.id==='reader')readFile(el.files[0]);
 if(el.id==='lang'){
  lang=el.value;
  rememberLanguage(lang);
  try{localStorage.setItem('transparent:v2:language',lang)}catch{}
  const fields=[...view.querySelectorAll('input:not([type=file]):not([type=password]):not(#portal *),textarea:not(#portal *),select:not(#portal *)')].filter(x=>x.name).map(x=>[x.name,x.value,x.checked]);
  render(false);
  for(const [k,v,checked] of fields){const field=k&&view.querySelector('[name="'+k+'"]:not(#portal *)');if(field){field.value=v;field.checked=checked}}
  if(route==='comparar'&&$('#offers'))compareMode();
 }
});
for(const evt of ['dragover','drop'])document.addEventListener(evt,e=>{if(e.target.closest('.drop')){e.preventDefault();if(evt==='drop')readFile(e.dataTransfer.files[0])}});
dialog.addEventListener('cancel',e=>{e.preventDefault();if(!busy)close()});
function dismissTools(){document.querySelectorAll('#nav details[open]').forEach(x=>x.open=false)}
document.addEventListener('click',e=>{if(!e.target.closest('#nav'))dismissTools()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){document.querySelector('#nav details[open] summary')?.focus();dismissTools()}});
window.addEventListener('hashchange',()=>{close();render()});
for(const key of ['keydown','pointerdown'])window.addEventListener(key,activity,{passive:true});
window.addEventListener('beforeunload',e=>{if(busy||!profile&&hasRows()){e.preventDefault();e.returnValue=''}});
window.addEventListener('pagehide',()=>{if(profile)lock()});
view.textContent=t('A abrir a área pessoal…|Opening your space…|Abriendo su área…');
loadAccess();
window.addEventListener('pageshow',e=>{if(e.persisted)loadAccess()});
window.addEventListener('focus',()=>{if(accessReady&&!busy)loadAccess()});
counted('tool_open');
if(navigator.serviceWorker)navigator.serviceWorker.getRegistration('/espaco.html').then(r=>{
 offlineReady=!!r?.active&&r.scope===location.origin+'/espaco.html';
 if($('#offline-state'))$('#offline-state').innerHTML=offlineControl();
}).catch(()=>{});
profiles().then(v=>{ids=v;if(accessReady&&route==='conta'&&!busy&&!view.contains(document.activeElement))render(false)}).catch(()=>{if(route==='conta')message(errors.storage)});

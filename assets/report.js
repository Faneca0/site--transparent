import {v3} from './upgrade.js';
import {estimate,reminderFile} from './local.js';
import {getLanguage,translate,SESSION_KEY,request} from './i18n.js';
const $=id=>document.getElementById(id);
let draft,sessionId,lang=getLanguage(),running=false;
try{draft=JSON.parse(sessionStorage.getItem(SESSION_KEY)||'null');if(draft?.uiLanguage)lang=draft.uiLanguage;}catch{}
const t=k=>translate(lang,k);
document.documentElement.lang=lang==='pt'?'pt-PT':lang;
for(const [id,key] of Object.entries({home:'home',working:'reportWorking','working-desc':'reportWorkingDesc','error-title':'reportError',retry:'retry','report-title':'reportHeading',print:'print',finish:'finish',disclaimer:'reportDisclaimer'}))$(id).textContent=t(key);
function element(tag,value,cls){const node=document.createElement(tag);if(value!=null)node.textContent=String(value);if(cls)node.className=cls;return node;}
const riskNames=['low','medium','high','critical','indeterminate'];
function risk(value){return riskNames.includes(value)?value:'indeterminate';}
function pill(value){const r=risk(value);return element('span',t(r),'pill '+r);}
function section(parent,title,body){const section=element('section');section.append(element('h2',t(title)),element('p',body));parent.append(section);}
function list(parent,title,items){const group=element('section');group.append(element('h2',t(title)));if(Array.isArray(items)&&items.length){const ul=element('ul',null,'report-list');for(const item of items)ul.append(element('li',item));group.append(ul);}else group.append(element('p',t('notFound'),'muted'));parent.append(group);}
const u=k=>v3(lang,k);
function renderExtras(root,report,tier){
 if(tier==='premium'){for(const k of ['comparison','contradictions','missingClauses']){const group=element('section');group.append(element('h2',u(k)));if(report[k]?.length){const ul=element('ul',null,'report-list');for(const item of report[k])ul.append(element('li',item));group.append(ul);}else group.append(element('p',t('notFound'),'muted'));root.append(group);}for(const k of ['negotiationDraft','terminationCalculation']){const group=element('section');group.append(element('h2',u(k)),element('p',report[k]||t('notFound')));root.append(group);}}
 const sources=element('section',null,'source-list');sources.append(element('h2',u('sources')),element('p',u('sourcesNote'),'muted small-text'));const list=element('ul');for(const [name,url] of [['Diário da República','https://diariodarepublica.pt/'],['EUR-Lex','https://eur-lex.europa.eu/'],['ANACOM','https://www.anacom.pt/'],['ERSE','https://www.erse.pt/'],['Banco de Portugal','https://www.bportugal.pt/'],['ACT','https://portal.act.gov.pt/']]){const li=element('li'),a=element('a',name);a.href=url;a.target='_blank';a.rel='noopener noreferrer';li.append(a);list.append(li);}sources.append(list);root.append(sources);
}
function download(name,content,type){const url=URL.createObjectURL(new Blob([content],{type}));const a=element('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
function setupExtras(data){
 const panel=$('extra-tools');panel.replaceChildren();const tier=data.tier||'standard';panel.append(element('h2',u('tools')));
 const recovery=element('button',u('recovery'),'button secondary');recovery.type='button';recovery.addEventListener('click',()=>{if(confirm(u('recoveryWarning')))download('transparent-recovery.txt',JSON.stringify({sessionId,proof:draft.proof}),'text/plain');});panel.append(recovery,element('p',u('recoveryWarning'),'muted small-text'));
 const date=element('input');date.type='date';date.setAttribute('aria-label',u('dateLabel'));const cal=element('button',u('calendar'),'button secondary');cal.type='button';const error=element('p',null,'muted small-text');cal.addEventListener('click',()=>{try{download('transparent-reminder.ics',reminderFile(date.value,'Transparent — contract reminder'),'text/calendar');error.textContent='';}catch{error.textContent=u('dateLabel');}});const calendar=element('div',null,'tool-grid');calendar.append(date,cal);panel.append(calendar,error);
 if(tier==='premium'){panel.append(element('h3',u('estimate')));const grid=element('div',null,'tool-grid');const fields=['monthly','months','fee'].map(k=>{const label=element('label',u(k)),input=element('input');input.type='number';input.min='0';input.step=k==='months'?'1':'0.01';input.value='0';label.append(input);grid.append(label);return input;});const calc=element('button',u('calculate'),'button secondary');calc.type='button';const total=element('p');calc.addEventListener('click',()=>{try{total.textContent=new Intl.NumberFormat(lang,{style:'currency',currency:'EUR'}).format(estimate(...fields.map(f=>f.value)));}catch{total.textContent=t('server_error');}});grid.append(calc);panel.append(grid,total,element('p',u('calcNote'),'muted small-text'));}
 if(Number.isInteger(data.questions)&&data.questions>0){
 const chat=element('section',null,'chat-box'),heading=element('h2',u('chat')),hint=element('p',u('chatHint'),'muted small-text'),count=element('p',u('remaining')+': —'),log=element('div',null,'chat-log'),form=element('form'),question=element('textarea');question.maxLength=1200;question.required=true;question.minLength=3;question.setAttribute('aria-label',u('chat'));const send=element('button',u('chatSend'),'button');send.type='submit';send.disabled=true;form.append(question,send);chat.append(heading,hint,count,log,form);panel.append(chat);
 const identity=()=>({sessionId,proof:draft.proof});let remaining=0;async function refresh(){try{const s=await request('/api/chat',{...identity(),status:true});remaining=s.remaining;count.textContent=u('remaining')+': '+remaining;send.disabled=remaining<=0;}catch{count.textContent=u('chatUnavailable');send.disabled=true;}}
 form.addEventListener('submit',async e=>{e.preventDefault();if(send.disabled||remaining<=0)return;const q=question.value.trim();if(q.length<3)return;send.disabled=true;question.disabled=true;try{const result=await request('/api/chat',{...identity(),question:q});log.append(element('strong',q),element('p',result.answer));if(result.evidence)log.append(element('blockquote',result.evidence));question.value='';}catch(e){log.append(element('p',e.message==='chat_limit'?u('chatLimit'):u('chatError'),'muted'));}finally{question.disabled=false;await refresh();}});refresh();
 }
}
function render(report,data={}){
 $('report-type').textContent=report.documentType||'';
 const root=$('report-body');root.replaceChildren();
 const overall=element('div',null,'report-risk');overall.append(element('strong',t('overall')),pill(report.risk));root.append(overall,element('p',t('qualitative'),'muted small-text'));
 section(root,'summary',report.summary);
 const findings=element('section');findings.append(element('h2',t('findings')));if(!report.findings?.length)findings.append(element('p',t('notFound'),'muted'));
 for(const f of report.findings||[]){const card=element('article',null,'finding'),head=element('div',null,'finding-head');head.append(element('h3',f.title),pill(f.risk));card.append(head,element('p',f.explanation));
 if(f.evidenceVerified&&f.evidence){card.append(element('div',t('evidence'),'kicker'),element('blockquote',f.evidence));}else card.append(element('p',t('noEvidence'),'muted small-text'));
 if(f.action){const action=element('div',null,'action');action.append(element('strong',t('action')),element('p',f.action));card.append(action);}findings.append(card);}
 root.append(findings);for(const key of ['obligations','costs','deadlines','questions','limitations'])list(root,key,report[key]);section(root,'conclusion',report.conclusion);renderExtras(root,report,data.tier);setupExtras(data);
 $('loading').hidden=true;$('failure').hidden=true;$('report').hidden=false;
}
function fail(key){$('loading').hidden=true;$('report').hidden=true;$('failure').hidden=false;const msg=t(key);$('error-msg').textContent=msg===key?t('server_error'):msg;}
function save(next){sessionStorage.setItem(SESSION_KEY,JSON.stringify(next));draft=next;}
async function run(){
 if(running)return;running=true;$('failure').hidden=true;$('loading').hidden=false;
 try{
  const query=new URLSearchParams(location.search);sessionId=query.get('session_id')||draft?.sessionId;
  if(!sessionId||!draft?.proof)throw Error('missingDraft');
  if(draft.sessionId&&draft.sessionId!==sessionId)throw Error('invalid_session');
  if(!draft.sessionId)save({...draft,sessionId});
  if(query.has('session_id'))history.replaceState(null,'',location.pathname);
  const data=await request('/api/analisar',{sessionId,proof:draft.proof,texto:draft.texto});
  if(!data.report)throw Error('invalid_report');
  try{save({proof:draft.proof,sessionId,uiLanguage:lang});}catch{ /* still render the paid report */ }
  render(data.report,data);
 }catch(e){fail(e.message);}finally{running=false;}
}
$('retry').addEventListener('click',run);
$('print').addEventListener('click',()=>window.print());
$('finish').addEventListener('click',()=>{if(confirm(t('finishConfirm'))){try{sessionStorage.removeItem(SESSION_KEY);localStorage.removeItem('contrato_texto')}catch{}location.assign('/');}});
run();

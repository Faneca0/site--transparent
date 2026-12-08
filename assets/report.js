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
function render(report){
 $('report-type').textContent=report.documentType||'';
 const root=$('report-body');root.replaceChildren();
 const overall=element('div',null,'report-risk');overall.append(element('strong',t('overall')),pill(report.risk));root.append(overall,element('p',t('qualitative'),'muted small-text'));
 section(root,'summary',report.summary);
 const findings=element('section');findings.append(element('h2',t('findings')));if(!report.findings?.length)findings.append(element('p',t('notFound'),'muted'));
 for(const f of report.findings||[]){const card=element('article',null,'finding'),head=element('div',null,'finding-head');head.append(element('h3',f.title),pill(f.risk));card.append(head,element('p',f.explanation));
 if(f.evidenceVerified&&f.evidence){card.append(element('div',t('evidence'),'kicker'),element('blockquote',f.evidence));}else card.append(element('p',t('noEvidence'),'muted small-text'));
 if(f.action){const action=element('div',null,'action');action.append(element('strong',t('action')),element('p',f.action));card.append(action);}findings.append(card);}
 root.append(findings);for(const key of ['obligations','costs','deadlines','questions','limitations'])list(root,key,report[key]);section(root,'conclusion',report.conclusion);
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
  render(data.report);
 }catch(e){fail(e.message);}finally{running=false;}
}
$('retry').addEventListener('click',run);
$('print').addEventListener('click',()=>window.print());
$('finish').addEventListener('click',()=>{if(confirm(t('finishConfirm'))){try{sessionStorage.removeItem(SESSION_KEY);localStorage.removeItem('contrato_texto')}catch{}location.assign('/');}});
run();

import {BETA_KEY,betaText} from './free-beta.js';
import {installAccessibility} from './accessibility.js';
import {acknowledgeDelivery} from './delivery-ack.js';
import {v3} from './upgrade.js';
import {estimate,reminderFile} from './local.js';
import {getLanguage,translate,SESSION_KEY,request} from './i18n.js';
const $=id=>document.getElementById(id);
const beta=new URLSearchParams(location.search).get('beta')==='1';const draftKey=beta?BETA_KEY:SESSION_KEY;
let draft,sessionId,lang=getLanguage(),running=false,delivered=false,leaving=false;
try{draft=JSON.parse(sessionStorage.getItem(draftKey)||'null');if(draft?.uiLanguage)lang=draft.uiLanguage;}catch{}
const t=k=>translate(lang,k);
document.documentElement.lang=lang==='pt'?'pt-PT':lang;installAccessibility(lang);
for(const [id,key] of Object.entries({home:'home',working:'reportWorking','working-desc':'reportWorkingDesc','error-title':'reportError',retry:'retry','report-title':'reportHeading',print:'print',finish:'finish',disclaimer:'reportDisclaimer'}))$(id).textContent=t(key);
function element(tag,value,cls){const node=document.createElement(tag);if(value!=null)node.textContent=String(value);if(cls)node.className=cls;return node;}
const riskNames=['low','medium','high','critical','indeterminate'];
function risk(value){return riskNames.includes(value)?value:'indeterminate';}
function pill(value){const r=risk(value);return element('span',t(r),'pill '+r);}
function section(parent,title,body){if(typeof body!=='string'||!body.trim())return;const section=element('section');section.append(element('h2',t(title)),element('p',body));parent.append(section);}
function list(parent,title,items,translator=t){if(!Array.isArray(items)||!items.length)return;const group=element('section');group.append(element('h2',translator(title)));const ul=element('ul',null,'report-list');for(const item of items){const li=element('li');if(typeof item==='string')li.textContent=item;else if(item&&typeof item.description==='string'){li.append(element('p',item.description));for(const key of ['evidence','evidenceA','evidenceB'])if(item[key])li.append(element('blockquote',item[key],'fact-quote'));}else continue;ul.append(li);}if(ul.children.length){group.append(ul);parent.append(group);}}

const u=k=>v3(lang,k);
const pdfWords={pt:['Descarregar PDF','A preparar PDF…','Não foi possível gerar o PDF. Utilize Imprimir / Guardar PDF.','Página','Pagamento confirmado. A preparar a análise…'],en:['Download PDF','Preparing PDF…','Unable to generate the PDF. Use Print / Save PDF.','Page','Payment confirmed. Preparing the analysis…'],es:['Descargar PDF','Preparando PDF…','No se pudo generar el PDF. Use Imprimir / Guardar PDF.','Página','Pago confirmado. Preparando el análisis…']};const pdfCopy=pdfWords[lang]||pdfWords.pt;$('save-warning').textContent=u('saveWarning');
function renderExtras(root,report,data){const tier=data.tier;
 if(tier==='premium'){for(const k of ['comparison','contradictions','missingClauses'])list(root,k,report[k],u);if(report.negotiationDraft?.trim()){const group=element('section');group.append(element('h2',u('negotiationDraft')),element('p',report.negotiationDraft));root.append(group);}if(report.terminationCalculation?.description){const group=element('section');group.append(element('h2',u('terminationCalculation')),element('p',report.terminationCalculation.description),element('blockquote',report.terminationCalculation.evidence,'fact-quote'));root.append(group);}}

 list(root,'attachments',report.attachments,u);
 if(tier==='premium'){
  if(report.rewrites?.length){const s=element('section');s.append(element('h2',u('rewrites')));for(const item of report.rewrites){const card=element('article',null,'finding');card.append(element('h3',item.description),element('blockquote',item.evidence),element('strong',u('proposedWording')),element('p',item.proposal));s.append(card);}root.append(s);}
  if(report.actionDrafts?.length){const s=element('section');s.append(element('h2',u('actionDrafts')),element('p',u('draftNotice'),'muted small-text'));for(const item of report.actionDrafts){const card=element('article',null,'finding');card.append(element('h3',u('draft_'+item.kind)),element('blockquote',item.evidence),element('p',item.draft));s.append(card);}root.append(s);}
  list(root,'negotiationPoints',report.negotiationPoints,u);
 }

 const sources=element('section',null,'source-list');sources.append(element('h2',u('legalTitle')),element('p',u('legalNotice'),'muted small-text'));
 const refs=report.legalReferences||[],attempts=report.legalSources||[];
 if(!refs.length)sources.append(element('p',u('noLegalRefs'),'muted'));
 for(const ref of refs){const card=element('article',null,'finding'),a=element('a',ref.title);a.href=ref.url;a.target='_blank';a.rel='noopener noreferrer';card.append(a,element('p',u('consulted')+' '+new Date(ref.checkedAt).toLocaleString(lang),'muted small-text'),element('blockquote',ref.quote),element('p',u('contractQuote'),'muted small-text'),element('blockquote',ref.contractQuote,'fact-quote'),element('p',ref.relevance));sources.append(card);}
 if(attempts.length){const list=element('ul');for(const src of attempts){const li=element('li'),a=element('a',src.title);a.href=src.url;a.target='_blank';a.rel='noopener noreferrer';li.append(a,document.createTextNode(' — '+u(src.status==='retrieved'?'retrieved':'notRetrieved')));list.append(li);}sources.append(element('h3',u('checkedSources')),list);}else sources.append(element('p',u('unsupportedLaw'),'muted small-text'));
 root.append(sources);
}
function download(name,content,type){const url=URL.createObjectURL(new Blob([content],{type}));const a=element('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
function setupExtras(data){
 const panel=$('extra-tools');panel.replaceChildren();const tier=data.tier||'standard';panel.append(element('h2',u('tools')));

 const date=element('input');date.type='date';date.setAttribute('aria-label',u('dateLabel'));const cal=element('button',u('calendar'),'button secondary');cal.type='button';const error=element('p',null,'muted small-text');cal.addEventListener('click',()=>{try{download('transparent-reminder.ics',reminderFile(date.value,'Transparent — contract reminder'),'text/calendar');error.textContent='';}catch{error.textContent=u('dateLabel');}});const calendar=element('div',null,'tool-grid');calendar.append(date,cal);panel.append(calendar,error);
 if(tier==='premium'){panel.append(element('h3',u('estimate')));const grid=element('div',null,'tool-grid');const fields=['monthly','months','fee'].map(k=>{const label=element('label',u(k)),input=element('input');input.type='number';input.min='0';input.step=k==='months'?'1':'0.01';input.value='0';label.append(input);grid.append(label);return input;});const calc=element('button',u('calculate'),'button secondary');calc.type='button';const total=element('p');calc.addEventListener('click',()=>{try{total.textContent=new Intl.NumberFormat(lang,{style:'currency',currency:'EUR'}).format(estimate(...fields.map(f=>f.value)));}catch{total.textContent=t('server_error');}});grid.append(calc);panel.append(grid,total,element('p',u('calcNote'),'muted small-text'));}
 if(Number.isInteger(data.questions)&&data.questions>0){
 const chat=element('section',null,'chat-box'),heading=element('h2',u('chat'),'operator-heading'),hint=element('p',u('chatHint'),'muted small-text'),count=element('p',u('remaining')+': —'),log=element('div',null,'chat-log'),form=element('form'),question=element('textarea');question.maxLength=1200;question.required=true;question.minLength=3;question.setAttribute('aria-label',u('chat'));const send=element('button',u('chatSend'),'button');send.type='submit';send.disabled=true;const avatar=element('img');avatar.src='/assets/mark-v51.svg';avatar.alt='';avatar.width=32;avatar.height=32;heading.prepend(avatar);const status=element('div',null,'operator-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.hidden=true;const dots=element('span',null,'operator-dots');dots.setAttribute('aria-hidden','true');for(let i=0;i<3;i++)dots.append(element('i'));const stateText=element('span',u('chatWorking'));status.append(dots,stateText);log.setAttribute('role','log');log.setAttribute('aria-live','polite');form.append(question,send);chat.append(heading,hint,count,log,status,form);panel.append(chat);
 const identity=()=>({...(beta?{beta:true}:{sessionId}),proof:draft.proof,texto:draft.texto});let remaining=0;async function refresh(){try{const s=await request('/api/chat',{...identity(),status:true});remaining=s.remaining;count.textContent=u('remaining')+': '+remaining;send.disabled=remaining<=0;}catch{count.textContent=u('chatUnavailable');send.disabled=true;}}
 form.addEventListener('submit',async e=>{e.preventDefault();if(send.disabled||remaining<=0)return;const q=question.value.trim();if(q.length<3)return;send.disabled=true;question.disabled=true;const user=element('article',null,'chat-message user-message');user.append(element('strong',u('you')),element('p',q));log.append(user);question.value='';status.hidden=false;stateText.textContent=u('chatWorking');chat.setAttribute('aria-busy','true');
 const timer=setTimeout(()=>{if(!status.hidden)stateText.textContent=u('chatPreparing');},1800);
 try{const result=await request('/api/chat',{...identity(),question:q});const answer=element('article',null,'chat-message operator-message');answer.append(element('strong',u('operatorReply')),element('p',result.answer));if(result.evidence)answer.append(element('blockquote',result.evidence));log.append(answer);}catch(e){log.append(element('p',e.message==='chat_limit'?u('chatLimit'):u('chatError'),'muted'));}finally{clearTimeout(timer);status.hidden=true;chat.removeAttribute('aria-busy');question.disabled=false;await refresh();}});refresh();
 }
}
function renderDecision(root,report){
 const s=element('section',null,'decision-card');s.append(element('h2',u('beforeSigning')));
 const groups=[['confirmedTerms',[...(report.obligations||[]),...(report.costs||[]),...(report.deadlines||[])].map(x=>x.description)],['clarifyTerms',[...(report.questions||[]),...(report.missingClauses||[])]],['priorityTerms',(report.findings||[]).filter(f=>['high','critical'].includes(f.risk)).map(f=>f.title)]];
 for(const [key,items] of groups){if(!items.length)continue;const div=element('div',null,'decision-group');div.append(element('h3',u(key)));const ul=element('ul');for(const value of [...new Set(items)].slice(0,8))ul.append(element('li',value));div.append(ul);s.append(div);}
 s.append(element('p',u('decisionNotice'),'muted small-text'));root.append(s);
}
function attachReader(root){
 if(!draft?.texto)return;
 let docs=[draft.texto];try{const d=JSON.parse(draft.texto);if(typeof d.documentA==='string'&&typeof d.documentB==='string')docs=[d.documentA,d.documentB];}catch{}
 const reader=element('section',null,'document-reader no-print');reader.hidden=true;reader.append(element('h2',u('contractReader')),element('p',u('readerNotice'),'muted small-text'));
 const excerpt=element('pre',null,'reader-text');excerpt.tabIndex=0;const close=element('button',u('closeHelp'),'button secondary');close.type='button';close.addEventListener('click',()=>{reader.hidden=true;excerpt.replaceChildren();});reader.append(excerpt,close);root.prepend(reader);
 for(const quote of root.querySelectorAll('blockquote')){const q=quote.textContent.trim();if(q.length<12)continue;const doc=docs.find(d=>d.includes(q));if(!doc)continue;const locate=element('button',u('showInText'),'keyword-locate no-print');locate.type='button';locate.addEventListener('click',()=>{const i=doc.indexOf(q),start=Math.max(0,i-350),end=Math.min(doc.length,i+q.length+350);excerpt.replaceChildren(document.createTextNode((start?'…':'')+doc.slice(start,i)),element('mark',q),document.createTextNode(doc.slice(i+q.length,end)+(end<doc.length?'…':'')));reader.hidden=false;reader.scrollIntoView({block:'center'});excerpt.focus();});quote.after(locate);}
}
function render(report,data={}){
 $('report-type').textContent=report.documentType||'';
 const root=$('report-body');root.replaceChildren();if(beta)root.append(element('p',betaText(lang,'report'),'message'));
 const overall=element('div',null,'report-risk');overall.append(element('strong',t('overall')),pill(report.risk));root.append(overall,element('p',t('qualitative'),'muted small-text'));
 section(root,'summary',report.summary);
 const findings=element('section');findings.append(element('h2',t('findings')));if(!report.findings?.length)findings.append(element('p',u('noGrounded'),'muted'));
 for(const f of report.findings||[]){const card=element('article',null,'finding'),head=element('div',null,'finding-head');head.append(element('h3',f.title),pill(f.risk));card.append(head,element('p',f.explanation));
 if(f.evidenceVerified&&f.evidence){card.append(element('div',t('evidence'),'kicker'),element('blockquote',f.evidence));}else card.append(element('p',t('noEvidence'),'muted small-text'));
 if(f.action){const action=element('div',null,'action');action.append(element('strong',t('action')),element('p',f.action));card.append(action);}findings.append(card);}
 root.append(findings);renderDecision(root,report);if(report.omittedUnverified)root.append(element('p',u('unconfirmedOmitted'),'message'));for(const key of ['obligations','costs','deadlines','questions','limitations'])list(root,key,report[key]);section(root,'conclusion',report.conclusion);renderExtras(root,report,data);attachReader(root);setupExtras(data);
 $('loading').hidden=true;$('failure').hidden=true;$('report').hidden=false;
}
function fail(key){$('loading').hidden=true;$('report').hidden=true;$('failure').hidden=false;const msg=betaText(lang,key)||(key==='report_delivered'||key==='missingDraft'?u('reportGone'):t(key));$('error-msg').textContent=msg===key?t('server_error'):msg;if(key==='report_delivered'||key==='missingDraft')$('retry').hidden=true;}
function save(next){sessionStorage.setItem(draftKey,JSON.stringify(next));draft=next;}
async function run(){
 if(running)return;running=true;$('failure').hidden=true;$('loading').hidden=false;
 try{
  if(beta){if(!draft?.beta||!draft.proof||!draft.texto||draft.consentAccepted!==true)throw Error('missingDraft');$('working').textContent=betaText(lang,'working');$('working-desc').textContent=betaText(lang,'workingDesc');const data=await request('/api/analisar',{beta:true,proof:draft.proof,texto:draft.texto,tier:draft.tier,category:draft.category,jurisdiction:draft.jurisdiction,language:draft.language,consentAccepted:true});if(!data.report||data.beta!==true)throw Error('invalid_report');render(data.report,data);delivered=true;try{sessionStorage.removeItem(BETA_KEY);}catch{}return;}
  const query=new URLSearchParams(location.search);sessionId=query.get('session_id')||draft?.sessionId;
  if(!sessionId||!draft?.proof||!draft?.texto)throw Error('missingDraft');
  if(draft.sessionId&&draft.sessionId!==sessionId)throw Error('invalid_session');
  if(!draft.sessionId)save({...draft,sessionId});
  if(query.has('session_id'))history.replaceState(null,'',location.pathname);
  $('working').textContent=t('reportWorking');
  $('working-desc').textContent=t('reportWorkingDesc');
  // The analysis endpoint independently verifies payment, charge and browser proof before generating anything.
  const data=await request('/api/analisar',{sessionId,proof:draft.proof,texto:draft.texto});
  if(!data.report)throw Error('invalid_report');
  render(data.report,data);
  delivered=true;try{sessionStorage.removeItem(draftKey);localStorage.removeItem('contrato_texto');}catch{}
  if(data.receipt)void acknowledgeDelivery(request,{sessionId,proof:draft.proof,ack:data.receipt},{active:()=>delivered&&!leaving&&!!draft}).catch(()=>{});
 }catch(e){fail(e.message);}finally{running=false;}
}
$('retry').addEventListener('click',run);
$('print').addEventListener('click',()=>window.print());
const pdfButton=$('download-pdf');pdfButton.textContent=pdfCopy[0];pdfButton.addEventListener('click',async()=>{if(!delivered||pdfButton.disabled)return;pdfButton.disabled=true;pdfButton.textContent=pdfCopy[1];$('pdf-error').hidden=true;try{const {makeReportPdf}=await import('./pdf-export.js');const blob=await makeReportPdf($('report-body'),{title:$('report-title').textContent,subtitle:$('report-type').textContent,disclaimer:$('disclaimer').textContent,logo:document.querySelector('.report-brand img'),pageLabel:pdfCopy[3]});const url=URL.createObjectURL(blob),a=element('a');a.href=url;a.download='transparent-relatorio.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);}catch{$('pdf-error').textContent=pdfCopy[2];$('pdf-error').hidden=false;}finally{pdfButton.disabled=false;pdfButton.textContent=pdfCopy[0];}});

$('download').textContent=u('downloadHTML');$('download').addEventListener('click',async()=>{const doc=document.implementation.createHTMLDocument('Transparent — '+t('reportHeading'));doc.documentElement.lang=document.documentElement.lang;const meta=doc.createElement('meta');meta.setAttribute('charset','utf-8');doc.head.prepend(meta);const style=doc.createElement('style');style.textContent='body{font-family:system-ui,sans-serif;max-width:850px;margin:40px auto;padding:16px;line-height:1.55;color:#071c43}h1,h2,h3{line-height:1.2}.report-brand img{display:block;width:145px;height:auto;margin-bottom:16px}blockquote{border-left:3px solid #176ee7;padding:12px;background:#edf5ff}article.finding{border:1px solid #ddd;padding:16px;margin:12px 0;border-radius:10px;break-inside:avoid}a{color:#095bd5}p,blockquote{white-space:pre-wrap;overflow-wrap:anywhere}@media print{body{margin:0}h2,h3{break-after:avoid}}';doc.head.append(style);const copy=$('report').cloneNode(true);for(const node of copy.querySelectorAll('.no-print'))node.remove();const brand=copy.querySelector('.report-brand img');if(brand){try{const response=await fetch('/assets/logo-v51.png');if(!response.ok)throw Error('logo');const blob=await response.blob();brand.src=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);});}catch{brand.replaceWith(document.createTextNode('Transparent.bond'));}}doc.body.append(copy);download('transparent-relatorio.html','<!doctype html>'+doc.documentElement.outerHTML,'text/html;charset=utf-8');});
$('finish').addEventListener('click',()=>{if(confirm(u('leaveWarning'))){leaving=true;draft=null;document.getElementById('report-body').replaceChildren();document.getElementById('extra-tools').replaceChildren();try{sessionStorage.removeItem(draftKey);localStorage.removeItem('contrato_texto')}catch{}location.replace('/');}});
window.addEventListener('beforeunload',e=>{if(delivered&&!leaving){e.preventDefault();e.returnValue='';}});
window.addEventListener('pagehide',()=>{if(delivered){draft=null;$('report-body').replaceChildren();$('extra-tools').replaceChildren();$('report').hidden=true;}});
window.addEventListener('pageshow',e=>{if(e.persisted&&delivered)fail('report_delivered');});

run();

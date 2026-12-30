// Premium action workspace. All state and exports stay in the current browser session.
const words={
 pt:{title:'Plano de ação Premium',sub:'Transforme a análise em passos concretos. Assinale as ações que já tratou.',priority:'Prioridade',risk:{critical:'Crítica',high:'Alta',medium:'Média',low:'Baixa',indeterminate:'A esclarecer'},neg:'Negociação',ask:'A esclarecer',empty:'Não foram identificadas ações concretas neste relatório. Reveja o documento e confirme os pontos relevantes antes de decidir.',progress:'Ações assinaladas',kit:'Kit de negociação',kitDesc:'Guarde as ações, propostas e minutas disponíveis num ficheiro de texto editável.',save:'Descarregar plano e minutas',copy:'Copiar minuta',copied:'Copiado',select:'Selecione e copie o texto manualmente.',notice:'Sugestões automatizadas para rever e adaptar, não aconselhamento jurídico. O progresso não é guardado após sair.',draft:{cancellation:'Pedido de cancelamento',complaint:'Reclamação',clarification:'Pedido de esclarecimento'},rewrite:'Redação sugerida',original:'Excerto do contrato',done:'Tratado',pending:'Por tratar'},
 en:{title:'Premium action plan',sub:'Turn your review into concrete steps. Tick the actions you have addressed.',priority:'Priority',risk:{critical:'Critical',high:'High',medium:'Medium',low:'Low',indeterminate:'To clarify'},neg:'Negotiation',ask:'To clarify',empty:'No concrete actions were identified in this report. Review the document and confirm relevant points before deciding.',progress:'Actions checked',kit:'Negotiation kit',kitDesc:'Save available actions, proposed wording and drafts in an editable text file.',save:'Download plan and drafts',copy:'Copy draft',copied:'Copied',select:'Select and copy the text manually.',notice:'Automated suggestions to review and adapt, not legal advice. Progress is not saved when you leave.',draft:{cancellation:'Cancellation request',complaint:'Complaint',clarification:'Clarification request'},rewrite:'Suggested wording',original:'Contract excerpt',done:'Addressed',pending:'Pending'},
 es:{title:'Plan de acción Premium',sub:'Convierta el análisis en pasos concretos. Marque las acciones que ya ha tratado.',priority:'Prioridad',risk:{critical:'Crítica',high:'Alta',medium:'Media',low:'Baja',indeterminate:'Por aclarar'},neg:'Negociación',ask:'Por aclarar',empty:'No se han identificado acciones concretas en este informe. Revise el documento y confirme los puntos relevantes antes de decidir.',progress:'Acciones marcadas',kit:'Kit de negociación',kitDesc:'Guarde las acciones, propuestas y borradores disponibles en un archivo de texto editable.',save:'Descargar plan y borradores',copy:'Copiar borrador',copied:'Copiado',select:'Seleccione y copie el texto manualmente.',notice:'Sugerencias automatizadas para revisar y adaptar, no asesoramiento jurídico. El progreso no se guarda al salir.',draft:{cancellation:'Solicitud de cancelación',complaint:'Reclamación',clarification:'Solicitud de aclaración'},rewrite:'Redacción sugerida',original:'Extracto del contrato',done:'Tratado',pending:'Pendiente'}
};
const local={
 pt:{edit:'Editar minuta',editedLabel:'Texto editado pelo utilizador, não validado',reset:'Repor minuta original',privacy:'As alterações são locais e só entram no ficheiro quando o descarregar. Confirme dados e direitos antes de enviar.',pending:'Preparar mensagem com pontos por esclarecer',intro:'Exmos. Senhores,\nAgradeço confirmação por escrito dos pontos abaixo:\n',end:'\nCom os melhores cumprimentos',none:'Não há questões de esclarecimento pendentes.'},
 en:{edit:'Edit draft',editedLabel:'User-edited text, not verified',reset:'Restore original draft',privacy:'Edits stay local and enter the file only when downloaded. Check details and rights before sending.',pending:'Prepare message with outstanding questions',intro:'Dear Sir or Madam,\nPlease confirm the following points in writing:\n',end:'\nKind regards',none:'No outstanding clarification questions.'},
 es:{edit:'Editar borrador',editedLabel:'Texto editado por el usuario, no verificado',reset:'Restaurar borrador original',privacy:'Los cambios son locales y solo se incluyen al descargar. Revise datos y derechos antes de enviar.',pending:'Preparar mensaje con puntos pendientes',intro:'Estimados señores,\nLes agradecería confirmar por escrito los siguientes puntos:\n',end:'\nAtentamente',none:'No quedan preguntas pendientes.'}
};
export function buildPendingMessage(report,tier,lang,checked=new Set()){
 const t=local[lang]||local.pt,items=buildActionPlan(report,tier).filter((item,i)=>!checked.has(i)&&item.type==='ask');
 return items.length?t.intro+items.map(x=>'• '+x.text).join('\n')+t.end:'';
}
const str=v=>typeof v==='string'?v.trim():'';
const arr=v=>Array.isArray(v)?v:[];
const rank={critical:0,high:1,medium:2,indeterminate:3,low:4};
const docs=x=>arr(x?.evidenceDocuments).filter(v=>v==='A'||v==='B');
const evidenceLabel=(item,t)=>t.original+(item.documents?.length?' · '+item.documents.join(' / '):'');
export function buildActionPlan(report,tier){
 if(tier!=='premium'||!report)return [];
 const items=[];
 for(const f of arr(report.findings)){if(f?.evidenceVerified===true&&str(f.evidence)&&str(f.action))items.push({type:'finding',risk:Object.hasOwn(rank,f.risk)?f.risk:'indeterminate',title:str(f.title),text:str(f.action),evidence:str(f.evidence),documents:docs(f)});}
 items.sort((a,b)=>rank[a.risk]-rank[b.risk]);
 for(const x of arr(report.negotiationPoints)){if(str(x?.description)&&str(x.evidence))items.push({type:'neg',text:str(x.description),evidence:str(x.evidence),documents:docs(x)});}
 for(const x of [...arr(report.questions),...arr(report.missingClauses)])if(str(x))items.push({type:'ask',text:str(x)});
 const seen=new Set();return items.filter(x=>{const key=x.text.replace(/\s+/g,' ').toLowerCase();if(seen.has(key))return false;seen.add(key);return true;});
}
export function buildDrafts(report,tier){
 if(tier!=='premium'||!report)return [];
 return arr(report.actionDrafts).filter(x=>['cancellation','complaint','clarification'].includes(x?.kind)&&str(x.evidence)&&str(x.draft)).map(x=>({kind:x.kind,text:str(x.draft),evidence:str(x.evidence),documents:docs(x)}));
}
function label(item,t){return item.type==='finding'?t.priority+': '+t.risk[item.risk]:t[item.type];}
export function buildKit(report,tier,lang,checked=new Set(),edits=[]){
 if(tier!=='premium'||!report)return '';
 const t=words[lang]||words.pt,items=buildActionPlan(report,tier),drafts=buildDrafts(report,tier);
 const parts=['Transparent.bond — '+t.title,t.notice,'',...items.map((x,i)=>'['+(checked.has(i)?'x':' ')+'] '+label(x,t)+' — '+(x.title?x.title+' — ':'')+x.text+(x.evidence?'\n'+evidenceLabel(x,t)+': '+x.evidence:''))];
 if(!items.length)parts.push(t.empty);
 for(const [i,d] of drafts.entries()){const edited=typeof edits[i]==='string'&&edits[i]!==d.text;parts.push('',t.draft[d.kind]+(edited?' — '+(local[lang]||local.pt).editedLabel:''),edited?edits[i]:d.text,evidenceLabel(d,t)+': '+d.evidence);}
 for(const x of arr(report.rewrites))if(str(x?.evidence)&&str(x.proposal))parts.push('',t.rewrite+' — '+str(x.description),str(x.proposal),t.original+': '+str(x.evidence));
 if(str(report.negotiationDraft))parts.push('',t.neg,str(report.negotiationDraft));
 return parts.join('\n\n');
}
function el(tag,text,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;}
function saveText(text,demo=false){const url=URL.createObjectURL(new Blob(['\ufeff',text],{type:'text/plain;charset=utf-8'}));const a=el('a');a.href=url;a.download=demo?'transparent-demonstracao-premium.txt':'transparent-plano-premium.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
export function renderPremiumActions(panel,report,tier,lang,{demo=false}={}){
 if(tier!=='premium')return;
 const t=words[lang]||words.pt,l=local[lang]||local.pt,items=buildActionPlan(report,tier),drafts=buildDrafts(report,tier),checked=new Set(),edits=[];
 const box=el('section',null,'decision-card premium-action-centre');box.append(el('span','PREMIUM','kicker'),el('h2',t.title),el('p',t.sub));
 const progress=el('progress');progress.max=Math.max(1,items.length);progress.value=0;progress.setAttribute('aria-label',t.progress);
 const status=el('p',null,'muted small-text');status.setAttribute('aria-live','polite');
 const update=()=>{progress.value=checked.size;status.textContent=t.progress+': '+checked.size+' / '+items.length;};update();
 if(items.length)box.append(progress,status);else box.append(el('p',t.empty,'muted'));
 for(const [i,x] of items.entries()){const card=el('article',null,'finding'),line=el('label',null,'premium-check'),input=el('input');input.type='checkbox';const desc=el('span');desc.append(el('strong',label(x,t)),el('span',(x.title?x.title+' — ':'')+x.text));line.append(input,desc);input.addEventListener('change',()=>{if(input.checked)checked.add(i);else checked.delete(i);update();});card.append(line);if(x.evidence){const details=el('details');details.append(el('summary',evidenceLabel(x,t)),el('blockquote',x.evidence));card.append(details);}box.append(card);}
 box.append(el('h3',t.kit),el('p',t.kitDesc));
 for(const [i,d] of drafts.entries()){const card=el('article',null,'finding'),label=el('label',l.edit),area=el('textarea');area.value=d.text;area.rows=6;area.maxLength=12000;label.append(area);edits[i]=d.text;area.addEventListener('input',()=>{edits[i]=area.value});const b=el('button',t.copy,'button secondary'),reset=el('button',l.reset,'button secondary'),status=el('p',null,'muted small-text');status.setAttribute('role','status');b.type=reset.type='button';b.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(area.value);status.textContent=t.copied;}catch{area.focus();area.select();status.textContent=t.select;}});reset.addEventListener('click',()=>{area.value=d.text;edits[i]=d.text;status.textContent='';});card.append(el('h3',t.draft[d.kind]),label,b,reset,status);box.append(card);}
 if(items.some(x=>x.type==='ask')){const details=el('details'),summary=el('summary',l.pending),generate=el('button',l.pending,'button secondary'),area=el('textarea'),label=el('label',l.edit),status=el('p',null,'muted small-text');area.rows=6;area.readOnly=false;area.hidden=true;label.hidden=true;label.append(area);generate.type='button';status.setAttribute('role','status');generate.addEventListener('click',()=>{const message=buildPendingMessage(report,tier,lang,checked);area.value=message;area.hidden=label.hidden=!message;status.textContent=message?'':l.none;});const copy=el('button',t.copy,'button secondary');copy.type='button';copy.hidden=true;const sync=()=>{copy.hidden=label.hidden};generate.addEventListener('click',sync);copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(area.value);status.textContent=t.copied;}catch{area.focus();area.select();status.textContent=t.select;}});box.addEventListener('change',e=>{if(e.target.type==='checkbox'&&!label.hidden)status.textContent=(lang==='pt'?'A lista foi alterada. Volte a preparar a mensagem se necessário.':lang==='es'?'La lista ha cambiado. Vuelva a preparar el mensaje si procede.':'The list changed. Prepare the message again if needed.');});details.append(summary,generate,label,copy,status);box.append(details);}
 if(drafts.length)box.append(el('p',l.privacy,'muted small-text'));
 const save=el('button',t.save,'button');save.type='button';save.addEventListener('click',()=>saveText((demo?({pt:'DEMONSTRAÇÃO FICTÍCIA',en:'FICTIONAL DEMONSTRATION',es:'DEMOSTRACIÓN FICTICIA'}[lang]||'DEMONSTRAÇÃO FICTÍCIA')+'\n\n':'')+buildKit(report,tier,lang,checked,edits),demo));box.append(save,el('p',t.notice,'muted small-text'));panel.append(box);
}

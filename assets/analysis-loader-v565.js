// Visual presentation only: do not infer server-side stages or fabricate analysis percentages.
const copy={
pt:{free:'A pré-analisar o documento',paid:'A analisar o seu documento',freeInfo:'Pré-análise local · identificação de temas e legibilidade',paidInfo:'Análise automatizada · relatório contratual',betaInfo:'Análise automatizada · beta gratuita',workingFree:'A processar o texto no seu dispositivo.',workingPaid:'A processar o pedido e a aguardar o relatório.',ready:'Resultado disponível. A preparar a apresentação.',done:'Análise concluída',view:'Ver resultado',scope:'Âmbito da análise',freeTopics:['Idioma','Tipo de documento','Legibilidade','Temas'],paidTopics:['Cláusulas','Custos','Prazos','Pontos de atenção']},
en:{free:'Screening your document',paid:'Analysing your document',freeInfo:'Local screening · topics and readability',paidInfo:'Automated analysis · contract report',betaInfo:'Automated analysis · free beta',workingFree:'Processing text on your device.',workingPaid:'Processing the request and awaiting the report.',ready:'Result available. Preparing the presentation.',done:'Analysis complete',view:'View result',scope:'Analysis scope',freeTopics:['Language','Document type','Readability','Topics'],paidTopics:['Clauses','Costs','Deadlines','Points to review']},
es:{free:'Preanalizando su documento',paid:'Analizando su documento',freeInfo:'Preanálisis local · temas y legibilidad',paidInfo:'Análisis automatizado · informe contractual',betaInfo:'Análisis automatizado · beta gratuita',workingFree:'Procesando el texto en su dispositivo.',workingPaid:'Procesando la solicitud y esperando el informe.',ready:'Resultado disponible. Preparando la presentación.',done:'Análisis finalizado',view:'Ver resultado',scope:'Alcance del análisis',freeTopics:['Idioma','Tipo de documento','Legibilidad','Temas'],paidTopics:['Cláusulas','Costes','Plazos','Puntos de atención']}
};
export function minimumPresentationMs(tier){return tier==='free'?7000:tier==='premium'?12000:10000;}
export function remainingPresentationMs(tier,elapsed){return Math.max(0,minimumPresentationMs(tier)-Math.max(0,elapsed));}
function element(tag,cls,value){const n=document.createElement(tag);if(cls)n.className=cls;if(value!=null)n.textContent=value;return n;}
export function startAnalysisPresentation({host=document.body,lang='pt',tier='free',modal=false,beta=false}={}){
 const l=Object.hasOwn(copy,lang)?copy[lang]:copy.pt,free=tier==='free',started=performance.now();
 const root=element(modal?'dialog':'section','tb-analysis-loader');root.dataset.phase='working';root.dataset.tier=tier;root.setAttribute('aria-label',free?l.free:l.paid);
 const card=element('div','tb-loader-card');const identity=element('p','tb-loader-brand','TRANSPARENT.BOND / '+(free?'SCREENING':'ANALYSIS'));
 const scene=element('div','tb-loader-scene');scene.setAttribute('aria-hidden','true');
 const orbit=element('div','tb-loader-orbit');const halo=element('div','tb-loader-halo');const doc=element('div','tb-loader-document');const corner=element('span','tb-doc-corner');doc.append(corner);
 for(let i=0;i<6;i++)doc.append(element('i','tb-doc-line'));
 doc.append(element('b','tb-doc-scan'));const chip=element('div','tb-loader-chip');chip.append(element('span','tb-chip-dot'),element('span','tb-chip-bar'));scene.append(halo,orbit,doc,chip);
 const title=element('h2','tb-loader-title',free?l.free:l.paid),sub=element('p','tb-loader-sub',free?l.freeInfo:beta?l.betaInfo:l.paidInfo),status=element('p','tb-loader-status',free?l.workingFree:l.workingPaid);status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const track=element('div','tb-loader-track');track.setAttribute('aria-hidden','true');track.append(element('span','tb-loader-motion'));
 const scope=element('p','tb-loader-scope',l.scope),topics=element('ul','tb-loader-topics');for(const name of free?l.freeTopics:l.paidTopics)topics.append(element('li','',name));
 const view=element('button','tb-loader-view',l.view);view.type='button';view.hidden=true;card.append(identity,scene,title,sub,track,status,scope,topics,view);root.append(card);host.append(root);
 let closed=false,timer=null,release=null;const settle=()=>{clearTimeout(timer);timer=null;if(release){const done=release;release=null;done();}};
 const close=()=>{if(closed)return;closed=true;settle();if(root.open&&typeof root.close==='function')root.close();root.remove();};
 if(modal){if(typeof root.showModal==='function'){try{root.showModal();}catch{root.setAttribute('open','');}}else root.setAttribute('open','');root.addEventListener('cancel',e=>{e.preventDefault();if(root.dataset.phase==='ready')settle();});}
 view.addEventListener('click',settle);
 async function ready(){
  if(closed)return;root.dataset.phase='ready';status.textContent=l.ready;view.hidden=false;
  const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const remaining=reduced?0:remainingPresentationMs(tier,performance.now()-started);
  if(remaining>0)await new Promise(resolve=>{release=resolve;timer=setTimeout(settle,remaining);});
  if(!closed){status.textContent=l.done;root.dataset.phase='complete';}
 }
 return {ready,close};
}

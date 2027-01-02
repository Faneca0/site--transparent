import {rememberLanguage} from './language-preference.js';
import {questionPanel} from './questions.js';
import {renderPremiumDemo} from './premium-demo-v563.js?v=655';
import {renderSample} from './report-layout-v560.js';
import {installAvailability} from './availability-v540.js';
import {installAccessibility,updateAccessibility} from './accessibility.js';
import {renderLegal} from './legal-copy.js';
import {copy,getLanguage} from './i18n.js';
import {updateUpgrade,setupPricingHelp} from './upgrade.js?v=656';
const oldRoutes={'#analisar':'/analisar.html','#planos':'/planos.html','#como-funciona':'/como-funciona.html','#exemplo':'/exemplo.html','#faq':'/ajuda.html','#privacidade':'/privacidade.html','#termos':'/termos.html','#tipos-contrato':'/contratos.html'};
if(location.pathname==='/'||location.pathname==='/index.html'){const params=new URLSearchParams(location.search);const route=oldRoutes[location.hash]||(params.has('tipo')||params.has('cancelado')?'/analisar.html':'');if(route)location.replace(route+location.search);}
const select=document.getElementById('ui-language'),originals=new Map([...document.querySelectorAll('[data-i18n]')].map(e=>[e,e.textContent]));let lang=getLanguage();const renderAvailability=installAvailability(()=>lang);function render(value){lang=Object.hasOwn(copy,value)?value:'pt';document.documentElement.lang=lang==='pt'?'pt-PT':lang;select.value=lang;for(const [el,original] of originals)el.textContent=lang==='pt'?original:copy[lang][el.dataset.i18n]||original;updateUpgrade(lang);renderLegal(lang);updateAccessibility(lang);renderAvailability();renderSample(document.getElementById('lux-sample-body'),lang);renderPremiumDemo(document.getElementById('premium-demo'),lang);try{localStorage.setItem('transparent:v2:language',lang)}catch{}}
select.addEventListener('change',()=>{rememberLanguage(select.value);render(select.value)});render(lang);installAccessibility(lang);setupPricingHelp(()=>lang);
document.getElementById('share-site')?.addEventListener('click',async()=>{const url=location.origin+'/';try{if(navigator.share)await navigator.share({title:'Transparent',url});else if(navigator.clipboard)await navigator.clipboard.writeText(url);else window.open('https://wa.me/?text='+encodeURIComponent(url),'_blank','noopener,noreferrer');}catch{}});

// A self-contained, illustrative contract. No uploads or tracking.
const examples={
 pt:{title:'Antes de assinar,',end:'compreenda.',lead:'Descubra o que o seu contrato diz sobre custos, prazos e cancelamento, em linguagem simples.',privacy:'Sem conta · Pré-análise no seu navegador',example:'Exemplo ilustrativo',contract:'Contrato de serviços',meaning:'O que significa',more:'Ver relatório de exemplo',topics:[
 ['Renovação','O contrato renova-se por ','períodos de 12 meses',', salvo indicação em contrário.','Se nada fizer, o contrato continua por mais um ano.'],
 ['Custos','O serviço tem uma mensalidade de ','25 €',', com IVA incluído.','Ao longo de 12 meses, as mensalidades somam 300 €.'],
 ['Cancelamento','A não renovação exige aviso escrito com ','30 dias de antecedência','.','Para evitar a renovação, avise por escrito pelo menos 30 dias antes do fim.']]},
 en:{title:'Understand',end:'before you sign.',lead:'See what your contract says about costs, deadlines and cancellation in plain language.',privacy:'No account · Initial review in your browser',example:'Illustrative example',contract:'Service agreement',meaning:'What this means',more:'View sample report',topics:[
 ['Renewal','This agreement renews for ','12-month periods',' unless notice is given.','If you take no action, the agreement continues for another year.'],
 ['Costs','The monthly fee is ','€25',', including VAT.','Over 12 months, the fees add up to €300.'],
 ['Cancellation','Non-renewal requires ','30 days’ written notice','.','To avoid renewal, give written notice at least 30 days before the end date.']]},
 es:{title:'Antes de firmar,',end:'comprenda.',lead:'Descubra qué dice su contrato sobre costes, plazos y cancelación, en un lenguaje sencillo.',privacy:'Sin cuenta · Análisis inicial en su navegador',example:'Ejemplo ilustrativo',contract:'Contrato de servicios',meaning:'Qué significa',more:'Ver informe de ejemplo',topics:[
 ['Renovación','El contrato se renueva por ','periodos de 12 meses',', salvo aviso en contrario.','Si no hace nada, el contrato seguirá vigente un año más.'],
 ['Costes','La cuota mensual es de ','25 €',', IVA incluido.','En 12 meses, las cuotas suman 300 €.'],
 ['Cancelación','La no renovación requiere aviso por escrito con ','30 días de antelación','.','Para evitar la renovación, avise por escrito al menos 30 días antes del final.']]}}
const demo=document.querySelector('.folio');
if(demo){
 const group=demo.querySelector('.folio-topics');
 let questionLang,questions;
 let topic=0;
 const buttons=examples.pt.topics.map((_,i)=>{
  const button=document.createElement('button');button.type='button';
  button.addEventListener('click',()=>{topic=i;refresh()});group.append(button);return button;
 });
 function refresh(){
  const c=examples[lang]||examples.pt;
  if(!questions||questionLang!==lang){
   questions?.remove();questionLang=lang;questions=questionPanel(['renewal','payment','notice'],lang);
   demo.querySelector('.folio-insight').after(questions);
  }
  demo.querySelectorAll('[data-f]').forEach(el=>el.textContent=c[el.dataset.f]);
  buttons.forEach((b,i)=>{b.textContent=c.topics[i][0];b.setAttribute('aria-pressed',String(i===topic))});
  const row=c.topics[topic];
  [...demo.querySelector('.folio-clause').children].forEach((el,i)=>el.textContent=row[i+1]);
  demo.querySelector('.folio-insight p').textContent=row[4];
 }
 refresh();group.hidden=false;select.addEventListener('change',refresh);
}

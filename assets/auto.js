import {estimate} from './isv2026.js'
import {importDecision,compareCars} from './auto-decision.js?v=3'
const $=id=>document.getElementById(id)
function add(parent,tag,text){const el=document.createElement(tag);el.textContent=text;parent.append(el);return el}
const euro=c=>new Intl.NumberFormat('pt-PT',{style:'currency',currency:'EUR'}).format(c/100)
const range=(min,max)=>min===max?euro(min):euro(min)+' a '+euro(max)
function showDecision(box,options){
 const d=importDecision(options),block=add(box,'div','');block.className='decision';block.dataset.state=d.state
 add(block,'small','Conselho Transparent.bond');add(block,'h3',d.title)
 for(const [label,value] of d.rows){const line=add(block,'div','');line.className='line';add(line,'span',label);add(line,'b',euro(value))}
 for(const advice of d.advice)add(block,'p',advice)
 if(d.rows.length)add(block,'p','A margem de 5% é uma referência prudencial ilustrativa, não uma taxa oficial nem garantia de cobertura dos imprevistos.')
 const visit=add(block,'a','Abrir lista de verificações antes da compra');visit.href='#visita'
}
const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Lisbon'}).format(new Date())
$('end').defaultValue=date.startsWith('2026')?date:'2026-12-31'
if(!date.startsWith('2026'))$('regime').options[1].defaultSelected=true
function refresh(){
 $('customLabel').hidden=$('custom').disabled=$('imt').value!=='custom'
 $('rate').textContent='Inspeção de referência com IVA de '+$('region').value+'%: '+euro(inspection())+'. Ao mudar de região, este valor volta a ser preenchido.'
 const manual=$('regime').value==='other'
 $('eu').hidden=$('eu').disabled=manual
 $('other').hidden=$('other').disabled=!manual
 $('partlabel').hidden=$('fuel').value!=='diesel'
 $('result').hidden=true;$('error').textContent=''
}
function inspection(){return Math.round(7603*(100+Number($('region').value))/100)}
$('region').onchange=()=>{$('inspect').value=(inspection()/100).toFixed(2).replace('.',',');refresh()}
refresh();$('cost').oninput=refresh;$('regime').onchange=refresh;$('fuel').onchange=refresh
const savedCars=new Map(),comparison=add($('cars'),'p','');comparison.setAttribute('role','status');$('list').before(comparison);
function updateComparison(){const rows=[...savedCars.values()],d=compareCars(rows),excluded=rows.length-d.count;let text='';
 if(d.state==='clear')text=d.name+' apresenta o menor custo total estimado entre as simulações completas, com pelo menos '+euro(d.gap)+' de diferença.';
 if(d.state==='overlap')text='Os intervalos de custo sobrepõem-se entre simulações completas. Não há uma alternativa claramente mais barata.';
 if(d.state==='pending')text='Ainda não há duas estimativas completas para comparar.';
 if(excluded&&rows.length>=2)text+=' '+excluded+' estimativa(s) incompleta(s) ou histórica(s) excluída(s) da comparação.';
 comparison.textContent=text.trim();
}
let example=false; $("cost").onreset=()=>{if(!example)setTimeout(refresh,0)}
function cents(id){
 const v=$(id).value.trim().replace(/\s/g,'')
 if(!v&&!$(id).required)return 0
 if(!/^\d{1,8}([.,]\d{1,2})?$/.test(v)){$(id).focus();throw Error('Use números positivos ou zero, sem separadores de milhares, por exemplo 12500,50.')}
 return Math.round(Number(v.replace(',','.'))*100)
}
$('another').onclick=()=>$('model').focus()
$('printCars').onclick=()=>window.print()
let calculating=false
async function calculate(e){
 e?.preventDefault()
 if(calculating)return
 calculating=true
 try{
 const plan=await getAutoPlan()
 if(!plan||fastActive())return
 calculatePaid(plan)
 }finally{calculating=false}
}
function calculatePaid(plan){
 const box=$('result');box.replaceChildren();box.hidden=true;$('error').textContent=''
 try{
 const price=cents('price'),pt=cents('pt'),manual=$('regime').value==='other'
 if(!price||($('pt').value.trim()&&!pt))throw Error('Indique um preço superior a zero.')
 const fees={inspect:'Inspeção',reg:'Registo',plates:'Chapas',docs:'Documentação',agent:'Intermediário',travel:'Transporte ou viagem',temp:'Matrícula e seguro temporários',duty:'Direitos aduaneiros',vat:'IVA adicional'}
 const values=Object.fromEntries(Object.keys(fees).map(id=>[id,cents(id)]))
 const missing=Object.keys(fees).filter(id=>!$(id).value.trim())
 const imt=$('imt').value
 const imtMin=imt==='custom'?cents('custom'):Number(imt||45)*100,imtMax=imt?imtMin:16500
 const legal=values.inspect+values.reg+values.plates+values.docs+values.agent
 const shipping=values.travel+values.temp+values.duty+values.vat
 const extra=cents('extra'),extraMissing=!$('extra').value.trim(),partial=missing.length>0||extraMissing
 const tax=manual?{min:cents('tax'),max:cents('tax')}:estimate({first:$('first').value,end:$('end').value,fuel:$('fuel').value,cycle:$('cycle').value,particles:$('particles').value,size:Number($('cc').value),co2:Number($('co2').value)})
 const low=tax.min+imtMin+legal,high=tax.max+imtMax+legal
 const min=price+shipping+low+extra,max=price+shipping+high+extra
 const row=(name,value)=>{const r=add(box,'div','');r.className='line';add(r,'span',name);add(r,'b',value)}
 const name=$('model').value.trim()||'Simulação sem nome'
 add(box,'h3',name)
 if(!manual&&!date.startsWith('2026'))add(box,'p','Simulação histórica de 2026; confirme as taxas do ano aplicável.');
 add(box,'b','Importação e legalização'+(missing.length?' · parcial':''))
 const subtotal=range(low+shipping,high+shipping)
 add(box,'strong',subtotal)
 row('Legalização com ISV',range(low,high))
 row('Transporte, IVA e alfândega',euro(shipping))
 row('Preço de compra',euro(price))
 row('Extras',euro(extra))
 row('Total com o carro'+(partial?' · parcial':''),range(min,max))
 if(partial)add(box,'p','Por apurar: '+[...missing.map(id=>fees[id]),...(extraMissing?['Extras']:[])].join(', ')+'. Estes custos ainda podem alterar o total.').className='pending'
 if(pt){
 const saving=pt-max,upper=pt-min
 const msg=saving>0?'Margem a favor da importação: '+range(saving,upper):upper<0?'A compra em Portugal custa menos '+range(-upper,-saving):min===max?'Os custos são iguais.':'O intervalo inclui o preço em Portugal.'
 add(box,'p','Preço em Portugal: '+euro(pt)+'. '+msg+(partial?' Comparação provisória.':''))
 }
 if(plan.tier==='premium')showDecision(box,{price,pt,min,max,incomplete:partial,historical:!manual&&!date.startsWith('2026')})
 if(imtMin!==imtMax||low!==high)add(box,'p','O intervalo depende de '+[!imt?'documentação para o IMT':'',tax.min!==tax.max?'partículas do motor':''].filter(Boolean).join(' e ')+'.')
 add(box,'h3','Despesas em detalhe')
 row('Taxa do IMT',range(imtMin,imtMax))
 for(const [id,title] of Object.entries(fees))row(title,missing.includes(id)?'Por apurar':euro(values[id]))
 if(!manual){
 row('Cilindrada',euro(tax.cylinder));row('CO₂',euro(tax.carbon));row('Agravamento',range(tax.low,tax.high));row('Redução por idade',tax.reduction+'%')
 if(tax.low!==tax.high)add(box,'p','O intervalo inclui os dois cenários de partículas. Consulte o COC para o reduzir a um valor.')
 }
 row(manual?'ISV indicado':'ISV estimado · 2026',range(tax.min,tax.max))
 add(box,'p',(manual?'':'A cilindrada, o CO₂ e o agravamento já entram no cálculo do ISV. ')+'IUC e seguro anual ficam fora do total. Confirme os impostos antes de comprar.')
 renderRoadmap(box,plan)
 const buttons=add(box,'div','');buttons.className='actions'
 if(plan.tier==='premium'){
 const save=add(buttons,'button','Guardar e comparar')
 save.onclick=()=>{
 const card=add($('list'),'article','')
 add(card,'b',name)
 add(card,'p','ISV · '+range(tax.min,tax.max))
 add(card,'p','Compra · '+euro(price))
 add(card,'p','Importar e legalizar · '+subtotal)
 add(card,'b','Com o carro e extras · '+range(min,max))
 if(partial)add(card,'p','Parcial · falta apurar '+[...missing.map(id=>fees[id]),...(extraMissing?['Extras']:[])].join(', '));if(!manual&&!date.startsWith('2026'))add(card,'p','Referência fiscal histórica de 2026.');savedCars.set(card,{name,min,max,complete:!partial&&(manual||date.startsWith('2026'))});updateComparison()
 const remove=add(card,'button','Remover');remove.className='secondary'
 remove.onclick=()=>{savedCars.delete(card);card.remove();updateComparison();$('cars').hidden=!$('list').childElementCount;save.disabled=false}
 $('cars').hidden=false;save.disabled=true;$('cost').reset();$('result').hidden=true;$('cars').focus()
 }
 }
 const print=add(buttons,'button','Imprimir / PDF');print.className='secondary';print.onclick=()=>window.print()
 const link=add(box,'a','Fontes e limites da simulação');link.href='#sources';link.onclick=()=>{$('sources').open=true}
 box.hidden=false;box.focus();document.dispatchEvent(new CustomEvent('transparent:metric',{detail:'resource_used'}));
 }catch(err){$('error').textContent=err.message}
}
$('cost').onsubmit=calculate
$('demo').onclick=()=>{
 if(!fastActive())mode(true,false)
 if(['carname','year','size','carbon','quickPrice','quickPt','quickExtras','quickManualTax'].some(k=>$(k).value)&&!confirm('Substituir os valores pelo exemplo?'))return
 for(const el of quick.elements)delete el.dataset.auto; $('quickManualTax').value='';$('day').value='';$('found').textContent=''
 for(const [id,value] of Object.entries({carname:'Exemplo fictício · gasolina',motor:'petrol',year:2021,size:1598,carbon:135,test:'WLTP',quickPrice:15000,quickPt:19500,quickExtras:1100}))$(id).value=value
 $('quickCompare').open=true;adjust();quick.requestSubmit()
}
const groups=[
 ['Documentos e histórico',['Compare o VIN no carro com o documento de matrícula.','Confirme a identidade do vendedor e a legitimidade da venda.','Verifique encargos e reservas de propriedade no registo aplicável.','Compare quilómetros e datas em faturas, revisões e inspeções.']],
 ['Estado e ensaio',['Peça um arranque a frio e observe avisos no painel.','Inspecione pneus, vidros, pintura e folgas entre painéis.','Faça um ensaio em condições seguras, com autorização e seguro.','Peça uma avaliação independente antes de assumir um compromisso.']],
 ['Antes de pagar',['Confirme por escrito preço final, sinal, extras e condições de devolução.','Registe garantias, defeitos declarados, chaves e documentos a entregar.']]]
function count(){const n=document.querySelectorAll('#checks :checked').length;$('progress').value=n;$('counter').textContent=n+' de 10 verificações concluídas';const advice=$('buy-advice');if(advice)advice.textContent=n===10?'Lista concluída. Confirme documentos e peça avaliação independente se tiver dúvidas; não é uma certificação do veículo.':n===0?'Comece pela identidade, documentos e histórico. Não pague sinal sem confirmação.':'Ainda há '+(10-n)+' verificações por concluir. Peça as provas em falta antes de decidir.'}
for(const [title,items] of groups){
 add($('checks'),'h3',title)
 for(const line of items){const label=add($('checks'),'label','');label.className='check';const input=document.createElement('input');input.type='checkbox';input.onchange=count;label.append(input,line)}
}
count()
const printed=add($('visita').querySelector('.panel'),'div','');printed.id='printed'
window.onbeforeprint=()=>printed.textContent=$('notes').value
window.onafterprint=()=>printed.textContent=''
$('print').onclick=()=>window.print()
$('clear').onclick=()=>{if(($('notes').value||$('progress').value)&&!confirm('Limpar as marcações e as notas?'))return;document.querySelectorAll('#checks input').forEach(el=>el.checked=false);$('notes').value='';count()}
const options={cache:'no-store',credentials:'same-origin',referrerPolicy:'no-referrer'}
async function check(){
 $('retry').disabled=true
 try{
 const res=await fetch('/api/status?workspace=access',{...options,signal:AbortSignal.timeout(9000)})
 if(!res.ok)throw Error()
 const a=await res.json(),ok=['standard','premium'].includes(a.tier)&&a.expiresAt>Date.now()/1000
 $('locked').hidden=ok;$('ad').hidden=!ok
 $('state').textContent=ok?'':'Sem análise paga ativa neste navegador.'
 }catch{$('state').textContent='Não foi possível verificar o plano. Tente novamente antes de pagar.'}
 finally{$('retry').disabled=false}
}
$('retry').onclick=check;check()
let revision=0
function resetReport(){revision++;$('report').hidden=true;$('report').replaceChildren();$('admsg').textContent='';$('ocr').textContent=''}
$('copy').oninput=resetReport;$('ad').onreset=resetReport
$('file').onchange=async()=>{
 const file=$('file').files[0];if(!file)return
 if($('copy').value&&!confirm('Substituir o anúncio pelo texto do ficheiro?')){$('file').value='';return}
 resetReport();const mark=revision
 $('ocr').textContent='A ler o ficheiro…';$('run').disabled=true
 try{
 const {readDocument}=await import('./workspace-reader.js')
 const str=await readDocument(file)
 if(mark!==revision)return
 if(str.length>18000)throw Error()
 $('copy').value=str;$('ocr').textContent='Confira o texto extraído antes de analisar.'
 }catch{if(mark===revision)$('ocr').textContent='Não foi possível ler o ficheiro. Cole o texto do anúncio (até 18 000 caracteres).'}
 finally{$('file').value='';$('run').disabled=false}
}
$('ad').onsubmit=async e=>{
 e.preventDefault();resetReport()
 const mark=revision,raw=$('copy').value.trim(),txt=raw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ')
 if(txt.replace(/https?:\/\/\S+|www\.\S+/g,'').trim().length<25){$('admsg').textContent='Cole a descrição completa do anúncio, não apenas a ligação.';return}
 $('admsg').textContent='A verificar o acesso…';$('run').disabled=true
 try{
 const response=await fetch('/api/status?workspace=auto',{...options,signal:AbortSignal.timeout(18000)})
 if(mark!==revision)return
 if(!response.ok){if([401,402,403,410].includes(response.status)){$('locked').hidden=false;$('state').textContent='Acesso inativo. Verifique a sua análise neste navegador.'}throw Error()}
 const rules=await response.json()
 if(mark!==revision)return
 const report=$('report'),flags=[],missing=[]
 for(const [pattern,item] of rules.flags)if(new RegExp(pattern).test(txt))flags.push(item)
 for(const [pattern,item] of rules.fields)if(!new RegExp(pattern).test(txt))missing.push(item)
 const values=unit=>Array.from(new Set(Array.from(txt.matchAll(new RegExp('(?:^|[^0-9])([0-9]{1,3}(?:[. ][0-9]{3})+|[0-9]{1,8})(?:,[0-9]{1,2})? *'+unit,'g')),m=>m[1].replace(/[. ]/g,''))))
 const prices=values('(?:€|euros?\\b|eur\\b)'),km=values('km\\b')
 if(prices.length>1)flags.push('Existem vários montantes. Qual é o preço final a pronto, sem financiamento ou retoma?')
 if(km.length>1)flags.push('Existem várias quilometragens. Qual é a leitura atual e a que datas correspondem as restantes?')
 if(!prices.length)missing.push('Qual é o preço total, com todos os encargos?')
 if(!km.length)missing.push('Qual é a quilometragem atual e que documentos a comprovam?')
 add(report,'h3','Leitura do anúncio')
 add(report,'p','Valores detetados no texto (parte inteira) · '+(prices.slice(0,6).map(x=>x+' €').concat(km.slice(0,6).map(x=>x+' km')).join(' · ')||'sem valores identificados'))
 for(const [name,items] of [['Pontos a esclarecer',flags],['Perguntas sobre dados em falta',missing]]){
 add(report,'h3',name);const list=add(report,'ul','');for(const line of items)add(list,'li',line)
 if(!items.length)add(report,'p','Sem correspondências nesta categoria. Confirme os dados pessoalmente.')
 }
 add(report,'p','Os valores podem corresponder a mensalidades, revisões ou extras. Estes sinais não provam fraude nem garantem uma compra segura.')
 add(report,'a','Abrir lista de compra').href='#visita';report.hidden=false;report.focus();$('admsg').textContent=''
 }catch{if(mark===revision)$('admsg').textContent='Análise indisponível. Confirme o acesso e a ligação.'}
 finally{$('run').disabled=false}
}

// The quick form uses the same tax engine as the detailed simulation.
const quick=$('quick'),summary=$('summary')
async function getAutoPlan(){
 $('auto-access-msg').textContent='A verificar o acesso…'
 try{
 const r=await fetch('/api/status?workspace=auto-plan',{...options,signal:AbortSignal.timeout(18000)})
 if([401,402,403,409,410].includes(r.status)){
  mode(true,false);$('cars').hidden=true;$('auto-access-msg').textContent='Sem análise paga ativa neste navegador. Escolha um plano ou confirme o acesso após receber o relatório.';return null
 }
 if(!r.ok)throw Error()
 const a=await r.json()
 if(!['standard','premium'].includes(a.tier)||!Array.isArray(a.stages))throw Error()
 $('auto-access-msg').textContent='Acesso '+(a.tier==='premium'?'Premium':'Completa')+' confirmado.'
 if(a.tier!=='premium')$('cars').hidden=true
 return a
 }catch{$('auto-access-msg').textContent='Não foi possível verificar o acesso. Tente novamente, sem repetir o pagamento.';return null}
}
async function openDetailed(){
 const access=await getAutoPlan()
 if(access){if(fastActive())mode(false);$('price').focus()}
 else $('auto-access-msg').scrollIntoView({block:'nearest'})
}
function renderRoadmap(box,plan){
 const road=add(box,'section','');road.className='auto-roadmap'
 add(road,'h3','O seu percurso de legalização');add(road,'p',plan.notice)
 const progress=add(road,'p','');progress.setAttribute('role','status')
 let total=0
 const count=()=>progress.textContent=road.querySelectorAll('input:checked').length+' de '+total+' passos confirmados'
 for(const stage of plan.stages){
  add(road,'h4',stage.title)
  for(const item of stage.items){total++;const label=add(road,'label','');label.className='check';const input=document.createElement('input');input.type='checkbox';input.onchange=count;label.append(input,item)}
  const link=add(road,'a','Consultar fonte oficial');link.href=stage.source
 }
 count()
 if(plan.tier==='premium'&&plan.negotiation){
  add(road,'h3','Preparar negociação');const label=add(road,'label','Mensagem editável para o vendedor')
  const message=add(label,'textarea','');message.rows=6;message.value=plan.negotiation
  const copy=add(road,'button','Copiar mensagem');copy.type='button';copy.className='secondary';copy.onclick=async()=>{try{await navigator.clipboard.writeText(message.value);copy.textContent='Copiado'}catch{message.select()}}
 }
}
const reference=date.startsWith('2026')?date:'2026-12-31' 
if(reference!==date)$('scope').textContent+=' Simulação histórica a 31/12/2026. Não se aplica a outros anos fiscais.'
const fields={carname:'model',motor:'fuel',size:'cc',carbon:'co2',test:'cycle',day:'first'}
function mode(fast,copy=true){
 if(!fast && !quick.hidden && copy){
  if($('model').value!==$('carname').value.slice(0,80)||$('cc').value!==$('size').value||$('fuel').value!==$('motor').value){
   const year=$('year').value
   example=true;$('cost').reset();example=false
   $('year').value=year
  }
  for(const [k,v] of Object.entries(fields)){
   if(k==='motor'&&!['petrol','diesel'].includes($(k).value))continue
   $(v).value=$(k).value.slice(0,80)
  }
  $('first').parentElement.firstChild.textContent=$('year').value && !$('day').value?'1.ª matrícula · confirme '+$('year').value:'1.ª matrícula'
  $('regime').value=$('quickManualTax').value.trim()||$('motor').value==='other'||!date.startsWith('2026')?'other':'eu'
  if($('quickManualTax').value.trim())$('tax').value=$('quickManualTax').value
  refresh()
 }
 if(!fast && copy){if($('quickPrice').value)$('price').value=$('quickPrice').value;if($('quickPt').value)$('pt').value=$('quickPt').value}
 if(fast && !fastActive() && copy && $('regime').value==='eu'){
  for(const [k,v] of Object.entries(fields))$(k).value=$(v).value
  if($('first').value)$('year').value=$('first').value.slice(0,4)
  adjust()
 }
 quick.hidden=!fast;$('cost').hidden=fast;$('auto-paywall').hidden=!fast
 $('fast').setAttribute('aria-pressed',String(fast));$('full').setAttribute('aria-pressed',String(!fast))
 summary.hidden=true;$('result').hidden=true
}
function fastActive(){return !quick.hidden}
$('fast').onclick=()=>{if(!fastActive())mode(true)}
$('full').onclick=()=>void openDetailed()
$('auto-access').onclick=()=>void openDetailed()
function adjust(){
 summary.hidden=true;$('warning').textContent=''
 $('testLabel').hidden=!$('carbon').value.trim()
 const y=$('motor').value==='other'?'':$('year').value
 $('recent').hidden=$('day').disabled=!(y==='2026'||(y==='2025'&&date<'2026-07-01'))
 if(!$('day').value.startsWith(y+'-'))$('day').value=''
 $('day').min=y.length===4?y+'-01-01':''
 $('day').max=y.length===4?y+'-12-31':''
 const manual=$('quickManualTax').value.trim()!==''
 $('sim').textContent='Simular grátis'
 $('size').required=!manual&&$('motor').value!=='other'
 if(manual){$('recent').hidden=true;$('day').disabled=true}
 $('year').required=$('size').required
}
quick.oninput=e=>{
 if(e.target!==$('carname')){delete e.target.dataset.auto;$('found').textContent=''}
 adjust()
}
$('cost').addEventListener('reset',()=>{$('year').value='';$('first').parentElement.firstChild.textContent='1.ª matrícula';$('found').textContent=''})
$('carname').addEventListener('paste',e=>{
 const el=e.target
 if(el.selectionStart===0 && el.selectionEnd===el.value.length && e.clipboardData?.getData('text').length>16){
  for(const id of ['motor','year','size','carbon','test','day'])$(id).value=''
 }
})
quick.onreset=()=>{$('cost').reset();for(const el of quick.elements)delete el.dataset.auto;setTimeout(()=>{adjust();$('found').textContent=''},0)}
$('carname').addEventListener('input',()=>{
 const t=$('carname').value.toLowerCase().replace(/²/g,'2')
 const detected=[],read=(key,val,label)=>{
  if(val&&(!$(key).value||$(key).value===$(key).dataset.auto)){
   $(key).value=val;$(key).dataset.auto=val;detected.push(label)
  }else if(!val&&$(key).value===$(key).dataset.auto){$(key).value='';delete $(key).dataset.auto}
 }
 read('year',t.match(/\b(?:19\d\d|20[012]\d)\b(?!\s*(?:cc|cm))/)?.[0],'ano')
 read('size',t.match(/\b(\d{1,2}[. ]?\d{3}|\d{3})\s*(?:cc\b|cm[³3])/i)?.[1].replace(/[. ]/g,''),'cilindrada')
 read('carbon',t.match(/\b(\d{1,3})\s*g\s*\/\s*km/)?.[1],'CO₂')
 read('test',t.match(/\b(wltp|nedc)\b/)?.[0].toUpperCase(),'ciclo')
 read('motor',/h[ií]brido|hybrid|el[eé]trico|phev|gpl/.test(t)?'other':/diesel|gas[oó]leo/.test(t)?'diesel':/gasolina/.test(t)?'petrol':'','combustível')
 $('found').textContent=detected.length?'Dados detetados · '+detected.join(', '):''
})
quick.onsubmit=e=>{
 e.preventDefault();adjust()
 try{
 if($('quickManualTax').value.trim()){const tax=cents('quickManualTax'),price=cents('quickPrice'),extras=cents('quickExtras');summary.replaceChildren();add(summary,'h3','Prévia com ISV confirmado por si');add(summary,'strong',euro(tax+price+extras));add(summary,'p','Soma parcial do ISV, preço e outros custos que introduziu. As taxas de legalização e despesas não indicadas ficam de fora.');const btn=add(summary,'button','Ver análise detalhada e plano de legalização');btn.onclick=()=>void openDetailed();summary.hidden=false;summary.focus();return}
 if($('motor').value==='other'){ $('quickManualTax').focus();throw Error('Indique o ISV confirmado pela AT para este regime.') }
 const y=Number($('year').value),size=Number($('size').value),fuel=$('motor').value,c=$('carbon').value.trim()
 if(y<1886||y>2026)throw Error('Indique o ano da primeira matrícula até 2026.')
 if(!/^\d{3,5}$/.test($('size').value)||size>20000)throw Error('Use a cilindrada exata em cm³, por exemplo 1598.')
 if(c&&!/^\d{1,4}$/.test(c))throw Error('Indique o CO₂ em g/km ou deixe o campo vazio.')
 const dates=$('day').value?[$('day').value]:[y+'-01-01',y+'-12-31']
 const cycles=c?($('test').value?[$('test').value]:['WLTP','NEDC']):['WLTP']
 const quickPrice=cents('quickPrice'),quickPt=cents('quickPt'),quickExtras=cents('quickExtras')
 if(($('quickPrice').value.trim()&&!quickPrice)||($('quickPt').value.trim()&&!quickPt))throw Error('Indique um preço superior a zero.')
 const rows=(c?[Number(c)]:[110,140,170]).flatMap(co2=>cycles.map(cycle=>{
  const taxes=dates.map(first=>estimate({first,end:reference,size,fuel,cycle,co2,particles:''}))
  const min=Math.min(...taxes.map(t=>t.min)),max=Math.max(...taxes.map(t=>t.max))
  return {cycle,co2,isv:range(min,max),total:range(min+19352,max+31352),min:min+19352,max:max+31352}
 }))
 summary.replaceChildren()
 add(summary,'small',(c?'Estimativa de legalização':'Exemplos · emissões desconhecidas')+' · referência 2026')
 add(summary,'h3',[$('carname').value.trim().slice(0,60),y,size+' cm³'].filter(Boolean).join(' · '))
 if(!c)add(summary,'p','Sem CO₂ confirmado, estes três exemplos WLTP são ilustrativos. O valor real pode ficar fora deles.')
 if(c&&rows.length>1)add(summary,'p','Use apenas a linha do ciclo indicado no certificado de conformidade.')
 for(const r of rows){
  if(rows.length===1)add(summary,'strong',r.total)
  else{const line=add(summary,'div','');line.className='line';add(line,'span',r.co2+' g/km · '+r.cycle);add(line,'b',r.total)}
 }
 add(summary,'p','Inclui ISV, inspeção no continente, IMT e registo. Exclui compra, transporte, chapas, documentação e outros custos.')
 const min=quickPrice+quickExtras+Math.min(...rows.map(r=>r.min)),max=quickPrice+quickExtras+Math.max(...rows.map(r=>r.max))
 if(quickPrice&&c)add(summary,'p','Total parcial com o preço e custos indicados: '+range(min,max)+'. Outros encargos podem alterar o resultado.');
 if(quickPrice&&quickPt&&c)add(summary,'p','Preço de referência em Portugal: '+euro(quickPt)+'. A análise paga discrimina os encargos antes de decidir.')
 const more=add(summary,'details','');add(more,'summary','Como chegámos aos valores?')
 for(const r of rows)add(more,'p','ISV · '+r.co2+' g/km '+r.cycle+' · '+r.isv)
 add(more,'p','Inspeção 93,52 € · IMT 45 € a 165 € · Registo 55 €. Referência de '+reference.split('-').reverse().join('/')+'. O intervalo considera a documentação, as possíveis datas de matrícula e, no gasóleo, o agravamento por partículas.')
 if($('quickExtras').value.trim())add(summary,'p','No modo detalhado, distribua os '+euro(quickExtras)+' de custos adicionais pelas respetivas rubricas, sem repetir valores.');
 const btn=add(summary,'button','Ver análise detalhada e plano de legalização')
 btn.onclick=()=>void openDetailed()
 summary.hidden=false;summary.focus();document.dispatchEvent(new CustomEvent('transparent:metric',{detail:'resource_used'}));
 }catch(err){$('warning').textContent=err.message}
}


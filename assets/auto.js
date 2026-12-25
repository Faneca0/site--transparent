import {estimate} from './isv2026.js'
const $=id=>document.getElementById(id)
function add(parent,tag,text){const el=document.createElement(tag);el.textContent=text;parent.append(el);return el}
const euro=c=>new Intl.NumberFormat('pt-PT',{style:'currency',currency:'EUR'}).format(c/100)
const range=(min,max)=>min===max?euro(min):euro(min)+' a '+euro(max)
const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Lisbon'}).format(new Date())
$('end').defaultValue=date.startsWith('2026')?date:'2026-12-31'
if(!date.startsWith('2026'))$('regime').options[1].defaultSelected=true
function refresh(){
 const manual=$('regime').value==='other'
 $('eu').hidden=$('eu').disabled=manual
 $('other').hidden=$('other').disabled=!manual
 $('partlabel').hidden=$('fuel').value!=='diesel'
 $('result').hidden=true;$('error').textContent=''
}
refresh();$('cost').oninput=refresh;$('regime').onchange=refresh;$('fuel').onchange=refresh
let example=false; $("cost").onreset=()=>{if(!example)setTimeout(refresh,0)}
function cents(id){
 const v=$(id).value.trim().replace(/\s/g,'')
 if(!v&&!$(id).required)return 0
 if(!/^\d{1,8}([.,]\d{1,2})?$/.test(v)){$(id).focus();throw Error('Use números positivos ou zero, sem separadores de milhares, por exemplo 12500,50.')}
 return Math.round(Number(v.replace(',','.'))*100)
}
function calculate(e){
 e?.preventDefault()
 const box=$('result');box.replaceChildren();box.hidden=true;$('error').textContent=''
 try{
 const price=cents('price'),pt=cents('pt'),manual=$('regime').value==='other'
 if(!price||($('pt').value.trim()&&!pt))throw Error('Indique um preço superior a zero.')
 const fees=['travel','inspect','reg','duty','extra'].map(cents)
 const costs=fees.reduce((sum,v)=>sum+v,0)
 const tax=manual?{min:cents('tax'),max:cents('tax')}:estimate({first:$('first').value,end:$('end').value,fuel:$('fuel').value,cycle:$('cycle').value,particles:$('particles').value,size:Number($('cc').value),co2:Number($('co2').value)})
 const min=price+costs+tax.min,max=price+costs+tax.max
 const row=(name,value)=>{const r=add(box,'div','');r.className='line';add(r,'span',name);add(r,'b',value)}
 add(box,'h3',$('model').value.trim()||'Custo estimado em Portugal')
 add(box,'strong',range(min,max))
 if(pt){
 const saving=pt-max,upper=pt-min
 const msg=saving>0?'Importar fica mais barato por '+range(saving,upper):upper<0?'Comprar em Portugal fica mais barato por '+range(-upper,-saving):min===max?'Os custos são iguais.':'O resultado depende das emissões de partículas.'
 add(box,'p',msg+' Preço em Portugal de '+euro(pt)+'.')
 }
 row('Compra',euro(price))
 if(!manual){
 row('Cilindrada',euro(tax.cylinder));row('CO₂',euro(tax.carbon));row('Agravamento',range(tax.low,tax.high));row('Redução por idade',tax.reduction+'%')
 if(tax.low!==tax.high)add(box,'p','O intervalo inclui os dois cenários de partículas. Consulte o COC para o reduzir a um valor.')
 }
 row(manual?'ISV indicado':'ISV estimado · 2026',range(tax.min,tax.max))
 row('Outros custos',euro(costs))
 add(box,'p','Total = compra + ISV + outros custos. Os campos em branco contam como zero. Confirme o enquadramento fiscal e as despesas antes de decidir.')
 const link=add(box,'a','Fontes e limites da simulação');link.href='#sources';link.onclick=()=>{$('sources').open=true}
 box.hidden=false;box.focus()
 }catch(err){$('error').textContent=err.message}
}
$('cost').onsubmit=calculate
$('demo').onclick=()=>{
 if(['price','model','first','cc','co2','travel','inspect','reg','extra','pt','tax','duty'].some(k=>$(k).value)&&!confirm('Substituir os valores pelo exemplo?'))return
 example=true;$('cost').reset();example=false
 for(const [id,value] of Object.entries({regime:'eu',model:'Exemplo · Alemanha · Gasolina',price:15000,pt:19500,first:'2021-06-02',end:'2026-10-15',cc:1598,co2:135,cycle:'WLTP',travel:750,inspect:180,reg:120,extra:250}))$(id).value=value
 $('used').checked=true;refresh();calculate()
 $('result').prepend(Object.assign(document.createElement('b'),{textContent:'Exemplo fictício · custos ilustrativos'}))
}
const groups=[
 ['Documentos e histórico',['Compare o VIN no carro com o documento de matrícula.','Confirme a identidade do vendedor e a legitimidade da venda.','Verifique encargos e reservas de propriedade no registo aplicável.','Compare quilómetros e datas em faturas, revisões e inspeções.']],
 ['Estado e ensaio',['Peça um arranque a frio e observe avisos no painel.','Inspecione pneus, vidros, pintura e folgas entre painéis.','Faça um ensaio em condições seguras, com autorização e seguro.','Peça uma avaliação independente antes de assumir um compromisso.']],
 ['Antes de pagar',['Confirme por escrito preço final, sinal, extras e condições de devolução.','Registe garantias, defeitos declarados, chaves e documentos a entregar.']]]
function count(){const n=document.querySelectorAll('#checks :checked').length;$('progress').value=n;$('counter').textContent=n+' de 10 verificações concluídas'}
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

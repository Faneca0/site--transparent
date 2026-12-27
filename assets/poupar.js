const $=s=>document.querySelector(s)
const questions=[
 ['Subscrições','Quanto paga por mês por aplicações que já não usa?','Inclua serviços de streaming, jogos ou armazenamento dispensáveis.',12],
 ['Telecomunicações','Que extras pode retirar do pacote mensal?','Por exemplo, canais adicionais ou dados móveis. Exclua as aplicações que já contou.',12],
 ['Serviços bancários','Quanto poderia reduzir em comissões mensais?','Considere apenas reduções que já confirmou. Se tiver dúvidas, deixe a zero.',12],
 ['Compras habituais','Quanto pode cortar por semana em pequenas compras?','Por exemplo, menos dois cafés a 1,20 € representam 2,40 € por semana.',52],
 ['Outros serviços','Que outros serviços mensais poderia dispensar?','Por exemplo, uma segunda mensalidade de ginásio. Evite repetir valores anteriores.',12]
]
const values=questions.map(()=>null)
const euro=c=>new Intl.NumberFormat('pt-PT',{style:'currency',currency:'EUR'}).format(c/100)
let i=0,total=0
const form=$('form'),result=$('article'),input=$('#value'),shareURL='https://transparent.bond/poupar.html?utm_source=referral'
const source=new URLSearchParams(location.search).get('utm_source')
if(['referral','instagram','facebook','tiktok','youtube'].includes(source))$('#analyse').href+='&utm_source='+source
function step(focus=true){
 result.hidden=true
 form.hidden=false
 $('#step').textContent='Pergunta '+(i+1)+' de 5'
 $('progress').value=i+1
 $('#question').textContent=questions[i][1]
 $('#hint').textContent=questions[i][2]
 $('#amount').textContent=questions[i][3]===52?'Valor por semana':'Valor por mês'
 input.value=values[i]===null?'':(values[i]/100).toFixed(2).replace('.',',')
 input.removeAttribute('aria-invalid')
 $('#error').textContent=''
 $('#back').hidden=i===0
 $('#next').textContent=i===4?'Ver resultado →':'Continuar →'
 if(focus)$('#question').focus()
}
function finish(){
 form.hidden=true
 result.hidden=false;document.dispatchEvent(new CustomEvent('transparent:metric',{detail:'resource_used'}));
 const annual=values.map((c,j)=>c*questions[j][3])
 total=annual.reduce((a,b)=>a+b,0)
 $('#total').textContent=euro(total)
 $('#monthly').textContent=euro(Math.round(total/12))+' por mês, em média'
 const biggest=Math.max(...annual)
 $('#advice').textContent=total?'Comece por rever a categoria «'+questions[annual.indexOf(biggest)][0]+'». Representa '+euro(biggest)+' por ano.':'Não identificou reduções nestas cinco categorias. Pode rever os valores quando quiser.'
 $('dl').replaceChildren()
 questions.forEach(([name,,,factor],j)=>{
  const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd')
  dt.textContent=name
  dd.textContent=euro(values[j])+' × '+factor+' = '+euro(annual[j])
  row.append(dt,dd)
  $('dl').append(row)
 })
 $('#include').checked=false
 clear()
 $('#total').focus()
}
function save(cents){
 values[i]=cents
 if(i===4)finish()
 else{i++;step()}
}
form.onsubmit=e=>{
 e.preventDefault()
 const m=/^(\d{1,6})(?:[,.](\d{1,2}))?$/.exec(input.value.trim())
 if(!m){
  $('#error').textContent='Indique um valor entre 0 e 999999,99 €, com até duas casas decimais, ou escolha “Não se aplica”.'
  input.setAttribute('aria-invalid','true')
  input.focus()
  return
 }
 save(Number(m[1])*100+Number((m[2]||'').padEnd(2,'0')))
}
$('#skip').onclick=()=>save(0)
$('#back').onclick=()=>{if(i>0){i--;step()}}
$('#edit').onclick=()=>{i=0;step()}
$('#reset').onclick=()=>{values.fill(null);total=0;i=0;clear();$('dl').replaceChildren();$('#total').textContent=$('#monthly').textContent=$('#advice').textContent='';step()}
function clear(){
 $('#status').textContent=''
 $('textarea').hidden=true
 $('textarea').value=''
}
$('#include').onchange=clear
async function copy(value){
 try{await navigator.clipboard.writeText(value);$('#status').textContent='Copiado.'}
 catch{const box=$('textarea');box.hidden=false;box.value=value;box.select();$('#status').textContent='Selecione e copie o texto.'}
}
$('#copy').onclick=()=>{clear();copy(shareURL)}
$('#share').onclick=async()=>{
 clear()
 const text=($('#include').checked?'A minha estimativa de poupança anual é de '+euro(total)+'. ':'')+'Quanto poderia poupar num ano? Experimente estas cinco perguntas.'
 if(navigator.share){
  try{await navigator.share({text,url:shareURL});return}
  catch(e){if(e.name==='AbortError')return}
 }
 await copy(text+' '+shareURL)
}
step(false)

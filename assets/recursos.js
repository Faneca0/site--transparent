'use strict';
(()=>{
const el=id=>document.getElementById(id)
el('share').onclick=async()=>{
 const url=document.querySelector('[rel=canonical]').href
 try{
  if(navigator.share)await navigator.share({url})
  else{await navigator.clipboard.writeText(url);el('status').textContent=' Ligação copiada.'}
 }catch(e){if(e.name!=='AbortError')el('status').textContent=' '+url}
}
if(el('check')){
 const examples=['Encomenda retida. Pague 1,99 € hoje em encomenda.invalid para receber amanhã.','Conta bloqueada. Confirme agora o PIN e o código de acesso.','Olá mãe, este é o meu novo número. Faz uma transferência urgente e não me ligues.']
 const rules=[
 [/(https?:|www\.|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}\b)/,'Inclui uma possível ligação. Não a abra. Entre na aplicação oficial diretamente.'],
 [/urgente|imediat|agora|hoje|bloque|suspens|retid|ultima oportunidade|expira/,'Há pressão para agir depressa. Confirme o pedido por outro canal.'],
 [/\b(pin|otp|cvv|iban|password|senha|codigo|codigos|cartao|credenciais)\b|palavra.passe/,'Menciona dados sensíveis. Não envie códigos nem dados do cartão por mensagem.'],
 [/pague|pagamento|transf[ei]|dinheiro|mb.?way|€|euros|divida|multa/,'Refere dinheiro ou pagamento. Confirme o valor e o destinatário de forma independente.'],
 [/novo numero|numero novo|mudei de numero|nao me ligues|ola (mae|pai)/,'Pode tratar-se de uma falsa identidade. Ligue para o contacto que já tinha guardado.']
 ]
 function inspect(s){
 const txt=s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ')
 const flags=rules.filter(([re])=>re.test(txt)).map(([,msg])=>'• '+msg)
 return flags.length?'Sinais a confirmar\n\n'+flags.join('\n\n'):'Não foram encontrados padrões conhecidos. Isto não garante que o SMS seja legítimo. Confirme por um contacto oficial.'
 }
 const result=el('result')
 el('check').onsubmit=e=>{e.preventDefault();result.hidden=false;result.textContent=el('sms').value.trim()?inspect(el('sms').value):'Introduza o texto da mensagem.'}
 el('sms').oninput=el('check').onreset=()=>{result.hidden=true;result.textContent='';el('demo').hidden=true}
 document.querySelectorAll('[data-test]').forEach(b=>b.onclick=()=>{const s=examples[b.dataset.test];el('demo').hidden=false;el('demo').textContent='«'+s+'»\n\n'+inspect(s)})
 return
}
const models=[
 ['Reclamação sobre o serviço','Apresento uma reclamação pelos factos abaixo descritos.','Peço a correção do problema e uma resposta por escrito.','Indique as datas, o serviço em causa e as tentativas de resolução.'],
 ['Contestação de cobrança','Venho contestar a cobrança indicada, que não reconheço.','Solicito o detalhe e o fundamento da cobrança e, em caso de erro, a sua correção e a devolução do montante pago em excesso.','Indique a data, o montante e a descrição da cobrança.'],
 ['Pedido de reembolso','Solicito o reembolso do valor pago pelos motivos abaixo descritos.','Peço a devolução do valor pelo meio de pagamento original e a confirmação da data prevista.','Identifique a compra, o valor e o motivo do pedido.'],
 ['Cancelamento de subscrição','Comunico a intenção de cancelar a subscrição identificada e de impedir a sua renovação.','Peço a confirmação por escrito da data de cessação e a discriminação de eventuais valores pendentes.','Este modelo solicita o cancelamento. Verifique o prazo de aviso prévio e os encargos antes de o enviar.']
]
const body=el('body'),draft=el('draft'),form=el('model'),model=()=>models[el('type').selectedIndex]
let edited=false
function refresh(){
 el('advice').textContent=model()[3];el('ask').placeholder='Opcional. O modelo já inclui uma proposta.'
 if(!draft.hidden)el('feedback').textContent='Alterou o formulário. Volte a preparar a carta para atualizar o texto.'
}
el('type').onchange=refresh;form.oninput=refresh;refresh()
body.oninput=()=>{edited=true;el('feedback').textContent='';el('paper').textContent=body.value}
form.onreset=e=>{
 if(edited&&!confirm('Apagar a carta editada?')){e.preventDefault();return}
 edited=false;draft.hidden=true;body.value='';el('paper').textContent='';el('feedback').textContent='';setTimeout(refresh,0)
}
form.onsubmit=e=>{
 e.preventDefault()
 if(edited&&!confirm('Substituir as alterações da carta pelo novo modelo?'))return
 const [title,intro,ask]=model(),v=(id,f)=>el(id).value.trim()||f
 body.value=['À atenção de '+v('company','[empresa]'),new Date().toLocaleDateString('pt-PT'),'Assunto — '+title+'\nReferência — '+v('ref','[referência]'),'Exmos. Senhores,',intro,v('facts','[Descreva os factos e indique as datas relevantes.]'),v('ask',ask),'Com os melhores cumprimentos,\n[Nome]\n[Contacto]'].join('\n\n')
 edited=false;el('paper').textContent=body.value;draft.hidden=false;el('feedback').textContent='';body.focus();body.scrollIntoView({block:'center'})
}
el('copy').onclick=async()=>{try{await navigator.clipboard.writeText(body.value);el('feedback').textContent='Carta copiada.'}catch{body.select();el('feedback').textContent='Use a opção Copiar do dispositivo.'}}
el('save').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body.value],{type:'text/plain;charset=utf-8'}));a.download='carta-transparent.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
el('print').onclick=()=>{el('paper').textContent=body.value;window.print()}
})()

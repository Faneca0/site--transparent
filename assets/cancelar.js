'use strict';
const $=id=>document.getElementById(id);
const common='Peço a confirmação do fim da fidelização, da data possível de cessação e dos eventuais encargos discriminados e fundamentados.';
const cases={
 switch:['Ainda está fidelizado?',['Não sei','Sim','Já houve prorrogação automática, sem nova fidelização'],136,'Contrato, última fatura com a data de fim e comprovativo de eventuais alterações.'],
 end:['Em que fase está?',['Não conheço a data final','Ainda não acabou','Já prorrogou automaticamente, sem nova fidelização'],132,'Última fatura, condições de pré-aviso e confirmação do fim do período.'],
 move:['É a sua residência permanente e a operadora confirmou que não presta o mesmo serviço nem um equivalente em características e preço?',['Ainda não confirmei','Sim, tenho essa confirmação','Não'],133,'Prova da nova residência permanente e resposta da operadora sobre cobertura, condições e preço.'],
 fault:['A falha não lhe é imputável. Qual destas situações se verifica?',['Não sei ou ainda não comuniquei','Até 24 horas','Mais de 24 horas no período de faturação','Mais de 15 dias seguidos após comunicar'],129,'Datas e horas da falha, registo de participação, número de avaria, despesas de comunicação e fatura.'],
 price:['O que explica o aumento?',['Ainda não confirmei','Atualização já prevista e corretamente aplicada','Alteração unilateral prejudicial, notificada há 30 dias ou menos','Notificação recebida há mais de 30 dias'],135,'Contrato original, cláusula de preços, aviso com data de receção e faturas antes e depois.']
};
const info={
 move:'Mudei de residência. Peço que confirmem por escrito a disponibilidade do serviço na nova morada [morada], incluindo as características e o preço de qualquer alternativa.',
 fault:'Comunico a indisponibilidade de [serviço] desde [data e hora]. Solicito a reposição do serviço, o registo da ocorrência e a verificação de créditos e do reembolso de despesas de participação aplicáveis.',
 price:'Recebi uma alteração de preço. Solicito a identificação da cláusula aplicável, o detalhe do cálculo e a confirmação dos prazos e direitos de resolução.',
 end:'Pretendo saber como evitar a continuação do serviço após o fim da fidelização.',switch:'Estou a avaliar a mudança de operadora.'
};
const free='Poderá haver resolução sem encargos de fidelização.';
function outcome(r,n){
 if(r==='move')return n===1?[free,'Avise por escrito, por exemplo por email, com pelo menos 30 dias de antecedência e anexe o comprovativo da nova residência. O serviço prestado no pré-aviso continua a ser cobrado.',true]:['Confirme a cobertura e o preço','A mudança só por si não basta. A regra para residência permanente exige que a operadora não consiga assegurar o serviço contratado nem um equivalente na nova morada, incluindo características e preço. Peça essa avaliação por escrito.'];
 if(r==='fault')return [n===3?'Pode existir direito a resolver sem custos':n===2?'Verifique o crédito na fatura':'Registe a avaria','Se a causa não for sua, mais de 24 horas seguidas ou acumuladas no mesmo período de faturação dão direito a crédito automático do período de falha. Conta desde o conhecimento da operadora ou a comunicação. Se a indisponibilidade se prolongar por mais de 15 dias depois de reportada, a lei prevê resolução sem custos. Guarde a prova e não suspenda o pagamento da fatura inteira.',n===3];
 if(r==='price')return [n===1?'Confira a cláusula e o cálculo':n===3?'Verifique o prazo antes de agir':'Compare o aviso com o contrato', (n===1?'Aplicar corretamente uma atualização já prevista não dá, por si só, direito a sair sem encargos. ':n===3?'O prazo geral de 30 dias poderá ter terminado. Procure apoio antes de pedir a resolução. ':'')+'Uma mudança contratual unilateral abrangida pelo art. 135.º permite resolver nos 30 dias após a notificação. A operadora deve avisar com pelo menos um mês de antecedência. Excluem-se mudanças apenas favoráveis, sem efeito negativo ou impostas por lei ou regulação. Um pedido de informação não suspende o prazo.',n===2];
 if(n===2)return ['Pode denunciar o contrato','Após prorrogação automática sem nova fidelização, pode sair a qualquer momento com um pré-aviso máximo de um mês. Paga o serviço utilizado nesse período.',false,132];
 return [r==='end'?'Marque a data de saída':'Confirme a fidelização',r==='end'?'O fim da fidelização não desliga automaticamente o serviço. Confirme a data e o pré-aviso aplicável. Peça a cessação para essa data ou para uma posterior.':'Pode pedir a cessação. Durante a fidelização podem existir encargos. Consulte a fatura, peça o valor por escrito e compare com o simulador.',false,136];
}
function invalidate(){
 if(!$('draft').hidden)$('notice').textContent='Os dados mudaram. Gere uma nova carta antes de a usar.';
 $('draft').hidden=true;$('feedback').textContent='';$('paper').textContent='';
}
function refresh(change=false){
 const r=$('reason').value,[question,options,article,proof]=cases[r];
 if(change){$('detail').textContent=question;$('answer').replaceChildren(...options.map((v,i)=>new Option(v,i)))}
 const n=+$('answer').value,[heading,why,exception,art]=outcome(r,n);
 $('verdict').textContent=heading;$('why').textContent=why;$('proof').textContent=proof;
 $('law').textContent='Consultar fontes · art. '+(art||article)+'.º';
 $('summary').textContent=$('reason').selectedOptions[0].text+' · '+options[n];
 $('flag').textContent=exception||n===2&&['switch','end'].includes(r)?'Este cálculo é apenas para comparação. O seu caso pode dispensar encargos de fidelização.':'';
 $('mode').value='info';mode();
}
function mode(){
 const stop=$('mode').value==='stop',r=$('reason').value,n=+$('answer').value;
 const special=outcome(r,n)[2];
 $('warning').hidden=!stop;
 $('warning').textContent=special?'Confirme os requisitos, os prazos e os comprovativos antes de enviar a resolução.':'Ao enviar esta carta pede a cessação mesmo que existam custos. Se tiver dúvidas, escolha primeiro o pedido de esclarecimentos.';
 $('dateLabel').hidden=!stop||special&&r!=='move';invalidate()
}
$('reason').onchange=()=>refresh(true);$('answer').onchange=()=>refresh();$('mode').onchange=mode;
const money=v=>new Intl.NumberFormat('pt-PT',{style:'currency',currency:'EUR'}).format(v/100);
function cents(id){const m=/^(\d{1,7})(?:[,.](\d{1,2}))?$/.exec($(id).value.trim());return m?100*Number(m[1])+Number((m[2]||'').padEnd(2,'0')):NaN}
function fee(){
 const k=$('kind').value;
 if(k==='none')return '0 € de encargos de fidelização, se o prazo terminou e não houve nova fidelização. Confirme o pré-aviso.';
 if(!k||k==='unknown')return 'Confirme o tipo e a data da fidelização com a operadora antes de calcular.';
 const t=+$('months').value,l=+$('left').value,s=cents('sum'),b=cents('benefit');
 if(!['months','left'].every(id=>/^\d{1,2}$/.test($(id).value.trim()))||t<1||t>24||l<1||l>t)return 'Use entre 1 e 24 meses completos e um período restante entre 1 e a duração total.';
 if(!Number.isFinite(s+b))return 'Preencha ambos os valores em euros, sem sinais nem separadores de milhares, com até duas casas decimais.';
 const rate=k==='same'||t-l>=12?30:50;
 const a=Math.round(b*l/t),c=Math.round(s*rate/100);
 return 'Limite estimado · '+money(Math.min(a,c))+'\n\nVantagem proporcional — '+money(b)+' × '+l+' / '+t+' = '+money(a)+'\nMensalidades restantes — '+rate+'% de '+money(s)+' = '+money(c)+'\n\nAplica-se o menor destes valores, assumindo meses completos e cessação nessa data. O valor efetivo pode ser inferior.';
}
function calculate(){ $('estimate').hidden=false;$('estimate').textContent=fee() }
$('fees').onsubmit=e=>{e.preventDefault();calculate()};
$('fees').oninput=()=>{$('estimate').hidden=true;$('numbers').hidden=['none','unknown'].includes($('kind').value)};
$('fees').onreset=()=>{$('estimate').hidden=true;$('numbers').hidden=false};
$('example').onclick=()=>{Object.entries({kind:'first',months:'24',left:'6',sum:'180',benefit:'160'}).forEach(([k,v])=>$(k).value=v);$('numbers').hidden=false;calculate()};
$('letter').oninput=invalidate;
$('letter').onsubmit=e=>{
 e.preventDefault();const r=$('reason').value,n=+$('answer').value,stop=$('mode').value==='stop',special=stop&&outcome(r,n)[2];
 const val=(id,hint)=>$(id).value.trim()||'['+hint+']';
 const now=new Date(),date=$('date').value,start=new Date(now.getFullYear(),now.getMonth(),now.getDate()+(special&&r==='move'?30:0));
 if(!$('dateLabel').hidden&&(!date||new Date(date+'T00:00:00')<start)){$('notice').textContent=special&&r==='move'?'Escolha uma data com pelo menos 30 dias de antecedência a contar do envio.':'Indique uma data de hoje ou posterior.';$('date').focus();return}
 const when=date.split('-').reverse().join('/');
 let text=info[r]+' '+common+' Este pedido é apenas informativo e não autoriza a desativação do serviço.';
 if(stop)text='Venho denunciar o contrato indicado com efeitos em '+when+', respeitando o pré-aviso aplicável. Se não for possível essa data, informem-me da primeira data disponível e do fundamento.';
 if(special)text={
 move:'Por mudança da minha residência permanente para [nova morada], onde não é possível assegurar o serviço contratado nem um equivalente em características e preço, comunico a resolução ao abrigo do art. 133.º da Lei das Comunicações Eletrónicas, com efeitos em '+when+'. Junto prova da nova residência e observo pelo menos 30 dias de pré-aviso.',
 fault:'Comuniquei a indisponibilidade de [serviço] em [data e hora], referência [número]. A falha não me é imputável e prolongou-se por mais de 15 dias após a comunicação. Comunico a resolução sem custos ao abrigo do art. 129.º, n.º 5, da Lei das Comunicações Eletrónicas e solicito os créditos devidos.',
 price:'Não aceito a alteração das condições contratuais [descrever], notificada em [data]. Estando dentro do prazo de 30 dias e não se verificando as exceções legais, comunico a resolução ao abrigo do art. 135.º da Lei das Comunicações Eletrónicas.'
 }[r]+' Solicito que não sejam cobrados encargos de fidelização.';
 const holder=val('holder','nome do titular');
 $('body').value=['À atenção de '+val('company','operadora'),'Assunto — '+(special?'Resolução do contrato':stop?'Denúncia do contrato':'Pedido de informação')+'\nTitular — '+holder+'\nCliente ou contrato — '+val('customer','referência'),text,$('facts').value.trim(),stop?'Peço confirmação escrita da receção, da data efetiva de cessação, das instruções de devolução de equipamentos e da discriminação dos valores finais.':'Agradeço resposta por escrito.','Com os melhores cumprimentos,\n'+holder+'\n[data de envio]'].filter(Boolean).join('\n\n');
 $('notice').textContent='';$('draft').hidden=false;$('body').focus()
};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('body').value);$('feedback').textContent='Carta copiada.'}catch{$('body').select();$('feedback').textContent='Texto selecionado. Use Copiar.'}};
$('download').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff',$('body').value],{type:'text/plain;charset=utf-8'}));a.download='carta-operadora.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)};
$('print').onclick=()=>{$('paper').textContent=$('body').value;window.print()};
$('share').onclick=async()=>{const url='https://transparent.bond/cancelar.html';try{if(navigator.share)await navigator.share({title:document.title,url});else{await navigator.clipboard.writeText(url);$('shared').textContent='Ligação copiada.'}}catch(e){if(e.name!=='AbortError')$('shared').textContent=url}};
$('clear').onclick=()=>{document.querySelectorAll('form').forEach(f=>f.reset());$('reason').selectedIndex=0;$('body').value='';refresh(true);$('notice').textContent='';$('reason').focus()};
refresh(true);

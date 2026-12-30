import {HttpError} from './server.js';
const money=n=>new Intl.NumberFormat('pt-PT',{style:'currency',currency:'EUR'}).format(n/100);
const num=(n,max=100000000)=>{if(typeof n!=='number'||!Number.isFinite(n)||n<0||n>max)throw new HttpError(400,'invalid_input');return Math.round(n*100)};
const integer=(n,max)=>{if(!Number.isInteger(n)||n<1||n>max)throw new HttpError(400,'invalid_input');return n};
const str=(s,max=150)=>{if(typeof s!=='string'||!s.trim()||s.length>max)throw new HttpError(400,'invalid_input');return s.trim()};
const section=(title,lines)=>({title,lines});
export function serviceReview(tier,service,data){
 if(!['standard','premium'].includes(tier))throw new HttpError(402,'paid_required');
 if(!data||typeof data!=='object'||Array.isArray(data))throw new HttpError(400,'invalid_input');
 const premium=tier==='premium',sections=[];let draft='';
 if(service==='invoice'){
  if(!Array.isArray(data.rows)||!data.rows.length||data.rows.length>12)throw new HttpError(400,'invalid_input');
  if(!premium&&data.rows.length>1)throw new HttpError(402,'premium_required');
  const rows=data.rows.map(r=>({expected:num(r.expected),charged:num(r.charged),months:integer(r.months,120)}));
  const periods=rows.reduce((s,r)=>s+r.months,0);if(periods>120)throw new HttpError(400,'invalid_input');
  let sum=k=>rows.reduce((s,r)=>s+r[k]*r.months,0),expected=sum('expected'),charged=sum('charged'),over=rows.reduce((s,r)=>s+Math.max(0,r.charged-r.expected)*r.months,0),under=rows.reduce((s,r)=>s+Math.max(0,r.expected-r.charged)*r.months,0);
  sections.push(section('Conferência discriminada',rows.map((r,i)=>'Grupo '+(i+1)+' · '+r.months+' período(s): previsto '+money(r.expected*r.months)+'; cobrado '+money(r.charged*r.months)+'; diferença '+money((r.charged-r.expected)*r.months))),section('Resultado',['Previsto: '+money(expected),'Cobrado: '+money(charged),'Acima do previsto: '+money(over),'Abaixo do previsto: '+money(under),'Diferença líquida: '+money(charged-expected)]),section('Verificação e prova',['Compare os valores com o contrato e as faturas originais. Confirme consumos, descontos, alterações de preço, impostos e encargos.','Se houver divergência, peça a discriminação e a correção caso o erro seja confirmado. Guarde a resposta.']));
  if(premium){sections.push(section('Projeção anual ilustrativa',[money(Math.round((charged-expected)/periods*12))+' por ano se a diferença média se repetir. Não é uma poupança garantida.']));draft='Exmos. Senhores,\nSolicito a discriminação dos '+money(over)+' acima do previsto nos '+periods+' períodos. O total previsto é '+money(expected)+' e o cobrado é '+money(charged)+'. Peço confirmação da origem das diferenças e, se existir erro, a correção correspondente. Agradeço resposta escrita.\nCom os melhores cumprimentos';}
 }else if(service==='decision'){
  const months=integer(data.months,360),budget=num(data.budget);
  if(!Array.isArray(data.options)||data.options.length<2||data.options.length>5)throw new HttpError(400,'invalid_input');
  if(!premium&&data.options.length>2)throw new HttpError(402,'premium_required');
  const opts=data.options.map((o,i)=>({name:String.fromCharCode(65+i),monthly:num(o.monthly),up:num(o.up),exit:num(o.exit),promo:o.promo===0?0:integer(o.promo,360),after:num(o.after)}));
  const cost=(o,m,stress=0)=>o.up+o.exit+Math.round((Math.min(m,o.promo)*o.monthly+Math.max(0,m-o.promo)*(o.promo?o.after:o.monthly))*(1+stress));
  const ranked=opts.map(o=>({name:o.name,value:cost(o,months)})).sort((a,b)=>a.value-b.value);
  sections.push(section('Custo total e orçamento',ranked.map(o=>'Opção '+o.name+' — '+money(o.value)+'; margem '+money(budget-o.value))),section('Antes de decidir',[ranked[0].value===ranked[1].value?'Existem opções empatadas no menor custo.':'A opção '+ranked[0].name+' tem o menor custo indicado; diferença para a seguinte: '+money(ranked[1].value-ranked[0].value)+'.','Confirme equivalência das condições, prazos, custos iniciais, promoção e saída; não é avaliação de mercado.']));
  if(premium){sections.push(section('Horizontes e cenários',[12,36,60,120].map(m=>m+' meses: '+opts.map(o=>o.name+' '+money(cost(o,m))).join(' · '))),section('Cenário adverso (+10% mensalidades)',opts.map(o=>'Opção '+o.name+' — '+money(cost(o,months,.1))+'; margem '+money(budget-cost(o,months,.1))+' (hipótese ilustrativa, não previsão).')));draft='Exmos. Senhores,\nEstou a comparar propostas para '+months+' meses. A opção mais económica dos valores introduzidos custa '+money(ranked[0].value)+'. Podem confirmar os serviços incluídos, preço após promoções, encargos e custos de saída e indicar a melhor proposta escrita?';}
 }else if(service==='itinerary'){
  const destination=str(data.destination),stay=str(data.stay),days=integer(data.days,14),budget=num(data.budget),mode=str(data.mode,15);
  if(!['walking','transit','driving','bicycling'].includes(mode)||!Array.isArray(data.stops)||!data.stops.length||data.stops.length>56)throw new HttpError(400,'invalid_input');
  const stops=data.stops.map(x=>str(x)),per=Math.ceil(stops.length/days);
  sections.push(section('Plano diário — '+destination,['Orçamento indicado para visitas e transportes: '+money(budget)+'; '+money(Math.round(budget/days))+'/dia.','Base: '+stay+'. A ordem é fornecida pelo utilizador, não otimizada automaticamente.']));
  for(let i=0;i<days;i++){const group=stops.slice(i*per,(i+1)*per);sections.push(section('Dia '+(i+1),group.length?group:['Dia livre.']));}
  sections.push(section('Antes de sair',['Confirme horários, acessibilidade, deslocações e condições de reserva.']));
  if(premium)sections.push(section('Cenário de reserva',['Com reserva ilustrativa de 10%: '+money(Math.round(budget*.9))+' para visitas e transportes; '+money(Math.round(budget*.1))+' para imprevistos.','Confirme seguro, franquias, condições do aluguer e cobranças de bagagem.']));
  return {tier,sections,draft,route:{destination,stay,days,mode,stops}};
 }else if(service==='scam'){
  if(!Array.isArray(data.signals)||data.signals.length>6)throw new HttpError(400,'invalid_input');
  const signals={urgency:'Pressão para decidir rapidamente: interrompa a conversa e confirme por canal independente.',codes:'Pedido de códigos ou credenciais: nunca partilhe; contacte o banco pelo número oficial.',link:'Ligação recebida: não abra; navegue diretamente para o serviço oficial.',payment:'Pedido de transferência ou sinal: confirme titularidade, identificação e condições escritas.',identity:'Identidade não confirmada: verifique a entidade sem usar contactos fornecidos pela mensagem.',remote:'Pedido de acesso remoto: não instale; se já instalou, desligue a ligação e contacte apoio técnico e banco.'};
  const selected=[...new Set(data.signals)];if(selected.some(x=>!Object.hasOwn(signals,x)))throw new HttpError(400,'invalid_input');
  sections.push(section('Verificações dirigidas',selected.length?selected.map(k=>signals[k]):['Não assinalou sinais. Isto não confirma que a transação seja segura.']),section('Provas a preservar',['Guarde mensagens, datas, comprovativos e contactos, sem divulgar credenciais. Contacte as autoridades e banco pelos canais oficiais.']));
  if(premium){sections.push(section('Plano de seguimento',['Organize os acontecimentos por ordem cronológica, separe factos de suspeitas e registe cada contacto oficial.','Se já pagou, solicite ao banco informação sobre medidas disponíveis e registe a resposta.']));draft='Comunico uma situação suspeita. Data: [data]. Canal: [canal]. Factos observados: [factos]. Montante, se aplicável: [valor]. Tenho os comprovativos disponíveis e solicito orientação sobre os próximos passos.';}
 }else if(service==='contract'){
  if(!Array.isArray(data.missing)||data.missing.length>20)throw new HttpError(400,'invalid_input');
  const missing=data.missing.map(x=>str(x,200));
  sections.push(section('Condições por confirmar',missing.length?missing:['Todos os elementos da lista foram assinalados. Confirme a versão final.']),section('Antes de assinar',['Obtenha confirmação escrita de cada ponto em falta. Guarde a proposta, versão final e anexos.','Não presuma que uma cláusula é inválida sem análise do documento.']));
  if(premium)draft='Exmos. Senhores,\nAntes de aceitar a proposta, agradeço confirmação escrita dos seguintes pontos:\n'+missing.map(x=>'• '+x).join('\n')+'\nPeço a versão final e os anexos aplicáveis. Obrigado.';
 }else if(service==='auto'){
  const budget=num(data.budget),other=num(data.other),risk=num(data.risk),ask=num(data.ask),max=budget-other-risk,gap=ask-max;
  sections.push(section('Orçamento discriminado',['Orçamento: '+money(budget),'Outros encargos: '+money(other),'Reserva: '+money(risk),'Preço pedido: '+money(ask),'Margem após compra: '+money(max-ask)]),section('Antes de pagar',['Confirme preço final, documentos e condições do sinal. Não é uma avaliação de mercado.']));
  if(premium){sections.push(section('Objetivo de negociação',[max<0?'Não há margem no orçamento.':gap>0?'Redução mínima de '+money(gap)+' para preservar a reserva.':'A proposta cabe no cenário indicado. Confirme os encargos.']));if(max>=0)draft='Olá, estou interessado no veículo. Considerando os custos adicionais e reserva, o meu limite para o preço é '+money(max)+'. Pode confirmar o preço final, historial e condições do sinal por escrito? Obrigado.';}
 }else if(service==='complaint'){
  const kind=str(data.kind,30),amount=num(data.amount),evidence=data.evidence===true;
  const cases={billing:'cobrança',service:'serviço não prestado',delivery:'entrega',guarantee:'garantia',cancel:'cancelamento'};
  if(!Object.hasOwn(cases,kind))throw new HttpError(400,'invalid_input');
  sections.push(section('Preparar o processo',['Assunto: '+cases[kind]+'. Montante indicado: '+money(amount)+'.',evidence?'Confirme se os comprovativos identificam o fornecedor, data e condições.':'Reúna contrato, recibo, comunicação e resposta anterior, se existirem.','Peça resposta escrita, guarde prova de envio e confirme prazos e entidade competente nas fontes oficiais.']));
  draft='Exmos. Senhores,\nSolicito esclarecimento e resolução da situação relativa a '+cases[kind]+', no montante indicado de '+money(amount)+'. Descrição e datas: [preencher]. Solicito [correção/reembolso/outra solução adequada], se aplicável, e resposta escrita. Junto os comprovativos disponíveis.\nCom os melhores cumprimentos';
  if(premium)sections.push(section('Estratégia de seguimento',['Registe data de envio e resposta; se a resposta for insuficiente, identifique o ponto concreto em falta.','Preserve uma cronologia com documento, data e facto comprovado. Consulte Livro de Reclamações e centro de arbitragem competente; não presuma direito automático a reembolso.']));
 }else throw new HttpError(400,'invalid_input');
 return {tier,sections,draft,notice:'Resultado baseado nos dados introduzidos. Não certifica direitos, fraude, preços de mercado nem resultados futuros.'};
}

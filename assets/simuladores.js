const eur = new Intl.NumberFormat("pt-PT", {style:"currency",currency:"EUR"});
const pct = new Intl.NumberFormat("pt-PT",{style:"percent",maximumFractionDigits:1});
const money = x => eur.format(Math.round(x*100)/100 || 0);
const amount = x => Math.round(x*100)/100;
const cents = x => Math.round(x*100);
const row = (label,value) => [label,typeof value === "number" ? money(value) : value];
const comparison = (difference,positive,negative) => difference > 0 ? ["good",positive] : difference < 0 ? ["bad",negative] : ["neutral","Custos equivalentes"];
function result(tone,status,value,breakdown,advice) { return {tone,status,value:money(value),breakdown,advice}; }

export function calculate(id,v) {
  const required={importacao:['abroad','local'],automovel:['fuel','fixed','other'],subscricoes:['total'],energia:['current','alternative'],aumentos:['current','percent'],fidelizacao:['current','alternative','months','fee']};
  const optional={importacao:['extras'],subscricoes:['cancel']};
  if(!Object.hasOwn(required,id))throw new Error('Simulador não encontrado.');
  if(required[id].some(k=>!Number.isFinite(v[k])||v[k]<0||v[k]>1e8)|| (optional[id]||[]).some(k=>v[k]!=null&&(!Number.isFinite(v[k])||v[k]<0||v[k]>1e8)))throw new Error('Introduza valores válidos e não negativos.');
  if(id==='fidelizacao'&&(!Number.isInteger(v.months)||v.months<1||v.months>120))throw new Error('Indique 1 a 120 meses.');
  v={...v};for(const k of [...required[id],...(optional[id]||[])])if(k!=='months'&&k!=='percent'&&v[k]!=null)v[k]=cents(v[k])/100;

  switch(id) {
    case "importacao": {
      const {abroad,local,extras} = v;
      if(!(abroad>0 && local>0)) throw new Error("Introduza os dois preços de compra.");
      const gap=amount(local-abroad);
      const reserve=amount(local*.05);
      const target=amount(gap-reserve);
      const base=[row("Preço em Portugal",local),row("Margem prudencial de 5%",reserve),row("Limite recomendado para encargos",Math.max(0,target))];
      if(extras==null) {
        const advice=target>0
          ? ["Peça um orçamento completo de transporte, impostos e legalização. Para guardar a margem indicada, tente manter esse orçamento abaixo de "+money(target)+".","Se ultrapassar "+money(gap)+", importar fica mais caro do que comprar em Portugal.","Confirme que os dois carros têm versão, idade, quilometragem, estado e garantia comparáveis."]
          : ["Mesmo antes de somar os encargos, a diferença de preço é insuficiente para a margem prudencial. Procure outro anúncio ou negoceie o preço.","Confirme os impostos e despesas antes de pagar qualquer sinal."];
        return result("neutral","Ainda falta confirmar os encargos",gap,[row("Diferença de preço antes dos encargos",gap),...base],advice);
      }
      const total=amount(abroad+extras), saving=amount(local-total), afterReserve=amount(saving-reserve);
      const ceiling=amount(local-extras-reserve);
      const tone=saving<0?"bad":saving>0&&afterReserve>=0?"good":"neutral";
      const status=saving<0?"Não compensa pelos valores introduzidos":saving===0?"Custa o mesmo que comprar em Portugal":afterReserve>=0?"Pode compensar, se confirmar os custos":"Poupança pequena: vale a pena negociar";
      const advice=saving>0&&afterReserve>=0
        ? ["O custo estimado fica abaixo do preço em Portugal, mesmo reservando 5% para surpresas. Confirme o orçamento completo e o estado do carro antes de avançar.","Peça ao vendedor documentação e histórico, incluindo o VIN. Não pague um sinal sem validar o anúncio e o vendedor."]
        : [ceiling>0?"Negocie o preço de compra para "+money(ceiling)+" ou menos, para preservar a margem prudencial.":"Mesmo um preço de compra muito baixo não preservaria a margem pretendida com estes encargos; procure outra opção.","Se não conseguir melhor preço, compare com um veículo já legalizado em Portugal, incluindo garantia e estado."];
      advice.push("Os 5% são uma regra de prudência ilustrativa do Transparent.bond, não uma taxa oficial nem garantia de que cubra imprevistos.");
      return result(tone,status,saving,[row("Custo total importado",total),row("Diferença face a Portugal",pct.format(saving/local)),row("Margem prudencial de 5%",reserve),row("Poupança após essa margem",afterReserve),row("Preço máximo recomendado no estrangeiro",Math.max(0,ceiling))],advice);
    }
    case "automovel": {
      const monthly=v.fuel+v.other+v.fixed/12, total=amount(monthly*12);
      return result("neutral","Custo anual estimado",total,[row("Média por mês",monthly),row("Combustível por ano",v.fuel*12),row("Custos fixos anuais",v.fixed)],[total===0?"Confirme se incluiu todos os custos reais.":"Reserve aproximadamente "+money(monthly)+" por mês para as despesas indicadas.","Compare o mesmo nível de cobertura do seguro e mantenha uma reserva para reparações; não adie manutenção essencial."]);
    }
    case "subscricoes": {
      const cancel=v.cancel??0;if(cancel>v.total)throw new Error("As mensalidades a cancelar não podem superar o total.");
      return result("neutral","Despesas de subscrições por ano",v.total*12,[row("Total mensal",v.total),row("Poupança anual se cancelar",cancel*12),row("Novo total anual",(v.total-cancel)*12)],[cancel>0?"Identifique os serviços a cancelar e confirme as condições e a próxima cobrança.":"Consulte os pagamentos recorrentes dos últimos meses e escolha os serviços que já não utiliza.","Confirme a desativação da renovação automática e guarde o comprovativo do cancelamento."]);
    }
    case "energia": {
      const diff=amount((v.current-v.alternative)*12);
      const [tone,status]=comparison(diff,"A nova proposta pode ser mais económica","A nova proposta fica mais cara");
      return result(tone,status,diff,[row("Custo anual atual",v.current*12),row("Custo anual na nova proposta",v.alternative*12),row("Diferença mensal",v.current-v.alternative)],[diff>0?"Peça uma proposta escrita e verifique se mantém a poupança após a promoção.":"Compare outras propostas antes de mudar.","Confirme consumo, potência contratada, impostos, encargos fixos e possíveis condições de fidelização."]);
    }
    case "aumentos": {
      const delta=v.current*v.percent/100, next=v.current+delta;
      return result(delta>0?"bad":"neutral", "Acréscimo estimado em 12 meses",delta*12,[row("Nova mensalidade",next),row("Aumento mensal",delta)],[delta>0?"Peça a justificação do aumento e confirme a cláusula de atualização, o aviso e a data de aplicação.":"Não há acréscimo com os valores indicados.","Compare propostas e confirme quais são as opções contratuais disponíveis antes de decidir."]);
    }
    case "fidelizacao": {
      const monthlySaving=cents(v.current)-cents(v.alternative),fee=cents(v.fee),stay=cents(v.current)*v.months/100,change=(cents(v.alternative)*v.months+fee)/100,diff=(monthlySaving*v.months-fee)/100;
      const [tone,status]=comparison(diff,"Mudar pode compensar neste período","Manter é mais barato neste período");
      const breakEven=monthlySaving>0?Math.ceil(fee/monthlySaving):null;
      return result(tone,status,diff,[row("Manter o contrato",stay),row("Mudar agora",change),row("Recuperar os encargos",fee===0?'Sem encargos de mudança':breakEven===null?'Sem poupança mensal':breakEven+' meses'+(breakEven>v.months?' (fora do período indicado)':''))],[diff>0?"Confirme por escrito a penalização e todos os encargos de mudança antes de cancelar.":"Considere negociar com o operador ou aguardar pelo fim da fidelização.","Confirme se o novo preço é promocional e se existe um novo período de fidelização."]);
    }
    default: throw new Error("Simulador não encontrado.");
  }
}

function render(form,data) {
  const box=form.querySelector(".sim-result");
  box.dataset.tone=data.tone;
  box.querySelector(".sim-status").textContent=data.status;
  const isImport=form.dataset.calc==="importacao";
  const valueLabels={automovel:"Custo anual",subscricoes:"Custo anual",energia:"Poupança anual (negativo = custo adicional)",aumentos:"Custo adicional anual",fidelizacao:"Poupança no período (negativo = custo adicional)"};
  box.querySelector(".sim-value-label").textContent=isImport?(form.elements.extras.value===""?"Diferença antes dos encargos":"Poupança estimada (negativo = custo adicional)"):valueLabels[form.dataset.calc];
  box.querySelector(".sim-value").textContent=data.value;
  const dl=box.querySelector(".sim-breakdown"); dl.replaceChildren(...data.breakdown.map(([label,value])=>{
    const div=document.createElement("div"),dt=document.createElement("dt"),dd=document.createElement("dd");
    dt.textContent=label;dd.textContent=value;div.append(dt,dd);return div;
  }));
  box.querySelector(".sim-advice").replaceChildren(...data.advice.map(advice=>{const li=document.createElement("li");li.textContent=advice;return li;}));
  box.hidden=false;box.focus({preventScroll:true});box.scrollIntoView({block:"nearest"});
}

function install(form) {
  const error=document.createElement("p");error.className="sim-error";error.setAttribute("role","alert");error.hidden=true;form.querySelector(".sim-result").before(error);
  form.addEventListener("input",()=>{form.querySelector(".sim-result").hidden=true;error.hidden=true;});
  form.addEventListener("submit",event=>{
    event.preventDefault();
    if(!form.reportValidity())return;
    const values=Object.fromEntries(Array.from(form.querySelectorAll("input"),i=>[i.name,i.value===""?null:i.valueAsNumber]));
    try {render(form,calculate(form.dataset.calc,values));error.hidden=true;document.dispatchEvent(new CustomEvent('transparent:metric',{detail:'resource_used'}));} catch(e) {form.querySelector(".sim-result").hidden=true;error.textContent=e.message;error.hidden=false;}
  });
}
if(typeof document!=="undefined")document.querySelectorAll("form[data-calc]").forEach(install);

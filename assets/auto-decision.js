// All currency values are integer cents. This is a decision aid, not a tax calculation.
export function importDecision({price,pt,min,max,incomplete=false,unknownTax=false,historical=false}) {
 if (![price,pt,min,max].every(Number.isSafeInteger)||price<0||pt<0||min<price||max<min) throw Error('Valores de comparação inválidos.')
 if (!price||!pt) return {state:'info',title:'Antes de decidir',rows:[],advice:['Compare com um carro equivalente já legalizado em Portugal (versão, idade, quilometragem, estado e garantia).','Peça ao vendedor o VIN, a matrícula estrangeira e o COC. Confirme impostos e custos de transporte antes de dar sinal.']}
 const reserve=Math.round(pt*.05),gap=pt-price
 if(historical)return {state:'pending',title:'Referência histórica de 2026 — confirme os valores atuais',rows:[['Diferença antes dos encargos',gap]],advice:['Não use uma tabela fiscal histórica para decidir uma compra atual. Obtenha um orçamento confirmado para o ano aplicável e introduza o ISV manualmente.']}
 if (unknownTax) return {state:'pending',title:'Ainda não é possível concluir se compensa',rows:[['Diferença antes dos encargos',gap],['Limite recomendado para todos os encargos',Math.max(0,gap-reserve)]],advice:['Confirme o CO₂ e o ciclo no COC. Os cenários apresentados não são uma estimativa do seu carro.','Peça um orçamento de impostos e transporte; não avance só com o preço do anúncio.']}
 const saving=pt-max,ceiling=pt-(max-price)-reserve
 const rows=[[incomplete?'Total parcial (cenário mais caro)':'Total estimado (cenário mais caro)',max],['Diferença a favor da importação',saving],['Margem prudencial (5% do preço em Portugal)',reserve],[incomplete?'Teto provisório de compra, antes de custos por apurar':'Preço máximo recomendado de compra',Math.max(0,ceiling)]]
 if (incomplete) {
  return {state:'pending',title:'Faltam despesas para uma decisão final',rows:[...rows,['Limite para despesas ainda por apurar',Math.max(0,saving-reserve)]],advice:[saving<=0?'A estimativa já iguala ou supera o preço em Portugal, mesmo antes dos custos em falta. Procure outro anúncio ou negoceie.':'Confirme todos os valores em falta; para guardar a margem sugerida, não ultrapasse o limite de despesas ainda por apurar.']}
 }
 if(saving>=reserve && saving>0) return {state:'good',title:'Pode compensar importar',rows,advice:['Mesmo no cenário mais caro estimado, sobra uma margem face ao preço em Portugal. Confirme o orçamento, a documentação e o estado do carro antes de avançar.']}
 if(saving<=0) return {state:'bad',title:pt<min?'Comprar em Portugal parece mais barato':'Importar não dá poupança segura',rows,advice:[ceiling>0?'Negoceie até ao preço máximo recomendado ou procure outro anúncio.':'Com estes encargos, procure uma alternativa já legalizada em Portugal.']}
 return {state:'pending',title:'Poupança reduzida: negoceie antes de avançar',rows,advice:['A diferença é inferior à margem prudencial. Tente baixar o preço de compra até ao limite recomendado e obtenha orçamento escrito.']}
}

// Only compare complete simulations, using non-overlapping cost intervals.
export function compareCars(cars){
 const complete=cars.filter(c=>c.complete&&Number.isSafeInteger(c.min)&&Number.isSafeInteger(c.max)&&c.min>=0&&c.max>=c.min);
 if(cars.length<2)return {state:'info',count:complete.length};
 if(complete.length<2)return {state:'pending',count:complete.length};
 const candidate=complete.reduce((a,b)=>a.max<b.max?a:b);
 const rivals=complete.filter(c=>c!==candidate),nearest=Math.min(...rivals.map(c=>c.min));
 if(candidate.max<nearest)return {state:'clear',count:complete.length,name:candidate.name,gap:nearest-candidate.max};
 return {state:'overlap',count:complete.length};
}

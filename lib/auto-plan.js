// Server-only content: released after verification of the delivered paid report.
// Sources confirmed 30/12/2026; no document, vehicle identifier or cost is stored.
const at='https://www.portaldasfinancas.gov.pt/pt/ES/menu.action?pai=5031&segId=ES';
const gov='https://www.gov.pt/servicos/pedir-atribuicao-de-matricula-para-um-veiculo';
const stages=[
 {title:'Antes de pagar ao vendedor',items:['Confirme se o VIN e a matrícula correspondem aos documentos.','Peça fatura ou declaração de venda, certificado de matrícula e COC ou documentação técnica equivalente.','Obtenha um orçamento escrito para transporte, impostos e restantes encargos.'],source:gov},
 {title:'Preparar a entrada em Portugal',items:['Confirme os requisitos de homologação e inspeção com o IMT.','Guarde o comprovativo de transporte, se aplicável, e a data de entrada.','Confirme a origem, o regime fiscal e a eventual necessidade de documentos adicionais.'],source:gov},
 {title:'Regularização fiscal',items:['Se aplicável, apresente a DAV no Portal das Finanças até 20 dias úteis após a entrada em Portugal.','Confirme o valor e a data-limite indicados na notificação de liquidação do ISV.','Guarde os comprovativos de entrega e pagamento.'],source:at},
 {title:'Matrícula, registo e utilização',items:['Confirme a atribuição de matrícula junto do IMT e a documentação necessária.','Trate do registo de propriedade, chapas e seguro antes de utilizar o veículo nas condições aplicáveis.','Confirme o IUC e outros custos recorrentes; não estão incluídos na estimativa.'],source:gov}
];
export function buildAutoPlan(tier){
 if(!['standard','premium'].includes(tier))throw Error('paid_required');
 return {tier,stages,notice:'Percurso indicativo para uma compra/importação. Confirme o regime concreto e os requisitos com a AT e o IMT. Não é uma certificação nem substitui a legalização.',...(tier==='premium'?{negotiation:'Agradeço confirmação por escrito do preço final, do VIN, da primeira matrícula, da documentação técnica disponível e de todos os encargos incluídos. Antes de avançar, pretendo confirmar o custo de transporte, legalização e eventuais condições do sinal. A minha oferta será de [valor], condicionada à confirmação documental e à inspeção independente.'}:{})};
}

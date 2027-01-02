import {serviceReview} from '../lib/service-review.js';
import {checkOrigin} from '../lib/space-db.js';
import {verifiedReview,currentAccess,clearReview} from '../lib/plan-access.js';
import {buildAutoPlan} from '../lib/auto-plan.js';
import {promotionConfig} from '../lib/promotions.js';
import {setup,assertConfigured,checkoutEnabled,respondError,post,protectApi} from '../lib/server.js';
import {assistantStatus,assist} from '../lib/workspace-assistant.js';
const models=[
 ['Reclamação sobre o serviço','Apresento uma reclamação pelos factos abaixo descritos.','Peço a correção do problema e uma resposta por escrito.','Indique as datas, o serviço em causa e as tentativas de resolução.'],
 ['Contestação de cobrança','Venho contestar a cobrança indicada, que não reconheço.','Solicito o detalhe e o fundamento da cobrança e, em caso de erro, a sua correção e a devolução do montante pago em excesso.','Indique a data, o montante e a descrição da cobrança.'],
 ['Pedido de reembolso','Solicito o reembolso do valor pago pelos motivos abaixo descritos.','Peço a devolução do valor pelo meio de pagamento original e a confirmação da data prevista.','Identifique a compra, o valor e o motivo do pedido.'],
 ['Cancelamento de subscrição','Comunico a intenção de cancelar a subscrição identificada e de impedir a sua renovação.','Peço a confirmação por escrito da data de cessação e a discriminação de eventuais valores pendentes.','Este modelo solicita o cancelamento. Verifique o prazo de aviso prévio e os encargos antes de o enviar.']
]
const info={
 move:'Mudei de residência. Peço que confirmem por escrito a disponibilidade do serviço na nova morada [morada], incluindo as características e o preço de qualquer alternativa.',
 fault:'Comunico a indisponibilidade de [serviço] desde [data e hora]. Solicito a reposição do serviço, o registo da ocorrência e a verificação de créditos e do reembolso de despesas de participação aplicáveis.',
 price:'Recebi uma alteração de preço. Solicito a identificação da cláusula aplicável, o detalhe do cálculo e a confirmação dos prazos e direitos de resolução.',
 end:'Pretendo saber como evitar a continuação do serviço após o fim da fidelização.',switch:'Estou a avaliar a mudança de operadora.'
};
const common='Peço a confirmação do fim da fidelização, da data possível de cessação e dos eventuais encargos discriminados e fundamentados.';
const special={
 move:'Por mudança da minha residência permanente para [nova morada], onde não é possível assegurar o serviço contratado nem um equivalente em características e preço, comunico a resolução ao abrigo do art. 133.º da Lei das Comunicações Eletrónicas, com efeitos em {data}. Junto prova da nova residência e observo pelo menos 30 dias de pré-aviso.',
 fault:'Comuniquei a indisponibilidade de [serviço] em [data e hora], referência [número]. A falha não me é imputável e prolongou-se por mais de 15 dias após a comunicação. Comunico a resolução sem custos ao abrigo do art. 129.º, n.º 5, da Lei das Comunicações Eletrónicas e solicito os créditos devidos.',
 price:'Não aceito a alteração das condições contratuais [descrever], notificada em [data]. Estando dentro do prazo de 30 dias e não se verificando as exceções legais, comunico a resolução ao abrigo do art. 135.º da Lei das Comunicações Eletrónicas.'
 } ;
const letters={models,info,common,special,
 stop:"Venho denunciar o contrato indicado com efeitos em {data}, respeitando o pré-aviso aplicável. Se não for possível essa data, informem-me da primeira data disponível e do fundamento.",
 end:" Solicito que não sejam cobrados encargos de fidelização.",
 request:" Este pedido é apenas informativo e não autoriza a desativação do serviço."};

async function sendLetters(req,res){
 if(req.method!=='GET')return res.status(405).json({error:'method_not_allowed'});
 try{
  const review=await verifiedReview(req);
  if(!['standard','premium'].includes(review.tier))return res.status(402).json({error:'paid_required'});
  return res.status(200).json(letters);
 }catch(e){return respondError(res,e)}
}
export default function handler(req,res){setup(res);
 if(process.env.VERCEL_ENV==='preview'){
  if(req.query?.workspace==='travel-esim')return import('../lib/travel-esim.js').then(m=>m.default(req,res));
  if(req.query?.workspace==='travel-checkout')return import('../lib/travel-checkout.js').then(m=>m.default(req,res));
  if(req.query?.workspace==='travel-planner')return import('../lib/travel-planner-api.js').then(m=>m.default(req,res));
  if(req.query?.workspace==='travel-fares')return import('../lib/travel-fares.js').then(m=>m.default(req,res));
 }
 if(typeof req.query?.workspace==='string' && ['travel-esim','travel-checkout','travel-planner','travel-fares'].includes(req.query.workspace))return res.status(503).json({error:'configuration_missing',message:'Travel service not yet activated.'});
 if(req.query?.workspace==='service-review'){
  return (async()=>{try{checkOrigin(req);const body=post(req,res);await protectApi(req,'payment');const review=await verifiedReview(req);return res.status(200).json(serviceReview(review.tier,body.service,body.data))}catch(e){return respondError(res,e)}})();
 }
 if(req.query?.workspace==='auto-plan'){
  if(req.method!=='GET')return res.status(405).json({error:'method_not_allowed'});
  return verifiedReview(req).then(review=>res.status(200).json(buildAutoPlan(review.tier))).catch(e=>respondError(res,e));
 }
 if(req.query?.workspace==='auto'){
  if(req.method!=='GET')return res.status(405).json({error:'method_not_allowed'});
  return verifiedReview(req).then(review=>{
   if(!['standard','premium'].includes(review.tier))return res.status(402).json({error:'paid_required'});
   return res.status(200).json({
  "flags": [
    [
      "\\b(sinal|adiantamento|reserva|deposito|transferencia antecipada)\\b",
      "O texto menciona pagamento ou reserva. Antes de transferir, confirme o veículo, a identidade do vendedor e as condições escritas do sinal."
    ],
    [
      "urgente|so hoje|ate hoje|primeiro a pagar",
      "Há linguagem de urgência. Peça tempo para uma inspeção independente."
    ],
    [
      "financiamento|prestacao|mensalidade|/mes|retoma",
      "O preço depende de crédito ou retoma? Peça o preço a pronto e o total a pagar em cada opção."
    ],
    [
      "nao (aceito|permito|aceita|permite).{0,26}(teste|ensaio|inspecao|mecanico)|sem (visita|ensaio)",
      "Há uma possível limitação à visita. Confirme se pode levar o veículo a uma oficina da sua escolha."
    ],
    [
      "acidente|sinistro|pintura|batido|repara[cd]|avaria|motor trocado",
      "Confirme por escrito as referências a danos, avarias ou intervenções, mesmo quando o vendedor afirma que não ocorreram. Peça faturas."
    ],
    [
      "importad|matricula estrangeira|por legalizar",
      "Confirme se o preço já inclui a legalização, a matrícula portuguesa e o ISV."
    ],
    [
      "correia|distribuicao|embraiagem|turbo|filtro de particulas",
      "Peça data, quilometragem e comprovativos das intervenções mencionadas."
    ],
    [
      "eletrico|bateria|hibrido",
      "Peça um relatório do estado da bateria e confirme a garantia e eventuais contratos de aluguer."
    ],
    [
      "\\bnacional\\b.*\\bimportad[oa]\\b|\\bimportad[oa]\\b.*\\bnacional\\b",
      "O texto menciona origem nacional e importação. Qual foi o país da primeira matrícula?"
    ]
  ],
  "fields": [
    [
      "\\b(?:19|20)\\d{2}\\b",
      "Quando foi a primeira matrícula? Peça uma confirmação documental."
    ],
    [
      "gasolina|diesel|gasoleo|eletric|hibrid|gpl",
      "Qual é a motorização exata e o combustível?"
    ],
    [
      "\\bvin\\b|chassis|quadro",
      "Pode confirmar o número de quadro no veículo e nos documentos durante a visita?"
    ],
    [
      "revisoes|revisao|manutencao|livro de servico",
      "Há histórico de manutenção com datas e faturas?"
    ],
    [
      "inspecao|\\bipo\\b",
      "Pode mostrar o relatório da última inspeção, se aplicável?"
    ],
    [
      "garantia",
      "Quem vende o veículo e que garantia está documentada?"
    ],
    [
      "proprietario|penhora|reserva de propriedade|encargos",
      "Quem é o proprietário registado e existem encargos pendentes?"
    ]
  ]
});
  }).catch(e=>respondError(res,e));
 }
 if(req.query?.workspace==='letters')return sendLetters(req,res);
 if(['account','callback','cron'].includes(req.query?.workspace))return import('../lib/space-api.js').then(m=>m.default(req,res));
 if(req.query?.workspace==='access'){
  try{
   if(req.method==='GET')return res.status(200).json(currentAccess(req));
   if(req.method==='POST'&&post(req,res).action==='forget')return res.status(200).json(clearReview(req,res));
   return res.status(405).json({error:'method_not_allowed'});
  }catch(e){return respondError(res,e)}
 }
 if(req.query?.workspace==='assistant'){
  if(req.method==='GET')return assistantStatus(req,res);
  if(req.method==='POST')return assist(req,res);
 }
 if(req.method!=='GET')return res.status(405).json({error:'method_not_allowed'});let paidAvailable=false;try{assertConfigured();paidAvailable=checkoutEnabled();}catch{}return res.status(200).json({paidAvailable,...(paidAvailable&&Object.keys(promotionConfig()).length?{promotionsAvailable:true}:{}),...(process.env.VERCEL_ENV==='preview'&&paidAvailable?{testMode:true}:{})});}


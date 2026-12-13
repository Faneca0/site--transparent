export const legalCopy=Object.freeze({
  betaPrivacy:["A extração é feita no navegador. Na pré-análise local não enviamos o contrato à OpenAI. Na análise automatizada, baseada em inteligência artificial, o texto é enviado à OpenAI mediante a autorização do utilizador para gerar o relatório e responder às perguntas. O texto e a chave de acesso ficam temporariamente na sessão deste navegador e são removidos após a análise. Não guardamos contratos, relatórios ou perguntas na nossa base de dados. Na campanha de experimentação gratuita anterior, os identificadores técnicos derivados da chave e do texto, os contadores e a modalidade expiram após 14 dias. A campanha terminou e não envolveu cobranças nem envio de dados à Stripe. Os fornecedores podem conservar dados conforme as respetivas condições. Remova dados pessoais desnecessários.","Extraction takes place in the browser. Local screening does not send the contract to OpenAI. For automated analysis, based on artificial intelligence, text is sent to OpenAI with user authorisation to generate the report and answer questions. Text and the access key are temporarily kept in this browser session and removed after analysis. We do not store contracts, reports or questions in our database. Technical identifiers derived from the access key and text, counters and plan from the former free trial expire after 14 days. The campaign has ended and involved no charges or data transmission to Stripe. Providers may retain data under their own terms. Remove unnecessary personal data.","La extracción se realiza en el navegador. El preanálisis local no envía el contrato a OpenAI. En el análisis automatizado, basado en inteligencia artificial, se envía el texto a OpenAI con autorización del usuario para generar el informe y responder a preguntas. El texto y la clave de acceso se mantienen temporalmente en esta sesión del navegador y se eliminan después del análisis. No guardamos contratos, informes ni preguntas en nuestra base de datos. Los identificadores técnicos derivados de la clave y del texto, contadores y modalidad de la campaña gratuita anterior caducan tras 14 días. La campaña ha finalizado y no implicó cobros ni envío de datos a Stripe. Los proveedores pueden conservar datos según sus condiciones. Elimine los datos personales innecesarios."],
  betaTerms:["A campanha de experimentação gratuita terminou. A pré-análise local mantém-se gratuita. Consulte a disponibilidade e o preço das modalidades Completa e Premium no preçário antes de iniciar uma análise.","The free trial campaign has ended. Local screening remains free. Check availability and the prices of Complete and Premium on the pricing page before starting an analysis.","La campaña de prueba gratuita ha finalizado. El preanálisis local sigue siendo gratuito. Consulte la disponibilidad y los precios de Completa y Premium antes de iniciar un análisis."],
  betaTitle:["Disponibilidade das modalidades","Plan availability","Disponibilidad de las modalidades"],
  operationsTitle:['Monitorização técnica','Technical monitoring','Monitorización técnica'],
  operationsBody:['Quando ativada, a monitorização regista contagens agregadas de operações, categorias de falha e duração. Não inclui identificadores de pagamentos, endereços IP, contratos, relatórios ou mensagens de erro livres. Estes contadores expiram após oito dias.','When enabled, monitoring records aggregate operation counts, failure categories and duration. It does not include payment identifiers, IP addresses, contracts, reports or free-form error messages. These counters expire after eight days.','Cuando está activada, la monitorización registra recuentos agregados de operaciones, categorías de fallo y duración. No incluye identificadores de pago, direcciones IP, contratos, informes ni mensajes de error libres. Estos contadores caducan tras ocho días.'],
  "withdrawalTitle": [
    "Pedido de livre resolução e apoio",
    "Withdrawal and support",
    "Desistimiento y asistencia"
  ],
  "withdrawalBody": [
    "O pedido de início imediato da análise não elimina, por si só, todos os direitos de reembolso. Para exercer um direito ou comunicar uma falha, utilize o contacto do prestador identificado nesta página, quando disponível. Identifique a encomenda pela referência do comprovativo de pagamento; não envie o contrato analisado, dados do cartão ou a chave privada de acesso.",
    "Requesting immediate analysis does not, by itself, remove all refund rights. To exercise a right or report a failure, use the provider contact shown on this page when available. Identify the order using the payment receipt reference; do not send the analysed contract, card details or private access key.",
    "Solicitar el inicio inmediato del análisis no elimina, por sí solo, todos los derechos de reembolso. Para ejercer un derecho o comunicar una incidencia, utilice el contacto del prestador indicado en esta página cuando esté disponible. Identifique el pedido con la referencia del justificante de pago; no envíe el contrato analizado, datos de tarjeta ni la clave privada de acceso."
  ],
  "withdrawalModel": [
    "Descarregar modelo facultativo de declaração de livre resolução (TXT)",
    "Download optional withdrawal declaration template (Portuguese TXT)",
    "Descargar modelo facultativo de declaración de desistimiento (TXT en portugués)"
  ],
  "withdrawalLaw": [
    "Informação legal oficial",
    "Official legal information (Portugal)",
    "Información jurídica oficial (Portugal)"
  ],
  "receiptNote": [
    "O comprovativo de pagamento da Stripe não substitui, por si só, a fatura fiscal nem a confirmação contratual exigível.",
    "A Stripe payment receipt does not, by itself, replace a tax invoice or any required contract confirmation.",
    "El justificante de pago de Stripe no sustituye, por sí solo, la factura fiscal ni la confirmación contractual exigible."
  ],
  "providersTitle": [
    "Fornecedores e pedidos de privacidade",
    "Providers and privacy requests",
    "Proveedores y solicitudes de privacidad"
  ],
  "providersBody": [
    "A infraestrutura utiliza Vercel, Redis/Upstash, Stripe e OpenAI. Quando ativada a confirmação de compra por email, a Resend recebe o endereço de email do comprador e informação resumida sobre a compra para entregar essa comunicação. Não recebe o contrato ou o relatório para esse efeito. As bibliotecas de extração de PDF e OCR podem ser obtidas de fornecedores externos; a leitura ocorre no navegador. Os contratos não são enviados aos sites de legislação. Os limites de segurança adicionais utilizam identificadores derivados por HMAC com validade de dez minutos. Os registos técnicos de pagamento e de utilização têm prazos próprios.",
    "The infrastructure uses Vercel, Redis/Upstash, Stripe and OpenAI. When purchase confirmation emails are enabled, Resend receives the buyer’s email address and a purchase summary to deliver that message, not the contract or report. PDF and OCR libraries may be obtained from external providers; extraction takes place in the browser. Contracts are not sent to legislation websites. Additional security limits use HMAC-derived identifiers valid for ten minutes. Technical payment and usage records have separate retention periods.",
    "La infraestructura utiliza Vercel, Redis/Upstash, Stripe y OpenAI. Cuando se activa la confirmación de compra por correo electrónico, Resend recibe la dirección del comprador y un resumen de la compra para entregar el mensaje, no el contrato ni el informe. Las bibliotecas de PDF y OCR pueden proceder de proveedores externos; la extracción se realiza en el navegador. Los contratos no se envían a los sitios de legislación. Los límites de seguridad adicionales usan identificadores derivados mediante HMAC con una validez de diez minutos. Los registros técnicos de pago y uso tienen plazos de conservación propios."
  ],
  "privacyContact": [
    "Os pedidos de privacidade podem ser enviados ao contacto do responsável indicado nesta página quando disponível. Não inclua o contrato nem credenciais num pedido inicial. Pode apresentar reclamação à",
    "Privacy requests may be sent to the controller contact shown on this page when available. Do not include contracts or credentials in an initial request. You may lodge a complaint with the",
    "Las solicitudes de privacidad pueden enviarse al contacto del responsable indicado en esta página cuando esté disponible. No incluya contratos ni credenciales en una solicitud inicial. Puede presentar una reclamación ante la"
  ]
});
export function legalText(lang,key){const row=legalCopy[key];return Array.isArray(row)?row[lang==='en'?1:lang==='es'?2:0]:'';}
export function renderLegal(lang,root=document){for(const node of root.querySelectorAll('[data-legal]')){const value=legalText(lang,node.dataset.legal);if(value)node.textContent=value;}}

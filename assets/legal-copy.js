export const legalCopy=Object.freeze({
  betaPrivacy:["A extração é feita no navegador. Na pré-análise local não enviamos o contrato à OpenAI. Na análise por IA, paga ou disponibilizada gratuitamente em beta, o texto é enviado à OpenAI mediante a autorização do utilizador para gerar o relatório e responder às perguntas. O texto e a chave de acesso ficam temporariamente na sessão deste navegador, e são removidos após a análise. Não guardamos contratos, relatórios ou perguntas na nossa base de dados. Na beta, os identificadores técnicos derivados da chave e do texto, os contadores e a modalidade expiram após 14 dias; o direito a perguntas expira em 24 horas ou no fim da beta. Não há pagamento nem envio de dados à Stripe na beta. Os fornecedores podem conservar dados conforme as respetivas condições. Remova dados pessoais desnecessários.","Extraction takes place in the browser. Local screening does not send the contract to OpenAI. For AI analysis, paid or available free during beta, text is sent to OpenAI with user authorisation to generate the report and answer questions. Text and the access key are temporarily kept in this browser session and removed after analysis. We do not store contracts, reports or questions in our database. Beta technical identifiers derived from the access key and text, counters and plan expire after 14 days; questions expire after 24 hours or the end of beta. There is no payment or transmission to Stripe in beta. Providers may retain data under their own terms. Remove unnecessary personal data.","La extracción se realiza en el navegador. El preanálisis local no envía el contrato a OpenAI. En el análisis por IA, de pago o gratuito durante la beta, se envía el texto a OpenAI con autorización del usuario para generar el informe y responder a preguntas. El texto y la clave de acceso se mantienen temporalmente en esta sesión del navegador y se eliminan después del análisis. No guardamos contratos, informes ni preguntas en nuestra base de datos. En la beta, los identificadores técnicos derivados de la clave y del texto, contadores y modalidad caducan tras 14 días; las preguntas caducan tras 24 horas o al finalizar la beta. No hay pago ni envío de datos a Stripe en la beta. Los proveedores pueden conservar datos según sus condiciones. Elimine los datos personales innecesarios."],
  betaTerms:["Beta gratuita temporária: a análise Completa inclui 3 perguntas e a Premium inclui 8, sujeitas a um limite global de 20 tentativas de relatório e 80 tentativas de perguntas. O texto combinado está limitado a 30 000 caracteres. O acesso termina a 20 de dezembro de 2026, às 23:59 UTC, ou ao esgotar a capacidade. Não existe cobrança nem compromisso de continuidade. A classificação é qualitativa e os resultados podem conter erros. Guarde o relatório antes de sair; não existe histórico.","Temporary free beta: Complete includes 3 questions and Premium includes 8, subject to a global limit of 20 report attempts and 80 question attempts. Combined text is limited to 30,000 characters. Access ends on 20 December 2026 at 23:59 UTC or when capacity runs out. No charge or commitment to continued access. Risk classification is qualitative and results may contain errors. Save the report before leaving; there is no history.","Beta gratuita temporal: Completa incluye 3 preguntas y Premium incluye 8, sujetas a un límite global de 20 intentos de informe y 80 intentos de preguntas. El texto combinado se limita a 30 000 caracteres. El acceso termina el 20 de diciembre de 2026 a las 23:59 UTC o al agotar la capacidad. No hay cobro ni compromiso de continuidad. La clasificación es cualitativa y los resultados pueden contener errores. Guarde el informe antes de salir; no hay historial."],
  betaTitle:["Beta gratuita","Free beta","Beta gratuita"],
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

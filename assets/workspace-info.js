export const catalogue={
 contratos:['Contratos|Contracts|Contratos','Veja custos, prazos e cláusulas a rever.|Check costs, deadlines and terms.|Revise costes, plazos y cláusulas.','M6 3h8l5 5v13H5V3h1m8 0v6h5M9 13h6m-6 4h4'],
 faturas:['Faturas|Bills|Facturas','Descubra o que mudou na sua conta.|Find out why your bill changed.|Descubra qué ha cambiado en su factura.','M5 3l2 1 2-1 3 1 3-1 2 1 2-1v18l-2-1-2 1-3-1-3 1-2-1-2 1ZM9 8h6M9 12h6M9 16h3'],
 proteger:['Detetor de burlas|Scam check|Detector de estafas','Verifique mensagens e ligações suspeitas.|Check suspicious messages and links.|Revise mensajes y enlaces sospechosos.','M12 2l8 3v6q0 7-8 11Q4 18 4 11V5ZM12 8v4m0 4h.01'],
 comparar:['Comparador|Compare offers|Comparador','Compare o custo total de duas propostas.|Compare the full cost of two offers.|Compare el coste total de dos ofertas.','M3 7h17l-4-4m4 14H3l4 4M20 7l-4 4M3 17l4-4'],
 subscricoes:['Subscrições|Subscriptions|Suscripciones','Controle renovações e períodos de teste.|Track renewals and free trials.|Controle renovaciones y pruebas.','M20 11a8 8 0 0 0-14-4l-2 3m0-5v5h5m-5 3a8 8 0 0 0 14 4l2-3m0 5v-5h-5'],
 financas:['Orçamento|Budget|Presupuesto','Organize despesas e objetivos de poupança.|Plan spending and savings goals.|Organice gastos y metas de ahorro.','M4 5h14v4M4 5a2 2 0 0 0 0 4h17v11H4a2 2 0 0 1-2-2V7m19 6h-5v3h5'],
 cofre:['Cofre digital|Document vault|Caja fuerte','Guarde documentos e prazos de garantia.|Keep documents and warranty dates.|Guarde documentos y garantías.','M5 10h14v11H5Zm3 0V7a4 4 0 0 1 8 0v3m-4 4v3'],
 assistente:['Assistente|Assistant|Asistente','Resuma textos e prepare uma reclamação.|Summarise texts and draft complaints.|Resuma textos y prepare reclamaciones.','M4 4h16v13H9l-5 4ZM8 9h8m-8 4h5'],
 resumo:['Área pessoal|My space|Mi espacio','Veja os seus gastos e próximos alertas.|See your spending and upcoming alerts.|Consulte sus gastos y alertas.','M3 4h7v7H3Zm11 0h7v7h-7ZM3 15h7v5H3Zm11 0h7v5h-7Z'],
 alertas:['Alertas|Reminders|Alertas','Reúna prazos, renovações e garantias.|Track deadlines, renewals and warranties.|Consulte plazos, renovaciones y garantías.','M4 17h16l-2-4V9a6 6 0 1 0-12 0v4Zm6 3q2 2 4 0M12 2v1'],
 conta:['Conta e dados|Account & data|Cuenta y datos','Escolha como guardar os seus dados.|Choose how to save your data.|Elija cómo guardar sus datos.','M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 7 0 0 1 16 0']
};
export const langIndex=lang=>({pt:0,en:1,es:2})[lang]??0;
export const tr=(text,lang)=>text.split('|')[langIndex(lang)]||text.split('|')[0];
export const icon=(key)=>`<svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${catalogue[key]?.[2]||({arrow:'M4 12h16m-6-6 6 6-6 6',up:'M5 19 19 5M6 5h13v13',lock:catalogue.cofre[2],plus:'M4 12h16m-8-8v16',back:'M20 12H4m6-6-6 6 6 6',check:'M4 12l5 5L20 6',close:'M5 5l14 14m0-14L5 19',share:'M12 15V3m-4 4 4-4 4 4M6 11H4v10h16V11h-2'})[key]}"/></svg>`;
export const link=key=>key==='contratos'?'/analisar.html?plano=free':'/espaco.html#'+key;
export const copy={
 first:'Saiba o que paga.|Know what you pay.|Sepa lo que paga.',
 second:'Decida melhor.|Choose with confidence.|Decida mejor.',
 lead:'Analise contratos, compare faturas e detete sinais de burla antes de tomar uma decisão.|Read contracts, compare bills and spot signs of a scam before you decide.|Analice contratos, compare facturas y detecte señales de estafa antes de decidir.',
 contract:'Analisar contrato|Review a contract|Analizar contrato',
 bill:'Verificar fatura|Check a bill|Revisar factura',
 privacy:'Ferramentas gratuitas sem registo|Free tools without signing up|Herramientas gratuitas sin registro',
 tools:'Ferramentas|Tools|Herramientas',
 choose:'O que precisa de fazer?|What would you like to do?|¿Qué necesita hacer?',
 space:'Área pessoal|My space|Mi espacio',
 alert:'Ver alertas|View reminders|Ver alertas',
 about:'As ferramentas gratuitas funcionam neste navegador. Sem um perfil, os registos perdem-se ao recarregar ou sair. Pode optar por guardar os dados e ficheiros cifrados neste dispositivo e exportar uma cópia. Não conseguimos recuperar a palavra-passe. Ao apagar os dados do navegador perde a cópia local. Os ficheiros que exportar ficam sob o seu controlo.|The free tools run in this browser. Without a profile, records disappear on reload or exit. You can choose to save encrypted data and files on this device and export a copy. We cannot recover the password. Clearing browser data removes your local copy. You control any exported files.|Las herramientas gratuitas funcionan en el navegador. Sin perfil, los datos se pierden al recargar o salir. Puede guardar datos y archivos cifrados en este dispositivo y exportar una copia. No podemos recuperar su contraseña. Borrar los datos del navegador elimina la copia local. Usted controla los archivos exportados.',
 processing:'As ferramentas locais podem carregar componentes para ler imagens e PDF. As contagens de utilização incluem apenas ações predefinidas, sem textos ou valores. O modo offline opcional guarda ficheiros da aplicação no dispositivo. Se o assistente online estiver disponível, só envia o excerto indicado para a OpenAI após autorização. A tradução no dispositivo depende do navegador.|Local tools may load components to read images and PDFs. Usage counts include predefined actions only, without document contents or amounts. Optional offline mode saves application files on your device. If enabled, the online assistant sends only the selected passage to OpenAI with your consent. On-device translation depends on browser support.|Las herramientas locales pueden cargar componentes para leer imágenes y PDF. Las estadísticas incluyen acciones predefinidas, sin textos ni importes. El modo sin conexión guarda archivos de la aplicación. Si se habilita el asistente en línea, solo se envía el fragmento indicado a OpenAI con su permiso. La traducción local depende del navegador.',
 signals:'O detetor usa regras locais. Pode falhar ou assinalar mensagens legítimas. Os totais, datas e projeções dependem dos dados que confirmar. Não efetuamos transferências nem cancelamos contratos por si.|The detector uses local rules and can miss or flag legitimate messages. Totals, dates and estimates depend on your inputs. We cannot transfer funds or cancel contracts for you.|El detector usa reglas locales y puede equivocarse. Los totales, fechas y cálculos dependen de sus datos. No transferimos dinero ni cancelamos contratos por usted.'
};
export function homeCards(lang){
 return Object.keys(catalogue).slice(0,8).map(key=>`<a class="tb-tool tb-${key}" href="${link(key)}"><span class="tb-sign">${icon(key)}</span><strong>${tr(catalogue[key][0],lang)}</strong><span>${tr(catalogue[key][1],lang)}</span><span class="tb-go">${icon('up')}</span></a>`).join('');
}


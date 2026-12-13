# Transparent.bond — dossier de lançamento

Preparação técnica, não certificação jurídica. Nunca definir flags como true sem evidência e aprovação.

| Gate | Evidência necessária |
| --- | --- |
| MERCHANT_PUBLIC_JSON | Denominação, identificação fiscal, morada, email, telefone, RAL competente, Livro de Reclamações e contacto de privacidade, aprovados pelo titular |
| MERCHANT_FISCAL_REVIEWED | Atividade, IVA e eventual OSS, preços finais, país do cliente, faturação e documentos retificativos; testar reconciliação Stripe/faturação |
| MERCHANT_LEGAL_REVIEWED | Classificação jurídica do serviço, direitos dos consumidores, informações pré-contratuais, confirmação, condições, acessibilidade e privacidade, incluindo vendas internacionais e eventual função eletrónica de livre resolução |
| MERCHANT_CONFIRMATION_READY | Validar entrega de informação pré-contratual e confirmação em suporte duradouro antes do início quando aplicável; testar consentimento expresso, versão das condições e entrega. O metadata da Stripe e um recibo de cartão não bastam por si só. O canal de confirmação ainda tem de ser implementado/configurado e validado. |
| MERCHANT_AI_REVIEWED | Avaliar obrigações AI Act, transparência, documentação, DPA dos fornecedores, base jurídica, transferências e retenção, direitos dos titulares e incidentes |
| MERCHANT_SUPPORT_READY | Contacto monitorizado, fluxo de reclamações e livre resolução, comunicação ao consumidor, prazos, reembolso após análise individual e faturação retificativa |
| MERCHANT_TEST_JOURNEY_VERIFIED | Testar modalidades, desconto, falha/retoma, entrega, perguntas, PDF, reembolso e reconciliação em sandbox |

## Procedimento de apoio
1. Pedir somente referência do comprovativo e contacto necessário. Não pedir contrato ou chave privada.
2. Verificar pagamento e entrega na Stripe e painel. Ausência de confirmação não comprova incumprimento.
3. Avaliar pedido de resolução, conformidade ou falha. Não exigir renúncia geral a direitos.
4. Registar decisão, comunicar em suporte duradouro, emitir documento fiscal quando exigível e executar reembolso se devido.
5. Conservar dados estritamente necessários pelo prazo validado e controlar acessos.

PAID_LAUNCH_APPROVED deve permanecer false até conclusão e aprovação de todos os gates. A checklist não substitui aconselhamento jurídico/fiscal.

## Public pages and verification
- Modelo facultativo: /assets/formulario-livre-resolucao.txt. Confirmar conteúdo e disponibilização do formulário legal aplicável, prazo, contacto e mecanismo eletrónico antes de vender.
- Fontes oficiais: https://diariodarepublica.pt/dr/legislacao-consolidada/decreto-lei/2014-73222992-Abrir e https://www.cnpd.pt/cidadaos/direitos/direito-de-acesso-aos-dados/ .
- Novas secções em português: concluir traduções e validação jurídica antes de vendas internacionais.

## Purchase confirmation (v5.3.9)
Configure a verified sending domain in Resend, restricted sending API key and monitored reply-to; set environment-specific CONFIRMATION_EMAIL_* variables in Vercel. Preview sends only to the configured test recipient and needs merchant fixture details. Set start time before eligible checkout; do not move it after launch. Test signed paid webhook, duplicate events, timeout/retry, missing email and bounced messages. Redis stores pending/accepted/manual markers for 90 days, not recipient or content. Resend receives email and purchase summary, not contracts or reports. Automatic retries stop before the 24-hour provider idempotency window expires. Reconcile manual states and provider failures before resending. Acceptance is not inbox delivery. Review DPA/privacy, public disclosures and durable confirmation requirements before marking MERCHANT_CONFIRMATION_READY=true. The email summary is not a fiscal invoice or complete legal confirmation.

The production commercial readiness gate now requires syntactically valid transactional email configuration. It does not verify DNS, API access, legal adequacy, delivery or the start date's operational suitability. Validate these separately and keep the live launch disabled until confirmed.

## Fiscal preparation (v5.3.11)
FIZ is a proposed provider, not an activated account. See https://api.fiz.co/docs/api/invoices and https://api.fiz.co/docs/api/overview. Configure only a sandbox key, sandbox series/customer/items and validated CAE in preview. A signed paid Checkout event associates the payment intent with a fiscal review marker; optionally creates a FIZ draft only after confirming the sandbox environment. No live draft, issuance, credit note or email is triggered. Ambiguous writes require manual reconciliation by reference before retry, even after expiry of the temporary 90-day markers. Configure the actual provider, fiscal regime, country/territory, customer/NIF collection, invoice series, dates, VAT/OSS, certified issuance/delivery and legal retention before enabling live sales. Review full and partial refunds against original invoices; do not assume refund automatically determines fiscal correction. Stripe and these temporary technical markers are not the accounting ledger. Do not approve MERCHANT_FISCAL_REVIEWED until real workflow is verified.

Admin reconciliation lists up to 100 of the checked paid sessions within its 30-day, 1000-session Stripe scan, with refund and dispute review status and sandbox draft identifiers. It is not a permanent accounting record and does not verify external invoice status. Review older transactions in Stripe and the fiscal system.

## Verificação final pelo operador
1. No ambiente protegido de testes, abrir `/analisar.html?demo=1&plano=standard` e depois repetir em premium. Confirmar o aviso de teste antes de pagar com cartão de teste. Usar apenas o contrato fictício. A chamada real à IA pode ter custo. Verificar relatório, citações, perguntas, PDF e entrega; testar falha e recuperação sem segundo pagamento. Reconciliar e testar reembolso no sandbox.
2. No painel administrativo privado, usar Verificar ligações. Confirmar a conta, Redis, modelo, webhook e todos os requisitos de preparação comercial. A verificação não altera configurações e não certifica o cumprimento dos requisitos. Nunca copiar credenciais para o chat ou para o repositório.
3. Configurar e validar confirmação contratual, suporte, identificação e enquadramento do prestador; guardar evidências e aprovações. Faturação manual pode ser avaliada como alternativa à integração fiscal automática. Não ativar o lançamento com requisitos pendentes.
4. Após autorização e validação efetivas, rever o estado público de disponibilidade, testar a primeira encomenda autorizada e reconciliar pagamento, entrega e documentação. Pausar novas vendas em caso de falha e resolver compras já pagas.

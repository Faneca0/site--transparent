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

# Área pessoal 6.1

O serviço utiliza Node 24 com as versões fixadas no package-lock. Na raiz do projeto execute `npm ci`, `npm run check` e `npm test`. Os testes unitários usam dados fictícios. Os projetos móveis têm instruções próprias na pasta mobile.

## Ativação de serviços

Guarde segredos apenas nas variáveis sensíveis da Vercel e faça uma nova publicação após alterações. Separe as credenciais de produção das de teste.

- A conta requer um par completo de credenciais REST Redis e `TB_ACCOUNT_KEY`. Esta chave protege a identificação e os dados de serviço. Uma substituição sem migração torna as contas e os dados inacessíveis. A palavra-passe do cofre continua no navegador.
- As sessões duram sete dias. O utilizador pode invalidar as outras sessões e recuperar uma conta com o código de utilização única. Apenas o perfil ligado envia alterações ao guardar. O limite é de uma cópia com até 300 KB por conta. A primeira importação cria um novo perfil local. Nos desbloqueios seguintes, o cofre ligado recebe a versão mais recente se a versão local estiver sincronizada e a chave for a mesma. Perante um conflito, exporte primeiro a versão local e reveja as duas versões.
- Os avisos requerem `CRON_SECRET`, `TB_PUSH_PUBLIC` e `TB_PUSH_PRIVATE`. O agendamento chama `/api/avisos` diariamente às 08h UTC. A fila processa até 80 contas por execução. Verifique a fila, a entrega e os limites do serviço antes de ampliar a utilização. O destino push é o último dispositivo autorizado. Em iOS teste a partir do ecrã principal.
- O email requer `RESEND_API_KEY` e `TB_EMAIL_FROM` ou `CONFIRMATION_EMAIL_FROM` com remetente verificado. Valide a entrega, as expirações, os limites e a desativação. A recompensa de recomendação exige o registo de uma nova conta que depois seja verificada ou adicione a primeira tarefa num quadro. Cada parte recebe mais dez tarefas até ao limite de cem.
- O endereço de retorno dos fornecedores é `https://transparent.bond/api/status?workspace=callback`. O Google usa `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`. A Apple usa `APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID` e `APPLE_PRIVATE_KEY`. Use o identificador de serviço da aplicação web e valide também o retorno por formulário POST. Cada fornecedor tem uma identidade separada.
- O acesso bancário de leitura depende de contrato e aplicação validados pela Enable Banking. Configure `ENABLE_BANKING_APP_ID` e `ENABLE_BANKING_PRIVATE_KEY`. Só ative `TB_BANKING=approved` após validar a autorização, revogação e revisão dos movimentos em ambiente de teste. A sessão local de acesso dura até 24 horas. Não há iniciação de pagamentos.
- A assistência por excerto usa `OPENAI_API_KEY` e `WORKSPACE_AI_DAILY_LIMIT`. O serviço fica desligado sem um limite de 1 a 250 pedidos diários. A tradução e o resumo local com IA dependem dos modelos disponíveis no navegador.

## Pagamentos de equipa

As análises avulsas mantêm a configuração anterior. Os novos planos de equipa aumentam a capacidade do quadro do titular. Os preços seguintes são propostas de configuração, sujeitos a aprovação.

| Plano | Tarefas | Mensal | Anual |
| --- | ---: | ---: | ---: |
| Plus | 200 | 4,99 € | 49,90 € |
| Premium | 400 | 9,99 € | 99,90 € |
| Business | 800 | 29,99 € | 299,90 € |

- Para testes utilize chaves Stripe de teste e `TB_RECURRING=test` fora de produção. Para cada plano configure os identificadores `TB_PRICE_PLUS_MONTH`, `TB_PRICE_PLUS_YEAR` e os equivalentes para PREMIUM e BUSINESS. Um preço tem de coincidir com o valor, o período e a moeda previstos no servidor.
- Configure o portal da Stripe com cancelamento e sem mudança de plano até validar o comportamento. Indique a configuração dedicada em `TB_PORTAL_CONFIG` ou use a configuração predefinida. O site só cria novas sessões de pagamento se verificar que é possível cancelar no fim do período e que a alteração de plano está desativada. Para suspender novas vendas, retire `TB_RECURRING` e conserve os identificadores de preço, o portal e as chaves de acesso para as subscrições existentes.
- O webhook assinado em `/api/stripe-webhook` usa `STRIPE_WEBHOOK_SECRET`. Preserve os eventos existentes e inclua checkout.session.completed, checkout.session.expired, customer.subscription.created, customer.subscription.updated, customer.subscription.deleted, invoice.paid e invoice.payment_failed.
- Valide o pagamento, o cancelamento, as faturas, a renovação e os eventos repetidos em teste. Ative cobranças reais apenas após validação comercial e fiscal, com os identificadores em modo real e `TB_RECURRING=approved` em produção.

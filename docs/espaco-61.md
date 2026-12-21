# Área pessoal 6.2

O serviço utiliza Node 24 com as versões fixadas no package-lock. Na raiz do projeto execute `npm ci`, `npm run check` e `npm test`. Os testes unitários usam dados fictícios. Os projetos móveis têm instruções próprias na pasta mobile.

## Ativação de serviços

Guarde segredos apenas nas variáveis sensíveis da Vercel e faça uma nova publicação após alterações. Separe as credenciais de produção das de teste.

- A conta requer um par completo de credenciais REST Redis e `TB_ACCOUNT_KEY`. Esta chave protege a identificação e os dados de serviço. Uma substituição sem migração torna as contas e os dados inacessíveis. A palavra-passe do cofre continua no navegador.
- As sessões duram sete dias. O utilizador pode invalidar as outras sessões e recuperar uma conta com o código de utilização única. Apenas o perfil ligado envia alterações ao guardar. O limite é de uma cópia com até 300 KB por conta. A primeira importação cria um novo perfil local. Nos desbloqueios seguintes, o cofre ligado recebe a versão mais recente se a versão local estiver sincronizada e a chave for a mesma. Perante um conflito, exporte primeiro a versão local e reveja as duas versões.
- Os avisos requerem `CRON_SECRET`, `TB_PUSH_PUBLIC` e `TB_PUSH_PRIVATE`. O agendamento chama `/api/avisos` diariamente às 08h UTC. A fila processa até 80 contas por execução. Verifique a fila, a entrega e os limites do serviço antes de ampliar a utilização. O destino push é o último dispositivo autorizado. Em iOS teste a partir do ecrã principal.
- O email requer `RESEND_API_KEY` e `TB_EMAIL_FROM` ou `CONFIRMATION_EMAIL_FROM` com remetente verificado. Valide a entrega, as expirações, os limites e a desativação. A recompensa de recomendação exige o registo de uma nova conta que depois seja verificada ou adicione a primeira tarefa num quadro. Cada parte recebe mais dez tarefas até ao limite de cem.
- O endereço de retorno dos fornecedores é `https://transparent.bond/api/status?workspace=callback`. O Google usa `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`. A Apple usa `APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID` e `APPLE_PRIVATE_KEY`. Use o identificador de serviço da aplicação web e valide também o retorno por formulário POST. Cada fornecedor tem uma identidade separada.
- O acesso bancário de leitura depende de contrato e aplicação validados pela Enable Banking. Configure `ENABLE_BANKING_APP_ID` e `ENABLE_BANKING_PRIVATE_KEY`. Só ative `TB_BANKING=approved` após validar a autorização, revogação e revisão dos movimentos em ambiente de teste. A sessão local de acesso dura até 24 horas. Não há iniciação de pagamentos.

## Acesso por análise

A pré-análise e a verificação de mensagens coladas funcionam no dispositivo. As ferramentas de gestão local e os alertas pertencem à Completa (6,99 €). A Premium (12,99 €) acrescenta a comparação, a negociação, a sincronização cifrada e o trabalho em equipa. Todas as contas mantêm a possibilidade de recuperar ou apagar os dados anteriores.

O servidor emite uma credencial HttpOnly após gerar o relatório pago. A validade termina sete dias após o início do pagamento, mesmo que o relatório seja gerado mais tarde. A credencial fica no navegador que recebeu o relatório. O servidor só aceita pedidos de processamento de texto associados a um pagamento confirmado. O utilizador pode encerrar o acesso num dispositivo partilhado.

As perguntas ao relatório e o assistente de excertos usam o mesmo contador por sessão de pagamento. A Completa inclui 3 e a Premium inclui 8. O limite adicional WORKSPACE_AI_DAILY_LIMIT é opcional e permite impor um teto global de 1 a 250 excertos online por dia. Um valor configurado inválido desativa o processamento de excertos. O modo de testes gratuitos está desativado.

As análises são pagas individualmente. A compra de subscrições está desativada no servidor e no navegador. Mantenha os eventos assinados de confirmação de pagamento já configurados. Teste o processamento com dados fictícios e credenciais de teste fora do ambiente de produção.

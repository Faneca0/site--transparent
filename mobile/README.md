# Transparent.bond para Android e iOS

O projeto usa Capacitor. A interface local, o cofre cifrado, as ferramentas financeiras e o leitor de imagens e PDF são empacotados com a aplicação. O leitor inclui os idiomas português, espanhol e inglês. Os lembretes usam notificações locais do sistema e a exportação usa a folha de partilha. A aplicação abre as contas online, a área de equipa e o serviço de contratos no navegador do sistema. Os perfis locais são independentes dos do navegador. Para os transferir, exporte uma cópia cifrada e importe-a no outro dispositivo.

## Preparação

Com Node 24, a partir desta pasta, execute os comandos seguintes.

```sh
npm ci
npm run prepare:apps
```

O comando gera os projetos Android e iOS, instala os módulos nativos e integra o ícone e o manifesto de privacidade. Os projetos gerados e as chaves de assinatura ficam fora do controlo de versões. O comando `npm run web` só gera os recursos locais. Volte a preparar as aplicações depois de alterar o site.

## Validação em dispositivos

1. Confirme a titularidade do identificador `bond.transparent.app` nas contas de programador. Altere o identificador antes da primeira geração se já estiver reservado.
2. Em Android Studio, abra a pasta android. Em macOS com Xcode, abra o projeto em ios/App. Escolha a equipa de assinatura em cada plataforma.
3. Valide o modo de avião, desbloqueio do cofre, leitura de um PDF de teste, permissões de avisos, uma data próxima, cancelamento e partilha da cópia cifrada. Confirme também o comportamento após reinstalação e mudança de fuso horário.
4. Antes da distribuição, reveja as declarações de privacidade, licenças de terceiros, acessibilidade e procedimentos de eliminação de conta. Gere e assine o AAB e o arquivo iOS com as contas oficiais. Use primeiro as faixas de teste das lojas.

Não inclua chaves ou credenciais de produção na aplicação.

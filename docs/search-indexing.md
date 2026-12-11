# Pesquisa e indexação — Transparent.bond

## Verificação técnica
- Executar `npm run seo:probe` após confirmar a publicação em transparent.bond. É uma consulta HTTP limitada às 19 páginas públicas, robots.txt, sitemap.xml e logótipo; não envia pedidos de indexação.
- Executar `node --test test/seo.test.js test/seo-probe.test.js` para validar as regras e metadados no código.
- Corrigir falhas antes de pedir nova indexação. As páginas administrativas e de relatório têm noindex e no-store; a proteção dos dados depende da autenticação e validação no servidor, não do robots.txt.

## Google
1. Abrir https://search.google.com/search-console com a conta do proprietário.
2. Adicionar propriedade de domínio transparent.bond e verificar o registo DNS TXT fornecido pelo Google (não criar valores fictícios).
3. Submeter https://transparent.bond/sitemap.xml. Usar Inspeção de URL para verificar a página inicial e as páginas principais; solicitar rastreio quando necessário.
4. Consultar relatórios de indexação, páginas excluídas, impressões e cliques. Não utilizar a API de indexação para páginas de contratos comuns.

## Bing
1. Abrir https://www.bing.com/webmasters/ e adicionar a propriedade; importar do Search Console ou verificar por método disponibilizado pelo Bing.
2. Submeter o sitemap e verificar o processamento e os URLs principais.
3. IndexNow é opcional para futuras páginas alteradas, depois de configurar a chave pública de verificação do domínio. Não está ativado por este projeto.

## Limites
Metadados Open Graph e X Cards partilham título, descrição e logótipo em todas as 19 páginas. A apresentação final é decidida pela plataforma. O site público está em português; a seleção de idioma é local, sem URLs internacionais independentes, por isso não se anunciam hreflang inexistentes. A indexação e classificação dependem dos motores de pesquisa. O probe não verifica que uma página aparece nos resultados. Não submeter páginas privadas ou URLs de pagamento, documentos ou relatórios. Manter as vendas reais desativadas enquanto as condições comerciais não forem verificadas.

Referências oficiais:
- https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview
- https://developers.google.com/search/docs/crawling-indexing/block-indexing
- https://www.bing.com/indexnow/getstarted

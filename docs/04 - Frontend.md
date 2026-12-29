# Frontend

Rotas /, /categorias, /produtos, /promocoes, /feminino, /masculino, /infantil, /produto/codigo e /sacola. O arquivo recebido termina na tela 10. Para 11–20 foram adotados seleção de cor, tamanho, sacola vazia, sacola preenchida, retirada ou entrega, revisão, pedido registrado, imagem e encaminhamento ao WhatsApp. Painel adicional em /login. Ver [[07 - Componentes]].

[[00 - Dashboard]]

O painel abre no Dashboard com indicadores da loja e pedidos recentes. Abaixo de 1024 px, o menu lateral abre pelo botão no topo. As vendas somam pedidos concluídos. A vitrine e o painel compartilham os créditos KelvynK. Os dois banners de Promoções usam as fotos locais dos pares lilás e marinho.
No celular o menu ocupa a tela toda. Painel geral abre o resumo. Estoque agrupa Geral, Produtos e Categorias com filtros. Cupons permanece desativado.
Configurações reúne Geral, Credenciais e Info. O sino exibe cinco eventos recentes e abre o histórico paginado. O painel mostra navegadores ativos nos últimos dois minutos e visitas do período.
O rodapé em coluna usa a marca oval padrão ou uma imagem personalizada. Dados da loja aceita descrição, CNPJ e perfil do Instagram opcional.
Produtos usa páginas de edição por cor, com foto, código e saldo por tamanho. Categorias permite cadastrar, pesquisar, renomear e excluir categorias personalizadas vazias. Promoções depende do desconto.

O painel inicia na semana de Boa Vista. Visitas são sessões iniciadas no período e renovadas após 30 minutos sem atividade. O contador ao vivo considera os últimos dois minutos. StoreVisit guarda identificador aleatório, início e última atividade.

## Fotos e navegação

Use loading="lazy" nas fotos de produtos, categorias, banners promocionais e prévias do painel. Reserve o espaço da imagem antes de carregar. Na vitrine, mantenha o skeleton até o carregamento ou erro, sem atrasos artificiais. Preserve a entrada em sequência e respeite movimento reduzido.

Estoque geral usa quatro blocos clicáveis. Visíveis e Ocultos abrem Produtos com filtro. O lápis em Categorias permite alterar nome e capa, inclusive em Promoções. Cada produto aceita várias categorias. Promoções pode ser marcada manualmente e também inclui preços promocionais menores que o normal. Limpar o preço promocional restaura o preço normal. Uma capa personalizada acompanha o backup. A opção de foto automática usa um produto visível quando disponível.

Identidade visual usa uma logo horizontal de 1200 × 180 px para cabeçalho, login, imagem de pedido e PDF. Favicon de 128 × 128 px e marca do rodapé de 912 × 400 px são separados.

A vitrine agrupa cores ativas pelo nome do modelo. Na compra rápida, trocar a foto da cor atualiza o preço e limpa o tamanho. Com variações desligadas, o nome completo identifica o item e o cliente escolhe só o tamanho. Exemplos locais incluem Slim Rosa e Kids Dinossauros.

Mais pedidos soma pares por modelo, sem pedidos cancelados ou simulados. O resultado é atualizado sob demanda a cada minuto. Sem marcações, a vitrine exibe até cinco modelos. Se houver produtos visíveis marcados como Mais vendidos, apenas os modelos marcados entram no carrossel, em ordem de catálogo. O relatório de estoque continua independente.

Estoque → Geral mostra um relatório por data de criação do pedido em Boa Vista. Só os concluídos entram no ranking. A prévia de simulações é separada. A partir de 1024 px, Nova venda exibe o seletor à esquerda e o cliente e os itens à direita.

No menu, Na loja agora conta sessões vistas nos últimos dois minutos. Visitas conta sessões iniciadas no período do painel. A loja envia um sinal a cada 40 segundos quando visível e o menu consulta a contagem a cada 20 segundos. Abas do mesmo perfil compartilham a sessão pelo armazenamento local. Após 30 minutos sem atividade da aba visível, a próxima visita recebe outro identificador.

Na ficha de produto, Adicionar variação abre a próxima cor. No cadastro novo, salva a ficha preenchida antes de continuar. Salvar termina o cadastro. A grade de tamanhos permanece vinculada a cada cor.

Análises agrupa sessões pelo início em Boa Vista. O detalhamento considera sessões novas com origem classificada. Não armazena URL de referência nem parâmetros brutos. Aberturas da ficha e da compra rápida contam uma vez por código em cada sessão. Conversão é a fração das sessões detalhadas com pedido registrado na vitrine. Abandono exige adição sem pedido e pelo menos 30 minutos sem sinal. Os campos adicionais acompanham o backup. O Search Console é um link externo.

### Google Analytics 4
Em Análises, use a origem definida em APP_URL e o ID G- do fluxo Web. Salvar com ID vazio desliga o GA4. A configuração fica no banco de cada ambiente. O teste solicita o client_id em uma vitrine isolada sem enviar page_view. Confirme a coleta no relatório Tempo real do Google.

### Vitrine
Banners independentes no início, meio e fim, com ordem por arraste ou setas, links e horários de Boa Vista. A vitrine consulta os ativos ao abrir a página. Sem mídia ativa, exibe os originais. Limite de 8 MB por envio e 64 MB no backup completo. Os cinco originais são cadastrados uma vez e incluídos nas novas cópias com imagens e destinos. Edite destaques em Produtos e rodapé em Configurações.

### Pedido pelo WhatsApp
A sacola abre a conversa cadastrada com resumo em texto e link /pedido/[token] no domínio da vitrine. O acesso por link não expira e omite dados pessoais. Os links gerados em localhost só funcionam na máquina local.

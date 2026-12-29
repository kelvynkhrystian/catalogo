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

Estoque geral usa quatro blocos clicáveis. Visíveis e Ocultos abrem Produtos com filtro. O lápis em Categorias permite alterar nome e capa, inclusive em Promoções. A seleção de itens em promoção continua automática. Uma capa personalizada acompanha o backup. A opção de foto automática usa um produto visível quando disponível.

Identidade visual usa uma logo horizontal de 1200 × 180 px para cabeçalho, login, imagem de pedido e PDF. Favicon de 128 × 128 px e marca do rodapé de 912 × 400 px são separados.

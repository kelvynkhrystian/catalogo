# Regras de Negócio

Até 20 pares por cor e numeração e 40 linhas por pedido. O preço anterior só é aceito acima do valor atual. Mais vendidos é curadoria manual. Ocultar para suspender vendas. A disponibilidade é por tamanho anunciado, sem baixa automática. Estados Recebido, Confirmado, Concluído e Cancelado são manuais. Frete e pagamento ficam para a conversa. O botão prepara a mensagem e o usuário decide enviá-la. Não há gateway ou confirmação automática de entrega da mensagem.

[[00 - Dashboard]]
Pedidos simulados não afetam estoque nem receita. Vendas diretas entram concluídas. Ao concluir, o sistema desconta pares por código, cor e tamanho. A conclusão exige grade cadastrada e saldo suficiente. A vitrine ainda recebe solicitações para produtos antigos sem grade. Confira os saldos antes de importar dados de demonstração. Sair de Concluído/Entregue restitui as quantidades descontadas. O backup ari-2 inclui pedidos e despesas. O arquivo ari-1 continua aceito para o catálogo.
O financeiro usa o horário de Boa Vista. Hoje, semana iniciada na segunda, mês e ano consideram vendas pela data de conclusão e despesas pela data de lançamento. A prévia de gráficos é fictícia e não grava lançamentos.

Produtos e Nova venda agrupam registros pelo modelo. Cada cor tem código, preço, foto e grade próprios. Entrega exige endereço e o inclui no PDF. Retirada omite o endereço.

Variações de cor começa desligado no cadastro. Com o controle desligado, o código identifica um produto independente com estoque por tamanho. Ao salvar, a cor separada fica vazia. Inclua no nome do modelo qualquer cor que deva permanecer visível. Com o controle ligado, os códigos com o mesmo modelo e cor preenchida aparecem agrupados.

Ao desligar Variações de cor e salvar, somente o código escolhido permanece nas listas. As demais cores do modelo ficam pausadas, com fotos, estoque por tamanho e visibilidade preservados. Religar e salvar restaura as cores. Se o código principal for excluído, as cores pausadas voltam como produtos ocultos.

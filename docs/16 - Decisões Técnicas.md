# Decisões Técnicas

Manter loja independente dos consultórios. MySQL existente e Node direto. Renderização do pedido no navegador com html-to-image para evitar processamento extra no servidor. Se precisar emitir documentos automatizados, avaliar SVG gerado no servidor com texto escapado e Sharp, acompanhado de acesso autenticado. O desenho atual oferece impressão pelo navegador em caso de falha. A conversa pode ser aberta sem depender de serviço pago.

[[00 - Dashboard]]

# Banco de Dados

Prisma 6 com conector mysql. Migrações versionadas em prisma/migrations. No desenvolvimento local, MariaDB 10.4.32 do XAMPP, porta 3306. Base ari_catalogo e auxiliar ari_catalogo_shadow, exclusivamente para desenvolvimento. Não apontar a auxiliar para dados reais.

- Store guarda WhatsApp, cores e caminhos das quatro marcas.
- Asset guarda arquivos WebP públicos, inclusive fotos. Caminho /media/id.
- Product guarda código único por cor, modelo, categoria, preços inteiros em centavos, descrição, numerações separadas por vírgula, referência visual, posição, visibilidade e destaque.
- Purchase guarda UUID, nome, telefone, endereço opcional, itens copiados em JSON, subtotal, situação e data. Retirada não guarda endereço.
- Session guarda resumo do token e expiração.

Após mudar o esquema execute `npm run db:migrate -- --name descricao`, revise o SQL, teste com uma cópia, atualize esta nota e versionar todos os arquivos juntos. Inspeção local com `npm run db:studio`. Nunca apagar a base para solucionar falha de migration.

[[00 - Dashboard]]

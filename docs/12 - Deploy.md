# Deploy

## Instalação local
Use Node LTS 22.22.1 ou compatível, npm e Git. Verifique MySQL antes de qualquer instalação. No Windows use `Get-NetTCPConnection -LocalPort 3306` e consulte a versão no XAMPP. Crie bases separadas com utf8mb4 e um usuário com direitos apenas sobre as bases da loja. Atribua senha forte. Se já existir .env, preserve-o.
```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm ci
npm run db:deploy
npm run db:seed
npm run dev
```
Antes de rodar os comandos preencha DATABASE_URL, SHADOW_DATABASE_URL, ADMIN_PASSWORD, STORE_WHATSAPP (55 + DDD + telefone) e APP_URL. Codifique caracteres especiais da senha na URL. A primeira carga inicializa a configuração e exemplos sem sobrescrever registros. Abra http://127.0.0.1:3002. Após a carga edite o telefone em Configurações. Use `npm run format` para padronizar os arquivos.

## Publicação convencional
Hospedagem Node com npm, processo persistente e MySQL. Configure segredos pelo painel do provedor, APP_URL em HTTPS e PORT. Use uma conta de migração e uma de execução com apenas leitura e escrita dos dados. Não use a base auxiliar em produção. Faça backup. Execute npm ci com dependências de desenvolvimento e npm run build. O build precisa de acesso ao MySQL via DATABASE_URL e permissão de migração. Após compilar, executa db:deploy para aplicar migrações pendentes e criar Store 1 se faltar, usando STORE_WHATSAPP ou o padrão do projeto. Na Hostinger, provisione o banco no painel se a conta não puder criar bancos. Uma falha na preparação interrompe a implantação. Produtos de exemplo só entram com npm run db:seed manual. Inicie com npm run start e configure reinício, proxy HTTPS e limite de envio compatível com 10 MB. Valide /, /login e um pedido. Reverta o código para o commit anterior se necessário e restaure em nova base se o esquema antigo for incompatível.

## Backup e manutenção
Com MySQL do XAMPP em execução, use a ferramenta do próprio servidor em uma pasta privada. Não grave senhas na linha de comando.
```powershell
C:\xampp\mysql\bin\mysqldump.exe -u USUARIO -p --single-transaction --hex-blob --result-file=C:\Backups\ari.sql ari_catalogo
```
Inclui imagens do banco. Guarde também Git, public e segredos separadamente, criptografados. Faça cópia diária com rotação. Teste em base vazia separada abrindo o cliente mysql nessa base e executando `SOURCE C:/Backups/ari.sql`. Confira contagens, fotos e pedidos antes de qualquer troca. Revise espaço, erros, ativos sem referência e atualizações mensalmente.

[[00 - Dashboard]]
Em Configurações → Backup exporte o catálogo JSON e confira a prévia no destino. O limite é 64 MB. A importação atualiza os códigos coincidentes e a loja. A versão ari-2 inclui os pedidos, despesas, registros e notificações, visitas, fotos vinculadas e frequência da agenda. Conta, senha, sessão, chaves e outras cópias ficam fora. O arquivo JSON contém dados pessoais e não é criptografado. Restrinja o acesso e guarde em armazenamento criptografado.
WhatsApp da loja em Configurações → Geral. Para enviar PDF pela API da Meta configure WHATSAPP_PHONE_ID, WHATSAPP_TOKEN e WHATSAPP_GRAPH_VERSION no servidor. O número da API deve corresponder à loja. Sem essas variáveis o painel oferece anexo manual para pedidos confirmados.

### Agenda do catálogo
Em Configurações → Backup, escolha uma cópia diária (padrão), semanal, a cada 30 dias ou pause. A primeira execução ocorre ao iniciar o servidor. Trocar a frequência reinicia a contagem. O processo Node verifica pendências a cada minuto e retoma ao iniciar. Falhas têm nova tentativa após 15 minutos. A rotação mantém sete cópias por padrão e acontece após uma gravação bem-sucedida. A agenda mostra o horário de Boa Vista.

O JSON comprimido fica no mesmo banco, dividido em partes de 512 KiB. Baixe o arquivo e use Restaurar backup para conferir os totais. Confirme com a senha atual do administrador do destino. A importação mantém registros ausentes do arquivo e atualiza pedidos com o mesmo identificador. Mantenha também o backup completo externo para recuperar o banco em caso de perda.

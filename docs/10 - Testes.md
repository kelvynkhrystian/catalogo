# Testes

Execute no diretório do projeto com banco local de testes preenchido e Chrome instalado.
```powershell
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run build
```
Para escrita use exclusivamente MySQL em 127.0.0.1 com uma base descartável ari_test_NUMERO. Defina DATABASE_URL, APP_URL http://127.0.0.1:3018, E2E_WRITE=1, ADMIN_PASSWORD, E2E_EMAIL e E2E_PASSWORD de teste. Execute npm run build, npm run db:seed e npm run test:e2e. A suíte inicia servidor próprio, redefine a conta de teste e registra atividades. Sem escrita a prévia usa a porta 3002.

- [x] Conferir contagem da sacola após recarregar, filtros e proporções das fotos
- [x] Verificar link e download sem mensagem externa
- [x] Conferir proteção do painel, upload e leitura WebP
- [ ] Validar em telefone real e combinar um pedido de homologação

[[00 - Dashboard]]

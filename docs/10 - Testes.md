# Testes

Execute no diretório do projeto com banco local de testes preenchido e Chrome instalado.
```powershell
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run build
```
Para a suíte completa use `$env:E2E_WRITE='1'` no PowerShell antes do Playwright e remova com `Remove-Item Env:E2E_WRITE` depois. Habilita criação e limpeza do pedido e produto de teste e salvamento de configurações inalteradas. Nunca rode contra produção. O servidor em 3002 e o terminal devem usar a mesma base. A suíte presume a carga original. Sem a flag os testes de criação são pulados.

- [x] Conferir contagem da sacola após recarregar, filtros e proporções das fotos
- [x] Verificar link e download sem mensagem externa
- [x] Conferir proteção do painel, upload e leitura WebP
- [ ] Validar em telefone real e combinar um pedido de homologação

[[00 - Dashboard]]

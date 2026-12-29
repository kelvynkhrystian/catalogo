# Segurança

Senha somente em ADMIN_PASSWORD. Use segredo aleatório de pelo menos 24 caracteres. Cookie HttpOnly por oito horas, SameSite Lax, Secure quando APP_URL usa HTTPS. Para revogar acessos remova sessões de Session e altere o segredo. Limite de login em memória por processo. Na hospedagem aplique também limite de requisições no proxy e proteção contra spam de pedidos. Restrinja o banco a localhost ou rede privada e use privilégios mínimos. Logs de aplicação não incluem o conteúdo dos pedidos. Mantenha backups e logs fora da pasta pública. Defina retenção e aviso de privacidade antes do lançamento.

[[00 - Dashboard]]

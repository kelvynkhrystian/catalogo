# Arquitetura

Next.js App Router e React com TypeScript estrito. Serviço Node dedicado à loja.

```mermaid
flowchart LR
 A[Visitante] --> B[Vitrine e sacola]
 B --> C[Ação de pedido]
 C --> D[(MySQL)]
 C --> E[Link do WhatsApp]
 F[Administrador] --> G[Sessão e ações protegidas]
 G --> D
```
Ver [[03 - Banco de Dados]] e [[05 - Backend]].

[[00 - Dashboard]]

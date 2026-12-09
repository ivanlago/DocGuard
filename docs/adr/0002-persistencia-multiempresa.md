# ADR 0002 — Persistência multiempresa

A aplicação usa Drizzle com node-postgres. O runtime usa a conexão com pool do Neon. O executor de migrações usa conexão direta independente. PGlite executa a mesma migração versionada durante os testes locais.

O serviço cria a organização e o vínculo owner na mesma transação após confirmar o e-mail do usuário na base. A interface obtém a identidade pela sessão Auth.js e a listagem consulta os vínculos pelo usuário autenticado. A chave estrangeira composta de documentos exige que documento e categoria pertençam à mesma organização. As datas de emissão e validade usam DATE. O status temporal será calculado a partir dessas datas e do fuso da empresa.

```mermaid
erDiagram
    USERS ||--o{ ACCOUNTS : possui
    USERS ||--o{ SESSIONS : abre
    USERS ||--o{ MEMBERSHIPS : recebe
    ORGANIZATIONS ||--o{ MEMBERSHIPS : concede
    ORGANIZATIONS ||--o{ CATEGORIES : organiza
    ORGANIZATIONS ||--o{ DOCUMENTS : possui
    CATEGORIES o|--o{ DOCUMENTS : classifica
```

A tabela verification_tokens mantém os tokens para consumo pelo Auth.js. O Auth.js v5 beta foi escolhido pela integração com App Router, Resend e o adaptador oficial Drizzle. Sua versão fica registrada no lockfile. O controle fino de acesso documental e o RBAC nas próximas rotas seguem pendentes.

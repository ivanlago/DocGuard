# ADR 0001 — Demonstração sem dependências externas

A demonstração pública é uma rota só de leitura com dados de exemplo no código. A data de referência fixa permite reproduzir as contagens e os estados da referência visual. Busca e filtros usam parâmetros na URL. O cálculo de validade fica no domínio para reutilização nas consultas autenticadas.

A futura área autenticada deve ter seu próprio ponto de entrada e consultar o banco com contexto de organização estabelecido no servidor.

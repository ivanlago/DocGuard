# Orientações do DocGuard

- Use Node.js 22+ e pnpm. Os comandos estão no README.
- `app/` contém rotas e componentes Next.js. `domain/` concentra regras independentes de infraestrutura.
- `docguard-kit/` preserva os materiais de origem. `public/` serve os recursos utilizados pela aplicação.
- Adote pt-BR como idioma padrão. Use datas civis para validade e timestamps para eventos.
- Registre decisões arquiteturais em `docs/adr/` e evidências de execução em `PLAN.md`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

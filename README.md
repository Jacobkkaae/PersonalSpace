# PersonalSpace

PersonalSpace is a personal productivity and learning project. **Today**, it runs locally as a web app with a private recipe collection. Sign in with a manually created account, search by title or category, and create, edit or delete recipes with ordered ingredients and instructions.

**Long term**, the goal is a self-hosted website and installable mobile app with the same core features, backend and data. Start with one owner, keep accounts independent, and eventually allow access over public HTTPS without a VPN. Private data always requires sign-in.

Development uses React and Vite, Fastify, PostgreSQL and shared TypeScript packages in npm workspaces. No domain or production server is needed. Login, the recipe collection and individual recipe views have their own URLs. Supported browsers can install PersonalSpace as an online-only Progressive Web App (PWA). The server must be reachable to use it. Public deployment is future work.

**Returning after a break?** Start with [Project status](docs/PROJECT_STATUS.md).
**New computer?** Follow [Local development](docs/DEVELOPMENT.md). Git brings over code and documentation, not local credentials, database contents or unpushed changes.

- [Architecture](docs/ARCHITECTURE.md) — where a request goes and which files to change.
- [Roadmap](docs/ROADMAP.md) — proposed phases and longer-term features.
- [Decisions](docs/DECISIONS.md) — commitments, preferences and open choices.
- [Deployment](docs/DEPLOYMENT.md) — current configuration and blockers before public access.
- [Agent instructions](AGENTS.md) — collaboration, approvals and handoff.

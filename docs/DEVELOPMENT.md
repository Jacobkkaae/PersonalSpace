# Local development

Develop on the laptop until PersonalSpace is useful for regular personal use. No domain, Linux host, Cloudflare, Tailscale or VPN is needed. Keep production credentials and settings separate.

Use Node.js 24 (matching the container builds), npm and Docker Compose with PostgreSQL 16, or supply your own PostgreSQL database. Run commands from the repository root. [Local Compose](../compose.yaml) runs only PostgreSQL, bound to loopback; the API and Vite run on the host.

## First run

Create a root `.env` (ignored by Git). This example is for a **local, disposable** database only. Replace the password in both places with the same URL-safe value.

```dotenv
POSTGRES_DB=personalspace
POSTGRES_USER=personalspace
POSTGRES_PASSWORD=replace_me
DATABASE_URL=postgresql://personalspace:replace_me@127.0.0.1:5432/personalspace
WEB_ORIGIN=http://localhost:5173
COOKIE_SECURE=false
```

```sh
npm ci
docker compose up -d --wait database
npm run db:migrate --workspace @personal-space/api
npm run user:create --workspace @personal-space/api
```

Skip the Compose step for an existing PostgreSQL server. Check that `DATABASE_URL` targets the development database before migrating. Create a user only when needed; the prompt asks for email and password. Changing the Compose variables does not reinitialize an existing database volume.

## Daily use

Start the database if stopped, then run `npm run dev:api` and `npm run dev:web` in separate terminals. Open [the web app](http://localhost:5173). Check [API health](http://localhost:3000/health) and [database connectivity](http://localhost:3000/health/database) separately. Neither proves migrations are current.

Use localhost consistently in the browser. If Vite uses another port, match `WEB_ORIGIN` to the actual origin and restart the API. To override the default API base (`http://localhost:3000`), set `VITE_API_URL` in `apps/web/.env` and restart Vite. Never put secrets in Vite variables.

## Possible development proxy

**Not configured.** A Vite proxy could forward `/api/recipes` to Fastify's `/recipes`, mirroring the [preferred production layout](ARCHITECTURE.md#proposed-same-origin-requests). This would reduce cross-origin differences but add a rewrite rule to maintain alongside Nginx. Discuss it before implementation. Keep the direct API URL for now; setting `VITE_API_URL=/api` alone does not configure a proxy.

## Checks

| Command                                         | Scope                                                  |
| ----------------------------------------------- | ------------------------------------------------------ |
| `npm test`                                      | Vitest, including password and recipe validation tests |
| `npm run typecheck:api`                         | API (root `typecheck` also checks only the API)        |
| `npm run typecheck:web`                         | Web client                                             |
| `npm run build --workspace @personal-space/web` | Production web build                                   |
| `npm run format:check`                          | Prettier, without rewriting files                      |

After changing the [database schema](../apps/api/src/database/schema.ts), run `npm run db:generate --workspace @personal-space/api`, review the [generated migration](../database/migrations/), then apply it locally with the migration command above. Include migration metadata with the schema change.

## Switching computers

Refresh [the handoff](PROJECT_STATUS.md) if needed. Commit and push the relevant work on the source machine. On the other machine, check for local changes, switch to the same branch and use `git pull --ff-only`. Reinstall if the lockfile changed and apply outstanding migrations to that machine's development database.

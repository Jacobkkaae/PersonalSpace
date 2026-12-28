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
npm ci # clean install of packages, only use on new device or if packages updated.
docker compose up -d --wait database # for daily startup after having been shut down.
npm run db:migrate --workspace @personal-space/api # only for database changes
npm run user:create --workspace @personal-space/api # only to create a new user
```

Skip the Compose step for an existing PostgreSQL server. Check that `DATABASE_URL` targets the development database before migrating. Create a user only when needed; the prompt asks for email and password. Changing the Compose variables does not reinitialize an existing database volume.

## Daily use

Start the database if stopped, then run `npm run dev:api` and `npm run dev:web` in separate terminals. Open [the web app](http://localhost:5173). Check [API health](http://localhost:3000/health) and [database connectivity](http://localhost:3000/health/database) separately. Neither proves migrations are current.

## Development proxy

Open the app using the exact `WEB_ORIGIN` (default `http://localhost:5173`, no trailing slash). A different port or using `127.0.0.1` instead of `localhost` changes the origin. Browsers supply the header automatically; for manual API writes, including login and logout, send `Origin: http://localhost:5173` or the configured equivalent. Missing, null or mismatched origins return 403.

The [Vite server](../apps/web/vite.config.ts) forwards `/api/` requests to Fastify on `127.0.0.1`, stripping `/api`. For example, [proxied health](http://localhost:5173/api/health) reaches `/health`. The port defaults to 3000; if you change `API_PORT` in the root `.env`, restart both servers. No local DNS or production proxy is needed.

The [web client](../apps/web/src/api.ts) defaults to `/api`. An absolute `VITE_API_URL` in `apps/web/.env` bypasses the proxy; for direct cross-origin access, match `WEB_ORIGIN` to the actual browser origin. Restart Vite after changing the override. Never put secrets in Vite variables.

## Checks

| Command                                         | Scope                                                |
| ----------------------------------------------- | ---------------------------------------------------- |
| `npm test`                                      | Unit and mocked route/client tests; no Docker needed |
| `npm run test:integration`                      | PostgreSQL sessions and recipe isolation (Docker)    |
| `npm run typecheck:api`                         | API (root `typecheck` also checks only the API)      |
| `npm run typecheck:web`                         | Web client                                           |
| `npm run build --workspace @personal-space/web` | Production web build                                 |
| `npm run format:check`                          | Prettier, without rewriting files                    |

### Integration tests

With Docker Desktop running, run `npm run test:integration` from the root. No running development database, API or web server is required. The first run may download the PostgreSQL 16 Alpine image.

The [test setup](../apps/api/test/postgres.ts) starts one disposable database per run on a random loopback port, applies the existing migrations and removes the container during teardown. [Worker setup](../apps/api/test/setup.ts) sets the test connection before the API loads. Do not edit your development connection. Add new `*.integration.ts` files under [the API test directory](../apps/api/test/); use distinct test users because files share the database during a run.

### Database changes

After changing the [database schema](../apps/api/src/database/schema.ts), run `npm run db:generate --workspace @personal-space/api`, review the [generated migration](../database/migrations/), then apply it locally with the migration command above. Include migration metadata with the schema change.

## Switching computers

Refresh [the handoff](PROJECT_STATUS.md) if needed. Commit and push the relevant work on the source machine. On the other machine, check for local changes, switch to the same branch and use `git pull --ff-only`. Reinstall if the lockfile changed and apply outstanding migrations to that machine's development database.

## Shutdown when done developing

Stop the web and api processes running in the terminals.

```sh
docker compose stop database
```

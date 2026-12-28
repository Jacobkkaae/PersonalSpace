# Production deployment

**Deferred.** The Linux PC is currently unavailable and no domain has been purchased for this project. Continue [local development](DEVELOPMENT.md). This is a review of repository configuration and a plan for later, not a record of a live deployment.

## What exists

[Production Compose](../compose.production.yaml) defines PostgreSQL 16 with a persistent volume and no published database port. It publishes the [Fastify API](../apps/api/Dockerfile) on host port 3000 and the [Nginx web image](../apps/web/Dockerfile) on 8080. Neither binding is restricted to loopback. Nginx serves the built Vite files with its default configuration. The repository does not configure TLS, a tunnel, an API reverse proxy or a frontend routing fallback.

Current configuration inputs:

- Supply `POSTGRES_DB`, `POSTGRES_USER` and `POSTGRES_PASSWORD` privately. Compose builds the API connection URL using host `database`; use URL-safe credentials for this interpolation.
- Set `WEB_ORIGIN` to the exact browser origin, including scheme and non-default port. Today, `VITE_API_URL` must point to a browser-reachable API, not a container name. It is embedded at build time; rebuild the web image after changing it. Never include secrets.

## Production target

The preferred path is public HTTPS through Cloudflare DNS and Cloudflare Tunnel to the always-on Linux PC. The server-side connector (`cloudflared`) makes an outbound connection, so the home network needs neither a public IP nor port forwarding. Clients need no tunnel software. Direct hosting with port forwarding and Caddy would avoid the tunnel provider but requires inbound connectivity and securing the exposed entry point.

The domain and hosting method are undecided. For example, `https://jacobkramerkaae.dk` could host the application, or `https://app.jacobkramerkaae.dk` could leave the root free for a portfolio. Neither is configured or a default.

In the preferred Compose setup, only the web entry point would receive tunnel traffic. Nginx would serve static assets and fall back to `index.html` for frontend routes such as `/recipes/<uuid>`. It would proxy `/api/` to Fastify on the internal network, stripping the prefix (e.g. `/api/auth/login` → `/auth/login`). Keep API errors out of the frontend fallback. Build the client with `VITE_API_URL=/api` only once that proxy exists.

## Before public access

- **Known blocker: Secure cookies.** The [auth routes](../apps/api/src/auth/routes.ts) require `COOKIE_SECURE` to equal the string `true`. Production Compose does not forward it. Setting it only in the Compose environment file is insufficient. Pass `COOKIE_SECURE: "true"` to the API service and recreate the container before public deployment. Keep local HTTP working.
- **Network boundary:** Establish HTTPS, review proxy trust and security headers, and audit Docker bindings and firewall rules. Remove direct public access to the API and keep PostgreSQL private. Verify that only intended entry points are reachable.
- **Authentication:** Login currently checks for nonempty credentials, not a full runtime schema. Validate input, rate-limit login attempts, review CSRF defenses and check session expiry, invalidation and cookie flags. Do not rely on CORS alone for CSRF protection.
- **Authorization:** Test unauthenticated requests and cross-account isolation for all private operations, including list, read, update and delete. Keep registration closed.
- **Operations:** Review production environment values, secret handling and dependency security. Establish scheduled database backups and test restoration before relying on them.

## Release checks

1. Confirm the target database and back it up before migrations. Review generated SQL and have a restore plan.
2. Build the images with the intended environment. The API startup command does not run migrations. With the database healthy, run `npm run db:migrate` from the API workspace in the target environment before serving the new version.
3. Check both health endpoints internally. From outside the home network without Tailscale, verify HTTPS, direct links and refresh, login, session persistence, recipe changes and logout. Inspect the Secure and HttpOnly flags and confirm logout clears the cookie and invalidates the session.
4. If a release fails, check schema compatibility before rolling back the application. Do not remove the production volume to troubleshoot startup.

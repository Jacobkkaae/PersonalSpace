# Production deployment

[Production Compose](../compose.production.yaml) defines PostgreSQL 16 with a persistent volume, a [Fastify API](../apps/api/Dockerfile) on host port 3000 and an [Nginx web image](../apps/web/Dockerfile) on host port 8080. It does not configure TLS or document a live host.

## Production target

The goal is to self-host on an always-on Linux PC and provide public HTTPS access to the website and future mobile app without Tailscale. Public reachability does not mean anonymous access to private data.

The repository does not establish whether the current host uses Tailscale outside Compose. The public connection method has not been chosen or configured here.

## Configuration

- Supply `POSTGRES_DB`, `POSTGRES_USER` and `POSTGRES_PASSWORD` privately. Compose builds the API connection URL using host `database`; use URL-safe credentials for this interpolation.
- Set `WEB_ORIGIN` to the exact browser origin, including scheme and non-default port. Set `VITE_API_URL` to the browser-reachable API URL, not a container name. Rebuild the web image after changing it.
- **HTTPS gap:** [Auth routes](../apps/api/src/auth/routes.ts) require `COOKIE_SECURE` to equal the string `true` to mark the session cookie Secure. Production Compose currently does not forward it. Setting it only in the Compose environment file is insufficient. For HTTPS, pass `COOKIE_SECURE: "true"` under the API service's environment and recreate the API container.

## Release checks

1. Confirm the target database and back it up before migrations. Review generated SQL and have a restore plan.
2. Build the images with the intended environment. The API startup command does not run migrations. With the database healthy, run `npm run db:migrate` from the API workspace in the target environment before serving the new version.
3. Check both health endpoints, then test login, session persistence, recipe changes and logout through the actual public URLs. Inspect the cookie flags in browser developer tools.
4. If a release fails, check schema compatibility before rolling back the application. Do not remove the production volume to troubleshoot startup.

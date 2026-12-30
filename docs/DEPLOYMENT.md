# Production deployment

**Public deployment is deferred.** The production containers can run on the laptop for verification during development. A domain and the Linux PC are only needed for the eventual hosting setup, not for testing the application stack.

## What exists

[Production Compose](../compose.production.yaml) keeps PostgreSQL 16 and the [Fastify API](../apps/api/Dockerfile) on the Compose network without publishing their ports. Only [Nginx](../apps/web/Dockerfile) publishes a host port, HTTP on `127.0.0.1:8080`. The API sets `COOKIE_SECURE: "true"`. Serve the browser over HTTPS through a host-side TLS proxy or tunnel; Compose itself does not terminate TLS.

The web image installs the [Nginx configuration](../apps/web/nginx.conf) as its default server. It serves the built Vite files and falls back to `index.html` for frontend routes such as `/recipes/<uuid>`. It forwards `/api/` to `http://api:3000/`, removing the prefix and preserving API errors. The PWA manifest at `/manifest.webmanifest` is served as `application/manifest+json`. A missing manifest, bare `/api` and missing files under `/assets/` return 404 rather than the app shell.

Current configuration inputs:

- Supply `POSTGRES_DB`, `POSTGRES_USER` and `POSTGRES_PASSWORD` privately. Compose builds the API connection URL using host `database`; use URL-safe credentials for this interpolation.
- Set `WEB_ORIGIN` to the exact browser origin, including scheme and non-default port. Leave `VITE_API_URL` unset for the default `/api`. The production content security policy blocks cross-origin API URLs even if CORS permits them. This value is built into the client; rebuild after changes and never include secrets.

### Browser security headers

[Nginx](../apps/web/nginx.conf) applies the following policies to successful and error responses. They do not change the Vite development server.

- Content Security Policy limits resource loads, API connections and form submissions to the same origin. It disallows inline scripts and styles, base URLs, embedded objects and frames. Both `frame-ancestors 'none'` and `X-Frame-Options: DENY` prevent embedding PersonalSpace.
- `X-Content-Type-Options: nosniff` enforces declared script and stylesheet types. `Referrer-Policy: same-origin` keeps page URLs out of cross-origin referrers. Permissions Policy disables camera, microphone and geolocation; revisit camera access before adding receipt capture.
- Only `/api` and its descendants get `Cache-Control: no-store`. Keep private responses out of future service worker caches as well. Keep header directives together at server scope: adding one inside a location can disable inheritance of the others.

## Checking production on the laptop

### Repeatable Windows test

Start Docker Desktop and complete the [one-time Caddy setup](#local-https-on-windows). From the repository root:

| Command               | What it does                                                                                                                                            |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run prod:local`  | Build and start the three containers, apply migrations and run Caddy in this terminal. Leave it open.                                                   |
| `npm run prod:wifi`   | Start the same stack for [trusted home Wi-Fi](#android-over-trusted-home-wi-fi), with a temporary firewall rule.                                        |
| `npm run prod:status` | In a second terminal, show containers and check HTTPS through to PostgreSQL.                                                                            |
| `npm run prod:stop`   | Ask the first terminal to stop Caddy and the containers. Wait for its prompt before restarting. Also stops leftover containers if the launcher is gone. |

For `prod:local`, open [PersonalSpace](https://127.0.0.1:8443) **on the laptop only**. Ctrl+C in the first terminal also requests shutdown. If interrupted, use `npm run prod:stop` and check status. No firewall changes are needed.

The [launcher](../scripts/production-local.ps1) uses the **personalspace-local** project in Docker Desktop, separate from development and previous disposable checks. Its PostgreSQL volume keeps test accounts and recipes across restarts. Keep the generated database password file at `%LOCALAPPDATA%\PersonalSpace\production-local.env` with that volume. It is not your app password.

**Once per test database**, create your own login in a second terminal while the stack runs:

```powershell
docker exec -it personalspace-local-api-1 npm run user:create
```

### Manual disposable checks

Keep the [normal Vite workflow](DEVELOPMENT.md) unchanged. Use the same production file with a **separate Compose project name** and disposable credentials. A different file name alone does not isolate Compose services. Set `WEB_ORIGIN` to the exact HTTPS test URL, not the internal HTTP address. Keep the local certificate and private key outside the build context.

1. Choose a fresh project name and provide test-only database values. For example, use `docker compose -p personalspace-check --env-file .env.production.local -f compose.production.yaml` as the prefix for each command below. Ensure shell variables do not override the test values.
2. Run `config --quiet`, then `up --build -d --wait`. Confirm with `ps` that only Nginx publishes a port. Run `exec web nginx -t`, then `exec api npm run db:migrate` and `exec api npm run user:create` against the fresh database.
3. Use [local Caddy](#local-https-on-windows) with `WEB_ORIGIN=https://127.0.0.1:8443`. Check login, cookie flags, refresh, a protected deep link, recipe writes, rejection of a foreign origin and logout. This does not verify the public TLS chain or forwarded client IPs.
4. Inspect the browser console for policy violations. Check headers on the app shell, assets, authenticated API responses and errors (including 401 and 404). Verify that only API responses carry `no-store`.
5. Stop the listener and use `down` with the same project prefix. Only add `--volumes` when discarding a verified disposable test project. Never remove the real database volume.

### Local HTTPS on Windows

By default the [local Caddy configuration](../Caddyfile.local) accepts HTTPS only on `127.0.0.1:8443` and forwards to Nginx at `127.0.0.1:8080`. It uses HTTP/1.1 and HTTP/2 over TCP, with no UDP, HTTP redirect or admin listener. Laptop-only checks need no firewall change. For phone testing use the [Wi-Fi instructions](#android-over-trusted-home-wi-fi) instead. Neither setup changes Vite.

**Once per laptop:** Install Caddy with `winget install --id CaddyServer.Caddy --exact --source winget --scope user` and open a new terminal so it picks up the updated PATH.

**For manual checks only:** From the repository root in a separate terminal, run the following. The repeatable launcher already runs Caddy for you.

```powershell
caddy run --config Caddyfile.local --adapter caddyfile
```

On first start, Caddy creates a dedicated certificate authority (CA) named PersonalSpace Local. Automatic trust installation is disabled. To trust it for the current Windows user, inspect the root from this local Caddy instance in a second PowerShell terminal, then match the subject and thumbprint in the Windows confirmation:

```powershell
$root = Join-Path $env:APPDATA 'Caddy\pki\authorities\personalspace\root.crt'
[Security.Cryptography.X509Certificates.X509Certificate2]::new($root) | Format-List Subject, Thumbprint
Import-Certificate -FilePath $root -CertStoreLocation Cert:\CurrentUser\Root
```

Trust applies to certificates signed by this CA, not just PersonalSpace. Keep the private keys in Caddy's profile directory; never copy them into the repository or to another device. Caddy renews the site certificate automatically. To withdraw trust, use `certmgr.msc` → Trusted Root Certification Authorities → Certificates and remove only the PersonalSpace Local root matching that thumbprint.

Open [the HTTPS app](https://127.0.0.1:8443) without a certificate warning and check [database health](https://127.0.0.1:8443/api/health/database). Use the exact IP, not `localhost`: the certificate and write-origin check depend on it. Stop Caddy with Ctrl+C when finished. The CA and its trust persist between runs.

### Android over trusted home Wi-Fi

Use only on a trusted network. A private IP or Windows firewall profile does not mean the network is trustworthy. Other devices on the subnet can reach the login screen, but private data still requires a session.

1. Connect the laptop and phone to the same Wi-Fi. Stop any previous launcher before changing modes. Run `npm run prod:wifi` from the repository root. Check the displayed network before accepting the Windows administrator prompt for the [firewall monitor](../scripts/wifi-firewall.ps1).
2. Open the printed HTTPS address **on both devices**. The API accepts writes from that exact origin. The [laptop commands](#repeatable-windows-test) share the same accounts and recipes, but different addresses have separate browser sessions. If the laptop IP changes, use the new URL and reinstall the phone shortcut or app if necessary.
3. The rule permits only Caddy on the detected Wi-Fi interface, current profile, laptop IPv4 address, local subnet and TCP port 8443. The monitor removes it on shutdown, detected network change or after one hour. Stop before switching networks. Docker and Vite bindings are unchanged.
4. Transfer **only** the public `root.crt` from the [Windows setup](#local-https-on-windows) to the phone via a trusted channel, such as paired Bluetooth or USB. In Android Settings search for **Install a certificate**, choose **CA certificate** (not Wi-Fi certificate) and select the file. This trusts the CA beyond PersonalSpace in clients that accept user-installed roots. Remove just this user CA when no longer needed.
5. In Android Chrome open the Wi-Fi URL and check for login without a certificate warning. If Chrome still marks the connection insecure after installing the CA, force-stop Chrome in Android Settings and reopen it. This resolved a shortcut-only install prompt on Chrome 159. Do not bypass warnings.
6. Use `npm run prod:stop` in another terminal. If the firewall monitor itself was interrupted, inspect `Get-NetFirewallRule -Name 'PersonalSpace-WiFi-*'` and remove only the matching stale rule in administrator PowerShell.

## Production target

The preferred path is public HTTPS through Cloudflare DNS and Cloudflare Tunnel to the always-on Linux PC. The server-side connector (`cloudflared`) makes an outbound connection, so the home network needs neither a public IP nor port forwarding. Clients need no tunnel software. Direct hosting with port forwarding and Caddy would avoid the tunnel provider but requires inbound connectivity and securing the exposed entry point.

The domain and hosting method are undecided. For example, `https://jacobkramerkaae.dk` could host the application, or `https://app.jacobkramerkaae.dk` could leave the root free for a portfolio. Neither is configured or a default.

In the preferred setup, only Nginx would receive tunnel traffic. Before deployment, verify how the trusted ingress conveys the original HTTPS scheme and client IP. Nginx currently forwards its own connection scheme, which may be HTTP behind a TLS terminator.

## Before public access

- **Network boundary:** Establish public HTTPS, review proxy trust and verify the ingress preserves security headers. Evaluate HSTS only after the permanent domain reliably serves HTTPS. Audit host bindings and firewall rules. Verify that only intended entry points are reachable.
- **Authentication:** Fastify currently sees Nginx as the source for proxied logins. Configure trusted proxies for the chosen ingress and verify that distinct clients get separate login limits. Check origin protection, session expiry, invalidation and [cookie flags](../apps/api/src/auth/sessionCookie.ts) through that ingress.
- **Authorization:** Test unauthenticated requests and cross-account isolation for all private operations, including list, read, update and delete. Keep registration closed.
- **Operations:** Review production environment values, secret handling and dependency security. Establish scheduled database backups and test restoration before relying on them.

### Dependency review (2026-12-29)

The full npm audit reported four moderate findings from [one esbuild development server advisory](https://github.com/advisories/GHSA-67mh-4wv8-2f99). Drizzle Kit 0.31.11 pulls in esbuild 0.18.20 through `@esbuild-kit/esm-loader` and `@esbuild-kit/core-utils`. That copy transforms code; PersonalSpace does not run its development server. The API image includes migration tools, so the clean `npm audit --omit=dev` result alone does not describe the image.

Keep the current versions rather than force npm's proposed downgrade to Drizzle Kit 0.18.1. Recheck the full audit when updating tooling and before release, or sooner if the development server is introduced.

## Release checks

1. Confirm the target database and back it up before migrations. Review generated SQL and have a restore plan.
2. Build the images with the intended environment. The API startup command does not run migrations. With the database healthy, run `npm run db:migrate` from the API workspace in the target environment before serving the new version.
3. Check both health endpoints internally. From outside the home network without Tailscale, verify HTTPS, direct links and refresh, login, session persistence, recipe changes and logout. Inspect the Secure and HttpOnly flags and confirm logout clears the cookie and invalidates the session.
4. If a release fails, check schema compatibility before rolling back the application. Do not remove the production volume to troubleshoot startup.

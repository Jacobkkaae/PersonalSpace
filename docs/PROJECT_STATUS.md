# PersonalSpace handoff

**2026-12-29 · Phase 3 — Progressive Web App · Desktop and Android installation and cross-device tests passed**

**Android test:** The isolated production project `ps-android-590hr5zd` uses disposable data and the laptop's Wi-Fi HTTPS origin. Builds, migrations and Nginx validation passed. Only Nginx publishes a loopback port. [Caddy](../Caddyfile.local) defaults to loopback; a test shell can opt into [trusted home Wi-Fi](DEPLOYMENT.md#android-over-trusted-home-wi-fi). The owner chose the subnet rather than a single phone IP. Vite and Docker bindings are unchanged.

**Verification:** Caddy rejected an out-of-subnet probe with 403. The laptop browser loaded login over trusted Wi-Fi HTTPS; database health, manifest, no-store and origin checks passed. Verified the temporary Caddy-only firewall rule for Wi-Fi TCP 8443, the laptop address and home subnet. Disabled the two broad Caddy exceptions. The test rule monitor removes its rule when Caddy exits, the network changes or one hour elapses.

**Android installation:** After installing the local CA, Chrome 159 initially reported an insecure connection and offered only a shortcut. Force-stopping and reopening Chrome resolved it. The owner installed PersonalSpace and confirmed it looked right on launch. No app changes were needed.

**Cross-device verification:** The owner confirmed sign-in on both devices, Android session persistence after relaunch, recipe creation on the laptop and editing on Android with changes visible after refresh, and independent logout. Both clients used the same Wi-Fi HTTPS origin and disposable account.

**Shutdown:** Stopped the Android test proxy and all three test containers. Verified the temporary firewall rule was gone, both test ports were closed and Vite, Fastify and the development database remained running. The test containers and volume are retained. The test API exited with code 137 after a five-second stop timeout; allow more time on the next shutdown.

**Repeatable laptop tests:** [Windows commands](DEPLOYMENT.md#repeatable-windows-test) use the separate `personalspace-local` Compose project and persistent test volume. Verified build, migrations, HTTPS database health, status, stop and restart. A temporary account survived restart and was removed. Development ports stayed up. Even 20 seconds did not prevent API exit 137; the [local override](../compose.production.local.yaml) forwarded SIGTERM and the API exited promptly (143). The test stack is stopped. Create a test login on first use.

**Wi-Fi launcher:** [npm run prod:wifi](DEPLOYMENT.md#android-over-trusted-home-wi-fi) shares the laptop test volume and sets the exact Wi-Fi origin. Verified detection, HTTPS database health, status, Caddy-only rule scope including the current Windows profile, and zero remaining test rules after shutdown. The one-hour and network-change exits were not exercised.

**Deep links:** The laptop browser returned to the requested recipe after login and retained it on reload. The owner confirmed Android opened the external link in the installed app and returned to that recipe after sign-in. Removed the disposable account, recipe and session. Stopped the test stack and verified no test firewall rules remained.

**Next:** The online-only Phase 3 baseline is complete for Windows and Android. Choose the first Phase 4 feature together. iOS installation and standalone launch remain unverified. Revisit installation guidance or a button only when hosting on a public domain in Phase 6.

**Laptop HTTPS:** Caddy 2.11.9 is installed for the Windows user. A dedicated PersonalSpace Local CA lives outside the repository. See [startup and Windows trust](DEPLOYMENT.md#local-https-on-windows).

**Verification:** Production Compose project `ps-caddy-7zqjxb2g` used disposable data. Configuration, builds, Nginx validation and migrations passed. With the local CA supplied directly to the test client, TLS 1.3, database health, assets and icons, browser security headers, API no-store, foreign-origin rejection, login, Secure/HttpOnly/SameSite cookies, recipe creation, deep link, read, deletion and logout invalidation passed.

**Windows trust and manifest:** The owner trusted the local CA for the current Windows user. PowerShell and the browser verified HTTPS without a certificate override. Windows curl could not check local certificate revocation. [Nginx](../apps/web/nginx.conf) now serves the manifest as `application/manifest+json`. Verified the manifest and icons in the browser, a 404 with the manifest temporarily absent, React deep links, security headers and API cache policy. Caddy stopped and the disposable stack and volume were removed. The development database is still running.

**Online-only PWA:** [HTML metadata](../apps/web/index.html) links the [manifest](../apps/web/public/manifest.webmanifest), green [PS monogram](../apps/web/public/icons/ps.svg) and Apple touch icon. The manifest requests standalone launch at `/` and includes 192 and 512 px PNGs plus a separate maskable Android icon. No service worker, new dependency or change to authentication or the Vite proxy.

**Step 3.1 verification:** The owner installed PersonalSpace from `http://localhost:5173` using Chrome's normal installation flow on Windows and confirmed it opened in its own standalone window. Chrome 159 reported no manifest or installability errors. All PNG dimensions and the Android maskable icon's safe area passed. Vite served the manifest and icons with the expected content types and the same bytes as the production build. Web typecheck, 45 regular tests and the production web build passed.

**Working baseline:** React Router provides protected UUID recipe URLs, login return and a shared layout. The list, detail and shared create/edit form are separate components. [Vite](DEVELOPMENT.md#development-proxy) and [production Nginx](../apps/web/nginx.conf) strip `/api` before forwarding to Fastify. Nginx supports direct frontend links and refresh. Local launch commands are unchanged.

**Login:** The [login route](../apps/api/src/auth/routes.ts) validates the trimmed email with Zod and preserves nonempty passwords exactly. Invalid input returns 400. The [authentication service](../apps/api/src/auth/service.ts) performs one password verification even for unknown accounts, using a dummy hash to avoid skipping scrypt. Unknown emails and wrong passwords return the same 401 without a session. Response times can still vary.

**Rate limit:** The API allows 10 login requests per minute per source IP using in-memory counters. Proxied clients currently share the proxy's limit. Verify trusted client addresses before public deployment.

**CSRF:** [Origin protection](../apps/api/src/auth/origin.ts) checks writes against the exact `WEB_ORIGIN` before authentication, including login and logout. GET, HEAD and OPTIONS are exempt.

**Session expiry:** [Sessions](ARCHITECTURE.md#authentication) renew for 30 days at most once per 24 hours, never past 90 days from login. Successful login removes expired rows. No migration needed. Recipe requests returning 401 redirect to login and back. Interrupted create/edit drafts stay in memory for the same account and form only. Refreshing loses the draft; saving again is manual.

**Integration tests:** [Session tests](../apps/api/test/session.integration.ts) and [recipe isolation tests](../apps/api/test/recipe-isolation.integration.ts) use Fastify injection with real services and a fresh PostgreSQL 16 container. All five recipe operations require authentication. Two accounts verified session-based ownership on creation, list filtering, matching 404 responses for foreign and missing recipes, and unchanged owner data after denied requests. See [running integration tests](DEVELOPMENT.md#integration-tests).

**Sequence:** [Phase 4 adds features, Phase 5 redesigns the UI and UX, and Phase 6 deploys publicly](ROADMAP.md#proposed-sequence). Offline caching, synchronization and push notifications are separate decisions.

**Existing decisions:** Keep dependency versions unchanged after the [migration tooling review](DEPLOYMENT.md#dependency-review-2026-12-29). Leave [manual provisioning](../apps/api/src/scripts/create-user.ts) unchanged by choice. The owner handles Git changes.

**Before sharing a browser between accounts:** Code review identified a cross-tab case, not yet browser-tested. [App](../apps/web/src/App.tsx) checks the session on mount but does not synchronize login or logout between tabs. An old tab can retain private content and [submit a new recipe](../apps/web/src/recipes.ts) with another account's valid cookie, so no 401 triggers recovery. API ownership checks still apply. Discuss clearing stale views and preventing mismatched saves; verify with two tabs and two test accounts.

**Production checks:** Use [the same production stack on the laptop](DEPLOYMENT.md#checking-production-on-the-laptop) during each phase when needed. Production Compose sets Secure cookies and publishes only Nginx on 127.0.0.1:8080. Public deployment remains deferred: the real ingress, certificate chain, client-IP forwarding, external reachability and Linux host controls require [release checks](DEPLOYMENT.md#before-public-access).

**Phase 2 review:** Both type checks, 45 regular tests, 16 isolated PostgreSQL integration tests and the production web build passed.

**Earlier production verification:** Compose validation, Nginx configuration and migrations passed. Local HTTPS checks covered cookie flags, origin rejection and logout invalidation. Over local HTTPS, 17 response checks verified header coverage on pages, assets, API successes and errors. Chrome completed login, recipe creation, editing, refresh, deletion and logout without policy violations. All 12 API responses carried `no-store` with no cache hits. The disposable stack was removed.

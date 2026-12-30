# PersonalSpace handoff

**2026-12-30 · Phase 4 — Receipt recognition and spending · Planning**

**Start here:** Read the [Phase 4 design brief](RECEIPTS_AND_PRODUCTS.md) for the owner's examples, reasoning, alternatives and open questions. The [first experiment](RECEIPTS_AND_PRODUCTS.md#first-experiment) is a proposal, not implementation approval.

**Priority:** Start with [Danish supermarket receipts](ROADMAP.md#receipts-spending-and-budgets). No receipt implementation, model benchmark or database change yet. The owner wants accurate extraction with little correction, ideally under a minute, and at most 50 DKK/month in AI usage. See [decisions and open options](DECISIONS.md#phase-4-direction).

**Next conversation:** Discuss and agree on a small recognition experiment before implementing anything. Compare the same 5–10 representative receipt photos against manually checked results. Include mixed food/non-food purchases, weighted items, discounts, _pant_ and unclear print. Measure line and total accuracy, corrections needed, failures, end-to-end time and cost per receipt including retries. Agree on sample handling, providers and a test spending limit before paid calls. No provider or paid service has been chosen.

**Candidates, not selections:** GPT-5.4 nano, GPT-5.4 mini and Gemini 3.1 Flash-Lite were discussed. Recheck availability and prices before testing. A local comparison is optional (GTX 1080, roughly Ryzen 5 3600X and likely 16 GB RAM). Previous speed and cost estimates were illustrative, not benchmarks.

**Later:** The [shared catalogue](ROADMAP.md#danish-supermarket-offers-and-product-catalogue) should support exact products in recipes and shopping lists. Continuous price collection is the goal; on-demand refresh fills gaps. Don't require a populated catalogue to test recognition or record purchases. Revisit [routing and camera policy](ROADMAP.md#phase-1-follow-up-by-milestone) when adding the first protected screen and photo capture.

## Verified baseline

**Phase 3:** Online-only PWA installation and standalone launch passed on Windows and Android. The owner verified cross-device recipe changes after refresh, independent logout, Android session persistence and an external link opening the installed app and returning to the recipe after login. Desktop browser login return and reload passed. iOS remains unverified. Installation guidance or a button is deferred until public hosting in Phase 6.

**Local production:** [Windows launchers](DEPLOYMENT.md#repeatable-windows-test) share the isolated `personalspace-local` test volume. Build, migrations, HTTPS health, restart persistence and shutdown passed. The [local override](../compose.production.local.yaml) fixed slow API shutdown. Verified Wi-Fi firewall scope and removal on stop, not the one-hour or network-change exits. The disposable deep-link account was removed and the test stack stopped. The older `ps-android-590hr5zd` test project was stopped with its volume retained.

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

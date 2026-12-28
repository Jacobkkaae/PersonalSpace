# PersonalSpace handoff

**2026-12-28 · Phase 1 complete · Phase 2 not started**

**Working baseline:** React Router provides protected UUID recipe URLs, login return and a shared layout. The list, detail and shared create/edit form are separate components. [Vite](DEVELOPMENT.md#development-proxy) and [production Nginx](../apps/web/nginx.conf) strip `/api` before forwarding to Fastify. Nginx supports direct frontend links and refresh. Local launch commands are unchanged.

**Next conversation:** Discuss [Phase 2](ROADMAP.md#proposed-sequence), starting with Zod validation for `POST /auth/login` and regression tests. Review the [login route](../apps/api/src/auth/routes.ts) alongside [manual provisioning](../apps/api/src/scripts/create-user.ts) to avoid locking out existing users. Agree on the first increment before editing. The owner handles Git changes.

**Constraints:** No blocker for local work. Public deployment is deferred. Production Compose still omits `COOKIE_SECURE` and publishes the API port. Review [public-access requirements](DEPLOYMENT.md#before-public-access) before going live.

**Verification:** Web type checking and all five tests passed. Browser checks used a mock API. The production web image built locally, Compose validation and `nginx -t` passed, and isolated Docker checks covered deep links, assets, prefix stripping, headers, cookies and API errors. The proxy tests used temporary backends, not live Fastify or PostgreSQL. Cross-account isolation and live HTTPS remain unverified.

# PersonalSpace handoff

**2026-12-28 · Reviewed on `main` at `ba331e1` · Documentation only**

**Working baseline:** The local React/Fastify app supports manually provisioned users, login, session checks, logout and private recipe management with title/category search. Recipe selection and form modes are component state, not URLs. No router, installable PWA or same-origin proxy is configured. See [architecture](ARCHITECTURE.md) and [local setup](DEVELOPMENT.md).

**Next conversation, not authorization:** Review the [proposed sequence](ROADMAP.md#proposed-sequence) and agree on a first routing step. Suggested scope: add React Router to the web workspace, introduce `/login` and a protected `/recipes`, redirect `/` based on session state and reuse the recipe page unchanged. Verify refresh, login return and logout before moving selection to `/recipes/:id`. Discuss the Vite proxy separately. Follow the [collaboration workflow](../AGENTS.md#collaboration).

**Constraints:** Continue on the laptop. The Linux server is unavailable and a domain purchase is deferred; neither blocks local work. Production Compose omits `COOKIE_SECURE`, publishes the API port and lacks the proposed proxy and frontend fallback. Resolve the [public-access checklist](DEPLOYMENT.md#before-public-access) before going live.

**Verification:** Reviewed source, workspace scripts, database schema, migrations, Dockerfiles and Compose definitions. Markdown formatting, local links, heading references and `git diff --check` passed. Application tests, type checks, browser behavior and live deployment were not checked in this documentation pass.

**At the next development step:** Run the [local checks](DEVELOPMENT.md#checks) and exercise login, create, edit, reload and delete with a disposable recipe. Before deletion, verify a second account cannot access it.

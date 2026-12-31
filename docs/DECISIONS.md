# Design decisions

## Confirmed direction

- **Browser routing.** Use React Router in Declarative Mode with the existing API clients and React form state. Recipe URLs use stable UUIDs because titles can change or repeat. Production deep links require a frontend fallback.
- **Same-origin API access.** Default to a relative `/api` base so the client needs no deployment hostname. The [Vite proxy](DEVELOPMENT.md#development-proxy) and [Nginx](../apps/web/nginx.conf) strip the prefix, keeping Fastify routes unchanged. Keep both rewrite rules aligned.
- **Keep the stack.** Continue with TypeScript and npm workspaces, React/Vite, Fastify, PostgreSQL, Drizzle ORM, shared types and Zod validation, Docker Compose and Nginx. Extend the working application rather than rewrite it.
- **Online-only PWA.** Use a [static manifest](../apps/web/public/manifest.webmanifest) and icons, without a plugin or service worker. Launch at `/` so the existing session check chooses the destination. Installation needs no separate client or private data cache. Decide on offline access, synchronization and push notifications separately.
- **Develop locally first.** Keep production configuration separate and environment-specific values out of application code. A domain, server access and networking services are not development prerequisites.
- **Test production behavior in the relevant phase.** When Vite or mocks cannot verify a feature, run the production images on the laptop with isolated data. Record what was tested and defer only checks that depend on the final host, public origin or ingress.
- **Local HTTPS.** Use [Caddy on demand](DEPLOYMENT.md#local-https-on-windows) in front of production Nginx with a dedicated local CA. Default to loopback. For [phone tests](DEPLOYMENT.md#android-over-trusted-home-wi-fi), temporarily allow the trusted home subnet instead of tracking individual device IPs. Keep the exact API origin check and sign-in requirement. This does not change Vite or select the public ingress.
- **Repeatable production tests.** Keep [local test data](DEPLOYMENT.md#repeatable-windows-test) in a stable `personalspace-local` Compose project, isolated from development. Run Caddy in the owner's terminal, not as an always-on service.
- **One service, independent users.** The website and installable mobile app should share core features, backend and data. Start with one owner but preserve per-user authorization. Keep manual provisioning; no public registration unless explicitly reconsidered.
- **Public reachability, private data.** Ultimately self-host on the owner's always-on Linux PC over HTTPS. Ordinary browsers and supported mobile devices should not require a VPN, Tailscale or other networking software.

## Phase 4 direction

- **AI receipt recognition.** Prioritize accurate results with few corrections and a target of under one minute from submission to review. Paid cloud APIs are acceptable within a ceiling of **50 DKK per month** for AI usage. Choose based on measured results, not a preference for cloud or local hosting.
- **First experiment only.** Compare GPT-6 Luna, GPT-5.4 mini and GPT-6.1 Terra on the same redacted copies. The owner prefers Luna to mini; no final model choice yet. Keep signed receipt entries in order and suggest links from discounts to purchases or returns. This lets us verify the arithmetic without inventing a link or subtracting a discount twice. The [experiment](RECEIPTS_AND_PRODUCTS.md#first-experiment) is not an application or database contract.
- **One product catalogue across features.** Receipts, recipe ingredients and shopping list entries should be able to reference the same exact product. Keep private purchases and their original amounts separate from changing catalogue data. Product identification can happen after a receipt is saved.
- **Continuous updates plus manual refresh.** Keep collecting prices automatically. A user-triggered lookup supplements that process when an individual price is stale. Track when each source actually observed the price.

### Options to evaluate, not commitments

A structured extraction request with application-side checks may be sufficient. Consider a stronger model for difficult scans or an agent that can search for products and ask follow-up questions only if the benefits justify extra time and cost. No production provider, agent framework, spending mechanism or database design has been selected.

Investigate [Prej](https://prej.dk/api) for Danish price lookups and [Open Food Facts](https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/tutorial-off-api/) for barcode and nutrition data. Check coverage, quotas, licensing and permitted storage before integration. Do not assume either source covers every item or permits copying a full catalogue.

## Conventions in the implementation

| Current choice                                                                          | Consequence                                                                                                                      |
| --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Cookie sessions backed by PostgreSQL                                                    | Vite forwards session cookies. Direct cross-origin requests still need credentials and a matching allowed origin.                |
| Recipes belong to a user                                                                | Check ownership in the API, not just in the UI. A recipe ID alone is insufficient.                                               |
| Create and update use the same [input schema](../packages/shared/src/recipes/schema.ts) | PUT expects a complete recipe. A partial edit needs a deliberate contract change.                                                |
| Ordered ingredient and instruction rows                                                 | Preserve positions when saving and test the order after reload.                                                                  |
| Separate development and production [Compose configurations](DEPLOYMENT.md)             | Local development runs Node processes on the host. Containerized production uses the database service name instead of localhost. |

## Preferences awaiting agreement

These are not implementation approvals. Record the choice and rationale here when a decision is made.

| Topic                                      | Preferred approach and trade-off                                                                                                    | Still open                                                        |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| [Mobile](ROADMAP.md#mobile-and-design)     | Test on Android first. Investigate Capacitor only if browser capabilities fall short.                                               | Final UI and whether native packaging is justified.               |
| [Hosting](DEPLOYMENT.md#production-target) | Cloudflare DNS and Tunnel avoid inbound home ports but depend on an external provider. Direct hosting with Caddy is an alternative. | Domain, root vs. subdomain, ingress choice and deployment timing. |

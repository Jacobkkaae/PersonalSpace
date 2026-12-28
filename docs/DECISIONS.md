# Design decisions

## Confirmed direction

- **Keep the stack.** Continue with TypeScript and npm workspaces, React/Vite, Fastify, PostgreSQL, Drizzle ORM, shared types and Zod validation, Docker Compose and Nginx. Extend the working application rather than rewrite it.
- **Develop locally first.** Keep production configuration separate and environment-specific values out of application code. A domain, server access and networking services are not development prerequisites.
- **One service, independent users.** The website and installable mobile app should share core features, backend and data. Start with one owner but preserve per-user authorization. Keep manual provisioning; no public registration unless explicitly reconsidered.
- **Public reachability, private data.** Ultimately self-host on the owner's always-on Linux PC over HTTPS. Ordinary browsers and supported mobile devices should not require a VPN, Tailscale or other networking software.

## Conventions in the implementation

| Current choice                                                                          | Consequence                                                                                                                       |
| --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Cookie sessions backed by PostgreSQL                                                    | Today's cross-origin requests need credentials and a matching allowed origin. Check secure-cookie settings when changing hosting. |
| Recipes belong to a user                                                                | Check ownership in the API, not just in the UI. A recipe ID alone is insufficient.                                                |
| Create and update use the same [input schema](../packages/shared/src/recipes/schema.ts) | PUT expects a complete recipe. A partial edit needs a deliberate contract change.                                                 |
| Ordered ingredient and instruction rows                                                 | Preserve positions when saving and test the order after reload.                                                                   |
| Separate development and production [Compose configurations](DEPLOYMENT.md)             | Local development runs Node processes on the host. Containerized production uses the database service name instead of localhost.  |

## Preferences awaiting agreement

These are not implementation approvals. Record the choice and rationale here when a decision is made.

| Topic                                                       | Preferred approach and trade-off                                                                                                                  | Still open                                                                                  |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| [Navigation](ARCHITECTURE.md#proposed-browser-navigation)   | React Router and UUID paths support stable links without managing title slugs. This adds a dependency and requires server support for deep links. | First route scope, home page behavior and view boundaries.                                  |
| [API access](ARCHITECTURE.md#proposed-same-origin-requests) | Same-origin `/api` simplifies browser configuration but requires proxy routing.                                                                   | Prefix handling and whether to mirror it in Vite. Discuss the development proxy separately. |
| [Mobile](ROADMAP.md#mobile-and-design)                      | Start with a PWA to reuse React. Browser support varies; investigate Capacitor first if native capabilities are needed.                           | Final UI, target-device testing, offline needs and whether native packaging is justified.   |
| [Hosting](DEPLOYMENT.md#production-target)                  | Cloudflare DNS and Tunnel avoid inbound home ports but depend on an external provider. Direct hosting with Caddy is an alternative.               | Domain, root vs. subdomain, ingress choice and deployment timing.                           |

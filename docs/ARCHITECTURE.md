# Architecture

## Current implementation

The [npm workspaces](../package.json) separate the React/Vite browser client, the Fastify API and shared TypeScript code. During [local development](DEVELOPMENT.md), the browser at `http://localhost:5173` calls Fastify at `http://localhost:3000` directly. Fastify allows credentialed cross-origin requests from `WEB_ORIGIN`. The browser never connects to PostgreSQL.

The [React entry point](../apps/web/src/main.tsx) checks API health and the current session on load, then shows either a login form or the [recipe page](../apps/web/src/recipes/RecipePage.tsx). That page filters the list locally by title or category. The selected recipe, create/edit modes, search and form draft live in component state. Refresh checks the session again but does not restore the selected recipe. There is no client router or PWA setup.

### Authentication

Accounts come from an [interactive script](../apps/api/src/scripts/create-user.ts), not public registration. Login verifies a [salted scrypt password hash](../apps/api/src/auth/password.ts). The [session service](../apps/api/src/auth/service.ts) stores a hash of a random token in PostgreSQL with a 30-day expiry. The browser receives the token in an HttpOnly, SameSite=Lax cookie. The [authentication guard](../apps/api/src/auth/guard.ts) rejects missing, unknown or expired sessions with HTTP 401. Logout deletes the session and clears the cookie. See the [production cookie gap](DEPLOYMENT.md#before-public-access).

### Follow a recipe edit

1. The recipe page fetches the selected recipe by UUID, builds a draft and maps the edited fields back to a request.
2. [Web client](../apps/web/src/recipes.ts) sends the request with the session cookie. Its TypeScript types are declared separately from the [shared Zod schemas](../packages/shared/src/recipes/schema.ts).
3. [Recipe routes](../apps/api/src/recipes/routes.ts) check authentication and validate input. Creation and replacement require a title, at least one ingredient and at least one instruction.
4. The [recipe service](../apps/api/src/recipes/service.ts) checks both owner and recipe ID. It updates the recipe and replaces its ingredient and instruction rows in one transaction. Lists sort by latest update; detail queries load rows by position. See the [Drizzle tables](../apps/api/src/database/schema.ts) and [migrations](../database/migrations/).

### Fastify routes today

| Area                                         | Routes                                                  |
| -------------------------------------------- | ------------------------------------------------------- |
| [Session](../apps/api/src/auth/routes.ts)    | POST /auth/login, POST /auth/logout, GET /auth/me       |
| [Recipes](../apps/api/src/recipes/routes.ts) | GET and POST /recipes; GET, PUT and DELETE /recipes/:id |
| [Health](../apps/api/src/server.ts)          | GET /health, GET /health/database                       |

For authenticated requests, malformed recipe UUIDs return 400. A missing recipe and one belonging to another user both return 404. The [web recipe client](../apps/web/src/recipes.ts) currently throws a message without preserving the HTTP status.

## Proposed browser navigation

Use React Router to make the URL identify the view and saved resource. Keep unsaved field values in React state. Prefer existing UUIDs over title slugs: titles can change or repeat. These are **browser paths**, not new Fastify endpoints.

| Area                | Candidate paths                                                           |
| ------------------- | ------------------------------------------------------------------------- |
| Entry and account   | `/`, `/login`, `/settings`, `/settings/account`                           |
| Recipes             | `/recipes`, `/recipes/new`, `/recipes/:id`, `/recipes/:id/edit`           |
| Organization        | `/notes`, `/notes/new`, `/notes/:id`, `/calendar`, `/calendar/events/:id` |
| Shopping and budget | `/offers`, `/budget`, `/budget/receipts`, `/budget/receipts/:id`          |

Back, forward, bookmarks, direct links and refresh should restore the intended view. Wait for the session check before redirecting to login, then return to the requested internal path. Handle unknown pages separately from missing or inaccessible resources. Frontend route protection guides navigation; the API must still enforce ownership.

## Proposed same-origin requests

The browser would request a page at `/recipes/:id` and its data at `/api/recipes/:id` on the same host. A relative API base of `/api` avoids embedding a production hostname in the client. Nginx could strip the prefix before forwarding to Fastify, preserving the routes above. It must serve `index.html` for frontend deep links, never in place of API errors. See [production target](DEPLOYMENT.md#production-target) and the separate [local proxy decision](DEVELOPMENT.md#possible-development-proxy).

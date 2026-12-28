# Architecture

## Current implementation

The [npm workspaces](../package.json) separate the React/Vite browser client, the Fastify API and shared TypeScript code. During [local development](DEVELOPMENT.md#development-proxy), the browser calls `/api/...` on the Vite origin. Vite forwards requests to Fastify without the prefix. The browser never connects to PostgreSQL.

The [React entry point](../apps/web/src/main.tsx) mounts BrowserRouter. [App](../apps/web/src/App.tsx) checks the session before routing. The root redirects to [login](../apps/web/src/auth/LoginPage.tsx) at `/login` or the [recipe collection](../apps/web/src/recipes/RecipePage.tsx) at `/recipes`. A [protected route](../apps/web/src/auth/ProtectedRoute.tsx) redirects signed-out visitors to login. Unknown paths show a 404.

The [shared layout](../apps/web/src/AppLayout.tsx) sits inside the protected route. It renders the header, section navigation, logout control and a single main area. React Router's `Outlet` fills that area with the active view. Login and the unknown-page 404 sit outside the layout. App clears the user only after the API confirms logout.

The [recipe page](../apps/web/src/recipes/RecipePage.tsx) switches views by URL. The [collection](../apps/web/src/recipes/RecipeList.tsx) fetches recipes when opened and filters by title or category. The page retains the search text across in-app navigation. The standalone creation form (`/recipes/new`) needs no collection request. For [detail](../apps/web/src/recipes/RecipeDetail.tsx) (`/recipes/:id`) and edit (`/recipes/:id/edit`), the page fetches the saved recipe by UUID.

### Authentication

Accounts come from an [interactive script](../apps/api/src/scripts/create-user.ts), not public registration. Login verifies a [salted scrypt password hash](../apps/api/src/auth/password.ts). The [session service](../apps/api/src/auth/service.ts) stores a hash of a random token in PostgreSQL with a 30-day expiry. The browser receives the token in an HttpOnly, SameSite=Lax cookie. The [authentication guard](../apps/api/src/auth/guard.ts) rejects missing, unknown or expired sessions with HTTP 401. Logout deletes the session and clears the cookie. See the [production cookie gap](DEPLOYMENT.md#before-public-access).

### Follow a recipe edit

1. The recipe page fetches the selected recipe by UUID and owns the draft state. The [shared create/edit form](../apps/web/src/recipes/RecipeForm.tsx) reports changes to the page. [Draft helpers](../apps/web/src/recipes/recipeDraft.ts) create blank rows and convert between saved recipes, editable fields and API input.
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

The entry, login and recipe routes below exist. The remaining paths are candidates for future sections. Prefer UUIDs over title slugs for saved resources: titles can change or repeat. These are **browser paths**, not new Fastify endpoints.

| Area                | Candidate paths                                                           |
| ------------------- | ------------------------------------------------------------------------- |
| Entry and account   | `/`, `/login`, `/settings`, `/settings/account`                           |
| Recipes             | `/recipes`, `/recipes/new`, `/recipes/:id`, `/recipes/:id/edit`           |
| Organization        | `/notes`, `/notes/new`, `/notes/:id`, `/calendar`, `/calendar/events/:id` |
| Shopping and budget | `/offers`, `/budget`, `/budget/receipts`, `/budget/receipts/:id`          |

Back, forward, bookmarks, direct links and refresh should restore the intended view. Wait for the session check before redirecting to login, then return to the requested internal path. Handle unknown pages separately from missing or inaccessible resources. Frontend route protection guides navigation; the API must still enforce ownership.

## Same-origin requests

The browser requests a page at `/recipes/:id` and its data at `/api/recipes/:id`. [Vite](../apps/web/vite.config.ts) and [Nginx](../apps/web/nginx.conf) both strip `/api` before forwarding to Fastify. Nginx falls back to `index.html` for frontend deep links, not for API errors or missing files under `/assets/`.

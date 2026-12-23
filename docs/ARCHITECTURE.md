# Architecture

PersonalSpace is a TypeScript npm workspace. The browser calls a Fastify API; only the API talks to PostgreSQL.

## Follow a recipe edit

1. [React entry point](../apps/web/src/main.tsx) handles sign-in and renders the [recipe page](../apps/web/src/recipes/RecipePage.tsx). The page maps editable form state to a request.
2. [Web client](../apps/web/src/recipes.ts) sends the request with the session cookie. Its TypeScript types are declared separately from the [shared Zod schemas](../packages/shared/src/recipes/schema.ts).
3. [Recipe routes](../apps/api/src/recipes/routes.ts) check authentication and validate input. Creation and replacement require a title, at least one ingredient and at least one instruction.
4. [Recipe service](../apps/api/src/recipes/service.ts) scopes queries to the user. Lists sort by latest update; detail queries load ingredients and instructions by position. See [Drizzle tables](../apps/api/src/database/schema.ts) for relationships.

## API map

| Area | Routes |
| --- | --- |
| [Session](../apps/api/src/auth/routes.ts) | POST /auth/login, POST /auth/logout, GET /auth/me |
| [Recipes](../apps/api/src/recipes/routes.ts) | GET and POST /recipes; GET, PUT and DELETE /recipes/:id |
| [Health](../apps/api/src/server.ts) | GET /health, GET /health/database |

Account creation uses an [interactive script](../apps/api/src/scripts/create-user.ts), not a public signup route.

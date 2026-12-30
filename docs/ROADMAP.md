# Roadmap

These are goals for discussion, not approved implementation tasks. See the [handoff](PROJECT_STATUS.md) for what works today and [decisions](DECISIONS.md) for what is settled.

## Proposed sequence

1. **Application structure and routing (complete).** Protected [recipe views and shared layout](ARCHITECTURE.md#current-implementation) use URL navigation. [Vite and Nginx](ARCHITECTURE.md#same-origin-requests) support the shared `/api` prefix and frontend deep links.
2. **Authentication and security (single-user baseline complete).** Login validation, rate limiting, origin checks, session renewal, recipe isolation and production browser policies are verified locally. Address [cross-tab account switching](PROJECT_STATUS.md) before sharing a browser between accounts. Two-factor authentication, passkeys and user-controlled revocation of active sessions are later options.
3. **Progressive Web App (online-only baseline complete).** Installation and standalone launch verified on Windows and Android. Login and recipe deep links verified in the desktop browser and installed Android app. iOS remains unverified.
4. **Additional features.** Choose priorities together from the product goals below. Keep new screens usable on desktop and mobile and reuse components where practical.
5. **UI and UX redesign.** Use the expanded set of workflows to agree on visual direction, navigation and reusable components. Refine layouts and interactions across desktop and mobile.
6. **Production deployment.** When ready, choose a domain and hosting method, configure DNS, ingress, HTTPS and backups, verify Nginx behind the chosen ingress, complete the [security and release checks](DEPLOYMENT.md#before-public-access) and verify access to the Linux host without a VPN.

Public deployment stays last for now. Use the [isolated production stack on the laptop](DEPLOYMENT.md#checking-production-on-the-laptop) for earlier checks that need production behavior.

## Phase 1 follow-up by milestone

Phase 1 is complete for the current recipe app. The production images have run on the laptop over local HTTPS. Keep using the [isolated production setup](DEPLOYMENT.md#checking-production-on-the-laptop) when a change depends on Nginx, browser policies or Secure cookies.

| When                                   | What to revisit                                                                                                                                                                                                                                         |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Phase 5 redesign                       | Keep direct links, browser history and login return working across desktop and mobile layouts.                                                                                                                                                          |
| First protected section beyond recipes | Register its routes and navigation. [Login return](../apps/web/src/App.tsx) currently accepts only recipe paths; extend it to known internal destinations and test a signed-out deep link. Decide when the home page should stop defaulting to recipes. |
| PWA or receipt capture                 | Check installed-app deep links. If a service worker is added, keep API responses out of its cache and SPA fallback. Revisit the [camera policy](DEPLOYMENT.md#browser-security-headers) before enabling receipt photos.                                 |
| Final host and public ingress          | Repeat direct-link, refresh and API error checks through the public URL. Verify HTTPS, forwarded scheme, real client IPs and external reachability using the [release checklist](DEPLOYMENT.md#before-public-access).                                   |

## Mobile and design

Prefer one responsive React codebase with the same core features, visual identity, backend and data. A desktop layout might use a sidebar, multi-column overviews and keyboard/mouse controls. Mobile might use bottom navigation, single-column views, touch controls and the camera for receipts. The final design and component boundaries are open.

Phase 3 includes a web app manifest, icons, standalone display and mobile metadata. Revisit installation guidance or an in-app install button only when PersonalSpace is hosted on a public domain in Phase 6. Consider push notifications separately.

Treat service workers, offline caching and synchronization as separate decisions. Consider logout, shared devices and sensitive data before storing anything offline. If browser capabilities fall short, investigate Capacitor to package the existing app first. React Native, fully native apps and app store publication are not planned.

## Danish supermarket offers and product catalogue

Automatically scan Danish supermarket offer leaflets (_tilbudsaviser_) and build a searchable product and price database. Show which supermarket offers an item, the pack size, price and offer dates. Compare equivalent quantities so a smaller package does not look cheaper just because its sticker price is lower.

Keep the product's identity, photo and nutritional values distinct from a shop's time-limited price. The collection method and sources for details missing from leaflets are still open.

## Recipes: products, nutrition and cost

Let users link an ingredient to a specific catalogue product when available. Show its photo and price in the ingredient list and use its nutritional values in the recipe's nutrition table. Keep manual ingredients usable when there is no match. Distinguish missing data from zero cost or zero nutrients.

Show two different estimates for a recipe:

| Estimate                 | Question it answers                                                   | Example: 200 g from a 500 g pack priced at 25 DKK |
| ------------------------ | --------------------------------------------------------------------- | ------------------------------------------------- |
| Full-pack shopping cost  | What would I pay at checkout if I had to buy everything from scratch? | 25 DKK for one pack                               |
| Cost of ingredients used | What is the value of the quantities actually used?                    | 10 DKK for 200 g                                  |

Show cost per portion as well. If the example makes four portions, the ingredient contributes 2.50 DKK per portion based on usage. Decide later how to select a store or offer, handle expired prices and convert recipe units to product quantities.

## Receipts, spending and budgets

Let users upload a receipt image or take a photo with their phone. Save the original receipt, extract the purchases and categorize them. Track quantities and amounts spent by item and category over time, then compare monthly spending with a budget. Keep actual receipt prices separate from estimated recipe costs.

## Personal organization

Provide distinct spaces for notes, personal deadlines and a calendar, with links between related entries. The exact workflows and relationships will be defined later.

## Suggested technical checks

These are separate from the product goals above.

| Suggested work               | Done when                                                                                                   |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Add a recipe round-trip test | A recipe retains its ingredient and instruction order after editing and reloading, and deletion removes it. |

When a priority is agreed, put the immediate next action in [project status](PROJECT_STATUS.md). Remove completed candidates rather than duplicating Git history.

# Roadmap

These are goals for discussion, not approved implementation tasks. See the [handoff](PROJECT_STATUS.md) for what works today and [decisions](DECISIONS.md) for what is settled.

## Proposed sequence

1. **Application structure and routing.** Review frontend state and agree on the [route map](ARCHITECTURE.md#proposed-browser-navigation). Introduce React Router incrementally, protect private views, separate recipe screens where useful and establish a shared layout. Evaluate the [Vite proxy](DEVELOPMENT.md#possible-development-proxy) separately.
2. **Authentication and security.** Review sessions, improve login validation, add rate limiting, review CSRF defenses, test ownership and prepare secure production settings. Two-factor authentication, passkeys and user-controlled revocation of active sessions are later options.
3. **UI and UX redesign.** Agree on visual direction, navigation and reusable components. Adapt layouts and interactions to desktop and mobile.
4. **Progressive Web App.** Make the web app installable and test supported mobile devices.
5. **Additional features.** Choose priorities together from the product goals below.
6. **Production deployment.** When ready, choose a domain and hosting method, configure DNS, ingress, Nginx, HTTPS and backups, complete the [security and release checks](DEPLOYMENT.md#before-public-access) and verify access to the Linux host without a VPN.

Phases can overlap. Deployment can move earlier once the application is useful for regular personal use and the public-access checks pass; it need not wait for every feature.

## Mobile and design

Prefer one responsive React codebase with the same core features, visual identity, backend and data. A desktop layout might use a sidebar, multi-column overviews and keyboard/mouse controls. Mobile might use bottom navigation, single-column views, touch controls and the camera for receipts. The final design and component boundaries are open.

Start with a PWA if agreed: a web app manifest, icons, standalone display, mobile metadata and installation guidance or a button where supported. Test installation and standalone launch on Android and iOS in supported browsers. Explore push notifications where available.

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

| Suggested work                      | Done when                                                                                                                     |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Verify HTTPS session configuration  | Login sets a Secure cookie over HTTPS, authenticated requests work, and logout clears it. Local HTTP development still works. |
| Add user-isolation regression tests | A second user cannot list, read, change or delete the first user's recipes.                                                   |
| Add a recipe round-trip test        | A recipe retains its ingredient and instruction order after editing and reloading, and deletion removes it.                   |

When a priority is agreed, put the immediate next action in [project status](PROJECT_STATUS.md). Remove completed candidates rather than duplicating Git history.

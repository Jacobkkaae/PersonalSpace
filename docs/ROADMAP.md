# Roadmap

These are future goals, not features already available or tasks to start automatically. No delivery order or next feature has been chosen.

## Access and design

- **Public website:** Run PersonalSpace around the clock on the owner's Linux PC. Anyone should be able to reach the website over the internet without Tailscale or a VPN. Personal data stays behind sign-in. See the [deployment target](DEPLOYMENT.md#production-target).
- **Mobile app:** Eventually offer a phone app that can reach the same service from anywhere. The app technology and supported platforms are undecided.
- **UI and UX redesign:** Revisit both the visual design and how people navigate and complete everyday tasks. The scope goes beyond restyling the existing recipe page.

## Danish supermarket offers and product catalogue

Automatically scan Danish supermarket offer leaflets (*tilbudsaviser*) and build a searchable product and price database. Show which supermarket offers an item, the pack size, price and offer dates. Compare equivalent quantities so a smaller package does not look cheaper just because its sticker price is lower.

Keep the product's identity, photo and nutritional values distinct from a shop's time-limited price. The collection method and sources for details missing from leaflets are still open.

## Recipes: products, nutrition and cost

Let users link an ingredient to a specific catalogue product when available. Show its photo and price in the ingredient list and use its nutritional values in the recipe's nutrition table. Keep manual ingredients usable when there is no match. Distinguish missing data from zero cost or zero nutrients.

Show two different estimates for a recipe:

| Estimate | Question it answers | Example: 200 g from a 500 g pack priced at 25 DKK |
| --- | --- | --- |
| Full-pack shopping cost | What would I pay at checkout if I had to buy everything from scratch? | 25 DKK for one pack |
| Cost of ingredients used | What is the value of the quantities actually used? | 10 DKK for 200 g |

Show cost per portion as well. If the example makes four portions, the ingredient contributes 2.50 DKK per portion based on usage. Decide later how to select a store or offer, handle expired prices and convert recipe units to product quantities.

## Receipts, spending and budgets

Let users upload a receipt image or take a photo with their phone. Save the original receipt, extract the purchases and categorize them. Track quantities and amounts spent by item and category over time, then compare monthly spending with a budget. Keep actual receipt prices separate from estimated recipe costs.

## Personal organization

Provide distinct spaces for notes, personal deadlines and a calendar, with links between related entries. The exact workflows and relationships will be defined later.

## Suggested technical checks

These are separate from the product goals above.

| Suggested work | Done when |
| --- | --- |
| Verify HTTPS session configuration | Login sets a Secure cookie over HTTPS, authenticated requests work, and logout clears it. Local HTTP development still works. |
| Add user-isolation regression tests | A second user cannot list, read, change or delete the first user's recipes. |
| Add a recipe round-trip test | A recipe retains its ingredient and instruction order after editing and reloading, and deletion removes it. |

When a priority is agreed, put the immediate next action in [project status](PROJECT_STATUS.md). Remove completed candidates rather than duplicating Git history.

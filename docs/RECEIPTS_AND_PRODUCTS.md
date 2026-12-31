# Receipts, spending and the product catalogue

**Phase 4 design brief · 2026-12-31 · Receipt recognition experiment**

The first question is practical: **Can I photograph a Danish supermarket receipt and find out where my money goes without typing every purchase?** The longer-term question is different: **What would it cost to buy these exact products today, and where should I shop?** A receipt answers the first question and contributes evidence towards the second. It is not a live price list.

Read the [handoff](PROJECT_STATUS.md) for the next action, [decisions](DECISIONS.md#phase-4-direction) for agreed constraints and [roadmap](ROADMAP.md) for the wider project. The [recognition experiment](#first-experiment) does not select a production provider or define a database migration.

## What the owner wants

| Priority                            | Outcome                                                                                                                                                |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| First                               | Scan real receipts with AI, correct mistakes, keep a purchase history and see food spending by period, category and individual item.                   |
| Design for now, build incrementally | Grow an independent catalogue of exact products. Keep learning from confirmed purchases without requiring a product match to save a receipt.           |
| Later                               | Continuously update supermarket prices, refresh stale prices on demand, use real products in recipes and shopping lists, and compare complete baskets. |

Accuracy, few corrections and speed matter more than where the AI runs. The target is **under a minute from submission to a reviewable result**. The AI spending ceiling is **50 DKK per month**. A faster result is desirable, but 15 seconds was a suggestion, not a requirement. Both hosted APIs and self-hosting are interesting learning opportunities.

## A shopping trip from photo to budget

Imagine buying groceries and printer ink at the same supermarket. These figures are illustrative, not product or price data.

1. Choose a file on the laptop, pick a photo from the Android gallery or take a new photo from PersonalSpace. The phone's camera picker could be enough initially. A custom live preview, automatic cropping or stitching long receipts would be separate work.
2. Extract store, purchase date, currency, printed descriptions, quantities and units, prices, discounts, deposits, returns and final total. Keep the original receipt available for comparison. An unreadable field should be visibly unknown rather than invented.
3. Review the proposed purchases against the image. Correct a misread amount or category, confirm the receipt and optionally resolve unknown products later. The exact review policy is still open; starting with confirmation makes mistakes easier to measure.
4. See the purchase in the relevant period, even if the photo was uploaded the following month.

| Receipt entry                                  |        Paid | Suggested treatment                                           |
| ---------------------------------------------- | ----------: | ------------------------------------------------------------- |
| Arla Letmælk, 2 × 13 kr.                       |      26 kr. | Dairy                                                         |
| Chicken                                        |      45 kr. | Meat                                                          |
| KiMs chips, 2 bags, 40 kr. less 4 kr. discount |      36 kr. | Snacks                                                        |
| Pepsi Max                                      |      15 kr. | Drinks                                                        |
| Printer ink                                    |     149 kr. | Non-food                                                      |
| Bottle deposit (_pant_)                        |       3 kr. | Deposit                                                       |
| **Checkout total**                             | **274 kr.** | **122 kr. food and drinks, 149 kr. non-food, 3 kr. deposits** |

This example includes drinks in the food budget and tracks deposits separately. The owner should be able to decide what counts; these examples are not a final category list. The 4 kr. discount has already reduced the chips to 36 kr. and must not be subtracted twice. A receipt-wide coupon needs a deliberate allocation rule. A returned bottle is a credit, not a negative grocery purchase.

### Questions the spending page should answer

- How much did I spend in total and on food last month? How much remains of my food budget?
- Which categories explain the difference from the previous period? Can I open **Snacks**, see the individual products and inspect the receipts behind the numbers?
- Did I buy chips on ten different trips or buy ten bags on one trip? Show purchase frequency separately from units, weight and total paid.
- How much did repeated small purchases add up to? For example, 12 drinks at 15 kr. cost 180 kr., even if each purchase felt insignificant.

Compute amounts and comparisons from confirmed purchases, not AI-generated summaries or today's catalogue price. Preserve unknown items in totals and make uncategorized spending visible. Missing information is not zero. Keep personal receipts, photos and spending scoped to the signed-in user even if another feature reuses the same product.

## First experiment

**Three-model comparison complete (2026-12-31).** Each model scanned the same 10 photos once. The sample contains 8 distinct receipts, including only 6 supermarket receipts. This is a pilot, not an estimate of accuracy across stores.

| Measure                                              |   GPT-6 Luna | GPT-5.4 mini | GPT-6.1 Terra |
| ---------------------------------------------------- | -----------: | -----------: | ------------: |
| Printed totals matching the reference                |        10/10 |        10/10 |         10/10 |
| Drafts whose signed entries sum to the printed total |         9/10 |         9/10 |         10/10 |
| Photos with every signed amount matching             |         9/10 |         8/10 |          9/10 |
| Signed amounts matching after aligning rows          |      116/118 |      111/118 |       115/118 |
| Exact description matches after aligning rows        |       99/118 |       91/118 |       117/118 |
| Printed quantities recovered                         |        19/20 |        17/20 |         20/20 |
| Median / slowest time (seconds)                      | 6.53 / 12.80 | 9.22 / 18.53 | 10.69 / 20.41 |
| Estimated USD for ten scans, before tax              |     0.008267 |     0.090531 |      0.068976 |

Mini omitted a discount. Its raw positional score (107/118) treats subsequent rows as shifted. Manually realigning those rows gives 111/118, counting the omission once. On different photos, mini and Terra each had three price differences that cancelled out. Terra flagged just one of those prices. Keep review available even when a draft balances.

Terra was slower than Luna on all ten photos, but matched more printed text and quantities. Its only description difference appears to be punctuation missing from the original answer key. Scores use the unchanged key, not a retrospective correction. The faintest prices and one partially visible time remain uncertain. Compare actual review effort before choosing a production model.

Run `npm run receipts:check` from the repository root on the laptop. The [checker](../apps/api/src/scripts/receipt-experiment/check-samples.ts) reads the private `TestImages/benchmark/expected.json` array. Each record contains `images` (prepared PNG basenames), `notes` (ambiguities for human review) and `expected` (one [draft](../apps/api/src/scripts/receipt-experiment/receipt.ts) per receipt). It checks file presence, structure, links, signs, quantities and totals, not image recognition. A review note is not a failed check. Fresh clones can run `npm test` with [fictional examples](../apps/api/src/scripts/receipt-experiment/receipt.test.ts) alone.

The private baseline contains six Danish supermarket receipts and two non-food receipts photographed twice each. Treat the two angles as separate scans of the same purchase. Two multi-receipt images and a Norwegian receipt are outside the baseline. Only use the prepared copies for the comparison, never send expected answers or notes, and keep originals, results and credentials out of Git. The copies still reveal purchases.

**Paid commands** from the root use [Responses API requests](../apps/api/src/scripts/receipt-experiment/recognize.ts) with `OPENAI_API_KEY` from the root `.env`. All three models use the same instructions, low reasoning, high image detail, a 4,096 output token limit and `store: false`. The [runner](../apps/api/src/scripts/receipt-experiment/scan.ts) saves a timestamped report under `TestImages/benchmark/` after each attempt. Read the reports to review results without another charge.

- `npm run receipts:scan` makes a new paid request for the prepared pilot `06.png` every time.
- `npm run receipts:batch` processes the other nine prepared photos with Luna.
- `npm run receipts:mini` processes all ten prepared photos with GPT-5.4 mini, including the pilot.
- `npm run receipts:terra` processes all ten prepared photos with GPT-6.1 Terra, including the pilot.

All batches run sequentially, skip existing reports for that model (including recorded failures), never retry automatically and stop on service or network failure. Removing reports makes those photos eligible again.

The timer includes reading the image, the network request, parsing and validation. USD estimates use reported usage and standard rates for [Luna](https://developers.openai.com/api/docs/models/gpt-6-luna), [mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini) and [Terra](https://developers.openai.com/api/docs/models/gpt-6.1-terra), not an invoice or spending cap. [Comparison](../apps/api/src/scripts/receipt-experiment/samples.ts) is by printed position: missing entries can shift later rows. Inspect differences against the photo before counting corrections.

### Reading a receipt

- Preserve the printed description and order. Record one signed amount in integer øre per financial effect. Keep repeated products separate. Do not count payment lines, included VAT, savings summaries or a repeated net amount as purchases.
- Include quantities and unit prices when printed. A pack size in a name is not a purchase quantity. Use `null` for missing facts, not zero. Use the purchase date (`YYYY-MM-DD`) and local time (`HH:mm`) when legible. Flag uncertain readings rather than guessing to balance the total.
- A discount's `appliesTo` is the **one-based** position of a purchase or return, or `null` if unclear. A returned item can reverse a discount with a positive amount. Count each signed entry once regardless of links. Keep deposits and returned deposits distinct from goods.
- Score category suggestions (food, drink, non-food or unknown) separately from the printed evidence. They are not final budget rules. Do not infer exact catalogue identities.

### Model comparison

1. Agree on sample handling, providers and a small experiment budget within the monthly ceiling. Do not commit real receipt photos, private results or API credentials. Payment details and loyalty identifiers are not needed for this test.
2. Choose 5–10 real photos from several chains such as Netto, REMA 1000, Føtex, Lidl or 365discount. Include a clear short receipt and difficult examples: faint print, folds, long receipts, decimal commas, weighed produce, repeated items, multi-buy or membership discounts, _pant_, returns and mixed food/non-food purchases.
3. Manually check the expected rows and amounts once. Mark genuinely ambiguous product identities separately. A model can read `PROTEIN PUDD.` correctly without knowing its flavour.
4. Give each candidate the same images, requested fields and review criteria. Start with one extraction per image, without catalogue lookups. Keep first-pass results separate from retries or a second model. Record the model version and settings so a later comparison is meaningful.
5. Compare the results below. Review actual mistakes together before choosing a provider. A small sample can expose common failures; it cannot establish a reliable accuracy percentage for every Danish supermarket.

| Measure               | What to record                                                                                                                                         |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Financial accuracy    | Exact receipt totals and item amounts in øre; missed, duplicated or invented rows; discounts applied to the wrong product.                             |
| Interpretation        | Store and date, printed text, quantities, units and food-budget classification. Score exact product matching separately from reading the receipt.      |
| Effort                | Receipts needing no edits, corrections per receipt and time spent correcting. Note confident errors that were not flagged.                             |
| Speed and reliability | Time until the complete draft is available, not just the first token. Show typical and slowest runs, failures, retries and how many exceeded a minute. |
| Cost                  | Actual billed usage, including retries, additional images and any second pass. Estimate monthly DKK at realistic scan volumes.                         |

A matching total is useful but insufficient: two wrong prices can cancel out, or the model can classify ink as food while getting every number right. Prefer the least expensive approach that meets the owner's quality and speed expectations, not simply the cheapest call.

## AI choices and trade-offs

### A model is not necessarily an agent

- **Model:** a vision model reads a photo and returns proposed receipt fields. Traditional OCR (optical character recognition) reads text; it could help as a preprocessing step but does not by itself interpret store-specific discounts.
- **Workflow:** application code decides the steps. For example, request structured data, validate it with the existing TypeScript/Zod stack, reconcile the totals and highlight questionable rows. Structured output constrains the format, not the truth of each value.
- **Agent:** a model chooses among tools, such as searching known products, looking up barcodes or asking for another photo. This may help with ambiguous products later. It does not imply a separate model per task or a need for an agent framework.

**Preferred starting point:** one extraction request and application-side checks. Keep arithmetic, authorization and database writes under application control. If lightweight models struggle on particular cases, compare a targeted second pass with always using the stronger model. A retry costs time and money and cannot recover details missing from a blurry photo. Sometimes the best response is to ask for a clearer image.

### Hosting and cost

The three OpenAI models were tested; the alternatives remain open:

| Option                                            | Why consider it                                        | What to check                                                                                                 |
| ------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| OpenAI GPT-6 Luna, GPT-5.4 mini and GPT-6.1 Terra | Compare three price points with one provider.          | Does Terra save enough correction time to justify the extra wait and cost over Luna?                          |
| Google Gemini 3.1 Flash-Lite                      | Alternative lightweight cloud model.                   | Compare on the same scans; check current account and data-handling terms.                                     |
| Local Qwen3-VL, initially 4B via Ollama           | Learn about self-hosting without per-call API charges. | Test actual GPU use, memory, cold starts, speed and electricity use. Smaller or larger variants are optional. |

The intended Linux host reportedly has a GTX 1080 with 8 GB video memory, roughly a Ryzen 5 3600X and likely 16 GB system RAM (possibly 32 GB). These are owner estimates, not a hardware audit. Model download size alone does not establish that image processing fits in GPU memory. No hardware purchase is planned.

Earlier cloud examples assumed 3,000 input tokens, 2,000 output tokens and one request per receipt. They were **illustrations, not measured costs or latency guarantees**. Recheck [OpenAI pricing](https://developers.openai.com/api/docs/pricing) and [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing) before testing. [ChatGPT subscriptions and API billing are separate](https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform).

At 100 scans per month, 50 DKK allows an average of 0.50 DKK per scan **including** follow-ups if scans are the only AI use. A possible safeguard is to reserve a conservative maximum cost before each call, count concurrent work and stop paid attempts before the ceiling. Discuss exchange rates, taxes, prepaid minimums and what the user sees when the budget runs out. No billing arrangement or enforcement mechanism is selected.

### Waiting and recovery

If scans take long enough to interrupt shopping, consider background processing: **uploaded → processing → needs review → confirmed**, with a recoverable failure state. The user could put the phone away and review later. A retry should not create a second purchase. No job queue, push notification, offline mode or synchronization mechanism is implied.

## Growing the catalogue

**One catalogue across features, not a budget-only product list.** A useful catalogue can start small. Preserve the difference between these facts without committing to particular tables:

| Concept             | Example                                                                            |
| ------------------- | ---------------------------------------------------------------------------------- |
| Generic ingredient  | Milk                                                                               |
| Exact product       | Arla Letmælk, 1 L carton, identified by barcode when available                     |
| Supermarket listing | How a chain identifies and sells that carton                                       |
| Receipt line        | What the till printed and what the user actually bought and paid                   |
| Price observation   | A dated price for a product at a store, with its source and conditions             |
| Advertised offer    | A price valid for specified dates, possibly requiring membership or multiple packs |

### An unknown product should not block a receipt

Suppose a receipt says `PROTEIN PUDD. 14,95`. The amount and likely category may be clear even when brand, flavour and weight are unknown.

1. Check previously confirmed descriptions from that chain and known products. A prior match is evidence, not proof: several flavours may share one till abbreviation.
2. If useful, look up likely candidates. Offer a small set of choices plus **none of these** and **skip**. Don't turn the closest text match into an exact identity automatically.
3. Ask for the barcode or a photo of the package front, ingredients or nutrition panel when needed. A barcode can identify a pack more reliably than an abbreviation. The user may no longer have it.
4. Confirm a match or create a new product from the available information. Preserve the original receipt text. Remember corrections to improve future suggestions without retraining a model.
5. Allow a later correction to the match without changing the amount paid. Distinguish missing nutrition data from a measured zero.

### Sources to investigate

| Source                                                                                                     | Contribution and limits                                                                                                                                                                                                       |
| ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Personal receipts and packaging                                                                            | Independent evidence of actual purchases, dates and pack details. A discounted purchase does not establish a regular shelf price.                                                                                             |
| Danish offer leaflets (_tilbudsaviser_)                                                                    | Recurring collection of promotions, pack sizes and validity periods. Offers may cover several variants without barcodes. They do not cover the full everyday range.                                                           |
| [Prej API](https://prej.dk/api)                                                                            | Candidate for Danish catalogue and price lookups. Check [chain coverage](https://prej.dk/api/daekning), quotas and [permitted reuse](https://prej.dk/vilkaar-api). Targeted enrichment is different from mirroring a dataset. |
| [Open Food Facts](https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/tutorial-off-api/) | Candidate for barcode, nutrition and ingredient information. Check coverage, attribution and licence obligations. It is not a guarantee of Danish prices or a match for every item.                                           |
| Other retailer or partner feeds                                                                            | Investigate permitted sources for ordinary products missing from receipts and leaflets. Do not assume an app's internal endpoints are public APIs or that personal use permits bulk copying.                                  |

## Keeping prices useful

**Continuous collection is the goal. On-demand refresh is a second way to fill gaps, not a replacement.** An item can exist in the catalogue yet have no new receipt or leaflet observation for two months. Even a successful daily collection run tells us nothing new about that item unless the source actually reported it.

- Keep collecting prices as new receipts, leaflets and permitted external updates become available. Preserve history by store, source, observation date, pack size and offer conditions.
- Let the user refresh one product, all products in a recipe or a whole shopping list. If the lookup finds nothing newer, retain the last known price and show its age. A lookup attempted today is not a price observed today.
- Keep expired offers and past purchases useful for history without presenting them as current regular prices. Decide later how fresh a price must be for each comparison.

### Exact products in recipes and shopping lists

A user should be able to **select a specific supermarket product**, not merely type its name. For example, a recipe uses 200 ml of a particular 1 L carton of Arla Letmælk. Its photo, nutrition and prices come from the linked product. The recipe owns the required amount. A shopping list can reference that same product. Keep manual ingredients possible when there is no match.

For 200 g used from a 500 g pack priced at 25 kr., buying the pack costs **25 kr.** but the portion used costs **10 kr.** In a four-serving recipe that ingredient contributes **2.50 kr. per serving**. Nutrition likewise depends on the amount used. Decide how to convert units and combine repeated ingredients before rounding shopping quantities to whole packs.

### Where is the basket cheapest?

Start with the complete recipe or shopping list at one supermarket at a time. Compare equivalent quantities and eligible offers. Show price freshness and coverage alongside totals. A store quoting 109.50 kr. for 9 of 12 items cannot be declared cheaper than one quoting 142.50 kr. for all 12.

Later options are splitting purchases across stores or allowing equivalent products from other brands. These answer different questions: the lowest combined price may require extra trips, and substituting a product could change nutrition. Do not silently substitute when the user requested an exact item.

## Proposed sequence and open decisions

The first model comparison in step 1 is complete. Discuss each further step and its verification before implementation.

1. **Recognition experiment:** measure real scans and inspect failure cases together.
2. **Receipt design:** agree on ownership, image retention, categories, corrections, discounts and duplicate handling. Decide how unidentified lines can later reference products.
3. **Small end-to-end purchase:** consider manual entry first to verify saving, editing and per-user access independently of AI.
4. **Capture and review:** add file selection and camera capture, then integrate the chosen extraction approach. Check [protected routing and camera policy](ROADMAP.md#phase-1-follow-up-by-milestone) and test Android over [local HTTPS](DEPLOYMENT.md#android-over-trusted-home-wi-fi).
5. **Spending:** verify receipt history, monthly totals, item-level drill-down and budget comparisons against known examples.
6. **Catalogue and prices:** add confirmed matches, external sources and price history incrementally. Agree on frequency, conflicting sources and stale-price rules.
7. **Recipes and lists:** link exact products, refresh estimates and compare complete baskets. Decide whether substitutions and multi-store shopping are useful.

The first experiment does not require the Linux host, public deployment, a complete catalogue or any change to the working recipe app.

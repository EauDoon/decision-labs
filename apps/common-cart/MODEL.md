# Model notes

Common Cart uses a small deterministic matching model. Every result is derived from the scenario visible in the browser. There are no live prices, external services, hidden scores, or random draws.

## Inputs

Each buyer supplies:

- one product category;
- a whole-number quantity;
- a maximum unit price;
- a latest delivery time in days; and
- one or more accepted variants.

In the buyer editor, commas separate names. Use `\,` inside a name, `\\` for a backslash, and `\n` or `\r` for line breaks. These escapes apply only to the single-line editor. JSON stores the original names and CSV keeps its own column format.

Each merchant offer supplies:

- one product category and variant;
- a unit price;
- a minimum order in units;
- delivery time in days;
- capacity in units;
- shipping cost per included buyer; and
- optional `fulfillment` of `shipping` or `pickup`.

If `fulfillment` is omitted, validation stores `shipping`, so older JSON keeps working. The only accepted values are `shipping` and `pickup`. Unknown strings are rejected. Pickup does not rewrite the stored `shippingPerBuyer` field. During compatibility, budgets, allocations, and totals, pickup treats shipping as 0.

An offer can also supply `tiers`, an optional array of up to eight `{ minimumUnits, unitPrice }` objects. Thresholds must be whole numbers, strictly increase above the previous minimum, and fit capacity. Prices must be nonnegative and strictly decrease below the previous price. Missing or empty tiers retain the original flat-price behavior. Tier objects survive JSON, autosave, and share-link round trips. Adding `fulfillment` does not change those tier rules.

All money values use the scenario's currency code. The code must be exactly three ASCII letters and is stored uppercase. The app does not perform currency conversion. Numeric fields accept JSON numbers and plain decimal strings; hexadecimal, binary, octal, exponential, and plus-prefixed strings are rejected rather than coerced.

Text fields are trimmed. Empty values after trim are rejected. Titles are at most 80 characters. Buyer and offer identifiers are at most 24 characters and must be unique within their collection. Labels, categories, merchant names, and variants are at most 60 characters. Each buyer lists between 1 and 12 accepted variants. Money amounts are finite numbers from 0 to 1,000,000. Delivery times are whole days from 0 to 365. Identifiers are compared as stored; they are not case-folded or Unicode-normalized. Unknown fields are rejected, including prototype keys such as `__proto__` and `constructor`. Validation reads own properties only, so values inherited from a prototype do not satisfy a field.

## Compatibility

Buyer `b` is compatible with offer `o` when:

```text
sameCategory(b, o)
and offeredVariant(o) is in acceptedVariants(b)
and unitPrice(o) <= maxUnitPrice(b)
and deliveryDays(o) <= latestDeliveryDays(b)
```

Category and variant comparisons trim surrounding whitespace, apply Unicode lowercasing, and normalize to NFC after input validation. Canonically equivalent spellings therefore match and group together. Matching remains exact after that normalization; inputs are not otherwise interpreted or classified.

For a tiered offer, `unitPrice` means the price of the band being evaluated. The ceiling covers items only. Shipping is included in landed totals and may exceed that ceiling; the buyer room shows the excess without excluding a buyer who meets the original item-price rule.

## Capacity allocation

The allocator performs an exact bounded whole-order search. It chooses a set of complete buyer quantities with the greatest total units that does not exceed merchant capacity. It never splits a buyer's quantity. Buyer IDs provide a stable deterministic order when more than one set reaches the same unit total.

To keep this exact search responsive, a scenario accepts at most 40 buyers and 40 offers, and each buyer quantity, merchant minimum, and merchant capacity is capped at 5,000 units. Those 40-entry bounds are a local matching cap, not a server quota. A room may have zero buyers. That empty room has no demand, so no offer qualifies until buyers are added or the neighbourhood example is restored. A room may have zero offers. That empty list unlocks nothing until an offer is added or example offers are restored. Restoring example offers copies neighbourhood bids and leaves buyers, title, and currency in place.

## Quantity price bands

Each price applies to all included units, not just the units above its threshold. A band's inclusive upper bound is the next tier's minimum minus one, or merchant capacity for the final band. Each band gets an independent exact whole-order search using buyers compatible at that band's price and its upper bound. The band is feasible only if its allocated units reach its own minimum. The feasible band with the most units is selected.

This also handles buyers who cannot afford the base price but can jointly qualify for a lower price. Eligibility does not depend on a preliminary base-price allocation. A group with two six-unit orders cannot reach a ten-unit threshold when capacity is ten, even though interested demand totals twelve.

The price-band table distinguishes all compatible demand from whole units that actually fit that band. Its shortfall is a quantity gap, not a promise that one extra buyer will solve it. The added buyer must also meet the constraints and fit as a whole order. Lower bands can be feasible without being selected. No synthetic transaction occurs when every band is infeasible.

The allocator maximizes units for one offer, not fairness or multi-merchant allocation. Equal-unit cohorts preserve the existing stable buyer-ID rule rather than optimizing shipping or headroom. Tier bands are disjoint, so different feasible bands cannot tie on allocated quantity.

## Qualification and totals

An offer qualifies when selected compatible units are at least the offer minimum.

For a qualifying offer:

```text
total cost = fulfilled units * unit price
           + included buyers * shipping per buyer

reservation value = sum(max unit price * quantity) for included buyers

group headroom = max(0, reservation value - total cost)

landed unit cost = total cost / fulfilled units

fulfillment rate = fulfilled units / all requested units

base-price discount = fulfilled units * (base price - selected tier price)

buyer landed total = buyer quantity * selected tier price + shipping per buyer

buyer ceiling headroom = buyer quantity * max item price - buyer landed total
```

Buyer ceiling headroom is signed, so a shipping overrun remains visible. Group headroom retains its original zero floor. The base-price discount compares the same allocated units at two declared prices with unchanged shipping. It is separate from group headroom and is not a comparison with a verified market offer. Arithmetic uses JavaScript numbers and display rounding, not an accounting ledger.

An offer that misses its minimum executes no synthetic transaction, so fulfilled units, cost, headroom, and included buyer IDs are reported as zero or empty. Its compatible unit count remains visible to show the gap.

The buyer room also reports a deterministic outcome for every buyer and offer pair. It identifies failed compatibility tests, whole orders omitted by capacity, compatible orders blocked because the offer misses its minimum, and orders included in a qualifying cohort. These buyer-level explanations are not displayed in the merchant view.

## Ranking

Qualified offers always rank above unqualified offers. The remaining order is:

1. more fulfilled units;
2. more group headroom;
3. more included buyers;
4. lower total cost; and
5. lexicographically smaller offer ID.

The final rule makes exact ties deterministic.

## Residual coverage

After a winning offer is chosen, leftover buyers (those not in the winner's selected set) may be matched to the next-best other offer, then a third distinct offer, using the same exact whole-order allocator. A buyer's quantity is never split across offers. If no winner exists, every buyer remains leftover. If leftover buyers or leftover offers are missing, there is no secondary fill. Tertiary fill runs only after a secondary match, on the buyers still unfilled, and never reuses the primary or secondary offer.

This is a planning aid. It is not a dual checkout, split invoice, or promise that two or three merchants will jointly fulfill one room.

Organizer views may list leftover buyer identifiers. Merchant residual JSON reports leftover buyer counts and units only. Organizer briefing names secondary and tertiary merchants as aggregates. Room comparisons include leftover and unfilled counts.

## Multi-merchant plan (v1.5.0)

The bounded exact planner assigns every buyer order whole to at most one merchant. Each used merchant must meet its minimum order and capacity, and reprices from its actual assigned units through the same quantity bands, with shipping and totals recomputed per assignment. Candidate discovery uses the cheapest declared tier so buyers who jointly unlock an affordable price are not excluded. Every assigned buyer is then checked against the price actually reached by that merchant's assigned units, including item ceilings, charged shipping, and landed-order budgets. An unreached discount cannot justify an allocation. The exported `offerBuyerCompatibility` helper continues to report base-price compatibility only.

The objective is stated before the search: maximum fulfilled units, then minimum landed cost, then fewest merchants, then the lexicographically smallest assignment. This does not maximize every possible fairness objective. Branch and bound explores buyers in ID order with a 250,000-node budget; rooms above the bound return status `too_large` with the best plan found, never a claimed optimum. Duplicate allocation is impossible by construction.

Unserved buyers explain themselves: no compatible offer even at the cheapest tier (with per-offer reasons), or candidate offers blocked by capacity, minimum orders, or affordable tier thresholds. Merchant plan summaries carry per-merchant aggregates only: no buyer records. Organizer plan exports carry buyer labels and allocations and are labeled organizer-private.

## Purchase limits (v1.13.0)

A room can carry an optional `planning` object. It applies to the multi-merchant plan and the supplier contingency replans. Single-offer matching, rankings and the winner ignore it.

| Field | Meaning | Range |
| --- | --- | --- |
| `maxTotalCost` | Group budget: the most all assigned orders may cost together, shipping included | 0 to 1,000,000,000,000 |
| `minimumUnits` | Units the plan must fulfill | 0 to 200,000 |
| `minimumBuyers` | Whole orders the plan must serve | 0 to 40 |
| `maxOffers` | Offers the plan may use; two offers from one merchant count as two | 0 to 40 |
| `requiredBuyerIds` | Buyers who must be served | distinct buyer ids from the room |

Zero is an active limit and a missing field is no limit. A room with no active limit stores no `planning` field. Removing or replacing a buyer also removes that buyer's must-include mark. Share links with neutral labels and merchant reports leave the limits out.

The plan keeps the objective above: maximum fulfilled units, then minimum landed cost, then fewest offers, then the lexicographically smallest assignment, all among plans that meet every limit. The status is one of:

- `optimal`: proven best.
- `infeasible`: proven that no plan meets every limit. No fallback plan is shown.
- `too_large`: the search budget ran out. A plan that is shown meets every limit but is not proven best.

**Search.** `planPurchases` places buyers in id order. Two partial plans that put the same units in every offer have the same future: the same capacity left, the same price bands in reach, the same item cost. Only partial plans that no other one beats on shipping, buyers served and tie order are kept. A buyer who can afford only a discounted band makes that band's quantity a requirement for the whole offer. The first pass looks only for plans that serve every unit that could be served; each later pass accepts fewer units, until a plan is found or every plan has been covered. The budget is 250,000 partial plans, or 1,200,000 divided by the number of offers when that is lower. When it runs out, a narrower search keeps the 400 most promising partial plans per buyer and its result is reported as `too_large`.

The screen, the plan exports and the command line use `planPurchases` for every room. `planMultiMerchant` keeps the v1.5.0 search for rooms without limits, because saved review packets replay its node counts, and hands rooms with limits to `planPurchases`.

**Advice.** Each value answers one question: what if this limit alone changed and every other one stayed?

- `budget`, `units`, `offers`, `buyers`: the nearest value of that limit that works. Null means changing it alone cannot help.
- `releaseTogether`: a smallest group of must-include buyers to make optional together. `releaseAnyOne` lists every buyer who would be enough alone.
- `nextBudget`: for a plan that fits, the lowest total that buys more units. Quantity discounts can make this skip a quantity.
- `unchecked`: answers the search budget could not settle. They are unknown, not impossible.

`comparePlans` replans two rooms and lists each buyer whose offer, quantity or landed total changed, matched by id.

Rooms and version 2 plan files from the earlier standalone Common Cart open here. Its buyer field `maxLandedCost` is read as `maxOrderTotal`, and stored plan results are ignored and calculated again.

## Supplier contingency (v1.6.0)

One declared supplier change — withdrawal, reduced capacity, scaled band prices, or delayed delivery — is replanned against identical buyer demand with the bounded exact planner. Lost orders were covered before and are not after; newly feasible orders are the reverse. Price experiments scale every band price together so tier validation still holds. Capacity experiments accept any whole capacity including increases. Delivery experiments move the promised date; buyers past their deadline fall out through the existing compatibility rules.

`standardContingencySet` withdraws each planned merchant in turn for the dependency review. Merchant contingency summaries carry aggregate deltas only: no buyer records. Organizer contingency exports carry buyer labels for lost and newly feasible orders and are labeled organizer-private. Experiments are recalculated from the room on every edit; stale results are never shown. These are planning experiments, not forecasts of supplier behavior.

## Units to the next cheaper tier

For one offer, the next cheaper quantity band is the band after the selected index, or after the base band when the offer does not qualify. The model reports how many additional whole units that independent band still needs, which currently excluded buyers are compatible at the next price, and whether the band is unreachable because of packing inside capacity or insufficient compatible demand. When no cheaper band remains, the reason says so. Organizer views may name those buyers. Merchant-facing tables use counts only.

## Aggregate merchant signal

Demand is grouped by product category. For each category, the merchant view reports buyer count, total units, the range of price ceilings, the range of delivery limits, and the union of accepted variants. It does not report buyer labels or buyer-to-offer matches.

The merchant demand card counts distinct accepted variants and lists each name separately, including names with commas.

The variant overlap matrix counts buyers whose accepted variants include each offered variant. Pairwise cells count buyers who accept both variants. Offered variants that differ only by the same matching normalization share a column. Buyer labels, IDs, budgets, and allocations are omitted.

The delivery heatmap groups buyers into deadline buckets of 0 to 3, 4 to 7, 8 to 14, 15 to 30, and 31 to 365 days. The matching CSV export uses those aggregate buckets only and escapes spreadsheet formula prefixes.

## Limits

- Equal-unit cohorts can differ in distributional impact even though the deterministic ID tie-break selects only one.
- A maximum price is a constraint, not a valuation or a welfare measure.
- Group headroom is not guaranteed savings against a real market price.
- Merchant offers are synthetic and unverified.
- Aggregate ranges can reveal information in small or distinctive cohorts.
- The model excludes taxes, tiered shipping, substitutions across categories, partial quantities, returns, credit risk, inventory changes, and strategic behavior.
- A real marketplace needs informed consent, identity and merchant controls, payment safety, fulfillment evidence, dispute handling, accessibility research, and jurisdiction-specific compliance.
- An encoded share payload is at most 60,000 characters of URL-safe base64. Oversized scenarios must be exported as JSON instead. Malformed payloads name the failed step (base64, UTF-8, or JSON location) rather than a generic decode error.

The model can test whether a declared offer satisfies declared constraints. It cannot prove that a purchase is wise, fair, available, safe, or legally compliant.
# Optional landed budgets and decision tools

`Buyer.maxOrderTotal` optionally limits `quantity * band.unitPrice + shippingPerBuyer`. Pickup fulfillment evaluates that shipping term as 0. The budget is independent of the item-price ceiling and is evaluated separately at each price band before exact whole-buyer allocation. Omitting it preserves existing behavior. A budget mismatch produces the `budget` incompatibility reason. Validation accepts totals from 0 to 5,001,000,000. Existing fractional-price precision is preserved; the comparison allows only a small floating-point tolerance (four machine epsilons at the magnitude of the total), not a currency-unit allowance.

Buyer CSV import accepts a header row of label, category, quantity, max unit price, latest delivery days, variants, and optional max order total and id. Exported IDs follow their buyers across row reordering. A `variants json` column can replace `variants` to carry a JSON array of names. The organizer export chooses this form when any variant name contains a comma. Missing IDs use the first unused B-number after reserving all explicit IDs. A repeated column, including an alias such as qty for quantity, is rejected instead of keeping the later cell. `createOrganizerBuyerCsv` writes those same columns for the current buyers, escapes spreadsheet formula prefixes, and is private organizer data, not a merchant export. `parseBuyerTable` and `importBuyersFromTable` use the same field checks. A tab in the first non-blank line is read as TSV. Leading blank lines are skipped. Record breaks are LF, CR, CRLF, U+2028, or U+2029; a CR-only export is not one row. A separator inside quotes stays in the cell. A quotation mark starts a quoted field only when it is the first character of the cell; an interior quotation mark stays in the value. A numeric cell may use a comma, space, or no-break space as a thousands separator (`1,000` or `1,000.50`). A broken group such as `1,00` is still not a number. Valid paste or import replaces buyers and leaves offers unchanged. Offer CSV import accepts name, capacity, unit price, shipping, fulfillment, and variants. A repeated column, including an alias such as price for unit price, is rejected instead of keeping the later cell. Category, minimum, and delivery may be omitted and then default from the room. Optional `tiers` (alias `price tiers`) and `id` (alias `offer id`) columns carry quantity tiers and offer identifiers. A tiers cell holds `minimum@unit price` pairs separated by `;`, such as `10@24; 18@20`, so a thousands separator (`1,000@20`) stays inside one pair; a blank cell means no tiers. A pair that is not exactly two non-empty values around one `@` is rejected as `CSV offer N: tier K must be minimum@unit price.`, and the existing tier rules then apply: at most 8 tiers, minimums rising above the offer minimum and within capacity, prices falling. A non-blank id is kept as written (at most 24 characters) and must be unique in the file; a blank or missing id takes the first `O` number no explicit id uses, in row order, so a file without the column still numbers offers O01 onward. `createOfferCsv` writes the six template columns followed by category, minimum, delivery, tiers, and id for the current offers, so an unchanged export imports back to the same offers. It escapes spreadsheet formula prefixes and omits buyer IDs, labels, budgets, and allocations. `offerCsvTemplate` keeps the six required columns. Cells that were escaped for spreadsheet safety by a leading apostrophe have that apostrophe stripped. Formula-like labels are stored as text, not evaluated. Invalid rows name the CSV buyer or offer and field.

CSV imports and pasted TSV reject rows with more cells than the header, including extra empty cells. This prevents unquoted delimiters from silently shifting fields or discarding data. Quoted delimiters remain part of the value. Omitted optional trailing cells still use their existing defaults; missing required values remain invalid.

`previewBuyerSort` and `applyBuyerSort` reorder buyers by label A-Z or quantity high-low. Identifiers are unchanged. Preview does not write the saved order. Applied sort is a new validated room state, so session undo can restore the previous order.

`previewOfferSort` and `applyOfferSort` reorder offers by unit price low-high or capacity high-low. Identifiers are unchanged. Preview does not write the saved order. Applied sort is undoable.

`createVariantOverlapCsv` writes pairwise buyer counts and per-variant offer, buyer, and unit totals. `createVariantOverlapMarkdown` writes the same counts as Markdown tables. Both omit labels, IDs, budgets, and allocations. CSV also escapes spreadsheet formula prefixes.

`organizerBuyerVariantCounts` groups organizer buyers by accepted variant and returns buyer and unit counts only. Merchant views still report counts only.

`filterOfferIdsByFulfillment` returns offer ids for all, shipping, or pickup without mutating the room.

`filterBuyerIdsByAcceptedVariant` returns buyer ids whose accepted variants include the chosen name, or every buyer id for `all`. Pass `{ literal: true }` to match a variant named `all`. The buyer room reserves the empty selection for All buyers and quotes each variant name. While editing a buyer field, the row stays visible until the edit commits, even if a partial number temporarily changes allocation. The menu then follows any remaining equivalent spelling or clears the filter if no buyer accepts it. Filtering does not mutate the room.

`filterBuyerIdsHidingExcluded` returns included buyer ids for one offer when hideExcluded is true, or every buyer id when it is false. It is display-only. Matching is unchanged.

`filterBuyerIdsHidingFullyFilled` returns leftover buyer ids after the winner when hideFullyFilled is true, or every buyer id when it is false. It is display-only. Matching is unchanged. Distinct from `filterBuyerIdsHidingExcluded`.

`filterBuyerIdsHidingBuyersWithLeftover` returns buyer ids that are not leftover after the winner when hideBuyersWithLeftover is true, or every buyer id when it is false. It is display-only. Matching is unchanged. Inverse of `filterBuyerIdsHidingFullyFilled`. Distinct from `filterBuyerIdsHidingExcluded`.

`filterBuyerIdsHidingUnservedBuyers` returns buyer ids that received allocated units from the winner, leftover fill, or tertiary fill when hideUnservedBuyers is true, or every buyer id when it is false. It is display-only. Matching is unchanged. Distinct from `filterBuyerIdsHidingExcluded`, `filterBuyerIdsHidingFullyFilled`, and `filterBuyerIdsHidingBuyersWithLeftover`.

`filterBuyerIdsHidingLeftoverOnlyBuyers` returns buyer ids that are not leftover-only when hideLeftoverOnlyBuyers is true, or every buyer id when it is false. Leftover-only buyers have zero winner units and leftover fill and/or tertiary units greater than zero. Unserved buyers are not leftover-only. It is display-only. Matching is unchanged. Distinct from `filterBuyerIdsHidingExcluded`, `filterBuyerIdsHidingFullyFilled`, `filterBuyerIdsHidingBuyersWithLeftover`, `filterBuyerIdsHidingUnservedBuyers`, `filterBuyerIdsHidingWinnerAllocatedBuyers`, `filterBuyerIdsHidingBuyersFilledByLeftoverFill`, and `filterBuyerIdsHidingLastBuyerFilledByLeftoverFill`.

`filterBuyerIdsHidingWinnerAllocatedBuyers` returns buyer ids that did not receive winner units when hideWinnerAllocatedBuyers is true, or every buyer id when it is false. Leftover-only and unserved buyers stay visible. It is display-only. Matching is unchanged. Distinct from `filterBuyerIdsHidingExcluded`, `filterBuyerIdsHidingFullyFilled`, `filterBuyerIdsHidingBuyersWithLeftover`, `filterBuyerIdsHidingUnservedBuyers`, `filterBuyerIdsHidingLeftoverOnlyBuyers`, `filterBuyerIdsHidingBuyersFilledByLeftoverFill`, and `filterBuyerIdsHidingLastBuyerFilledByLeftoverFill`.

`filterBuyerIdsHidingBuyersFilledByLeftoverFill` returns buyer ids that are not in leftover-fill `selectedBuyerIds` when hideBuyersFilledByLeftoverFill is true, or every buyer id when it is false. Winner-allocated and unserved buyers stay visible. It is display-only. Matching is unchanged. Distinct from `filterBuyerIdsHidingExcluded`, `filterBuyerIdsHidingFullyFilled`, `filterBuyerIdsHidingBuyersWithLeftover`, `filterBuyerIdsHidingUnservedBuyers`, `filterBuyerIdsHidingLeftoverOnlyBuyers`, `filterBuyerIdsHidingWinnerAllocatedBuyers`, and `filterBuyerIdsHidingLastBuyerFilledByLeftoverFill`.

`filterBuyerIdsHidingLastBuyerFilledByLeftoverFill` returns buyer ids except the last leftover-fill `selectedBuyerIds` entry when hideLastBuyerFilledByLeftoverFill is true, or every buyer id when it is false. Winner-allocated, unserved, and other leftover-fill buyers stay visible. It is display-only. Matching is unchanged. Distinct from `filterBuyerIdsHidingExcluded`, `filterBuyerIdsHidingFullyFilled`, `filterBuyerIdsHidingBuyersWithLeftover`, `filterBuyerIdsHidingUnservedBuyers`, `filterBuyerIdsHidingLeftoverOnlyBuyers`, `filterBuyerIdsHidingWinnerAllocatedBuyers`, `filterBuyerIdsHidingBuyersFilledByLeftoverFill`, and `filterBuyerIdsHidingFirstBuyerFilledByLeftoverFill`.

`filterBuyerIdsHidingFirstBuyerFilledByLeftoverFill` returns buyer ids except the first leftover-fill `selectedBuyerIds` entry when hideFirstBuyerFilledByLeftoverFill is true, or every buyer id when it is false. Winner-allocated, unserved, and other leftover-fill buyers stay visible. It is display-only. Matching is unchanged. Distinct from `filterBuyerIdsHidingExcluded`, `filterBuyerIdsHidingFullyFilled`, `filterBuyerIdsHidingBuyersWithLeftover`, `filterBuyerIdsHidingUnservedBuyers`, `filterBuyerIdsHidingLeftoverOnlyBuyers`, `filterBuyerIdsHidingWinnerAllocatedBuyers`, `filterBuyerIdsHidingBuyersFilledByLeftoverFill`, `filterBuyerIdsHidingLastBuyerFilledByLeftoverFill`, and `filterBuyerIdsHidingFirstBuyerFilledByTertiaryFill`.

`filterBuyerIdsHidingFirstBuyerFilledByTertiaryFill` returns buyer ids except the first tertiary-fill `selectedBuyerIds` entry when hideFirstBuyerFilledByTertiaryFill is true, or every buyer id when it is false. Winner-allocated, leftover-fill, unserved, and other tertiary-fill buyers stay visible. It is display-only. Matching is unchanged. Distinct from `filterBuyerIdsHidingExcluded`, `filterBuyerIdsHidingFullyFilled`, `filterBuyerIdsHidingBuyersWithLeftover`, `filterBuyerIdsHidingUnservedBuyers`, `filterBuyerIdsHidingLeftoverOnlyBuyers`, `filterBuyerIdsHidingWinnerAllocatedBuyers`, `filterBuyerIdsHidingBuyersFilledByLeftoverFill`, `filterBuyerIdsHidingLastBuyerFilledByLeftoverFill`, `filterBuyerIdsHidingFirstBuyerFilledByLeftoverFill`, and `filterBuyerIdsHidingLastBuyerFilledByTertiaryFill`.

`filterBuyerIdsHidingLastBuyerFilledByTertiaryFill` returns buyer ids except the last tertiary-fill `selectedBuyerIds` entry when hideLastBuyerFilledByTertiaryFill is true, or every buyer id when it is false. Winner-allocated, leftover-fill, unserved, and other tertiary-fill buyers stay visible. It is display-only. Matching is unchanged. Distinct from `filterBuyerIdsHidingExcluded`, `filterBuyerIdsHidingFullyFilled`, `filterBuyerIdsHidingBuyersWithLeftover`, `filterBuyerIdsHidingUnservedBuyers`, `filterBuyerIdsHidingLeftoverOnlyBuyers`, `filterBuyerIdsHidingWinnerAllocatedBuyers`, `filterBuyerIdsHidingBuyersFilledByLeftoverFill`, `filterBuyerIdsHidingLastBuyerFilledByLeftoverFill`, `filterBuyerIdsHidingFirstBuyerFilledByLeftoverFill`, `filterBuyerIdsHidingFirstBuyerFilledByTertiaryFill`, and `filterBuyerIdsHidingLastUnservedBuyer`.

`filterBuyerIdsHidingLastUnservedBuyer` returns buyer ids except the last buyer with no winner, leftover-fill, or tertiary units when hideLastUnservedBuyer is true, or every buyer id when it is false. Winner-allocated, leftover-fill, tertiary-fill, and other unserved buyers stay visible. It is display-only. Matching is unchanged. Distinct from `filterBuyerIdsHidingUnservedBuyers`, `filterBuyerIdsHidingLastBuyerFilledByTertiaryFill`, and `filterBuyerIdsHidingFirstUnservedBuyer`.

`filterBuyerIdsHidingFirstUnservedBuyer` returns buyer ids except the first buyer with no winner, leftover-fill, or tertiary units when hideFirstUnservedBuyer is true, or every buyer id when it is false. Winner-allocated, leftover-fill, tertiary-fill, and other unserved buyers stay visible. It is display-only. Matching is unchanged. Distinct from `filterBuyerIdsHidingUnservedBuyers`, `filterBuyerIdsHidingLastUnservedBuyer`, and `filterBuyerIdsHidingLastBuyerFilledByTertiaryFill`.

`filterBuyerIdsHidingLastLeftoverOnlyBuyer` returns buyer ids except the last leftover-only buyer in buyer order when hideLastLeftoverOnlyBuyer is true, or every buyer id when it is false. A leftover-only buyer has leftover-fill or tertiary units and no winner units. Unserved buyers are not leftover-only. Winner-allocated, unserved, leftover-fill that are not last leftover-only, and other leftover-only buyers stay visible. It is display-only. Matching is unchanged. Distinct from `filterBuyerIdsHidingLeftoverOnlyBuyers`, `filterBuyerIdsHidingLastUnservedBuyer`, and `filterBuyerIdsHidingFirstUnservedBuyer`.

`filterBuyerIdsHidingFirstLeftoverOnlyBuyer` returns buyer ids except the first leftover-only buyer in buyer order when hideFirstLeftoverOnlyBuyer is true, or every buyer id when it is false. A leftover-only buyer has leftover-fill or tertiary units and no winner units. Unserved buyers are not leftover-only. Winner-allocated, unserved, leftover-fill that are not first leftover-only, and other leftover-only buyers stay visible. It is display-only. Matching is unchanged. Distinct from `filterBuyerIdsHidingLastLeftoverOnlyBuyer`, `filterBuyerIdsHidingLeftoverOnlyBuyers`, `filterBuyerIdsHidingLastUnservedBuyer`, and `filterBuyerIdsHidingFirstUnservedBuyer`.

`filterBuyerIdsHidingLastWinnerAllocatedBuyer` returns buyer ids except the last winner-allocated buyer in buyer order when hideLastWinnerAllocatedBuyer is true, or every buyer id when it is false. Leftover-only, leftover-fill, tertiary-fill, unserved, and other winner-allocated buyers stay visible. It is display-only. Matching is unchanged. Distinct from `filterBuyerIdsHidingWinnerAllocatedBuyers`, `filterBuyerIdsHidingLastLeftoverOnlyBuyer`, `filterBuyerIdsHidingFirstLeftoverOnlyBuyer`, and `filterBuyerIdsHidingFirstWinnerAllocatedBuyer`.

`filterBuyerIdsHidingFirstWinnerAllocatedBuyer` returns buyer ids except the first winner-allocated buyer in buyer order when hideFirstWinnerAllocatedBuyer is true, or every buyer id when it is false. Leftover-only, leftover-fill, tertiary-fill, unserved, and other winner-allocated buyers stay visible. It is display-only. Matching is unchanged. Distinct from `filterBuyerIdsHidingWinnerAllocatedBuyers`, `filterBuyerIdsHidingLastWinnerAllocatedBuyer`, `filterBuyerIdsHidingLastLeftoverOnlyBuyer`, and `filterBuyerIdsHidingFirstLeftoverOnlyBuyer`.

`filterBuyerIdsHidingFirstUncoveredLeftoverBuyer` returns buyer ids except the first uncovered leftover buyer in buyer order when hideFirstUncoveredLeftoverBuyer is true, or every buyer id when it is false. Uncovered leftover buyers are leftover-after-winner buyers still unfilled after leftover fill and tertiary fill. Leftover-only, leftover-fill, tertiary-fill, winner-allocated, unserved, and other leftover buyers stay visible. It is display-only. Matching is unchanged. Distinct from `filterBuyerIdsHidingLastUncoveredLeftoverBuyer`, `filterBuyerIdsHidingFirstLeftoverOnlyBuyer`, `filterBuyerIdsHidingLastLeftoverOnlyBuyer`, `filterBuyerIdsHidingFirstWinnerAllocatedBuyer`, `filterBuyerIdsHidingLastWinnerAllocatedBuyer`, and `filterBuyerIdsHidingFirstUnservedBuyer`.

`filterBuyerIdsHidingLastUncoveredLeftoverBuyer` returns buyer ids except the last uncovered leftover buyer in buyer order when hideLastUncoveredLeftoverBuyer is true, or every buyer id when it is false. Uncovered leftover buyers are leftover-after-winner buyers still unfilled after leftover fill and tertiary fill. Leftover-only, leftover-fill, tertiary-fill, winner-allocated, first uncovered leftover, unserved, and other leftover buyers stay visible. It is display-only. Matching is unchanged. Distinct from `filterBuyerIdsHidingFirstUncoveredLeftoverBuyer`, `filterBuyerIdsHidingFirstLeftoverOnlyBuyer`, `filterBuyerIdsHidingLastLeftoverOnlyBuyer`, `filterBuyerIdsHidingFirstWinnerAllocatedBuyer`, `filterBuyerIdsHidingLastWinnerAllocatedBuyer`, and `filterBuyerIdsHidingFirstUnservedBuyer`.

`compareRoomsByOfferIdentity` and `createOfferIdentityCompareMarkdown` compare two rooms by offer id. Shared ids report merchant-facing unit and buyer counts. Missing ids are listed and are not filled with zeros. Room titles, buyer labels, IDs, budgets, and allocations are omitted. Mixed currencies omit landed totals.

`createExclusionCountsMarkdown` copies inspected-offer exclusion reason counts. Counts only. Buyer ids stay out.

`restoreRemovedBuyer` inserts one previously removed buyer when that id is free. The app keeps one session slot; the model does not store the slot.

`restoreExampleOffers` replaces offers with a named preset's offers and keeps the current buyers, title, and currency. Named lunch presets include Bottle-hand cycling carnival lunch after Domestique cycling carnival lunch after Soigneur cycling carnival lunch after Lead-out cycling carnival lunch after Feed-zone cycling carnival lunch after First-aid cycling carnival lunch after Team-sprint cycling carnival lunch after Team-pursuit cycling carnival lunch after Individual-pursuit cycling carnival lunch after Scratch cycling carnival lunch after Points-race cycling carnival lunch after Omnium cycling carnival lunch after Madison cycling carnival lunch. Bottle-hand leftover uncovered leftover-only remaining is 54 leftover-only units. Pickup minimum 53, unit price 48, capacity 64. Leftover-only minimum stays 15. Distinct from Domestique leftover remaining 53, Soigneur leftover remaining 52. Domestique leftover uncovered leftover-only remaining is 53 leftover-only units. Pickup minimum 52, unit price 48, capacity 64. Leftover-only minimum stays 15. Distinct from Soigneur leftover remaining 52, Lead-out leftover remaining 51,  Feed-zone leftover remaining 49, First-aid leftover remaining 47, Team-sprint leftover remaining 45, Team-pursuit leftover remaining 43, Individual-pursuit leftover remaining 41, and Scratch leftover remaining 39. Lead-out leftover uncovered leftover-only remaining stays 51 leftover-only units. Pickup minimum 49, unit price 46, capacity 64.

Compared rooms that use different currencies set `currencyWarning` and omit landed totals. The model does not convert currencies.

`duplicateRoom` copies a validated room and assigns a unique title suffix such as `(copy)` or `(copy 2)`, truncated to 80 characters.

`winnerBudgetLeftover` sums unused item-ceiling headroom for buyers included in the winner. Organizer briefing may include that aggregate. Merchant JSON stays on its existing aggregate whitelist.

`createWinnerAggregatesMarkdown` copies winner merchant, units, included-buyer counts, landed total, headroom, and residual fills. It omits the room title, labels, IDs, budgets, and allocations.

`leftoverCoverageRows` returns leftover after winner, leftover fill, tertiary fill, and uncovered leftover as buyer counts, units, and merchant labels only. Each row includes `covered` when leftover fill or tertiary fill already placed that leftover, leftover after winner is empty, or uncovered leftover is empty.

`filterLeftoverCoverageRowsHidingCovered` returns leftover-coverage rows that are not fully covered when hideCovered is true, or every leftover-coverage row when it is false. It is display-only. Matching is unchanged.

`filterLeftoverCoverageRowsHidingTertiary` returns leftover-coverage rows without the tertiary leftover-coverage row when hideTertiary is true, or every leftover-coverage row when it is false. It is display-only. Matching is unchanged.

`filterLeftoverCoverageRowsHidingLeftoverFill` returns leftover-coverage rows without the leftover-fill coverage row when hideLeftoverFill is true, or every leftover-coverage row when it is false. It is display-only. Matching is unchanged. Compose it with the covered and tertiary leftover-row filters.

`createLeftoverCoverageMarkdown` writes those leftover counts as organizer-private Markdown. It is labeled organizer-private and is not a merchant export. Labels, IDs, budgets, and allocations stay out.

`leftoverFillEvidenceToMarkdown` writes one organizer-private leftover-fill document: the fill summary plus units, merchant, offer label, remaining capacity, fulfillment mode, delivery and pickup days, minimum units, and offer capacity, each with honest empty values when leftover fill is missing. It is not a merchant export. Labels, IDs, budgets, and allocations stay out.

`uncoveredLeftoverEvidenceToMarkdown` writes one organizer-private uncovered-leftover document: uncovered buyer and unit counts plus the remaining, count, leftover-fill capacity, and leftover-fill minimum facts. It is not a merchant export. Labels, IDs, budgets, and allocations stay out.

`leftoverOnlyEvidenceToMarkdown` writes one organizer-private leftover-only document: buyer count, units, largest and smallest buyer quantities, headroom, allocated units, offer capacity, and offer unit price. It is not a merchant export. Labels, IDs, budgets, and allocations stay out.

`tertiaryFillEvidenceToMarkdown` writes one organizer-private tertiary-fill document: remaining capacity and offer capacity. It is not a merchant export. Labels, IDs, budgets, and allocations stay out.

`winningOfferEvidenceToMarkdown` writes the winning merchant label, fulfillment mode, and remaining capacity in one merchant-safe document, or `None unlocked` values. It omits buyer identities, IDs, budgets, and allocations.

`createRequestedUnitsMarkdown` writes requested units as one-line organizer-private Markdown. Count only. It is not a merchant export. Labels, IDs, budgets, and allocations stay out.

`organizerLeftoverRows` lists leftover buyers after the winner with private labels and leftover-fill, tertiary-fill, or uncovered status. It is organizer-only.

`createWinnerInspectorSummaryMarkdown` copies the winning offer label, leftover buyer and unit counts, and residual coverage. It is organizer-private. Buyer identities stay out.

`filterOfferIdsHidingUnwinnable` returns offer ids that currently qualify when hideUnwinnable is true, or every offer id when it is false. It is display-only. Matching is unchanged. While editing an offer or quantity tier, results follow the active filters immediately. The focused editor stays visible until the field commits.

`filterOfferIdsHidingZeroRemainingCapacity` returns offer ids whose remaining capacity after the winner is greater than zero when hideZeroRemaining is true, omitting fully filled offers and unwinnable offers already allocated to a winner. When hideZeroRemaining is false, every offer id is returned. It is display-only. Matching is unchanged. Distinct from `filterOfferIdsHidingUnwinnable`.

`filterOfferIdsHidingOffersWithRemainingCapacity` returns offer ids whose remaining capacity after the winner is zero when hideRemaining is true. When hideRemaining is false, every offer id is returned. It is display-only. Matching is unchanged. Inverse of `filterOfferIdsHidingZeroRemainingCapacity` on remaining units. Distinct from `filterOfferIdsHidingUnwinnable` and `filterOfferIdsHidingZeroRemainingCapacity`.

Named snapshots contain validated version-1 scenarios, at most 12 per workspace. Workspace JSON may include `fulfillmentFilter` of `all`, `shipping`, or `pickup`, `hideExcludedBuyers` as true or false, `hideUnwinnableOffers` as true or false, `hideCoveredLeftoverRows` as true or false, `hideTertiaryLeftoverRow` as true or false, `hideLeftoverFillRow` as true or false, `hideZeroRemainingCapacityOffers` as true or false, `hideOffersWithRemainingCapacity` as true or false, `hideFullyFilledBuyers` as true or false, `hideBuyersWithLeftover` as true or false, `hideUnservedBuyers` as true or false, `hideLeftoverOnlyBuyers` as true or false, `hideWinnerAllocatedBuyers` as true or false, `hideBuyersFilledByLeftoverFill` as true or false, `edgeLeftoverFill`, `edgeTertiaryFill`, `edgeUnserved`, `edgeLeftoverOnly`, `edgeWinnerAllocated`, and `edgeUncoveredLeftover` each as `all`, `hide-first`, `hide-last`, or `hide-first-last`. Older files that omit those fields still validate and behave as all fulfillment rows shown, excluded buyers shown, unwinnable offers shown, leftover-coverage rows shown, the tertiary leftover-coverage row shown, the leftover-fill coverage row shown, zero remaining-capacity offers shown, remaining-capacity-positive offers shown, fully filled buyers shown, buyers with leftover shown, unserved buyers shown, leftover-only buyers shown, winner-allocated buyers shown, leftover-fill buyers shown, and every edge select shown. Older files with the retired first/last checkbox pairs map onto the matching edge select. Valid history contains at most 50 detached states. Baseline and three-room comparisons do not claim welfare or savings from differing cohorts. They do report leftover and unfilled residual counts. Merchant reports use an explicit whitelist and omit the scenario title as well as private buyer records. Buyer CSV is explicitly private and escapes spreadsheet formula prefixes. Organizer briefing markdown, winner aggregate markdown, merchant residual JSON, heatmap CSV, offer CSV export, variant overlap, overlap CSV, overlap Markdown, offer identity compare, exclusion count Markdown, leftover coverage Markdown, leftover coverage rows, leftover fill Markdown, leftover fill unit-count Markdown, leftover fill merchant Markdown, leftover fill remaining capacity Markdown, leftover fill fulfillment Markdown, leftover fill delivery Markdown, leftover fill pickup Markdown, leftover fill label Markdown, leftover fill minimum Markdown, leftover fill maximum Markdown, tertiary fill remaining capacity Markdown, tertiary fill maximum Markdown, leftover print winner merchant labels, leftover print leftover-fill evidence, leftover print tertiary-fill evidence, leftover print uncovered leftover evidence, leftover print overlap counts, leftover print uncovered leftover counts, leftover print uncovered leftover unit counts, leftover print requested units, leftover fill evidence Markdown, uncovered leftover evidence Markdown, leftover-only evidence Markdown, tertiary fill evidence Markdown, winning offer evidence Markdown, leftover unspent item headroom Markdown, requested units Markdown, and winner inspector summary Markdown omit private buyer rows. `redactBuyerLabels` replaces labels with Buyer 1 through N without changing identifiers or constraints. `encodeRedactedScenario` encodes that redacted room; `encodeScenario` still keeps saved labels. `copyOfferAsPickup` duplicates an offer with `fulfillment` set to pickup and `shippingPerBuyer` set to 0. `clonePreset("garden")` is the community garden bulk seed example. `clonePreset("schoolFete")` is the school fete catering example. `clonePreset("officeFruit")` is the office fruit box example. `clonePreset("libraryPaper")` is the library photocopy paper example. `clonePreset("sportsKit")` is the sports club match-day kit example. `clonePreset("surfFirstAid")` is the surf club first-aid kit example. `clonePreset("theatreWardrobe")` is the theatre wardrobe kit example. `clonePreset("choirFolders")` is the community choir folders example. `clonePreset("scoutCamp")` is the scout camp kit example. `clonePreset("schoolExcursionLunch")` is the school excursion lunch example. `clonePreset("netballCanteen")` is the netball canteen lunch example. `clonePreset("swimmingCarnivalLunch")` is the swimming carnival lunch example. `clonePreset("athleticsCarnivalLunch")` is the athletics carnival lunch example. `clonePreset("cricketCarnivalLunch")` is the cricket carnival lunch example. `clonePreset("tennisCarnivalLunch")` is the tennis carnival lunch example. `clonePreset("basketballCarnivalLunch")` is the basketball carnival lunch example. `clonePreset("volleyballCarnivalLunch")` is the volleyball carnival lunch example. `clonePreset("soccerCarnivalLunch")` is the soccer carnival lunch example. `clonePreset("rugbyCarnivalLunch")` is the rugby carnival lunch example. `clonePreset("hockeyCarnivalLunch")` is the hockey carnival lunch example. `clonePreset("baseballCarnivalLunch")` is the baseball carnival lunch example. `clonePreset("softballCarnivalLunch")` is the softball carnival lunch example. `clonePreset("waterPoloCarnivalLunch")` is the water polo carnival lunch example. `clonePreset("rowingCarnivalLunch")` is the rowing carnival lunch example. `clonePreset("sailingCarnivalLunch")` is the sailing carnival lunch example. `clonePreset("canoeingCarnivalLunch")` is the canoeing carnival lunch example. `clonePreset("kayakingCarnivalLunch")` is the kayaking carnival lunch example. `clonePreset("dragonBoatCarnivalLunch")` is the dragon boat carnival lunch example. `clonePreset("surfCarnivalLunch")` is the surf carnival lunch example. `clonePreset("triathlonCarnivalLunch")` is the triathlon carnival lunch example. `clonePreset("cyclingCarnivalLunch")` is the cycling carnival lunch example. `clonePreset("mountainBikeCarnivalLunch")` is the mountain bike carnival lunch example. `clonePreset("bmxCarnivalLunch")` is the BMX carnival lunch example. `clonePreset("cycloCrossCarnivalLunch")` is the cyclo-cross carnival lunch example. `clonePreset("trackCyclingCarnivalLunch")` is the track cycling carnival lunch example. `clonePreset("gravelCyclingCarnivalLunch")` is the gravel cycling carnival lunch example. `clonePreset("roadCyclingCarnivalLunch")` is the road cycling carnival lunch example. `clonePreset("criteriumCyclingCarnivalLunch")` is the criterium cycling carnival lunch example. `clonePreset("timeTrialCyclingCarnivalLunch")` is the time-trial cycling carnival lunch example. `clonePreset("hillClimbCyclingCarnivalLunch")` is the hill-climb cycling carnival lunch example. `clonePreset("keirinCyclingCarnivalLunch")` is the keirin cycling carnival lunch example. `clonePreset("madisonCyclingCarnivalLunch")` is the madison cycling carnival lunch example. `clonePreset("omniumCyclingCarnivalLunch")` is the omnium cycling carnival lunch example. Private review packets remain organizer-only and are never merchant exports.

## Organizer review calculations

Buyer option coverage counts qualified offers whose actual selected cohort contains the buyer ID. Mere category/price compatibility does not count when whole-order capacity excludes that buyer. Every analysis validates the current scenario, uses the existing allocator, and preserves the input.

### Sole-offer dependency

Count buyers whose current whole-order allocation is available from only one qualified offer, and sum their units. This measures current option dependency, not post-withdrawal rematching.

### Unserved buyer reasons

For buyers served by no qualified offer, count current exclusion reasons across offers. These are evaluated-band diagnostics, not promises that one relaxed constraint will solve the order.

### Same-cohort offer alternatives

Compare qualified offers only when their selected buyer-ID sets are identical. An alternative dominates on these two declared measures only when total landed cost and delivery days are both no worse and at least one is strictly better. Equal offers are retained.

### Winner withdrawal stress

Remove each included buyer from the current winner in turn and rerun the existing whole-order allocator on that same offer. Report originally served units retained/lost among the other buyers. No cross-merchant or behavioral prediction is made.

### Shipping exposure and headroom

Sum actual charged shipping across allocated buyers and divide by landed total when nonzero. Least remaining ceiling is the minimum of item-ceiling total and optional order budget, minus actual landed cost. Pickup charges zero shipping.

### Delivery slack by included order

Delivery slack equals latestDeliveryDays minus offer.deliveryDays for each actual included order. Counts repeat a buyer across alternative offers and must not be summed as unique demand.

### Capacity increase previews

On demand, rerun at most five ranked offers at up to three distinct capacity increases (10%, 25%, 50%, rounded up). Capacity is bounded at 5,000. These finite previews do not search for an optimal capacity or change merchant terms.

### Minimum-order relaxation preview

Reevaluate each offer with only its base minimum changed to one unit. Capacity, shipping, prices, and quantity-tier thresholds remain unchanged. The preview does not assert merchant acceptance.

### Private review packets

Packets contain the validated scenario, its exact normalized JSON snapshot, the selected review tool, and full-precision computed rows. Replay rejects changed input snapshots, unknown fields, or result mismatches, while ignoring object field order. The importer limits files to 1 MiB, recomputes all results, and leaves the active room unchanged. This consistency check is unsigned; someone able to rewrite both input and result can create a new valid packet. It is not authentication or an immutable audit trail. Review packets are organizer-private and never merchant exports.

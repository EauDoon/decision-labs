# Common Cart

Which conditional offer can a group of buyers unlock together, without showing individual buyer records to the merchant?

![Common Cart with the built-in coffee example, the offer it unlocks and the units each offer needs.](.github/assets/project-preview.jpg)

*Built-in synthetic coffee scenario.*

## Start here

1. Open [standalone.html](standalone.html) in a browser, or run `npm start` from this app directory with Node.js 20 or newer. No install is required.
2. Start with **Coffee run**. The synthetic room requests 14 units. Change the first buyer's quantity from 2 to 3 and confirm requested units becomes 15; then inspect which offers still qualify.
3. Use **Export** to save the complete room JSON. **Import** reopens it. Keep organizer exports private; merchant reports contain aggregates only.

Drafts remain in this browser. Local storage is not a backup, and share links expose their complete contents to anyone receiving them. Press `?` for the keyboard shortcuts. Page and arrow keys, Home, End and F1 through F12 keep their normal browser behavior.

## The three views

| View | Who it is for | What it shows |
| --- | --- | --- |
| Buyer room | The organizer | Every order, the offer the group unlocks, why each order is included or excluded, and what stays unfilled. |
| Merchant table | Merchants | Conditional offers and aggregate demand: ranges, variant overlap and delivery buckets. Buyer rows are left out. |
| Method and limits | Everyone | The matching rules and what they do not cover. |

## How matching works

A buyer is compatible with an offer only when the category matches, the variant is accepted, the unit price is no higher than the buyer's ceiling and delivery is no later than the buyer's limit. The allocator then searches exactly, within a bound, for the greatest whole-buyer quantity inside the merchant's capacity. A buyer's order is never split.

For an offer with quantity tiers, each price is tested inside its own quantity band, and the feasible band with the most units wins. Price ceilings cover the item price. Shipping is shown separately, and pickup charges none. [MODEL.md](MODEL.md) has the formulas, bounds and ranking rules.

## Go further

- **Bring your own list.** Import buyers or offers from CSV, or paste rows from a spreadsheet. An exported offer CSV keeps every term and imports back without changing the result.
- **See the next price.** The inspector shows how many units reach the next cheaper tier and which excluded buyers could supply them.
- **Fill what is left.** Test leftover demand against a second and third offer, or plan all merchants together in **Multi-merchant plan**.
- **Set purchase limits.** Give the multi-merchant plan a budget, a minimum number of units or buyers, a maximum number of offers, or buyers who must be included. If no plan fits, the app says which single limit to change.
- **See who a change affects.** Keep a plan, or choose a saved room file, and compare it buyer by buyer.
- **Test a supplier failure.** **Supplier contingency** withdraws an offer, cuts capacity, scales prices or delays delivery, then shows which orders lose coverage.
- **Compare decisions.** Pin a baseline, save rooms on this device, or export the experiment as organizer-private JSON.
- **Hide names.** Screenshot mode, redacted JSON and the redacted share link replace labels with Buyer 1 through N.

The [offline CLI](CLI.md) runs the same model on saved JSON files.

## Run from source

| Task | Command |
| --- | --- |
| Start the local server | `npm start`, normally at `http://127.0.0.1:4173` |
| Start it and open a browser | `npm run launch`, or double-click `launch-windows.cmd` on Windows |
| Rebuild the single file | `npm run build:standalone` |
| Test | `npm run check` |

The server listens on loopback only. Set `PORT` to an integer from 1 through 65535 to change the port. Pass `--no-open` or set `NO_BROWSER=1` to print the address without opening a browser.

## Limits

Common Cart is not a marketplace, live price feed or payment service. It does not verify merchants, reserve inventory, execute purchases or claim an economically optimal match. The merchant view is an interface boundary and not a formal privacy guarantee: small groups and unusual constraints can still reveal information.

Read [model assumptions](MODEL.md), [CLI commands](CLI.md), [security limits](SECURITY.md) and the [contribution guide](CONTRIBUTING.md). The [changelog](CHANGELOG.md) lists each version, and [release notes](RELEASE_NOTES.md) keep the earlier long-form reference. The [catalog](../../README.md) lists current versions.

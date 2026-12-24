# Changelog

## 1.13.1 - 2026-12-24

### Fixed

- A file saved with `>` in Windows PowerShell 5.1 is UTF-16. The analyst CLI refused it with a message that did not say why. It now names the cause and how to make a file it can read.

## 1.13.0 - 2026-12-23

### Added

- The multi-merchant plan accepts purchase limits: a group budget, minimum units, minimum buyers, a maximum number of offers and buyers who must be included. Limits are saved with the room and in its JSON export. Merchant reports, printed pages and redacted files leave them out.
- When no plan fits, the app names each single limit that would allow one and applies it with one click. When a plan fits its budget, the app shows the next total that buys more units.
- Keep a plan, or choose a saved room file, and see which buyers' offers, quantities and totals changed.
- `plan --limits` and `plan --against` in the CLI.
- Rooms and purchase plan files from the earlier standalone Common Cart open here.

### Changed

- The multi-merchant plan uses a faster exact search, so it proves the best plan for many rooms that used to stop at the search bound. Rooms still too large to settle say so. Saved review packets replay as before.

### Fixed

- A change made just before the page is hidden or closed is now saved.
- `npm run launch` waits for the server's complete address before it opens a browser, and accepts port 80.

## 1.12.0 - 2026-12-23

### Changed

- The winning offer and why it wins come first, with a chart of the units each offer has against the units it needs. Commands sit in one compact bar with menus. Filters, copy tools and comparison tables open when you ask for them, and each closed filter panel says how many filters are active. Every control and shortcut is still there. The page is about 40% shorter.
- The introduction no longer covers the room on a first visit. Open it with Help, then How this room works.
- Saved rooms stay available from every tab. The room comparison stays in the Buyer room because it lists buyers.
- The README is a short guide with a current screenshot. The earlier long-form reference is kept word for word in RELEASE_NOTES.md.

### Fixed

- Tables that scroll sideways can be reached and scrolled with the keyboard, and each has a name for screen readers.
- The printed one-pager included the names of unserved buyers from the multi-merchant plan. That list is now left out of print with the other private rows.

## 1.11.20 - 2026-12-12

- Saved rooms and display settings reopen after a reload. Changing a filter keeps the selected snapshot for loading or deleting and the two chosen comparison snapshots.

## 1.11.19 - 2026-12-12

- Changing fulfillment or resetting a first or last buyer filter now announces the number of rows still visible under the other filters.

## 1.11.18 - 2026-12-12

- Changing an offer between shipping and pickup keeps the fulfillment selector focused. If the filter excludes your new choice, the offer stays visible until you leave its row.

## 1.11.17 - 2026-12-12

- Correcting an invalid draft now refreshes active buyer and offer sort previews, including edits made in the other table. Rows stay in place while you type.

## 1.11.16 - 2026-12-12

- After editing a buyer label, quantity, offer price or capacity, the preview shows the order Apply will use. Rows stay in place while typing and the saved order changes only on Apply.

## 1.11.15 - 2026-12-12

- Replacing either room file clears the previous offer comparison. A slower read of an earlier selection can no longer replace the latest report or its status.

## 1.11.14 - 2026-12-12

- Applying a buyer or offer sort that already matches the saved order keeps the current review and experiments available. The status explains that no undo step was added.

## 1.11.13 - 2026-12-12

- Screen readers announce the new buyer or merchant name on remove, copy and price tier buttons as soon as you edit it.

## 1.11.12 - 2026-12-12

- Changing the buyer or offer sort mode updates an active preview. Saved order still changes only when you apply the sort.

## 1.11.11 - 2026-12-12

- Loading a snapshot, switching examples or resetting a room clears the previous sort previews. Importing buyer CSV clears only the buyer preview.

## 1.11.10 - 2026-12-12

- Restoring an empty buyer or offer list focuses the first visible row or the filter when all restored entries are hidden.

## 1.11.9 - 2026-12-12

- New tiers stay editable when a discount fills the offer. Removing a tier moves focus to a nearby tier, the add button, another visible offer or the filter.

## 1.11.8 - 2026-12-12

- New, restored and copied entries stay available for editing even when they start outside the filters. Leaving the row reapplies the filters.

## 1.11.7 - 2026-12-12

- Removing a buyer or offer moves focus to a visible neighbor in the displayed order, including during a sort preview. When filters hide all remaining rows, focus moves to the filter controls.

## 1.11.6 - 2026-12-12

- Merchants can finish typing an offer or quantity tier while filters are on. The results update as they type and the editor follows the filters when the field commits.

## 1.11.5 - 2026-12-12

- Buyer fields keep focus through multi-digit edits even when an intermediate value changes which buyers an offer can serve. The display filters take effect when the field commits.

## 1.11.4 - 2026-12-12

- Editing a filtered buyer keeps the row in focus through the full variant name. Leaving the field refreshes the menu and clears a choice that no buyer accepts anymore.

## 1.11.3 - 2026-12-12

- Selecting a variant called `all` now shows only buyers who accept it. Clearing the filter restores every row allowed by the other display settings.

## 1.11.2 - 2026-12-12

- The merchant demand card counts distinct variants and lists each name separately so a comma inside a name cannot imply a second choice.

## 1.11.1 - 2026-12-12

- Editing an imported buyer now keeps commas inside variant names. Use a backslash before a comma to enter one inside a name.

## 1.11.0 - 2026-12-11

- Organizer roster exports preserve variant names containing commas. Spreadsheet reimport now keeps their exact offer matches.

## 1.10.0 - 2026-12-11

- Organizer buyer CSV now carries buyer IDs through spreadsheet edits, sorting and reimport. CSV and TSV imports accept an optional ID and continue numbering buyers in older files.

## 1.9.0 - 2026-12-11

- Offer CSV exports and imports now preserve stable offer IDs, quantity price tiers, category, minimum order and delivery terms. Existing six-column files still import.

## 1.8.0 - 2026-10-09

Release identity, documented planner commands and port failures in Common Cart 1.8.0

### Added

- `node scripts/analyze.mjs --version` prints `common-cart 1.8.0` and exits 0. It accepts no command or other option. `--help` and CLI.md list it, and the bug report template asks for its output.
- CLI.md documents the `plan` and `contingency` commands that the CLI already shipped, including the experiment fields and the split between the organizer-private part and the merchant aggregates.
- `standalone.html` now carries `<meta name="generator" content="Common Cart 1.8.0">`, written from `package.json` by the builder. A version bump makes `build-standalone --check` fail until the page is rebuilt. No model, UI or export format changes.

### Fixed

- A busy port crashed the dev server with an unhandled `error` event and a stack trace. It now prints `Port N is already in use. Set PORT to a free integer from 1 through 65535.` and exits 1. Partnership Breakpoint, Common Cart and The Smallest Agreement all default to 4173, so starting two of them hit this.
- Importing `createCommonCartServer` read `PORT` at load time and exited the importing process when it was invalid. `PORT` is now read only when `dev-server.mjs` runs as the server.
- The launcher exited 0 when the server stopped before the GUI was ready. It now exits with the server's code, or 1 when the server exited 0.
- The kicker and section numbers drew orange text at 2.61:1 on the paper colour, below WCAG AA. They now use a text-safe `--orange-ink` (#b5481c), 4.78:1 on paper and 5.29:1 on the surface colour. The dark-panel override and decorative orange are unchanged.

### Changed

- `npm run check` no longer reruns the whole test suite; run `npm test` for that. It now also syntax-checks `scripts/analyze.mjs`.
- This changelog is back in SemVer order under one title: the 1.4.34 through 1.4.54 entries moved below 1.5.0. No entry text changed. The release test now reads the expected version from `package.json` instead of literal pins.

## 1.7.8 - 2026-09-28

Buyer and offer CSV accept thousands separators in numeric cells in Common Cart 1.7.8

### Fixed

- `finite()` passed `1,000` to `Number()`, which is NaN, so a quoted spreadsheet quantity or price was rejected as not a number. A comma, space, or no-break space used as a thousands separator is now removed before the number is read. `1,000.50` is 1000.5. A broken group such as `1,00` is still rejected. No matching or price result changes for plain numbers.

### Added

- `tests/csv-thousands.test.mjs` imports a quoted buyer quantity, price, and order total, a no-break-space quantity, and a quoted offer capacity and price.

## 1.7.7 - 2026-09-28

Buyer and offer CSV keep an interior quotation mark in Common Cart 1.7.7

### Fixed

- `parseDelimitedRows()` treated a quotation mark anywhere in a cell as the start of a quoted field and then discarded the marks. `Cafe "North"` imported as `Cafe North`. A quote now starts a quoted field only when it is the first character. An interior quotation mark stays in the value. A field that already starts with a quote still unquotes, and a doubled quote is still one quote. No matching or price result changes.

### Added

- `tests/csv-literal-quotes.test.mjs` imports a buyer label and an offer name that contain an interior quotation mark, and still unquotes a properly quoted field.

## 1.7.6 - 2026-09-28

Buyer and offer CSV keep Unicode line separators as separate rows in Common Cart 1.7.6

### Fixed

- `parseDelimitedRows()` treated U+2028 and U+2029 as characters inside the cell. A paste separated by those line breaks collapsed the header and every buyer or offer into one row. They now end a record, the same way CR and LF do. A separator inside quotes stays in the cell. TSV detection uses the same breaks when it chooses the first non-blank line. No matching or price result changes.

### Added

- `tests/csv-unicode-separators.test.mjs` imports two buyers and two offers separated by U+2028 and by U+2029, keeps a quoted U+2028 inside a label, and imports a TSV separated only by U+2028.

## 1.7.5 - 2026-09-28

Offer CSV rejects a repeated column in Common Cart 1.7.5

### Fixed

- `parseOfferCsv()` mapped two headers onto one field and kept the later cell. A second `capacity` column, or `price` followed by `unit price`, replaced the first number and the import still succeeded. A repeated column is now rejected. Buyers and prices are unchanged.

### Added

- `tests/offer-duplicate-columns.test.mjs` imports a repeated capacity column and a price/unit price alias pair.

## 1.7.4 - 2026-09-28

Buyer CSV rejects a repeated column in Common Cart 1.7.4

### Fixed

- `buyersFromCsvRows()` mapped two headers onto one field and kept the later cell. A second `quantity` column, or `qty` followed by `quantity`, replaced the first number and the import still succeeded. A repeated column is now rejected. Offers and prices are unchanged.

### Added

- `tests/buyer-duplicate-columns.test.mjs` imports a repeated quantity column, a qty/quantity alias pair, and the same repeat in a pasted TSV.

## 1.7.3 - 2026-09-28

Pasted buyer TSV still imports when blank lines precede the header in Common Cart 1.7.3

### Fixed

- `buyerTableDelimiter()` looked only at the first physical line. A leading blank line has no tab, so a spreadsheet TSV paste was read as CSV and the header became one unknown column. The first non-blank line now decides. A CSV that already starts with a blank line stays CSV. Offers and prices are unchanged.

### Added

- `tests/buyer-paste.test.mjs` pastes a buyer TSV after a blank line, a CRLF blank line, spaces, and two blank lines.

## 1.7.2 - 2026-09-28

Buyer and offer CSV keep CR-only records as separate rows in Common Cart 1.7.2

### Fixed

- `parseDelimitedRows()` discarded a bare carriage return instead of ending the record. A classic Mac or spreadsheet export that separates rows with CR and no LF collapsed the header and every buyer or offer into one row, and the import then said the file had no data rows. LF and CRLF were already correct. CR, LF, and CRLF now end a record. Quoted CRs stay inside the cell. No matching or price result changes.

### Added

- `tests/csv-line-endings.test.mjs` imports a two-buyer CSV, a two-offer CSV, and a one-buyer TSV, each separated only by CR.

## 1.7.1 - 2026-09-28

Dev server sends X-Content-Type-Options on served files in Common Cart 1.7.1

### Fixed

- The Common Cart dev server sent `cache-control`, `content-length`, and
  `content-type` on a 200 response but never `x-content-type-options`. Partnership
  Breakpoint, The Smallest Agreement, and Weekend Gap all send `nosniff` on
  their 200 path. Without it a browser may content-sniff a served file as a type
  the workbench never declared, which matters most for the undeclared-extension
  fallback to `application/octet-stream`. One header is added to the existing
  200 response. No routing, status code, body, or served content changes.

### Added

- New `tests/dev-server.test.mjs` covers the dev server directly. Common Cart had
  no dev-server test at all, which is how the missing header survived. It runs
  the real `createCommonCartServer()` over a temporary directory and pins
  `nosniff` on the 200 path, on the undeclared-extension fallback, and on HEAD,
  plus the `PORT` contract, traversal and missing-path 404s, and the 405 for
  non-GET methods. It fails 3 of 5 against the old response headers.

## 1.7.0 - 2026-09-19

Consolidated edge-row selects, evidence copies, and a trimmed keyboard set in Common Cart 1.7.0

A maintainability release on 1.6.0. The matching math is unchanged. Common Cart remains an offline simulator. Evidence documents keep the privacy class of the single-field copies they replace: organizer-private stays organizer-private, merchant-safe stays merchant-safe. Analysis exports still carry no buyer records to merchant views.

### Changed

- The twelve first/last buyer hide checkboxes become six edge-row selects: leftover-fill, tertiary-fill, unserved, leftover-only, winner-allocated, and uncovered leftover buyers each offer show all, hide first, hide last, or hide first and last. The underlying row filters are unchanged.
- Thirty-five single-field copy buttons become eleven evidence buttons: leftover-fill, uncovered-leftover, leftover-only, tertiary-fill, and winning-offer evidence documents plus the unchanged coverage, headroom, inspector, requested-units, exclusion-counts, and winner-aggregates copies. Twenty-one print paragraphs become seven evidence blocks.
- The keyboard set is trimmed to letters, `?`, and `Esc`: punctuation, digit, and shifted keys bound to the retired controls no longer trigger copy or focus jumps, so browser Find, fullscreen, dev tools, and scrolling behave normally again.
- Workspace JSON now writes six `edge*` values and stops writing the twelve first/last flags. Older workspace files still open: each legacy pair maps onto the closest edge value (`hide-first-last` when both were set), and files without the new keys show every buyer.

## 1.6.0 - 2026-09-12

Supplier contingency planning in Common Cart 1.6.0.

A workshop addition on 1.5.0. Common Cart remains an offline simulator. Contingency results are planning experiments, not forecasts of supplier behavior, orders, or verified savings. Merchant summaries still receive aggregates only. Organizer contingency exports are labeled organizer-private.

### Added

- Supplier contingency experiments: withdraw an offer, reduce capacity, scale band prices, or delay delivery, each replanned against identical demand with lost orders, newly feasible orders, and landed-cost deltas.
- Supplier contingency panel with an experiment builder, standard merchant-withdrawal set, organizer JSON export, and aggregates-only merchant summary. Editing the room clears experiment results.
- Supplier withdrawal dependency review question with packet replay, CLI `contingency --input --experiment`, and merchant-report privacy tests for every new export.

## 1.5.0 - 2026-09-12

Multi-merchant procurement planning in Common Cart 1.5.0.

A workshop addition on 1.4.33. Common Cart remains an offline simulator. Plans are projections, not orders, checkouts, or verified savings. Merchant views, JSON, CSV, overlap Markdown, and plan summaries still receive aggregates, counts, merchant labels, or fulfillment modes only. Organizer plan exports are labeled organizer-private.

### Added

- Bounded exact multi-merchant planner: whole buyer orders to at most one merchant, minimum orders and capacities honored, tiers repriced from actual assigned units, objective maximum fulfilled units then minimum landed cost then fewest merchants then deterministic order. Rooms above the 250,000-assignment bound return the best plan found with an explicit limit status.
- Multi-merchant plan panel with winner comparison, per-merchant assignments, unmet demand with reasons, organizer JSON and CSV exports, and an aggregates-only merchant summary.
- Multi-merchant review question with packet replay, CLI `plan --input`, and merchant-plan privacy tests proving no buyer records in merchant outputs.

## 1.4.54 - 2026-09-13

Bottle-hand cycling carnival lunch, leftover-uncovered leftover-only remaining copy, and first leftover-only hide jump in Common Cart 1.4.54.

A workshop follow-up on 1.4.53. Common Cart remains an offline simulator. Residual coverage is leftover planning, not checkout. Merchant views, JSON, CSV, overlap Markdown, leftover print, winning merchant copy, winning fulfillment copy, and remaining-capacity copy still receive aggregates, counts, merchant labels, or fulfillment modes only. Organizer leftover copies are labeled organizer-private. Review packets from 1.4.0 and the 1.4.1-1.4.53 review UI stay private and unsigned.

### Added

- Keyboard `Shift+F7` copies leftover uncovered leftover-only remaining through the leftover uncovered leftover-only remaining copy control, using one-line organizer-private Markdown of leftover-only buyer units after the winner. Honest empty none when leftover after the winner is missing. Ignored while typing. Distinct prefix from leftover uncovered leftover-only allocated, leftover uncovered leftover-only headroom, leftover uncovered leftover-only capacity, leftover uncovered leftover-only minimum, leftover uncovered leftover-only maximum, leftover uncovered leftover-only count, leftover uncovered remaining, leftover-fill remaining, leftover unit price, leftover uncovered leftover-only unit price, leftover uncovered maximum, leftover uncovered minimum, leftover uncovered count, leftover-fill maximum, leftover-fill minimum, leftover unspent item headroom even when the number matches. Shift is handled before unshifted `F7` leftover-only count copy. Unshifted `F10` still copies leftover uncovered leftover-only remaining. The leftover uncovered leftover-only allocated button stays on screen without that shortcut.
- Keyboard `Shift+F8` jumps to the leftover uncovered leftover-only remaining copy control, or the leftover heading if that control is missing. Does not copy. Ignored while typing. Distinct from unshifted `F8` leftover uncovered leftover-only count jump and leftover uncovered leftover-only allocated jump. Unshifted `F11` still jumps to the same leftover uncovered leftover-only remaining copy control.
- Keyboard `Shift+F9` jumps to hide first leftover-only buyer (`hide-first-leftover-only-buyer`), or the buyer list if that control is missing. Ignored while typing. Distinct from 1.4.37 `Shift+F9` hide last leftover-only buyer. That last leftover-only hide stays on `ArrowUp` without `Shift+F9`. Distinct from unshifted `F9` and `Shift+F12` hide first uncovered leftover buyer. `ArrowLeft` still jumps to hide first leftover-only buyer.
- Bottle-hand cycling carnival lunch (synthetic) preset after Domestique cycling carnival lunch. Winner Court-side Bottle-hand Delivery. Leftover Hall Bottle-hand Pickup with pickup minimum 53, unit price 48, and capacity 64. Leftover uncovered leftover-only remaining on this room is 54 leftover-only units. Leftover uncovered leftover-only headroom is leftover-fill remaining capacity after leftover-only units 10. Leftover uncovered leftover-only capacity reports 64, not 10. Leftover uncovered leftover-only minimum is the smallest leftover-only buyer quantity 15. Distinct from Domestique leftover remaining 53, leftover-only remaining after leftover-only units 11. Distinct from Soigneur leftover remaining 52, leftover-only remaining after leftover-only units 12. Distinct from Lead-out leftover remaining 51, leftover-only remaining after leftover-only units 13. Distinct from Feed-zone leftover remaining 49, leftover-only remaining after leftover-only units 15. Distinct from First-aid leftover remaining 47, leftover-only remaining after leftover-only units 17. Soccer 11 through Domestique 53 stay. Bidon-pass / car-window / crate-lock, not wheel-change / neutral-service / team-car / soigneur-station / cape-bag / rice-cake / train-line / last-rider / sprinter-launch / musette-line / sticky-bottle / bottle-hand-up / treatment-tent / ice-pack-rota / triage-board / start-gate / flying-relay / trio-board / changeover-bell / quartet-board / team-pursuit-rota / pursuit-line / catch-bell / pursuit-chip / scratch-bunch / bunch-finish / scratch-chip / points-sprint / bell-lap / prime-board / omnium-board / flying-200 / elimination-heat / tempo-lap / madison-pair / handsling / derny-pacer / keirin-gate / keirin-chip / hairpin / summit-marshal / climb-chip / start-ramp / timing-hut / time-check / pit-lane / circuit / sealed-road. Synthetic. Not live inventory.

## 1.4.53 - 2026-09-13

Domestique cycling carnival lunch, leftover-uncovered leftover-only remaining copy, and first leftover-only hide jump in Common Cart 1.4.53.

A workshop follow-up on 1.4.52. Common Cart remains an offline simulator. Residual coverage is leftover planning, not checkout. Merchant views, JSON, CSV, overlap Markdown, leftover print, winning merchant copy, winning fulfillment copy, and remaining-capacity copy still receive aggregates, counts, merchant labels, or fulfillment modes only. Organizer leftover copies are labeled organizer-private. Review packets from 1.4.0 and the 1.4.1-1.4.52 review UI stay private and unsigned.

### Added

- Keyboard `Shift+F7` copies leftover uncovered leftover-only remaining through the leftover uncovered leftover-only remaining copy control, using one-line organizer-private Markdown of leftover-only buyer units after the winner. Honest empty none when leftover after the winner is missing. Ignored while typing. Distinct prefix from leftover uncovered leftover-only allocated, leftover uncovered leftover-only headroom, leftover uncovered leftover-only capacity, leftover uncovered leftover-only minimum, leftover uncovered leftover-only maximum, leftover uncovered leftover-only count, leftover uncovered remaining, leftover-fill remaining, leftover unit price, leftover uncovered leftover-only unit price, leftover uncovered maximum, leftover uncovered minimum, leftover uncovered count, leftover-fill maximum, leftover-fill minimum, leftover unspent item headroom even when the number matches. Shift is handled before unshifted `F7` leftover-only count copy. Unshifted `F10` still copies leftover uncovered leftover-only remaining. The leftover uncovered leftover-only allocated button stays on screen without that shortcut.
- Keyboard `Shift+F8` jumps to the leftover uncovered leftover-only remaining copy control, or the leftover heading if that control is missing. Does not copy. Ignored while typing. Distinct from unshifted `F8` leftover uncovered leftover-only count jump and leftover uncovered leftover-only allocated jump. Unshifted `F11` still jumps to the same leftover uncovered leftover-only remaining copy control.
- Keyboard `Shift+F9` jumps to hide first leftover-only buyer (`hide-first-leftover-only-buyer`), or the buyer list if that control is missing. Ignored while typing. Distinct from 1.4.37 `Shift+F9` hide last leftover-only buyer. That last leftover-only hide stays on `ArrowUp` without `Shift+F9`. Distinct from unshifted `F9` and `Shift+F12` hide first uncovered leftover buyer. `ArrowLeft` still jumps to hide first leftover-only buyer.
- Domestique cycling carnival lunch (synthetic) preset after Soigneur cycling carnival lunch. Winner Court-side Domestique Delivery. Leftover Hall Domestique Pickup with pickup minimum 52, unit price 48, and capacity 64. Leftover uncovered leftover-only remaining on this room is 53 leftover-only units. Leftover uncovered leftover-only headroom is leftover-fill remaining capacity after leftover-only units 11. Leftover uncovered leftover-only capacity reports 64, not 11. Leftover uncovered leftover-only minimum is the smallest leftover-only buyer quantity 15. Distinct from Soigneur leftover remaining 52, leftover-only remaining after leftover-only units 12. Distinct from Lead-out leftover remaining 51, leftover-only remaining after leftover-only units 13. Distinct from Feed-zone leftover remaining 49, leftover-only remaining after leftover-only units 15. Distinct from First-aid leftover remaining 47, leftover-only remaining after leftover-only units 17. Soccer 11 through Soigneur 52 stay. Wheel-change / neutral-service / team-car, not soigneur-station / cape-bag / rice-cake / train-line / last-rider / sprinter-launch / musette-line / sticky-bottle / bottle-hand-up / treatment-tent / ice-pack-rota / triage-board / start-gate / flying-relay / trio-board / changeover-bell / quartet-board / team-pursuit-rota / pursuit-line / catch-bell / pursuit-chip / scratch-bunch / bunch-finish / scratch-chip / points-sprint / bell-lap / prime-board / omnium-board / flying-200 / elimination-heat / tempo-lap / madison-pair / handsling / derny-pacer / keirin-gate / keirin-chip / hairpin / summit-marshal / climb-chip / start-ramp / timing-hut / time-check / pit-lane / circuit / sealed-road. Synthetic. Not live inventory.

## 1.4.52 - 2026-09-13

Soigneur cycling carnival lunch, leftover-uncovered leftover-only remaining copy, and first leftover-only hide jump in Common Cart 1.4.52.

A workshop follow-up on 1.4.51. Common Cart remains an offline simulator. Residual coverage is leftover planning, not checkout. Merchant views, JSON, CSV, overlap Markdown, leftover print, winning merchant copy, winning fulfillment copy, and remaining-capacity copy still receive aggregates, counts, merchant labels, or fulfillment modes only. Organizer leftover copies are labeled organizer-private. Review packets from 1.4.0 and the 1.4.1-1.4.51 review UI stay private and unsigned.

### Added

- Keyboard `Shift+F7` copies leftover uncovered leftover-only remaining through the leftover uncovered leftover-only remaining copy control, using one-line organizer-private Markdown of leftover-only buyer units after the winner. Honest empty none when leftover after the winner is missing. Ignored while typing. Distinct prefix from leftover uncovered leftover-only allocated, leftover uncovered leftover-only headroom, leftover uncovered leftover-only capacity, leftover uncovered leftover-only minimum, leftover uncovered leftover-only maximum, leftover uncovered leftover-only count, leftover uncovered remaining, leftover-fill remaining, leftover unit price, leftover uncovered leftover-only unit price, leftover uncovered maximum, leftover uncovered minimum, leftover uncovered count, leftover-fill maximum, leftover-fill minimum, leftover unspent item headroom even when the number matches. Shift is handled before unshifted `F7` leftover-only count copy. Unshifted `F10` still copies leftover uncovered leftover-only remaining. The leftover uncovered leftover-only allocated button stays on screen without that shortcut.
- Keyboard `Shift+F8` jumps to the leftover uncovered leftover-only remaining copy control, or the leftover heading if that control is missing. Does not copy. Ignored while typing. Distinct from unshifted `F8` leftover uncovered leftover-only count jump and leftover uncovered leftover-only allocated jump. Unshifted `F11` still jumps to the same leftover uncovered leftover-only remaining copy control.
- Keyboard `Shift+F9` jumps to hide first leftover-only buyer (`hide-first-leftover-only-buyer`), or the buyer list if that control is missing. Ignored while typing. Distinct from 1.4.37 `Shift+F9` hide last leftover-only buyer. That last leftover-only hide stays on `ArrowUp` without `Shift+F9`. Distinct from unshifted `F9` and `Shift+F12` hide first uncovered leftover buyer. `ArrowLeft` still jumps to hide first leftover-only buyer.
- Soigneur cycling carnival lunch (synthetic) preset after Lead-out cycling carnival lunch. Winner Court-side Soigneur Delivery. Leftover Hall Soigneur Pickup with pickup minimum 51, unit price 48, and capacity 64. Leftover uncovered leftover-only remaining on this room is 52 leftover-only units. Leftover uncovered leftover-only headroom is leftover-fill remaining capacity after leftover-only units 12. Leftover uncovered leftover-only capacity reports 64, not 12. Leftover uncovered leftover-only minimum is the smallest leftover-only buyer quantity 15. Distinct from Lead-out leftover remaining 51, leftover-only remaining after leftover-only units 13. Distinct from Feed-zone leftover remaining 49, leftover-only remaining after leftover-only units 15. Distinct from First-aid leftover remaining 47, leftover-only remaining after leftover-only units 17. Soccer 11 through Lead-out 51 stay. Soigneur-station / cape-bag / rice-cake, not train-line / last-rider / sprinter-launch / musette-line / sticky-bottle / bottle-hand-up / treatment-tent / ice-pack-rota / triage-board / start-gate / flying-relay / trio-board / changeover-bell / quartet-board / team-pursuit-rota / pursuit-line / catch-bell / pursuit-chip / scratch-bunch / bunch-finish / scratch-chip / points-sprint / bell-lap / prime-board / omnium-board / flying-200 / elimination-heat / tempo-lap / madison-pair / handsling / derny-pacer / keirin-gate / keirin-chip / hairpin / summit-marshal / climb-chip / start-ramp / timing-hut / time-check / pit-lane / circuit / sealed-road. Synthetic. Not live inventory.

## 1.4.51 - 2026-09-13

Lead-out cycling carnival lunch, leftover-uncovered leftover-only remaining copy, and first leftover-only hide jump in Common Cart 1.4.51.

A workshop follow-up on 1.4.50. Common Cart remains an offline simulator. Residual coverage is leftover planning, not checkout. Merchant views, JSON, CSV, overlap Markdown, leftover print, winning merchant copy, winning fulfillment copy, and remaining-capacity copy still receive aggregates, counts, merchant labels, or fulfillment modes only. Organizer leftover copies are labeled organizer-private. Review packets from 1.4.0 and the 1.4.1-1.4.50 review UI stay private and unsigned.

### Added

- Keyboard `Shift+F7` copies leftover uncovered leftover-only remaining through the leftover uncovered leftover-only remaining copy control, using one-line organizer-private Markdown of leftover-only buyer units after the winner. Honest empty none when leftover after the winner is missing. Ignored while typing. Distinct prefix from leftover uncovered leftover-only allocated, leftover uncovered leftover-only headroom, leftover uncovered leftover-only capacity, leftover uncovered leftover-only minimum, leftover uncovered leftover-only maximum, leftover uncovered leftover-only count, leftover uncovered remaining, leftover-fill remaining, leftover unit price, leftover uncovered leftover-only unit price, leftover uncovered maximum, leftover uncovered minimum, leftover uncovered count, leftover-fill maximum, leftover-fill minimum, leftover unspent item headroom even when the number matches. Shift is handled before unshifted `F7` leftover-only count copy. Unshifted `F10` still copies leftover uncovered leftover-only remaining. The leftover uncovered leftover-only allocated button stays on screen without that shortcut.
- Keyboard `Shift+F8` jumps to the leftover uncovered leftover-only remaining copy control, or the leftover heading if that control is missing. Does not copy. Ignored while typing. Distinct from unshifted `F8` leftover uncovered leftover-only count jump and leftover uncovered leftover-only allocated jump. Unshifted `F11` still jumps to the same leftover uncovered leftover-only remaining copy control.
- Keyboard `Shift+F9` jumps to hide first leftover-only buyer (`hide-first-leftover-only-buyer`), or the buyer list if that control is missing. Ignored while typing. Distinct from 1.4.37 `Shift+F9` hide last leftover-only buyer. That last leftover-only hide stays on `ArrowUp` without `Shift+F9`. Distinct from unshifted `F9` and `Shift+F12` hide first uncovered leftover buyer. `ArrowLeft` still jumps to hide first leftover-only buyer.
- Lead-out cycling carnival lunch (synthetic) preset after Feed-zone cycling carnival lunch. Winner Court-side Lead-out Delivery. Leftover Hall Lead-out Pickup with pickup minimum 49, unit price 46, and capacity 64. Leftover uncovered leftover-only remaining on this room is 51 leftover-only units. Leftover uncovered leftover-only headroom is leftover-fill remaining capacity after leftover-only units 13. Leftover uncovered leftover-only capacity reports 64, not 13. Leftover uncovered leftover-only minimum is the smallest leftover-only buyer quantity 15. Distinct from Feed-zone leftover minimum 47, unit price 44, capacity 64, leftover-only remaining 49, leftover-only remaining after leftover-only units 15. Distinct from First-aid leftover remaining 47, leftover-only remaining after leftover-only units 17. Soccer 11 through Feed-zone 47 stay. Train-line / last-rider / sprinter-launch, not musette-line / sticky-bottle / bottle-hand-up / treatment-tent / ice-pack-rota / triage-board / start-gate / flying-relay / trio-board / changeover-bell / quartet-board / team-pursuit-rota / pursuit-line / catch-bell / pursuit-chip / scratch-bunch / bunch-finish / scratch-chip / points-sprint / bell-lap / prime-board / omnium-board / flying-200 / elimination-heat / tempo-lap / madison-pair / handsling / derny-pacer / keirin-gate / keirin-chip / hairpin / summit-marshal / climb-chip / start-ramp / timing-hut / time-check / pit-lane / circuit / sealed-road. Synthetic. Not live inventory.

## 1.4.50 - 2026-09-13

Feed-zone cycling carnival lunch, leftover-uncovered leftover-only remaining copy, and first leftover-only hide jump in Common Cart 1.4.50.

A workshop follow-up on 1.4.49. Common Cart remains an offline simulator. Residual coverage is leftover planning, not checkout. Merchant views, JSON, CSV, overlap Markdown, leftover print, winning merchant copy, winning fulfillment copy, and remaining-capacity copy still receive aggregates, counts, merchant labels, or fulfillment modes only. Organizer leftover copies are labeled organizer-private. Review packets from 1.4.0 and the 1.4.1-1.4.49 review UI stay private and unsigned.

### Added

- Keyboard `Shift+F7` copies leftover uncovered leftover-only remaining through the leftover uncovered leftover-only remaining copy control, using one-line organizer-private Markdown of leftover-only buyer units after the winner. Honest empty none when leftover after the winner is missing. Ignored while typing. Distinct prefix from leftover uncovered leftover-only allocated, leftover uncovered leftover-only headroom, leftover uncovered leftover-only capacity, leftover uncovered leftover-only minimum, leftover uncovered leftover-only maximum, leftover uncovered leftover-only count, leftover uncovered remaining, leftover-fill remaining, leftover unit price, leftover uncovered leftover-only unit price, leftover uncovered maximum, leftover uncovered minimum, leftover uncovered count, leftover-fill maximum, leftover-fill minimum, leftover unspent item headroom even when the number matches. Shift is handled before unshifted `F7` leftover-only count copy. Unshifted `F10` still copies leftover uncovered leftover-only remaining. The leftover uncovered leftover-only allocated button stays on screen without that shortcut.
- Keyboard `Shift+F8` jumps to the leftover uncovered leftover-only remaining copy control, or the leftover heading if that control is missing. Does not copy. Ignored while typing. Distinct from unshifted `F8` leftover uncovered leftover-only count jump and leftover uncovered leftover-only allocated jump. Unshifted `F11` still jumps to the same leftover uncovered leftover-only remaining copy control.
- Keyboard `Shift+F9` jumps to hide first leftover-only buyer (`hide-first-leftover-only-buyer`), or the buyer list if that control is missing. Ignored while typing. Distinct from 1.4.37 `Shift+F9` hide last leftover-only buyer. That last leftover-only hide stays on `ArrowUp` without `Shift+F9`. Distinct from unshifted `F9` and `Shift+F12` hide first uncovered leftover buyer. `ArrowLeft` still jumps to hide first leftover-only buyer.
- Feed-zone cycling carnival lunch (synthetic) preset after First-aid cycling carnival lunch. Winner Court-side Feed-zone Delivery. Leftover Hall Feed-zone Pickup with pickup minimum 47, unit price 44, and capacity 64. Leftover uncovered leftover-only remaining on this room is 49 leftover-only units. Leftover uncovered leftover-only headroom is leftover-fill remaining capacity after leftover-only units 15. Leftover uncovered leftover-only capacity reports 64, not 15. Leftover uncovered leftover-only minimum is the smallest leftover-only buyer quantity 15. Distinct from First-aid leftover minimum 45, unit price 42, capacity 64, leftover-only remaining 47, leftover-only remaining after leftover-only units 17. Soccer 11 through First-aid 45 stay. Musette-line / sticky-bottle / bottle-hand-up, not treatment-tent / ice-pack-rota / triage-board / start-gate / flying-relay / trio-board / changeover-bell / quartet-board / team-pursuit-rota / pursuit-line / catch-bell / pursuit-chip / scratch-bunch / bunch-finish / scratch-chip / points-sprint / bell-lap / prime-board / omnium-board / flying-200 / elimination-heat / tempo-lap / madison-pair / handsling / derny-pacer / keirin-gate / keirin-chip / hairpin / summit-marshal / climb-chip / start-ramp / timing-hut / time-check / pit-lane / circuit / sealed-road. Synthetic. Not live inventory.

## 1.4.49 - 2026-09-13

First-aid cycling carnival lunch, leftover-uncovered leftover-only remaining copy, and first leftover-only hide jump in Common Cart 1.4.49.

A workshop follow-up on 1.4.48. Common Cart remains an offline simulator. Residual coverage is leftover planning, not checkout. Merchant views, JSON, CSV, overlap Markdown, leftover print, winning merchant copy, winning fulfillment copy, and remaining-capacity copy still receive aggregates, counts, merchant labels, or fulfillment modes only. Organizer leftover copies are labeled organizer-private. Review packets from 1.4.0 and the 1.4.1-1.4.48 review UI stay private and unsigned.

### Added

- Keyboard `Shift+F7` copies leftover uncovered leftover-only remaining through the leftover uncovered leftover-only remaining copy control, using one-line organizer-private Markdown of leftover-only buyer units after the winner. Honest empty none when leftover after the winner is missing. Ignored while typing. Distinct prefix from leftover uncovered leftover-only allocated, leftover uncovered leftover-only headroom, leftover uncovered leftover-only capacity, leftover uncovered leftover-only minimum, leftover uncovered leftover-only maximum, leftover uncovered leftover-only count, leftover uncovered remaining, leftover-fill remaining, leftover unit price, leftover uncovered leftover-only unit price, leftover uncovered maximum, leftover uncovered minimum, leftover uncovered count, leftover-fill maximum, leftover-fill minimum, leftover unspent item headroom even when the number matches. Shift is handled before unshifted `F7` leftover-only count copy. Unshifted `F10` still copies leftover uncovered leftover-only remaining. The leftover uncovered leftover-only allocated button stays on screen without that shortcut.
- Keyboard `Shift+F8` jumps to the leftover uncovered leftover-only remaining copy control, or the leftover heading if that control is missing. Does not copy. Ignored while typing. Distinct from unshifted `F8` leftover uncovered leftover-only count jump and leftover uncovered leftover-only allocated jump. Unshifted `F11` still jumps to the same leftover uncovered leftover-only remaining copy control.
- Keyboard `Shift+F9` jumps to hide first leftover-only buyer (`hide-first-leftover-only-buyer`), or the buyer list if that control is missing. Ignored while typing. Distinct from 1.4.37 `Shift+F9` hide last leftover-only buyer. That last leftover-only hide stays on `ArrowUp` without `Shift+F9`. Distinct from unshifted `F9` and `Shift+F12` hide first uncovered leftover buyer. `ArrowLeft` still jumps to hide first leftover-only buyer.
- First-aid cycling carnival lunch (synthetic) preset after Team-sprint cycling carnival lunch. Winner Court-side First-aid Delivery. Leftover Hall First-aid Pickup with pickup minimum 45, unit price 42, and capacity 64. Leftover uncovered leftover-only remaining on this room is 47 leftover-only units. Leftover uncovered leftover-only headroom is leftover-fill remaining capacity after leftover-only units 17. Leftover uncovered leftover-only capacity reports 64, not 17. Leftover uncovered leftover-only minimum is the smallest leftover-only buyer quantity 15. Distinct from Team-sprint leftover minimum 43, unit price 40, capacity 64, leftover-only remaining 45, leftover-only remaining after leftover-only units 19. Soccer 11 through Team-sprint 43 stay. Treatment-tent / ice-pack-rota / triage-board, not start-gate / flying-relay / trio-board / changeover-bell / quartet-board / team-pursuit-rota / pursuit-line / catch-bell / pursuit-chip / scratch-bunch / bunch-finish / scratch-chip / points-sprint / bell-lap / prime-board / omnium-board / flying-200 / elimination-heat / tempo-lap / madison-pair / handsling / derny-pacer / keirin-gate / keirin-chip / hairpin / summit-marshal / climb-chip / start-ramp / timing-hut / time-check / pit-lane / circuit / sealed-road. Synthetic. Not live inventory.

## 1.4.48 - 2026-09-13

Team-sprint cycling carnival lunch, leftover-uncovered leftover-only remaining copy, and first leftover-only hide jump in Common Cart 1.4.48.

A workshop follow-up on 1.4.47. Common Cart remains an offline simulator. Residual coverage is leftover planning, not checkout. Merchant views, JSON, CSV, overlap Markdown, leftover print, winning merchant copy, winning fulfillment copy, and remaining-capacity copy still receive aggregates, counts, merchant labels, or fulfillment modes only. Organizer leftover copies are labeled organizer-private. Review packets from 1.4.0 and the 1.4.1-1.4.47 review UI stay private and unsigned.

### Added

- Keyboard `Shift+F7` copies leftover uncovered leftover-only remaining through the leftover uncovered leftover-only remaining copy control, using one-line organizer-private Markdown of leftover-only buyer units after the winner. Honest empty none when leftover after the winner is missing. Ignored while typing. Distinct prefix from leftover uncovered leftover-only allocated, leftover uncovered leftover-only headroom, leftover uncovered leftover-only capacity, leftover uncovered leftover-only minimum, leftover uncovered leftover-only maximum, leftover uncovered leftover-only count, leftover uncovered remaining, leftover-fill remaining, leftover unit price, leftover uncovered leftover-only unit price, leftover uncovered maximum, leftover uncovered minimum, leftover uncovered count, leftover-fill maximum, leftover-fill minimum, leftover unspent item headroom even when the number matches. Shift is handled before unshifted `F7` leftover-only count copy. Unshifted `F10` still copies leftover uncovered leftover-only remaining. The leftover uncovered leftover-only allocated button stays on screen without that shortcut.
- Keyboard `Shift+F8` jumps to the leftover uncovered leftover-only remaining copy control, or the leftover heading if that control is missing. Does not copy. Ignored while typing. Distinct from unshifted `F8` leftover uncovered leftover-only count jump and leftover uncovered leftover-only allocated jump. Unshifted `F11` still jumps to the same leftover uncovered leftover-only remaining copy control.
- Keyboard `Shift+F9` jumps to hide first leftover-only buyer (`hide-first-leftover-only-buyer`), or the buyer list if that control is missing. Ignored while typing. Distinct from 1.4.37 `Shift+F9` hide last leftover-only buyer. That last leftover-only hide stays on `ArrowUp` without `Shift+F9`. Distinct from unshifted `F9` and `Shift+F12` hide first uncovered leftover buyer. `ArrowLeft` still jumps to hide first leftover-only buyer.
- Team-sprint cycling carnival lunch (synthetic) preset after Team-pursuit cycling carnival lunch. Winner Court-side Team-sprint Delivery. Leftover Hall Team-sprint Pickup with pickup minimum 43, unit price 40, and capacity 64. Leftover uncovered leftover-only remaining on this room is 45 leftover-only units. Leftover uncovered leftover-only headroom is leftover-fill remaining capacity after leftover-only units 19. Leftover uncovered leftover-only capacity reports 64, not 19. Leftover uncovered leftover-only minimum is the smallest leftover-only buyer quantity 15. Distinct from Team-pursuit leftover minimum 42, unit price 38, capacity 64, leftover-only remaining 43, leftover-only remaining after leftover-only units 21. Soccer 11 through Team-pursuit 42 stay. Start-gate / flying-relay / trio-board, not changeover-bell / quartet-board / team-pursuit-rota / pursuit-line / catch-bell / pursuit-chip / scratch-bunch / bunch-finish / scratch-chip / points-sprint / bell-lap / prime-board / omnium-board / flying-200 / elimination-heat / tempo-lap / madison-pair / handsling / derny-pacer / keirin-gate / keirin-chip / hairpin / summit-marshal / climb-chip / start-ramp / timing-hut / time-check / pit-lane / circuit / sealed-road. Synthetic. Not live inventory.

## 1.4.47 - 2026-09-13

Team-pursuit cycling carnival lunch, leftover-uncovered leftover-only remaining copy, and first leftover-only hide jump in Common Cart 1.4.47.

A workshop follow-up on 1.4.46. Common Cart remains an offline simulator. Residual coverage is leftover planning, not checkout. Merchant views, JSON, CSV, overlap Markdown, leftover print, winning merchant copy, winning fulfillment copy, and remaining-capacity copy still receive aggregates, counts, merchant labels, or fulfillment modes only. Organizer leftover copies are labeled organizer-private. Review packets from 1.4.0 and the 1.4.1-1.4.46 review UI stay private and unsigned.

### Added

- Keyboard `Shift+F7` copies leftover uncovered leftover-only remaining through the leftover uncovered leftover-only remaining copy control, using one-line organizer-private Markdown of leftover-only buyer units after the winner. Honest empty none when leftover after the winner is missing. Ignored while typing. Distinct prefix from leftover uncovered leftover-only allocated, leftover uncovered leftover-only headroom, leftover uncovered leftover-only capacity, leftover uncovered leftover-only minimum, leftover uncovered leftover-only maximum, leftover uncovered leftover-only count, leftover uncovered remaining, leftover-fill remaining, leftover unit price, leftover uncovered leftover-only unit price, leftover uncovered maximum, leftover uncovered minimum, leftover uncovered count, leftover-fill maximum, leftover-fill minimum, leftover unspent item headroom even when the number matches. Shift is handled before unshifted `F7` leftover-only count copy. Unshifted `F10` still copies leftover uncovered leftover-only remaining. The leftover uncovered leftover-only allocated button stays on screen without that shortcut.
- Keyboard `Shift+F8` jumps to the leftover uncovered leftover-only remaining copy control, or the leftover heading if that control is missing. Does not copy. Ignored while typing. Distinct from unshifted `F8` leftover uncovered leftover-only count jump and leftover uncovered leftover-only allocated jump. Unshifted `F11` still jumps to the same leftover uncovered leftover-only remaining copy control.
- Keyboard `Shift+F9` jumps to hide first leftover-only buyer (`hide-first-leftover-only-buyer`), or the buyer list if that control is missing. Ignored while typing. Distinct from 1.4.37 `Shift+F9` hide last leftover-only buyer. That last leftover-only hide stays on `ArrowUp` without `Shift+F9`. Distinct from unshifted `F9` and `Shift+F12` hide first uncovered leftover buyer. `ArrowLeft` still jumps to hide first leftover-only buyer.
- Team-pursuit cycling carnival lunch (synthetic) preset after Individual-pursuit cycling carnival lunch. Winner Court-side Team-pursuit Delivery. Leftover Hall Team-pursuit Pickup with pickup minimum 42, unit price 38, and capacity 64. Leftover uncovered leftover-only remaining on this room is 43 leftover-only units. Leftover uncovered leftover-only headroom is leftover-fill remaining capacity after leftover-only units 21. Leftover uncovered leftover-only capacity reports 64, not 21. Leftover uncovered leftover-only minimum is the smallest leftover-only buyer quantity 15. Distinct from Individual-pursuit leftover minimum 40, unit price 36, capacity 64, leftover-only remaining 41, leftover-only remaining after leftover-only units 23. Soccer 11 through Individual-pursuit 40 stay. Changeover-bell / quartet-board / team-pursuit-rota, not pursuit-line / catch-bell / pursuit-chip / scratch-bunch / bunch-finish / scratch-chip / points-sprint / bell-lap / prime-board / omnium-board / flying-200 / elimination-heat / tempo-lap / madison-pair / handsling / derny-pacer / keirin-gate / keirin-chip / hairpin / summit-marshal / climb-chip / start-ramp / timing-hut / time-check / pit-lane / circuit / sealed-road. Synthetic. Not live inventory.

## 1.4.46 - 2026-09-13

Individual-pursuit cycling carnival lunch, leftover-uncovered leftover-only remaining copy, and first leftover-only hide jump in Common Cart 1.4.46.

A workshop follow-up on 1.4.45. Common Cart remains an offline simulator. Residual coverage is leftover planning, not checkout. Merchant views, JSON, CSV, overlap Markdown, leftover print, winning merchant copy, winning fulfillment copy, and remaining-capacity copy still receive aggregates, counts, merchant labels, or fulfillment modes only. Organizer leftover copies are labeled organizer-private. Review packets from 1.4.0 and the 1.4.1-1.4.45 review UI stay private and unsigned.

### Added

- Keyboard `Shift+F7` copies leftover uncovered leftover-only remaining through the leftover uncovered leftover-only remaining copy control, using one-line organizer-private Markdown of leftover-only buyer units after the winner. Honest empty none when leftover after the winner is missing. Ignored while typing. Distinct prefix from leftover uncovered leftover-only allocated, leftover uncovered leftover-only headroom, leftover uncovered leftover-only capacity, leftover uncovered leftover-only minimum, leftover uncovered leftover-only maximum, leftover uncovered leftover-only count, leftover uncovered remaining, leftover-fill remaining, leftover unit price, leftover uncovered leftover-only unit price, leftover uncovered maximum, leftover uncovered minimum, leftover uncovered count, leftover-fill maximum, leftover-fill minimum, leftover unspent item headroom even when the number matches. Shift is handled before unshifted `F7` leftover-only count copy. Unshifted `F10` still copies leftover uncovered leftover-only remaining. The leftover uncovered leftover-only allocated button stays on screen without that shortcut.
- Keyboard `Shift+F8` jumps to the leftover uncovered leftover-only remaining copy control, or the leftover heading if that control is missing. Does not copy. Ignored while typing. Distinct from unshifted `F8` leftover uncovered leftover-only count jump and leftover uncovered leftover-only allocated jump. Unshifted `F11` still jumps to the same leftover uncovered leftover-only remaining copy control.
- Keyboard `Shift+F9` jumps to hide first leftover-only buyer (`hide-first-leftover-only-buyer`), or the buyer list if that control is missing. Ignored while typing. Distinct from 1.4.37 `Shift+F9` hide last leftover-only buyer. That last leftover-only hide stays on `ArrowUp` without `Shift+F9`. Distinct from unshifted `F9` and `Shift+F12` hide first uncovered leftover buyer. `ArrowLeft` still jumps to hide first leftover-only buyer.
- Individual-pursuit cycling carnival lunch (synthetic) preset after Scratch cycling carnival lunch. Winner Court-side Individual-pursuit Delivery. Leftover Hall Individual-pursuit Pickup with pickup minimum 40, unit price 36, and capacity 64. Leftover uncovered leftover-only remaining on this room is 41 leftover-only units. Leftover uncovered leftover-only headroom is leftover-fill remaining capacity after leftover-only units 23. Leftover uncovered leftover-only capacity reports 64, not 23. Leftover uncovered leftover-only minimum is the smallest leftover-only buyer quantity 15. Distinct from Scratch leftover minimum 38, unit price 34, capacity 64, leftover-only remaining 39, leftover-only remaining after leftover-only units 25. Soccer 11 through Scratch 38 stay. Pursuit-line / catch-bell / pursuit-chip, not scratch-bunch / bunch-finish / scratch-chip / points-sprint / bell-lap / prime-board / omnium-board / flying-200 / elimination-heat / tempo-lap / madison-pair / handsling / derny-pacer / keirin-gate / keirin-chip / hairpin / summit-marshal / climb-chip / start-ramp / timing-hut / time-check / pit-lane / circuit / sealed-road. Synthetic. Not live inventory.

## 1.4.45 - 2026-09-13

Scratch cycling carnival lunch, leftover-uncovered leftover-only remaining copy, and first leftover-only hide jump in Common Cart 1.4.45.

A workshop follow-up on 1.4.44. Common Cart remains an offline simulator. Residual coverage is leftover planning, not checkout. Merchant views, JSON, CSV, overlap Markdown, leftover print, winning merchant copy, winning fulfillment copy, and remaining-capacity copy still receive aggregates, counts, merchant labels, or fulfillment modes only. Organizer leftover copies are labeled organizer-private. Review packets from 1.4.0 and the 1.4.1-1.4.44 review UI stay private and unsigned.

### Added

- Keyboard `Shift+F7` copies leftover uncovered leftover-only remaining through the leftover uncovered leftover-only remaining copy control, using one-line organizer-private Markdown of leftover-only buyer units after the winner. Honest empty none when leftover after the winner is missing. Ignored while typing. Distinct prefix from leftover uncovered leftover-only allocated, leftover uncovered leftover-only headroom, leftover uncovered leftover-only capacity, leftover uncovered leftover-only minimum, leftover uncovered leftover-only maximum, leftover uncovered leftover-only count, leftover uncovered remaining, leftover-fill remaining, leftover unit price, leftover uncovered leftover-only unit price, leftover uncovered maximum, leftover uncovered minimum, leftover uncovered count, leftover-fill maximum, leftover-fill minimum, leftover unspent item headroom even when the number matches. Shift is handled before unshifted `F7` leftover-only count copy. Unshifted `F10` still copies leftover uncovered leftover-only remaining. The leftover uncovered leftover-only allocated button stays on screen without that shortcut.
- Keyboard `Shift+F8` jumps to the leftover uncovered leftover-only remaining copy control, or the leftover heading if that control is missing. Does not copy. Ignored while typing. Distinct from unshifted `F8` leftover uncovered leftover-only count jump and leftover uncovered leftover-only allocated jump. Unshifted `F11` still jumps to the same leftover uncovered leftover-only remaining copy control.
- Keyboard `Shift+F9` jumps to hide first leftover-only buyer (`hide-first-leftover-only-buyer`), or the buyer list if that control is missing. Ignored while typing. Distinct from 1.4.37 `Shift+F9` hide last leftover-only buyer. That last leftover-only hide stays on `ArrowUp` without `Shift+F9`. Distinct from unshifted `F9` and `Shift+F12` hide first uncovered leftover buyer. `ArrowLeft` still jumps to hide first leftover-only buyer.
- Scratch cycling carnival lunch (synthetic) preset after Points-race cycling carnival lunch. Winner Court-side Scratch Delivery. Leftover Hall Scratch Pickup with pickup minimum 38, unit price 34, and capacity 64. Leftover uncovered leftover-only remaining on this room is 39 leftover-only units. Leftover uncovered leftover-only headroom is leftover-fill remaining capacity after leftover-only units 25. Leftover uncovered leftover-only capacity reports 64, not 25. Leftover uncovered leftover-only minimum is the smallest leftover-only buyer quantity 15. Distinct from Points-race leftover minimum 37, unit price 33, capacity 64, leftover-only remaining 38, leftover-only remaining after leftover-only units 26. Soccer 11 through Points-race 37 stay. Scratch-bunch / bunch-finish / scratch-chip, not points-sprint / bell-lap / prime-board / omnium-board / flying-200 / elimination-heat / tempo-lap / madison-pair / handsling / derny-pacer / keirin-gate / keirin-chip / hairpin / summit-marshal / climb-chip / start-ramp / timing-hut / time-check / pit-lane / circuit / sealed-road. Synthetic. Not live inventory.

## 1.4.44 - 2026-09-12

Points-race cycling carnival lunch, leftover-uncovered leftover-only remaining copy, and first leftover-only hide jump in Common Cart 1.4.44.

A workshop follow-up on 1.4.43. Common Cart remains an offline simulator. Residual coverage is leftover planning, not checkout. Merchant views, JSON, CSV, overlap Markdown, leftover print, winning merchant copy, winning fulfillment copy, and remaining-capacity copy still receive aggregates, counts, merchant labels, or fulfillment modes only. Organizer leftover copies are labeled organizer-private. Review packets from 1.4.0 and the 1.4.1-1.4.43 review UI stay private and unsigned.

### Added

- Keyboard `Shift+F7` copies leftover uncovered leftover-only remaining through the leftover uncovered leftover-only remaining copy control, using one-line organizer-private Markdown of leftover-only buyer units after the winner. Honest empty none when leftover after the winner is missing. Ignored while typing. Distinct prefix from leftover uncovered leftover-only allocated, leftover uncovered leftover-only headroom, leftover uncovered leftover-only capacity, leftover uncovered leftover-only minimum, leftover uncovered leftover-only maximum, leftover uncovered leftover-only count, leftover uncovered remaining, leftover-fill remaining, leftover unit price, leftover uncovered leftover-only unit price, leftover uncovered maximum, leftover uncovered minimum, leftover uncovered count, leftover-fill maximum, leftover-fill minimum, leftover unspent item headroom even when the number matches. Shift is handled before unshifted `F7` leftover-only count copy. Unshifted `F10` still copies leftover uncovered leftover-only remaining. The leftover uncovered leftover-only allocated button stays on screen without that shortcut.
- Keyboard `Shift+F8` jumps to the leftover uncovered leftover-only remaining copy control, or the leftover heading if that control is missing. Does not copy. Ignored while typing. Distinct from unshifted `F8` leftover uncovered leftover-only count jump and leftover uncovered leftover-only allocated jump. Unshifted `F11` still jumps to the same leftover uncovered leftover-only remaining copy control.
- Keyboard `Shift+F9` jumps to hide first leftover-only buyer (`hide-first-leftover-only-buyer`), or the buyer list if that control is missing. Ignored while typing. Distinct from 1.4.37 `Shift+F9` hide last leftover-only buyer. That last leftover-only hide stays on `ArrowUp` without `Shift+F9`. Distinct from unshifted `F9` and `Shift+F12` hide first uncovered leftover buyer. `ArrowLeft` still jumps to hide first leftover-only buyer.
- Points-race cycling carnival lunch (synthetic) preset after Omnium cycling carnival lunch. Winner Court-side Points-race Delivery. Leftover Hall Points-race Pickup with pickup minimum 37, unit price 33, and capacity 64. Leftover uncovered leftover-only remaining on this room is 38 leftover-only units. Leftover uncovered leftover-only headroom is leftover-fill remaining capacity after leftover-only units 26. Leftover uncovered leftover-only capacity reports 64, not 26. Leftover uncovered leftover-only minimum is the smallest leftover-only buyer quantity 15. Distinct from Omnium leftover minimum 36, unit price 32, capacity 64, leftover-only remaining 37, leftover-only remaining after leftover-only units 27. Soccer 11 through Omnium 36 stay. Points-sprint / bell-lap / prime-board, not omnium-board / flying-200 / elimination-heat / tempo-lap / madison-pair / handsling / derny-pacer / keirin-gate / keirin-chip / hairpin / summit-marshal / climb-chip / start-ramp / timing-hut / time-check / pit-lane / circuit / sealed-road. Synthetic. Not live inventory.


## 1.4.43 - 2026-09-12

Omnium cycling carnival lunch, leftover-uncovered leftover-only remaining copy, and first leftover-only hide jump in Common Cart 1.4.43.

A workshop follow-up on 1.4.42. Common Cart remains an offline simulator. Residual coverage is leftover planning, not checkout. Merchant views, JSON, CSV, overlap Markdown, leftover print, winning merchant copy, winning fulfillment copy, and remaining-capacity copy still receive aggregates, counts, merchant labels, or fulfillment modes only. Organizer leftover copies are labeled organizer-private. Review packets from 1.4.0 and the 1.4.1-1.4.42 review UI stay private and unsigned.

### Added

- Keyboard `Shift+F7` copies leftover uncovered leftover-only remaining through the leftover uncovered leftover-only remaining copy control, using one-line organizer-private Markdown of leftover-only buyer units after the winner. Honest empty none when leftover after the winner is missing. Ignored while typing. Distinct prefix from leftover uncovered leftover-only allocated, leftover uncovered leftover-only headroom, leftover uncovered leftover-only capacity, leftover uncovered leftover-only minimum, leftover uncovered leftover-only maximum, leftover uncovered leftover-only count, leftover uncovered remaining, leftover-fill remaining, leftover unit price, leftover uncovered leftover-only unit price, leftover uncovered maximum, leftover uncovered minimum, leftover uncovered count, leftover-fill maximum, leftover-fill minimum, leftover unspent item headroom even when the number matches. Shift is handled before unshifted `F7` leftover-only count copy. Unshifted `F10` still copies leftover uncovered leftover-only remaining. The leftover uncovered leftover-only allocated button stays on screen without that shortcut.
- Keyboard `Shift+F8` jumps to the leftover uncovered leftover-only remaining copy control, or the leftover heading if that control is missing. Does not copy. Ignored while typing. Distinct from unshifted `F8` leftover uncovered leftover-only count jump and leftover uncovered leftover-only allocated jump. Unshifted `F11` still jumps to the same leftover uncovered leftover-only remaining copy control.
- Keyboard `Shift+F9` jumps to hide first leftover-only buyer (`hide-first-leftover-only-buyer`), or the buyer list if that control is missing. Ignored while typing. Distinct from 1.4.37 `Shift+F9` hide last leftover-only buyer. That last leftover-only hide stays on `ArrowUp` without `Shift+F9`. Distinct from unshifted `F9` and `Shift+F12` hide first uncovered leftover buyer. `ArrowLeft` still jumps to hide first leftover-only buyer.
- Omnium cycling carnival lunch (synthetic) preset after Madison cycling carnival lunch. Winner Court-side Omnium Delivery. Leftover Hall Omnium Pickup with pickup minimum 36, unit price 32, and capacity 64. Leftover uncovered leftover-only remaining on this room is 37 leftover-only units. Leftover uncovered leftover-only headroom is leftover-fill remaining capacity after leftover-only units 27. Leftover uncovered leftover-only capacity reports 64, not 27. Leftover uncovered leftover-only minimum is the smallest leftover-only buyer quantity 15. Distinct from Madison leftover minimum 35, unit price 31, capacity 64, leftover-only remaining 36, leftover-only remaining after leftover-only units 28. Soccer 11 through Madison 35 stay. Omnium-board / flying-200, not madison-pair / handsling / derny-pacer / keirin-gate / keirin-chip / hairpin / summit-marshal / climb-chip / start-ramp / timing-hut / time-check / pit-lane / circuit / sealed-road. Synthetic. Not live inventory.

## 1.4.42 - 2026-09-12

Madison cycling carnival lunch, leftover-uncovered leftover-only remaining copy, and first leftover-only hide jump in Common Cart 1.4.42.

A workshop follow-up on 1.4.41. Common Cart remains an offline simulator. Residual coverage is leftover planning, not checkout. Merchant views, JSON, CSV, overlap Markdown, leftover print, winning merchant copy, winning fulfillment copy, and remaining-capacity copy still receive aggregates, counts, merchant labels, or fulfillment modes only. Organizer leftover copies are labeled organizer-private. Review packets from 1.4.0 and the 1.4.1-1.4.41 review UI stay private and unsigned.

### Added

- Keyboard `Shift+F7` copies leftover uncovered leftover-only remaining through the leftover uncovered leftover-only remaining copy control, using one-line organizer-private Markdown of leftover-only buyer units after the winner. Honest empty none when leftover after the winner is missing. Ignored while typing. Distinct prefix from leftover uncovered leftover-only allocated, leftover uncovered leftover-only headroom, leftover uncovered leftover-only capacity, leftover uncovered leftover-only minimum, leftover uncovered leftover-only maximum, leftover uncovered leftover-only count, leftover uncovered remaining, leftover-fill remaining, leftover unit price, leftover uncovered leftover-only unit price, leftover uncovered maximum, leftover uncovered minimum, leftover uncovered count, leftover-fill maximum, leftover-fill minimum, leftover unspent item headroom even when the number matches. Shift is handled before unshifted `F7` leftover-only count copy. Unshifted `F10` still copies leftover uncovered leftover-only remaining. The leftover uncovered leftover-only allocated button stays on screen without that shortcut.
- Keyboard `Shift+F8` jumps to the leftover uncovered leftover-only remaining copy control, or the leftover heading if that control is missing. Does not copy. Ignored while typing. Distinct from unshifted `F8` leftover uncovered leftover-only count jump and leftover uncovered leftover-only allocated jump. Unshifted `F11` still jumps to the same leftover uncovered leftover-only remaining copy control.
- Keyboard `Shift+F9` jumps to hide first leftover-only buyer (`hide-first-leftover-only-buyer`), or the buyer list if that control is missing. Ignored while typing. Distinct from 1.4.37 `Shift+F9` hide last leftover-only buyer. That last leftover-only hide stays on `ArrowUp` without `Shift+F9`. Distinct from unshifted `F9` and `Shift+F12` hide first uncovered leftover buyer. `ArrowLeft` still jumps to hide first leftover-only buyer.
- Madison cycling carnival lunch (synthetic) preset after Keirin cycling carnival lunch. Winner Court-side Madison Delivery. Leftover Hall Madison Pickup with pickup minimum 35, unit price 31, and capacity 64. Leftover uncovered leftover-only remaining on this room is 36 leftover-only units. Leftover uncovered leftover-only headroom is leftover-fill remaining capacity after leftover-only units 28. Leftover uncovered leftover-only capacity reports 64, not 28. Leftover uncovered leftover-only minimum is the smallest leftover-only buyer quantity 15. Distinct from Keirin leftover minimum 34, unit price 30, capacity 64, leftover-only remaining 35, leftover-only remaining after leftover-only units 29. Soccer 11 through Keirin 34 stay. Madison-pair / handsling, not derny-pacer / keirin-gate / keirin-chip / hairpin / summit-marshal / climb-chip / start-ramp / timing-hut / time-check / pit-lane / circuit / sealed-road. Synthetic. Not live inventory.

## 1.4.41 - 2026-09-12

Keirin cycling carnival lunch, leftover-uncovered leftover-only remaining copy, and first leftover-only hide jump in Common Cart 1.4.41.

A workshop follow-up on 1.4.40. Common Cart remains an offline simulator. Residual coverage is leftover planning, not checkout. Merchant views, JSON, CSV, overlap Markdown, leftover print, winning merchant copy, winning fulfillment copy, and remaining-capacity copy still receive aggregates, counts, merchant labels, or fulfillment modes only. Organizer leftover copies are labeled organizer-private. Review packets from 1.4.0 and the 1.4.1-1.4.40 review UI stay private and unsigned.

### Added

- Keyboard `Shift+F7` copies leftover uncovered leftover-only remaining through the leftover uncovered leftover-only remaining copy control, using one-line organizer-private Markdown of leftover-only buyer units after the winner. Honest empty none when leftover after the winner is missing. Ignored while typing. Distinct prefix from leftover uncovered leftover-only allocated, leftover uncovered leftover-only headroom, leftover uncovered leftover-only capacity, leftover uncovered leftover-only minimum, leftover uncovered leftover-only maximum, leftover uncovered leftover-only count, leftover uncovered remaining, leftover-fill remaining, leftover unit price, leftover uncovered leftover-only unit price, leftover uncovered maximum, leftover uncovered minimum, leftover uncovered count, leftover-fill maximum, leftover-fill minimum, and leftover unspent item headroom even when the number matches. Shift is handled before unshifted `F7` leftover-only count copy. Unshifted `F10` still copies leftover uncovered leftover-only remaining. The leftover uncovered leftover-only allocated button stays on screen without that shortcut.
- Keyboard `Shift+F8` jumps to the leftover uncovered leftover-only remaining copy control, or the leftover heading if that control is missing. Does not copy. Ignored while typing. Distinct from unshifted `F8` leftover uncovered leftover-only count jump and leftover uncovered leftover-only allocated jump. Unshifted `F11` still jumps to the same leftover uncovered leftover-only remaining copy control.
- Keyboard `Shift+F9` jumps to hide first leftover-only buyer (`hide-first-leftover-only-buyer`), or the buyer list if that control is missing. Ignored while typing. Distinct from 1.4.37 `Shift+F9` hide last leftover-only buyer. That last leftover-only hide stays on `ArrowUp` without `Shift+F9`. Distinct from unshifted `F9` and `Shift+F12` hide first uncovered leftover buyer. `ArrowLeft` still jumps to hide first leftover-only buyer.
- Keirin cycling carnival lunch (synthetic) preset after Hill-climb cycling carnival lunch. Winner Court-side Keirin Delivery. Leftover Hall Keirin Pickup with pickup minimum 34, unit price 30, and capacity 64. Leftover uncovered leftover-only remaining on this room is 35 leftover-only units. Leftover uncovered leftover-only headroom is leftover-fill remaining capacity after leftover-only units 29. Leftover uncovered leftover-only capacity reports 64, not 29. Leftover uncovered leftover-only minimum is the smallest leftover-only buyer quantity 15. Distinct from Hill-climb leftover minimum 33, unit price 28, capacity 64, leftover-only remaining 34, leftover-only remaining after leftover-only units 30. Soccer 11 through Hill-climb 33 stay. Derny-pacer / keirin-gate, not hairpin / summit-marshal / climb-chip / start-ramp / timing-hut / time-check / pit-lane / circuit / sealed-road. Synthetic. Not live inventory.

## 1.4.40 - 2026-09-12

Hill-climb cycling carnival lunch, leftover-uncovered leftover-only remaining copy, and first leftover-only hide jump in Common Cart 1.4.40.

A workshop follow-up on 1.4.39. Common Cart remains an offline simulator. Residual coverage is leftover planning, not checkout. Merchant views, JSON, CSV, overlap Markdown, leftover print, winning merchant copy, winning fulfillment copy, and remaining-capacity copy still receive aggregates, counts, merchant labels, or fulfillment modes only. Organizer leftover copies are labeled organizer-private. Review packets from 1.4.0 and the 1.4.1-1.4.39 review UI stay private and unsigned.

### Added

- Keyboard `Shift+F7` copies leftover uncovered leftover-only remaining through the leftover uncovered leftover-only remaining copy control, using one-line organizer-private Markdown of leftover-only buyer units after the winner. Honest empty none when leftover after the winner is missing. Ignored while typing. Distinct prefix from leftover uncovered leftover-only allocated, leftover uncovered leftover-only headroom, leftover uncovered leftover-only capacity, leftover uncovered leftover-only minimum, leftover uncovered leftover-only maximum, leftover uncovered leftover-only count, leftover uncovered remaining, leftover-fill remaining, leftover unit price, leftover uncovered leftover-only unit price, leftover uncovered maximum, leftover uncovered minimum, leftover uncovered count, leftover-fill maximum, leftover-fill minimum, and leftover unspent item headroom even when the number matches. Shift is handled before unshifted `F7` leftover-only count copy. Unshifted `F10` still copies leftover uncovered leftover-only remaining. The leftover uncovered leftover-only allocated button stays on screen without that shortcut.
- Keyboard `Shift+F8` jumps to the leftover uncovered leftover-only remaining copy control, or the leftover heading if that control is missing. Does not copy. Ignored while typing. Distinct from unshifted `F8` leftover uncovered leftover-only count jump and leftover uncovered leftover-only allocated jump. Unshifted `F11` still jumps to the same leftover uncovered leftover-only remaining copy control.
- Keyboard `Shift+F9` jumps to hide first leftover-only buyer (`hide-first-leftover-only-buyer`), or the buyer list if that control is missing. Ignored while typing. Distinct from 1.4.37 `Shift+F9` hide last leftover-only buyer. That last leftover-only hide stays on `ArrowUp` without `Shift+F9`. Distinct from unshifted `F9` and `Shift+F12` hide first uncovered leftover buyer. `ArrowLeft` still jumps to hide first leftover-only buyer.
- Hill-climb cycling carnival lunch (synthetic) preset after Time-trial cycling carnival lunch. Winner Court-side Hill Climb Delivery. Leftover Hall Hill Climb Pickup with pickup minimum 33, unit price 28, and capacity 64. Leftover uncovered leftover-only remaining on this room is 34 leftover-only units. Leftover uncovered leftover-only headroom is leftover-fill remaining capacity after leftover-only units 30. Leftover uncovered leftover-only capacity reports 64, not 30. Leftover uncovered leftover-only minimum is the smallest leftover-only buyer quantity 15. Distinct from Time-trial leftover minimum 32, unit price 27, capacity 64, leftover-only remaining 33, leftover-only remaining after leftover-only units 31. Soccer 11 through Time-trial 32 stay. Hairpin / summit-marshal, not start-ramp / timing-hut / time-check / pit-lane / circuit / sealed-road. Synthetic. Not live inventory.

## 1.4.39 - 2026-09-12

Time-trial cycling carnival lunch, leftover-uncovered leftover-only remaining copy, and first leftover-only hide jump in Common Cart 1.4.39.

A workshop follow-up on 1.4.38. Common Cart remains an offline simulator. Residual coverage is leftover planning, not checkout. Merchant views, JSON, CSV, overlap Markdown, leftover print, winning merchant copy, winning fulfillment copy, and remaining-capacity copy still receive aggregates, counts, merchant labels, or fulfillment modes only. Organizer leftover copies are labeled organizer-private. Review packets from 1.4.0 and the 1.4.1-1.4.38 review UI stay private and unsigned.

### Added

- Keyboard `Shift+F7` copies leftover uncovered leftover-only remaining through the leftover uncovered leftover-only remaining copy control, using one-line organizer-private Markdown of leftover-only buyer units after the winner. Honest empty none when leftover after the winner is missing. Ignored while typing. Distinct prefix from leftover uncovered leftover-only allocated, leftover uncovered leftover-only headroom, leftover uncovered leftover-only capacity, leftover uncovered leftover-only minimum, leftover uncovered leftover-only maximum, leftover uncovered leftover-only count, leftover uncovered remaining, leftover-fill remaining, leftover unit price, leftover uncovered leftover-only unit price, leftover uncovered maximum, leftover uncovered minimum, leftover uncovered count, leftover-fill maximum, leftover-fill minimum, and leftover unspent item headroom even when the number matches. Shift is handled before unshifted `F7` leftover-only count copy. Unshifted `F10` still copies leftover uncovered leftover-only remaining. The leftover uncovered leftover-only allocated button stays on screen without that shortcut.
- Keyboard `Shift+F8` jumps to the leftover uncovered leftover-only remaining copy control, or the leftover heading if that control is missing. Does not copy. Ignored while typing. Distinct from unshifted `F8` leftover uncovered leftover-only count jump and leftover uncovered leftover-only allocated jump. Unshifted `F11` still jumps to the same leftover uncovered leftover-only remaining copy control.
- Keyboard `Shift+F9` jumps to hide first leftover-only buyer (`hide-first-leftover-only-buyer`), or the buyer list if that control is missing. Ignored while typing. Distinct from 1.4.37 `Shift+F9` hide last leftover-only buyer. That last leftover-only hide stays on `ArrowUp` without `Shift+F9`. Distinct from unshifted `F9` and `Shift+F12` hide first uncovered leftover buyer. `ArrowLeft` still jumps to hide first leftover-only buyer.
- Time-trial cycling carnival lunch (synthetic) preset after Criterium cycling carnival lunch. Winner Court-side Time Trial Delivery. Leftover Hall Time Trial Pickup with pickup minimum 32, unit price 27, and capacity 64. Leftover uncovered leftover-only remaining on this room is 33 leftover-only units. Leftover uncovered leftover-only headroom is leftover-fill remaining capacity after leftover-only units 31. Leftover uncovered leftover-only capacity reports 64, not 31. Leftover uncovered leftover-only minimum is the smallest leftover-only buyer quantity 15. Distinct from Criterium leftover minimum 31, unit price 26, capacity 62, leftover-only remaining 32, leftover-only remaining after leftover-only units 30. Soccer 11 through Criterium 31 stay. Start-ramp / time-check / timing hut, not pit-lane / circuit / sealed-road. Synthetic. Not live inventory.

## 1.4.38 - 2026-09-12

Criterium cycling carnival lunch, leftover-uncovered leftover-only remaining copy, and first leftover-only hide jump in Common Cart 1.4.38.

A workshop follow-up on 1.4.37. Common Cart remains an offline simulator. Residual coverage is leftover planning, not checkout. Merchant views, JSON, CSV, overlap Markdown, leftover print, winning merchant copy, winning fulfillment copy, and remaining-capacity copy still receive aggregates, counts, merchant labels, or fulfillment modes only. Organizer leftover copies are labeled organizer-private. Review packets from 1.4.0 and the 1.4.1-1.4.37 review UI stay private and unsigned.

### Added

- Keyboard `Shift+F7` copies leftover uncovered leftover-only remaining through the leftover uncovered leftover-only remaining copy control, using one-line organizer-private Markdown of leftover-only buyer units after the winner. Honest empty none when leftover after the winner is missing. Ignored while typing. Distinct prefix from leftover uncovered leftover-only allocated, leftover uncovered leftover-only headroom, leftover uncovered leftover-only capacity, leftover uncovered leftover-only minimum, leftover uncovered leftover-only maximum, leftover uncovered leftover-only count, leftover uncovered remaining, leftover-fill remaining, leftover unit price, leftover uncovered leftover-only unit price, leftover uncovered maximum, leftover uncovered minimum, leftover uncovered count, leftover-fill maximum, leftover-fill minimum, and leftover unspent item headroom even when the number matches. Shift is handled before unshifted `F7` leftover-only count copy. Unshifted `F10` still copies leftover uncovered leftover-only remaining. The leftover uncovered leftover-only allocated button stays on screen without that shortcut.
- Keyboard `Shift+F8` jumps to the leftover uncovered leftover-only remaining copy control, or the leftover heading if that control is missing. Does not copy. Ignored while typing. Distinct from unshifted `F8` leftover uncovered leftover-only count jump and leftover uncovered leftover-only allocated jump. Unshifted `F11` still jumps to the same leftover uncovered leftover-only remaining copy control.
- Keyboard `Shift+F9` jumps to hide first leftover-only buyer (`hide-first-leftover-only-buyer`), or the buyer list if that control is missing. Ignored while typing. Distinct from 1.4.37 `Shift+F9` hide last leftover-only buyer. That last leftover-only hide stays on `ArrowUp` without `Shift+F9`. Distinct from unshifted `F9` and `Shift+F12` hide first uncovered leftover buyer. `ArrowLeft` still jumps to hide first leftover-only buyer.
- Criterium cycling carnival lunch (synthetic) preset after Road cycling carnival lunch. Winner Court-side Criterium Delivery. Leftover Hall Criterium Pickup with pickup minimum 31, unit price 26, and capacity 62. Leftover uncovered leftover-only remaining on this room is 32 leftover-only units. Leftover uncovered leftover-only headroom is leftover-fill remaining capacity after leftover-only units 30. Leftover uncovered leftover-only capacity reports 62, not 30. Leftover uncovered leftover-only minimum is the smallest leftover-only buyer quantity 15. Distinct from Road leftover minimum 30, unit price 25, capacity 60, leftover-only remaining 31, leftover-only remaining after leftover-only units 29. Soccer 11 through Road 30 stay. Synthetic. Not live inventory.

## 1.4.37 - 2026-09-12

Road cycling carnival lunch, leftover-uncovered leftover-only remaining copy, and last leftover-only hide jump in Common Cart 1.4.37.

A workshop follow-up on 1.4.36. Common Cart remains an offline simulator. Residual coverage is leftover planning, not checkout. Merchant views, JSON, CSV, overlap Markdown, leftover print, winning merchant copy, winning fulfillment copy, and remaining-capacity copy still receive aggregates, counts, merchant labels, or fulfillment modes only. Organizer leftover copies are labeled organizer-private. Review packets from 1.4.0 and the 1.4.1-1.4.36 review UI stay private and unsigned.

### Added

- Keyboard `Shift+F7` copies leftover uncovered leftover-only remaining through the leftover uncovered leftover-only remaining copy control, using one-line organizer-private Markdown of leftover-only buyer units after the winner. Honest empty none when leftover after the winner is missing. Ignored while typing. Distinct prefix from leftover uncovered leftover-only allocated, leftover uncovered leftover-only headroom, leftover uncovered leftover-only capacity, leftover uncovered leftover-only minimum, leftover uncovered leftover-only maximum, leftover uncovered leftover-only count, leftover uncovered remaining, leftover-fill remaining, leftover unit price, leftover uncovered leftover-only unit price, leftover uncovered maximum, leftover uncovered minimum, leftover uncovered count, leftover-fill maximum, leftover-fill minimum, and leftover unspent item headroom even when the number matches. Shift is handled before unshifted `F7` leftover-only count copy. Unshifted `F10` still copies leftover uncovered leftover-only remaining. The leftover uncovered leftover-only allocated button stays on screen without that shortcut.
- Keyboard `Shift+F8` jumps to the leftover uncovered leftover-only remaining copy control, or the leftover heading if that control is missing. Does not copy. Ignored while typing. Distinct from unshifted `F8` leftover uncovered leftover-only count jump and leftover uncovered leftover-only allocated jump. Unshifted `F11` still jumps to the same leftover uncovered leftover-only remaining copy control.
- Keyboard `Shift+F9` jumps to hide last leftover-only buyer (`hide-last-leftover-only-buyer`), or the buyer list if that control is missing. Ignored while typing. Distinct from 1.4.36 `Shift+F9` hide first leftover-only buyer. That first leftover-only hide stays. Distinct from unshifted `F9` and `Shift+F12` hide first uncovered leftover buyer. `ArrowUp` still jumps to hide last leftover-only buyer. `ArrowLeft` still jumps to hide first leftover-only buyer.
- Road cycling carnival lunch (synthetic) preset after Gravel cycling carnival lunch. Winner Court-side Road Cycling Delivery. Leftover Hall Road Cycling Pickup with pickup minimum 30, unit price 25, and capacity 59. Leftover uncovered leftover-only remaining on this room is 31 leftover-only units. Leftover uncovered leftover-only headroom is leftover-fill remaining capacity after leftover-only units 28. Leftover uncovered leftover-only capacity reports 59, not 28. Leftover uncovered leftover-only minimum is the smallest leftover-only buyer quantity 15. Distinct from Gravel leftover minimum 29, unit price 24, capacity 58, leftover-only remaining 30, leftover-only remaining after leftover-only units 28. Soccer 11 through Gravel 29 stay. Synthetic. Not live inventory.

## 1.4.36 - 2026-09-12

Gravel cycling carnival lunch, leftover-uncovered leftover-only remaining copy, and first leftover-only hide jump in Common Cart 1.4.36.

A workshop follow-up on 1.4.35. Common Cart remains an offline simulator. Residual coverage is leftover planning, not checkout. Merchant views, JSON, CSV, overlap Markdown, leftover print, winning merchant copy, winning fulfillment copy, and remaining-capacity copy still receive aggregates, counts, merchant labels, or fulfillment modes only. Organizer leftover copies are labeled organizer-private. Review packets from 1.4.0 and the 1.4.1-1.4.35 review UI stay private and unsigned.

### Added

- Keyboard `Shift+F7` copies leftover uncovered leftover-only remaining through the leftover uncovered leftover-only remaining copy control, using one-line organizer-private Markdown of leftover-only buyer units after the winner. Honest empty none when leftover after the winner is missing. Ignored while typing. Distinct prefix from leftover uncovered leftover-only allocated, leftover uncovered leftover-only headroom, leftover uncovered leftover-only capacity, leftover uncovered leftover-only minimum, leftover uncovered leftover-only maximum, leftover uncovered leftover-only count, leftover uncovered remaining, leftover-fill remaining, leftover unit price, leftover uncovered leftover-only unit price, leftover uncovered maximum, leftover uncovered minimum, leftover uncovered count, leftover-fill maximum, leftover-fill minimum, and leftover unspent item headroom even when the number matches. Shift is handled before unshifted `F7` leftover-only count copy. Unshifted `F10` still copies leftover uncovered leftover-only remaining. The leftover uncovered leftover-only allocated button stays on screen without that shortcut.
- Keyboard `Shift+F8` jumps to the leftover uncovered leftover-only remaining copy control, or the leftover heading if that control is missing. Does not copy. Ignored while typing. Distinct from unshifted `F8` leftover uncovered leftover-only count jump and leftover uncovered leftover-only allocated jump. Unshifted `F11` still jumps to the same leftover uncovered leftover-only remaining copy control.
- Keyboard `Shift+F9` jumps to hide first leftover-only buyer (`hide-first-leftover-only-buyer`), or the buyer list if that control is missing. Ignored while typing. Distinct from 1.4.34 `Shift+F9` hide last leftover-only buyer. That last leftover-only hide stays. Distinct from unshifted `F9` and `Shift+F12` hide first uncovered leftover buyer. `ArrowUp` still jumps to hide last leftover-only buyer. `ArrowLeft` still jumps to hide first leftover-only buyer.
- Gravel cycling carnival lunch (synthetic) preset after Track cycling carnival lunch. Winner Court-side Gravel Cycling Delivery. Leftover Hall Gravel Cycling Pickup with pickup minimum 29, unit price 24, and capacity 58. Leftover uncovered leftover-only remaining on this room is 30 leftover-only units. Leftover uncovered leftover-only headroom is 28. Leftover uncovered leftover-only capacity reports 58, not 28. Leftover uncovered leftover-only minimum is the smallest leftover-only buyer quantity 15. Distinct from Track leftover minimum 28, unit price 23, capacity 56, remaining 29, and headroom 27. Soccer 11 through Track 28 stay. Synthetic. Not live inventory.

## 1.4.35 - 2026-09-12

Track cycling carnival lunch, leftover-uncovered leftover-only remaining copy, and first leftover-only hide jump in Common Cart 1.4.35.

A workshop follow-up on 1.4.34. Common Cart remains an offline simulator. Residual coverage is leftover planning, not checkout. Merchant views, JSON, CSV, overlap Markdown, leftover print, winning merchant copy, winning fulfillment copy, and remaining-capacity copy still receive aggregates, counts, merchant labels, or fulfillment modes only. Organizer leftover copies are labeled organizer-private. Review packets from 1.4.0 and the 1.4.1-1.4.34 review UI stay private and unsigned.

### Added

- Keyboard `Shift+F7` copies leftover uncovered leftover-only remaining through the leftover uncovered leftover-only remaining copy control, using one-line organizer-private Markdown of leftover-only buyer units after the winner. Honest empty none when leftover after the winner is missing. Ignored while typing. Distinct prefix from leftover uncovered leftover-only allocated, leftover uncovered leftover-only headroom, leftover uncovered leftover-only capacity, leftover uncovered leftover-only minimum, leftover uncovered leftover-only maximum, leftover uncovered leftover-only count, leftover uncovered remaining, leftover-fill remaining, leftover unit price, leftover uncovered leftover-only unit price, leftover uncovered maximum, leftover uncovered minimum, leftover uncovered count, leftover-fill maximum, leftover-fill minimum, and leftover unspent item headroom even when the number matches. Shift is handled before unshifted `F7` leftover-only count copy. Unshifted `F10` still copies leftover uncovered leftover-only remaining. The leftover uncovered leftover-only allocated button stays on screen without that shortcut.
- Keyboard `Shift+F8` jumps to the leftover uncovered leftover-only remaining copy control, or the leftover heading if that control is missing. Does not copy. Ignored while typing. Distinct from unshifted `F8` leftover uncovered leftover-only count jump and leftover uncovered leftover-only allocated jump. Unshifted `F11` still jumps to the same leftover uncovered leftover-only remaining copy control.
- Keyboard `Shift+F9` jumps to hide first leftover-only buyer (`hide-first-leftover-only-buyer`), or the buyer list if that control is missing. Ignored while typing. Distinct from 1.4.34 `Shift+F9` hide last leftover-only buyer. That last leftover-only hide stays. Distinct from unshifted `F9` and `Shift+F12` hide first uncovered leftover buyer. `ArrowUp` still jumps to hide last leftover-only buyer. `ArrowLeft` still jumps to hide first leftover-only buyer.
- Track cycling carnival lunch (synthetic) preset after Cyclo-cross carnival lunch. Winner Court-side Track Cycling Delivery. Leftover Hall Track Cycling Pickup with pickup minimum 28, unit price 23, and capacity 56. Leftover uncovered leftover-only remaining on this room is 29 leftover-only units. Leftover uncovered leftover-only headroom is 27. Leftover uncovered leftover-only capacity reports 56, not 27. Leftover uncovered leftover-only minimum is the smallest leftover-only buyer quantity 14. Distinct from Cyclo-cross leftover minimum 27, unit price 22, capacity 54, remaining 28, and headroom 26. Soccer 11 through Cyclo-cross 27 stay. Synthetic. Not live inventory.

## 1.4.34 - 2026-09-12

Cyclo-cross carnival lunch, leftover-uncovered leftover-only allocated copy, and last leftover-only hide jump in Common Cart 1.4.34.

A workshop follow-up on 1.4.33. Common Cart remains an offline simulator. Residual coverage is leftover planning, not checkout. Merchant views, JSON, CSV, overlap Markdown, leftover print, winning merchant copy, winning fulfillment copy, and remaining-capacity copy still receive aggregates, counts, merchant labels, or fulfillment modes only. Organizer leftover copies are labeled organizer-private. Review packets from 1.4.0 and the 1.4.1-1.4.33 review UI stay private and unsigned.

### Added

- Keyboard `Shift+F7` copies leftover uncovered leftover-only allocated through the leftover uncovered leftover-only allocated copy control, using one-line organizer-private Markdown of leftover-only units assigned onto leftover-fill. Honest empty none when leftover after the winner is missing. Ignored while typing. Distinct prefix from leftover uncovered leftover-only headroom, leftover uncovered leftover-only capacity, leftover uncovered leftover-only remaining, leftover uncovered leftover-only minimum, leftover uncovered leftover-only maximum, leftover uncovered leftover-only count, leftover uncovered remaining, leftover-fill remaining, leftover unit price, leftover-only allocated units, leftover uncovered leftover-only unit price, leftover uncovered maximum, leftover uncovered minimum, leftover uncovered count, leftover-fill maximum, leftover-fill minimum, and leftover unspent item headroom even when the number matches. Shift is handled before unshifted `F7` leftover-only count copy. The leftover uncovered leftover-only headroom button stays on screen without that shortcut.
- Keyboard `Shift+F8` jumps to the leftover uncovered leftover-only allocated copy control, or the leftover heading if that control is missing. Does not copy. Ignored while typing. Distinct from unshifted `F8` leftover uncovered leftover-only count jump and leftover uncovered leftover-only headroom jump.
- Keyboard `Shift+F9` jumps to hide last leftover-only buyer (`hide-last-leftover-only-buyer`), or the buyer list if that control is missing. Ignored while typing. Distinct from 1.4.33 `Shift+F9` hide first leftover-only buyer. That first leftover-only hide stays. Distinct from unshifted `F9` and `Shift+F12` hide first uncovered leftover buyer. `ArrowUp` still jumps to hide last leftover-only buyer. `ArrowLeft` still jumps to hide first leftover-only buyer.
- Cyclo-cross carnival lunch (synthetic) preset after BMX carnival lunch. Winner Court-side Cyclo-cross Delivery. Leftover Hall Cyclo-cross Pickup with pickup minimum 27, unit price 22, and capacity 54. Leftover uncovered leftover-only allocated on this room is 28 leftover-only units. Leftover uncovered leftover-only headroom is 26. Leftover uncovered leftover-only capacity reports 54, not 26. Leftover uncovered leftover-only minimum is the smallest leftover-only buyer quantity 13. Distinct from BMX leftover minimum 26, unit price 21, capacity 52, allocated 27, and headroom 25. Soccer 11 through BMX 26 stay. Synthetic. Not live inventory.

## 1.4.33 - 2026-09-12

BMX carnival lunch, leftover-uncovered leftover-only headroom copy, and first leftover-only hide jump in Common Cart 1.4.33.

A workshop follow-up on 1.4.32. Common Cart remains an offline simulator. Residual coverage is leftover planning, not checkout. Merchant views, JSON, CSV, overlap Markdown, leftover print, winning merchant copy, winning fulfillment copy, and remaining-capacity copy still receive aggregates, counts, merchant labels, or fulfillment modes only. Organizer leftover copies are labeled organizer-private. Review packets from 1.4.0 and the 1.4.1-1.4.32 review UI stay private and unsigned.

### Added

- Keyboard `Shift+F7` copies leftover uncovered leftover-only headroom through the leftover uncovered leftover-only headroom copy control, using one-line organizer-private Markdown of leftover-fill remaining capacity after leftover-only units. Honest empty none when leftover after the winner is missing. Ignored while typing. Distinct prefix from leftover uncovered leftover-only unit price, leftover uncovered leftover-only capacity, leftover uncovered leftover-only allocated, leftover uncovered leftover-only remaining, leftover uncovered leftover-only minimum, leftover uncovered leftover-only maximum, leftover uncovered leftover-only count, leftover uncovered remaining, leftover uncovered maximum, leftover uncovered minimum, leftover uncovered count, leftover-fill remaining, leftover-fill maximum, leftover-fill minimum, leftover unspent item headroom, leftover unit price, and leftover-only allocated units even when the number matches. Shift is handled before unshifted `F7` leftover-only count copy. The leftover uncovered leftover-only minimum button stays on screen without that shortcut.
- Keyboard `Shift+F8` jumps to the leftover uncovered leftover-only headroom copy control, or the leftover heading if that control is missing. Does not copy. Ignored while typing. Distinct from unshifted `F8` leftover uncovered leftover-only count jump and leftover uncovered leftover-only minimum jump.
- Keyboard `Shift+F9` jumps to hide first leftover-only buyer (`hide-first-leftover-only-buyer`), or the buyer list if that control is missing. Ignored while typing. Distinct from unshifted `F9` and `Shift+F12` hide first uncovered leftover buyer. `ArrowUp` still jumps to hide last leftover-only buyer. `ArrowLeft` still jumps to hide first leftover-only buyer.
- BMX carnival lunch (synthetic) preset after Mountain bike carnival lunch. Winner Court-side BMX Delivery. Leftover Hall BMX Pickup with pickup minimum 26, unit price 21, and capacity 52. Leftover uncovered leftover-only allocated on this room is 27 leftover-only units. Leftover uncovered leftover-only headroom is 25. Leftover uncovered leftover-only capacity reports 52, not 25. Leftover uncovered leftover-only minimum is the smallest leftover-only buyer quantity 12. Distinct from mountain bike leftover minimum 25, unit price 20, capacity 50, allocated 26, and headroom 24. Distinct from cycling leftover minimum 24, unit price 19, capacity 48, allocated 25, and headroom 23. Soccer 11 through mountain bike 25 stay. Synthetic. Not live inventory.

## 1.4.32 - 2026-09-12

Mountain bike carnival lunch, leftover-uncovered leftover-only minimum copy, and last leftover-only hide jump in Common Cart 1.4.32.

A workshop follow-up on 1.4.31. Common Cart remains an offline simulator. Residual coverage is leftover planning, not checkout. Merchant views, JSON, CSV, overlap Markdown, leftover print, winning merchant copy, winning fulfillment copy, and remaining-capacity copy still receive aggregates, counts, merchant labels, or fulfillment modes only. Organizer leftover copies are labeled organizer-private. Review packets from 1.4.0 and the 1.4.1-1.4.31 review UI stay private and unsigned.

### Added

- Keyboard `Shift+F7` copies leftover uncovered leftover-only minimum through the leftover uncovered leftover-only minimum copy control, using one-line organizer-private Markdown of the smallest leftover-only buyer quantity. Honest empty none when leftover after the winner is missing. Ignored while typing. Distinct prefix from leftover uncovered leftover-only unit price, leftover uncovered leftover-only capacity, leftover uncovered leftover-only allocated, leftover uncovered leftover-only headroom, leftover uncovered leftover-only remaining, leftover uncovered leftover-only maximum, leftover uncovered leftover-only count, leftover uncovered remaining, leftover uncovered maximum, leftover uncovered minimum, leftover uncovered count, leftover-fill remaining, leftover-fill maximum, leftover-fill minimum, leftover unspent item headroom, leftover unit price, and leftover-only allocated units even when the number matches. Shift is handled before unshifted `F7` leftover-only count copy. The leftover uncovered leftover-only unit price button stays on screen without that shortcut.
- Keyboard `Shift+F8` jumps to the leftover uncovered leftover-only minimum copy control, or the leftover heading if that control is missing. Does not copy. Ignored while typing. Distinct from unshifted `F8` leftover uncovered leftover-only count jump and leftover uncovered leftover-only unit price jump.
- Keyboard `Shift+F9` jumps to hide last leftover-only buyer (`hide-last-leftover-only-buyer`), or the buyer list if that control is missing. Ignored while typing. Distinct from unshifted `F9` and `Shift+F12` hide first uncovered leftover buyer. `ArrowUp` still jumps to hide last leftover-only buyer. `ArrowLeft` still jumps to hide first leftover-only buyer.
- Mountain bike carnival lunch (synthetic) preset after Cycling carnival lunch. Winner Court-side Mountain Bike Delivery. Leftover Hall Mountain Bike Pickup with pickup minimum 25, unit price 20, and capacity 50. Leftover uncovered leftover-only allocated on this room is 26 leftover-only units. Leftover uncovered leftover-only headroom is 24. Leftover uncovered leftover-only capacity reports 50, not 24. Leftover uncovered leftover-only minimum is the smallest leftover-only buyer quantity 11. Distinct from cycling leftover minimum 24, unit price 19, capacity 48, allocated 25, and headroom 23. Soccer 11 through cycling 24 stay. Synthetic. Not live inventory.

## 1.4.31 - 2026-09-11

Leftover uncovered leftover-only unit price copy, leftover uncovered leftover-only unit price copy jump, hide first leftover-only buyer jump, and Cycling carnival lunch in Common Cart 1.4.31.

A workshop follow-up on 1.4.30. Common Cart remains an offline simulator. Residual coverage is leftover planning, not checkout. Merchant views, JSON, CSV, overlap Markdown, leftover print, winning merchant copy, winning fulfillment copy, and remaining-capacity copy still receive aggregates, counts, merchant labels, or fulfillment modes only. Organizer leftover copies are labeled organizer-private. Review packets from 1.4.0 and the 1.4.1-1.4.30 review UI stay private and unsigned.

### Added

- Keyboard `Shift+F7` copies leftover-fill offer unit price through the leftover uncovered leftover-only unit price copy control, using one-line organizer-private Markdown. Honest empty none when leftover after the winner is missing. Ignored while typing. Distinct prefix from leftover uncovered leftover-only capacity, leftover uncovered leftover-only allocated, leftover uncovered leftover-only headroom, leftover uncovered leftover-only remaining, leftover uncovered leftover-only minimum, leftover uncovered leftover-only maximum, leftover uncovered leftover-only count, leftover uncovered remaining, leftover uncovered maximum, leftover uncovered minimum, leftover uncovered count, leftover-fill remaining, leftover-fill maximum, leftover unspent item headroom, leftover unit price, and leftover-only allocated units even when the number matches. Shift is handled before unshifted `F7` leftover-only count copy. The leftover uncovered leftover-only capacity button stays on screen without that shortcut.
- Keyboard `Shift+F8` jumps to the leftover uncovered leftover-only unit price copy control, or the leftover heading if that control is missing. Does not copy. Ignored while typing. Distinct from unshifted `F8` leftover uncovered leftover-only count jump and leftover uncovered leftover-only capacity jump.
- Keyboard `Shift+F9` jumps to hide first leftover-only buyer (`hide-first-leftover-only-buyer`), or the buyer list if that control is missing. Ignored while typing. Distinct from unshifted `F9` and `Shift+F12` hide first uncovered leftover buyer. `ArrowUp` still jumps to hide last leftover-only buyer. `ArrowLeft` still jumps to hide first leftover-only buyer.
- Cycling carnival lunch (synthetic) preset after Triathlon carnival lunch. Winner Court-side Cycling Delivery. Leftover Hall Cycling Pickup with pickup minimum 24, unit price 19, and capacity 48. Leftover uncovered leftover-only allocated on this room is 25 leftover-only units. Leftover uncovered leftover-only headroom is 23. Leftover uncovered leftover-only capacity reports 48, not 23. Distinct from triathlon leftover minimum 23, unit price 18, capacity 46, allocated 24, and headroom 22. Soccer 11 through triathlon 23 stay. Synthetic. Not live inventory.

## 1.4.30 - 2026-09-11

Leftover uncovered leftover-only capacity copy, leftover uncovered leftover-only capacity copy jump, hide last leftover-only buyer jump, and Triathlon carnival lunch in Common Cart 1.4.30.

A workshop follow-up on 1.4.29. Common Cart remains an offline simulator. Residual coverage is leftover planning, not checkout. Merchant views, JSON, CSV, overlap Markdown, leftover print, winning merchant copy, winning fulfillment copy, and remaining-capacity copy still receive aggregates, counts, merchant labels, or fulfillment modes only. Organizer leftover copies are labeled organizer-private. Review packets from 1.4.0 and the 1.4.1-1.4.29 review UI stay private and unsigned.

### Added

- Keyboard `Shift+F7` copies leftover-fill offer capacity through the leftover uncovered leftover-only capacity copy control, using one-line organizer-private Markdown. Honest empty none when leftover after the winner is missing. Ignored while typing. Distinct prefix from leftover uncovered leftover-only allocated, leftover uncovered leftover-only headroom, leftover uncovered leftover-only remaining, leftover uncovered leftover-only minimum, leftover uncovered leftover-only maximum, leftover uncovered leftover-only count, leftover uncovered remaining, leftover uncovered maximum, leftover uncovered minimum, leftover uncovered count, leftover-fill remaining, leftover-fill maximum, leftover unspent item headroom, leftover unit price, and leftover-only allocated units even when the number matches. Shift is handled before unshifted `F7` leftover-only count copy. The leftover uncovered leftover-only allocated button stays on screen without that shortcut.
- Keyboard `Shift+F8` jumps to the leftover uncovered leftover-only capacity copy control, or the leftover heading if that control is missing. Does not copy. Ignored while typing. Distinct from unshifted `F8` leftover uncovered leftover-only count jump and leftover uncovered leftover-only allocated jump.
- Keyboard `Shift+F9` jumps to hide last leftover-only buyer (`hide-last-leftover-only-buyer`), or the buyer list if that control is missing. Ignored while typing. Distinct from unshifted `F9` and `Shift+F12` hide first uncovered leftover buyer. `ArrowUp` still jumps to hide last leftover-only buyer.
- Triathlon carnival lunch (synthetic) preset after Surf carnival lunch. Winner Court-side Triathlon Delivery. Leftover Hall Triathlon Pickup with pickup minimum 23, unit price 18, and capacity 46. Leftover uncovered leftover-only allocated on this room is 24 leftover-only units. Leftover uncovered leftover-only headroom is 22. Leftover uncovered leftover-only capacity reports 46, not 22. Distinct from surf leftover minimum 22, unit price 17, capacity 44, allocated 23, and headroom 21. Soccer 11 through surf 22 stay. Synthetic. Not live inventory.

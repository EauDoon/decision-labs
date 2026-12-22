# Review forecast performance across decisions

A buyer reviews two rounds of simulated procurement decisions. They need to know how many chosen forecasts have usable evidence, what fraction of those readings met the declared tolerance, and which cases still need follow-up. The workshop scorecard reads the existing journal and computes these quantities at a specific revision.

From the repository root, complete the [worked correction](OUTCOME_CORRECTIONS.md) in one POSIX shell, including its setup. Keep `t`, `ws` and `c`. The first-round quote forecast is within tolerance after a documented reinstatement. All examples use synthetic data.

## Add a second round to a copy

```sh
s="$t/scorecard-journal"
ws restore "$s" "$t/amended-backup.json"
ws scorecard "$s" > "$t/first-round.json"
ws reopen "$s" "Review the next simulated monthly quote."
ws forecast "$s" second-cost lower quote-p03 platform profit-slack 500 50 2027-03-01
ws forecast "$s" questioned-cost lower quote-p03 platform profit-slack 500 50 2027-03-01
ws forecast "$s" capacity lower quote-p03 platform capacity-slack 0 0 2027-03-01
ws forecast "$s" alternative-cost higher quote-p04 platform profit-slack 200 10 2027-03-01
ws decide "$s" lower facilitator "Retain the lower quote for the second simulation."
ws observe "$s" second-cost 2027-03-01 "$t/weaker-quote.json" "Second simulated cost sheet"
ws observe "$s" questioned-cost 2027-03-01 "$t/updated-quote.json" "Unconfirmed second source" > "$t/unconfirmed.json"
unconfirmed=$(receipt_revision "$t/unconfirmed.json")
ws withdraw "$s" questioned-cost "$unconfirmed" 2027-03-02 "The second source belongs to a different simulated quote."
ws missing "$s" capacity 2027-03-01 "The synthetic capacity export is still missing."
ws scorecard "$s" > "$t/scorecard.json"
```

## Read the denominators and find the evidence

```sh
node --input-type=commonjs - "$t/scorecard.json" <<'JS'
const assert = require('node:assert/strict');
const card = require(process.argv[2]);
const s = card.summary;
console.table([s.coverage, s.withinAmongMeasured, s.withinAmongSelected]);
assert.deepEqual([s.selected, s.measured, s.within, s.outside, s.missing, s.withdrawn, s.notSelected], [4, 2, 1, 1, 1, 1, 1]);
for (const {round, owner, summary} of card.rounds) console.log(round, owner, summary.coverage);
console.table(card.forecasts.map(({id, status, due, packetRevision, reviewRevision}) =>
  ({id, status, due, packetRevision, reviewRevision})));
JS
packet_rev=$(node -p 'require(process.argv[1]).forecasts.find(f => f.id === "second-cost").packetRevision' "$t/scorecard.json")
ws review-packet "$s" second-cost "$packet_rev" > "$t/scorecard-native.json"
node scripts/casebook.mjs pack checked="$t/scorecard-native.json" > "$t/scorecard-book.json"
node scripts/casebook.mjs verify "$t/scorecard-book.json"
```

| Quantity | Numerator | Denominator | Result |
| --- | ---: | ---: | ---: |
| Coverage | 2 measured | 4 chosen forecasts | 50% |
| Within tolerance among measured | 1 within | 2 measured | 50% |
| Within tolerance among all selected | 1 within | 4 chosen forecasts | 25% |

To see which way forecasts missed, read `belowTolerance` and `aboveTolerance` in the overall, round and metric summaries. Together they equal `outside`. For a forecast of 100 with tolerance 5, readings of 90 and 110 count as one miss on each side. Readings of 95 and 105 both count as within tolerance. Corrections replace the previous reading at the selected revision, and withdrawn readings count on neither side.

The second round contributes a numeric miss, a withdrawal and a missing submission. The rejected alternative is counted under `notSelected`. A forecast in a round awaiting its decision is counted under `proposed`. Both are outside the selected denominator. All selected forecasts enter it, including those with future due dates. A scorecard does not infer overdue status from the current clock.

## Reproduce what the owner knew

```sh
first_cutoff=$(node -p 'require(process.argv[1]).revision' "$t/first-round.json")
ws scorecard "$s" "$first_cutoff" > "$t/first-round-later.json"
cmp "$t/first-round.json" "$t/first-round-later.json"
ws backup "$s" > "$t/scorecard-backup.json"
ws restore "$t/scorecard-copy" "$t/scorecard-backup.json"
ws scorecard "$t/scorecard-copy" > "$t/scorecard-restored.json"
cmp "$t/scorecard.json" "$t/scorecard-restored.json"
```

`scorecard DIR [REVISION]` uses journal order. Each forecast contributes exactly once at its then-current verdict. A correction filed in a later round updates the originating round in the current scorecard. The earlier cutoff remains reproducible. A withdrawn result has a review receipt and an original numeric receipt, with no active packet. A native null keeps a replayable packet and counts as unavailable. Zero is a measured reading. Requests with an empty denominator return `ratio: null`; counts always retain the numerator and denominator.

Each native group identifies the workbench, tool, row ID, metric, currency and unit. For example, capacity and volume both use transactions/month and have different groups. Numeric deviations stay on their individual rows in their native units, including percentage points for percentage differences. The cross-round rates count declared tolerance hits, so a change in target, tolerance, or forecast mix can change them. `amended` counts forecasts with any correction or withdrawal after numerical closure. `reversed` counts current numeric verdicts differing from the first numeric verdict. These counts describe the forecasts someone actually committed, including multiple forecasts tied to the same model evidence.

Existing workshop journals and backups can be opened directly. The scorecard is a read-only catalog 2.5 feature; the journal format is unchanged.

For an actionable list of due and overdue evidence on a specified day, follow the [dated reconciliation](FORECAST_RECONCILIATION.md) example.

## Check repeated inputs and changed verdicts

Use `sharedInputs` to see which measured forecasts currently rely on the
same native input in the same workbench and tool. Each group gives at least
two forecast IDs and the packet revisions to use with `review-packet`.
A measured zero counts. Withdrawals and unavailable readings do not.
Shared inputs can support different metrics and do not prove a common
source or independent observations. All forecasts still count individually.

Read `verdictChanges` in revision order to find amendments that changed
a verdict, including withdrawals and reinstatements. A miss corrected
back to a hit can leave `reversed` at zero even after two changes. Use
the prior and replacement revisions with `reviews` to check what happened.
First filings and corrections that retain the same status stay out of this list.
Both views use the requested journal cutoff.

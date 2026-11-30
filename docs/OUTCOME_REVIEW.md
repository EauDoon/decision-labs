# Review a decision against an expectation recorded before the choice

The procurement example in the [threshold sweep](SWEEPS.md) asks which simulated quote preserves monthly profit headroom. That question ends in a choice. This guide follows the chosen option into a later review. It uses a dated native packet and a tolerance fixed before the decision.

**Setup.** From the repository root, run the first two shell blocks in the [threshold sweep guide](SWEEPS.md) in the same POSIX shell. Keep its private directory variable `t`. This provides `$t/plan.json` and the four native quote packets. The original reading for the 2,000 quote is 500 units/month. All dates and follow-up observations below are fictional.

## Commit the expectation before choosing

```sh
j="$t/outcome-journal"
ws() { node scripts/workshop.mjs "$@"; }
ws init "$j" "Which quote should we model next month?" facilitator
ws sweep "$j" "$t/plan.json"
ws option "$j" lower "2,000 monthly operating quote"
ws option "$j" higher "2,300 monthly operating quote"
ws criterion "$j" buffer 4 "Profit above the monthly floor"
ws rate "$j" lower buffer 4 "Meets the buffer" quote-p03
ws rate "$j" higher buffer 1 "Misses the buffer" quote-p04
ws forecast "$j" buffer-check lower quote-p03 platform profit-slack 500 50 2027-01-31
ws decide "$j" lower facilitator "Select the 2,000 quote in this model."
ws report "$j" > "$t/before-review.txt"
ws backup "$j" > "$t/at-choice.json"
ws restore "$t/disconfirming-journal" "$t/at-choice.json"
```

The forecast freezes the alternative, reference evidence alias, native row and metric, expected value, absolute tolerance and due date. The reference records the workbench, tool, currency, row label and input/result fingerprints. Only forecasts for the selected alternative become eligible. Forecasts on the other alternatives remain visible as `not-selected`.

## Record missing evidence and a later reading

The team has no updated operating quote on the due date. It can record that fact and keep the review open. For this demonstration, these two generated packets stand in for later user-supplied native exports.

```sh
ws missing "$j" buffer-check 2027-01-31 "The synthetic follow-up quote has not arrived."
ws reviews "$j" buffer-check
make_observation() {
  node --input-type=module - "$1" <<'JS'
import {clonePreset,createPartnershipReviewPacket} from './apps/partnership-breakpoint/src/model.js';
const scenario = clonePreset('balanced');
scenario.participants[0].fixedMonthlyCost = Number(process.argv[2]);
console.log(JSON.stringify(createPartnershipReviewPacket(scenario,'slack')));
JS
}
make_observation 2050 > "$t/updated-quote.json"
make_observation 2300 > "$t/weaker-quote.json"
ws observe "$j" buffer-check 2027-02-01 "$t/updated-quote.json" "Synthetic month-end quote A" > "$t/observation-receipt.json"
ws observe "$t/disconfirming-journal" buffer-check 2027-02-01 "$t/weaker-quote.json" "Synthetic month-end quote B"
ws reviews "$j" buffer-check
ws reviews "$t/disconfirming-journal" buffer-check
```

| Native reading | Expected | Absolute tolerance | Observed minus expected | Result |
| ---: | ---: | ---: | ---: | --- |
| 450 | 500 | 50 | -50 | Within tolerance, including equality |
| 200 | 500 | 50 | -300 | Outside tolerance |

The two branches share the exact same pre-decision commitment. A missing submission records a reason. A valid packet whose native measurement is null records `unavailable`. Both allow a later follow-up. A native zero is measured and closes the forecast. The first numeric observation closes it. If its evidence later needs correction, [file a replacement or withdrawal](OUTCOME_CORRECTIONS.md) against that revision.

## Recover the exact evidence

```sh
ws report "$j" > "$t/outcome.txt"
ws backup "$j" > "$t/outcome-backup.json"
ws restore "$t/outcome-copy" "$t/outcome-backup.json"
ws report "$t/outcome-copy" > "$t/outcome-restored.txt"
cmp "$t/outcome.txt" "$t/outcome-restored.txt"
rev=$(node -p 'require(process.argv[1]).revision' "$t/observation-receipt.json")
ws review-packet "$t/outcome-copy" buffer-check "$rev" > "$t/recovered-observation.json"
node scripts/casebook.mjs pack observed="$t/recovered-observation.json" > "$t/observation-book.json"
node scripts/casebook.mjs verify "$t/observation-book.json"
```

`reviews DIR` lists the forecasts and `reviews DIR ID` returns one. A native observation is located by forecast ID and journal revision. The original packet is in the journal, so export still works after the source file is moved. The report includes the source label, measurement, variance and fingerprints. Use `report DIR DECISION_REVISION` to recover what was known at the choice.

## Review rules

- Commit before the round's decision. Dated observations require the selected alternative and an observation date on or after the due date and the previous review entry. Entered dates describe the reviewer's account of events. Journal revisions establish local event order.
- Native replay checks the workbench, review tool, row, metric, currency, units and stored model results. Different native rows or units cannot supply an outcome. A change in a display label remains visible. Identical reference inputs are marked explicitly.
- Absolute tolerance includes both boundaries. Variance is observed minus expected in native units. For percentage readings, variance and tolerance use percentage points. Decimal boundary comparisons use the displayed finite readings. Expected values and tolerances must round-trip to the same decimal when stored. For example, `1.00` and `1e0` store 1, while `1.0000000000000001` fails instead of silently storing 1.
- A numeric outcome allows the selected round to reopen. Missing evidence alone leaves the round unassessed. Existing free-text outcomes can still reopen a round. An overdue numeric observation can complete the original selected forecast after the next round begins.
- The local journal is bounded to 64 forecasts, 512 total events and 32 MiB. Each observed packet is limited to 1 MiB. Source labels, dates and native evidence are private and unsigned. Model replay establishes internal consistency of declared data. It does not establish a real-world observation or verifier identity.

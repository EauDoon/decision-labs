# Compare two native scenarios

A paired experiment answers a specific question about a model input. The saved plan contains the baseline native packet, the exact values to change, a reason for each change, and a directional prediction. Running the plan rebuilds the variant with its own workbench model. Each result reports the original reading, the new reading and their difference in native units.

## Reproduce a cost experiment

Run these blocks in order from the repository root with Node 20+ and a POSIX shell. Use a new private directory for the generated evidence. Each line invokes a local process.

```sh
umask 077
trial=$(mktemp -d)
printf 'Experiment files: %s\n' "$trial"
node scripts/workshop-example.mjs > "$trial/source.json"
node scripts/casebook.mjs extract "$trial/source.json" split > "$trial/split.json"
node scripts/experiment.mjs inspect "$trial/split.json"
```

The balanced partnership participant `platform` starts with a fixed monthly cost of 1,800. The team predicts a fall in profit above its floor when that cost reaches 2,000. The assumption path addresses the participant inside the frozen baseline. The outcome uses the stable participant ID.

```sh
cat > "$trial/design.json" <<'JSON'
{
  "id": "fixed-cost",
  "question": "How much profit slack remains if the platform costs 2,000 per month?",
  "changes": [
    {"path": "/participants/0/fixedMonthlyCost", "from": 1800, "to": 2000, "reason": "Model a higher monthly operating cost."}
  ],
  "prediction": {"metric": "profit-slack", "row": "platform", "direction": "decrease"}
}
JSON
node scripts/experiment.mjs plan "$trial/split.json" "$trial/design.json" > "$trial/plan.json"
node scripts/experiment.mjs run "$trial/plan.json" > "$trial/result.json"
node scripts/experiment.mjs book "$trial/plan.json" > "$trial/paired.json"
node scripts/casebook.mjs verify "$trial/paired.json"
```

Read `result.json` for both input fingerprints, the changes and the measured deltas. Platform profit slack moves from 700 to 500 declared currency units per month. The delta is -200, so the prediction matched. The two replayable evidence aliases are `fixed-cost-base` and `fixed-cost-variant`. The other rows preserve their own units.

## Inspect the effect of each change

Run `node scripts/experiment.mjs isolate "$trial/plan.json"` to replay each
change alone against the original baseline. The output retains the combined
prediction, units and input fingerprints. Each row in `isolated` shows one
change, its individual reading and its delta from that same baseline.

For example, add a second change to the design above that raises
`/deal/monthlyVolume` from 100000 to 105000 and make a new plan. The
combined profit slack stays at 700. The cost edit alone produces 500
and the extra volume alone produces 900. These effects can interact in
other plans, so do not add the individual deltas to predict a joint result.

An `incompatible` change cannot stand alone in the native model, such as
one side of a paired share transfer. An `unavailable` delta means a valid
replay lacked a comparable measurement. Both return a null delta. A measured
zero is an observed unchanged result. Invalid plans fail before any analysis.

## Carry the result into a decision

```sh
j="$trial/journal"
ws() { node scripts/workshop.mjs "$@"; }
ws init "$j" "Which fixed cost should we plan around?" facilitator
ws --expect 1 experiment "$j" "$trial/plan.json"
ws option "$j" current "Keep the current terms"
ws option "$j" higher "Accept the higher cost"
ws criterion "$j" slack 4 "Monthly platform profit above the floor"
ws rate "$j" current slack 4 "More slack in the baseline" fixed-cost-base
ws rate "$j" higher slack 2 "The extra cost reduces slack by 200" fixed-cost-variant
ws decide "$j" current facilitator "Keep the original terms for this scenario."
ws report "$j" > "$trial/decision.txt"
ws backup "$j" > "$trial/backup.json"
ws restore "$trial/recovered" "$trial/backup.json"
ws report "$trial/recovered" > "$trial/recovered.txt"
cmp "$trial/decision.txt" "$trial/recovered.txt"
```

The report keeps the input changes, measured outcome, prediction and model evidence alongside the separately entered reviewer scores and decision. Rerun the plan in a new process at any time. Use a fresh experiment ID when revising a design for the same workshop. An alias collision rejects the full attachment and preserves the current revision.

## Measurement contracts

| Workbench review | Row identity | Native measurements |
| --- | --- | --- |
| Partnership Breakpoint `slack` | Participant ID | Profit slack in the scenario currency/month, commitment and capacity slack in transactions/month |
| Common Cart `coverage` | Buyer ID | Requested units and number of eligible offers allocating that buyer |
| Smallest Agreement `margin` | `package`, the solution selected under each set of assumptions | Approval, threshold, margin and change cost. A delta between two percentage readings is expressed in percentage points. |
| Weekend Gap `days` | Lowercase modeled weekday | Modeled hours, arrived AUD, settled AUD, queue exposure in AUD-hours and peak queue in AUD |

Inspect a packet to see the exact metric IDs, row IDs and numeric input paths. Actor labels must identify a single native row within each individual packet. Comparisons require the same row IDs, workbench, tool and currency across both runs. Package labels identify which solver outcome was selected under each scenario. A blank numeric measurement produces an unavailable delta and verdict. Deltas use the underlying unrounded readings.

A design accepts 1 to 12 distinct existing numeric input paths, using JSON Pointer escaping. Each starting value must match exactly. The native workbench must accept the variant with exactly those changes. Plans preserve the private baseline scenario and raw review rows. Store them alongside private evidence. The model response describes the declared synthetic cases.

## Recover a workshop backup

New backups carry the event count and a SHA-256 fingerprint of the event stream. Restore verifies both before creating the target directory. This detects accidental edits and omitted events. The fingerprint is unsigned. Existing V2.0 backups still restore through full event replay and lack this extra integrity check. New plans can attach to an existing V2 workshop directory, and older native review packets and V1 casebooks remain usable with the original commands.

To vary one assumption over a grid and find sampled threshold crossings, use the [sweep guide](SWEEPS.md). New paired plans carry a fingerprint of the full baseline and design. Legacy plans remain readable.

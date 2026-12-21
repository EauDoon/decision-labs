# Find a decision threshold across native scenarios

A sweep varies one numeric input across 2 to 12 stated values. It reads one native measurement from each resulting scenario and checks it against an inclusive threshold. The result identifies adjacent sampled values where the condition changes. Each point has its own replayable evidence packet.

## Compare four operating quotes

Run these blocks in order from the repository root using Node 20+ and a POSIX shell. The built-in balanced partnership starts with a platform fixed cost of 1,800 per month. The decision owner wants profit to stay at least 500 declared currency units above the platform's monthly floor.

```sh
umask 077
t=$(mktemp -d)
printf 'Sweep files: %s\n' "$t"
node scripts/workshop-example.mjs > "$t/source.json"
node scripts/casebook.mjs extract "$t/source.json" split > "$t/baseline.json"
node scripts/experiment.mjs inspect "$t/baseline.json"
cat > "$t/design.json" <<'JSON'
{
  "id": "quote",
  "question": "Which tested operating quotes retain 500 units of monthly headroom?",
  "axis": {
    "path": "/participants/0/fixedMonthlyCost",
    "from": 1800,
    "values": [1600, 1800, 2000, 2300],
    "reason": "Compare four monthly fixed-cost quotes."
  },
  "target": {
    "metric": "profit-slack",
    "row": "platform",
    "operator": "at-least",
    "value": 500
  }
}
JSON
node scripts/sweep.mjs plan "$t/baseline.json" "$t/design.json" > "$t/plan.json"
node scripts/sweep.mjs run "$t/plan.json" > "$t/result.json"
```

| Monthly fixed cost | Profit above floor per month | Meets at least 500? | Evidence alias |
| ---: | ---: | --- | --- |
| 1,600 | 900 | Yes | `quote-p01` |
| 1,800 (baseline) | 700 | Yes | `quote-p02` |
| 2,000 | 500 | Yes | `quote-p03` |
| 2,300 | 200 | No | `quote-p04` |

The sweep leaves the acceptable range between sampled inputs 2,000 and 2,300. Export and verify either the full grid or just the two neighboring observations supporting that transition.

```sh
node scripts/sweep.mjs book "$t/plan.json" > "$t/grid.json"
node scripts/sweep.mjs crossing "$t/plan.json" 1 > "$t/crossing.json"
node scripts/casebook.mjs verify "$t/grid.json"
node scripts/casebook.mjs verify "$t/crossing.json"
```

## Record the choice and recover its evidence

```sh
j="$t/workshop"
ws() { node scripts/workshop.mjs "$@"; }
ws init "$j" "Which quote keeps the declared buffer?" facilitator
ws --expect 1 sweep "$j" "$t/plan.json"
ws option "$j" lower "Quote of 2,000 per month"
ws option "$j" higher "Quote of 2,300 per month"
ws criterion "$j" headroom 4 "Preserve the monthly buffer"
ws rate "$j" lower headroom 4 "The model reaches the required buffer." quote-p03
ws rate "$j" higher headroom 1 "The model misses the required buffer." quote-p04
ws decide "$j" lower facilitator "Use the 2,000 quote in this case."
ws report "$j" > "$t/decision.txt"
ws backup "$j" > "$t/backup.json"
ws restore "$t/copy" "$t/backup.json"
ws report "$t/copy" > "$t/recovered.txt"
cmp "$t/decision.txt" "$t/recovered.txt"
```

## Design and interpretation

- Use `experiment.mjs inspect` to identify the numeric scenario path, stable row ID, metric and unit. The four supported reviews are Partnership Breakpoint slack, Common Cart coverage, Smallest Agreement margin and Weekend Gap days.
- Choose increasing, distinct, finite values that include the exact baseline. Each point starts from that same baseline, changes one input and runs the native model. If any point fails validation or selects an absent row, the whole sweep fails. The journal records an attachment in one revision.
- `at-least` and `at-most` include equality. An unavailable native reading stays unavailable. A crossing connects adjacent measured points only. A nonmonotonic response can cross more than once. Neither an exact unsampled cutoff nor values outside the grid are inferred.
- Crossing numbers start at 1. Each crossing lists both evidence aliases, and every point records its input fingerprint and native row label. The label identifies the selected package if an agreement solver changes its choice.
- Save the plan, grid and report inside a private local directory. Plans and native packets contain raw case inputs. New sweep and paired plans contain an unsigned SHA-256 fingerprint covering the baseline and design. Reformatting JSON, including recursively sorting object keys, preserves it. Replay reconstructs the native packet from its original input snapshot and checks every field against the model. Editing an assumption, question or prediction requires creating a new plan. Older paired plans still replay without a design fingerprint. The fingerprint detects accidental edits and provides no proof of authorship or time of registration.

To review the chosen quote after the decision, follow the [prospective outcome review](OUTCOME_REVIEW.md).

## Find settings that meet several thresholds

Create 2 to 12 plans from the same baseline packet with different IDs, the
same axis path and the same sample values. Give each plan its own target.
For example, test monthly volumes of 90000, 100000, 110000 and 120000 on
the balanced partnership. Require platform profit slack of at least 500
in the first plan and distributor capacity slack of at least 10000 in the
second.

```sh
node scripts/sweep.mjs intersect margin.json capacity.json
```

Here `meetingValues` contains 100000 and 110000. Each point lists the
readings and evidence aliases in plan order. One miss rules out a value.
If no target misses but a reading is unavailable, the point is unavailable.
No judgment is made between samples. Different scenario snapshots or
grids require making compatible plans before comparing them.

For a setting that tolerates a move to either adjacent sample, check
`interiorValues`. The setting and both neighbors must meet every target.
The ends of the grid cannot qualify. A gap between samples is untested.

When no sample passes, `fewestChanges` lists the fully measured samples
that miss the fewest targets, including ties. Each listed threshold is
the reading that would just admit that sample for its target. Look up
the target ID for the unit and direction. These are independent previews.
They leave plans unchanged and make no assumptions about relative costs.
The list is empty if any sample passes or none is fully measured.

### Explain an empty intersection

If no value passes, look at `minimalConflicts`. Each group of plan IDs
rules out every sample by at least one measured miss. Remove any target
from that group and the remaining targets can no longer rule out every
sample. The report lists all such groups, shortest first.

For example, raise the profit floor to 1000 and the capacity floor to
20000. The profit test rules out 90000 and 100000, while the capacity
test rules out 110000 and 120000. The conflict contains both targets.
Adding another test that passes at all four volumes leaves the pair intact.

If capacity is unavailable instead, the two high volumes remain unresolved.
Both `meetingValues` and `minimalConflicts` are then empty. Check the missing
readings before revising a threshold. These findings apply only to the
sampled values.

## Change one threshold in a preview

Run `node scripts/sweep.mjs relax room profit.json room.json` with the
sweep ID you can change and all relevant plans. For the monthly volumes
above, require platform profit slack of at least 1000 and set the
distributor capacity threshold to 20000 in the plan named `room`.
No sample meets both. Lowering just the capacity threshold to 10000
admits 110000 orders per month. The report gives the new `threshold`,
absolute `change` in the target unit and all qualifying `sampleValues`.

The preview keeps every other target fixed. A sample needs a measured
reading for the chosen target and must meet every other target. If none
qualify, threshold and change are null. A zero change means the original
targets already work. No file is changed and no values are interpolated.

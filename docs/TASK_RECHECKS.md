# Measure again after a forecast investigation

The [transfer walkthrough](TASK_TRANSFERS.md) ends with Controller completing an invoice investigation at revision 35. The forecast had expected 500 units/month of headroom with an absolute tolerance of 50. Its native reading of 200 at revision 25 prompted the assignment. A reviewer now wants a fresh measurement from a later period while retaining the original forecast verdict.

Use the walkthrough's shell, temporary directory, `ws` command, and `make_observation` function. All dates, sources and amounts below are synthetic.

## Find open checks by reviewer

After scheduling a check, run `ws task-inbox "$w" 2027-04-02 Reviewer`.
The `rechecks` list follows the reviewer on the plan, independently of who
completed the task. It sorts by due date and task ID. Use `receipt` for the
next filing. A missing or unavailable reading keeps the item visible with
an updated receipt. A numeric reading, including zero, closes it. A withdrawal
or an unavailable replacement needs `correct-recheck` to reinstate it, as shown in the
[amendment guide](RECHECK_AMENDMENTS.md). Check `supersededEvidence` before
relying on a corrected or withdrawn forecast. Append a revision to inspect
an earlier inbox. The calendar date only measures lateness.

## Commit to a later check

```sh
w="$t/later-check"
ws restore "$w" "$t/transfer-backup.json"
ws rechecks "$w" > "$t/recheck-eligible.json"
node --input-type=commonjs - "$t/recheck-eligible.json" <<'JS'
const assert = require('node:assert/strict');
const row = require(process.argv[2]).tasks.find(r => r.id === 'invoice-check');
assert.deepEqual([row.status,row.receipt,row.owner,row.basis.forecastId,row.basis.observationRevision,row.basis.reading],
  ['eligible',35,'Controller','questioned-cost',25,200]);
JS
ws plan-recheck "$w" invoice-check 35 2027-03-12 2027-04-01 Reviewer \
  "Check next month's headroom against the original 500-unit expectation."
ws backup "$w" > "$t/recheck-plan.json"
ws recheck-missing "$w" invoice-check 36 2027-04-01 "No April quote has arrived."
ws reviews "$w" questioned-cost > "$t/forecast-before-recheck.json"
```

`rechecks` lists completed tasks assigned to a numerical forecast miss. The receipt on an eligible row identifies its completion. Choose a due date after the planning date. Each task supports one prospective check against its assigned observation and the original expectation. The journal knows the revision of a legacy completion. Its calendar date was never recorded.

## File the later native observation

```sh
make_observation 2050 > "$t/april-quote.json"
if ws recheck "$w" invoice-check 36 2027-04-02 "$t/april-quote.json" "Stale handoff."; then
  exit 1
fi
ws recheck "$w" invoice-check 37 2027-04-02 "$t/april-quote.json" "Synthetic April supplier quote."
ws rechecks "$w" > "$t/recheck-closed.json"
ws reviews "$w" questioned-cost > "$t/forecast-after-recheck.json"
cmp "$t/forecast-before-recheck.json" "$t/forecast-after-recheck.json"
node --input-type=commonjs - "$t/recheck-closed.json" <<'JS'
const assert = require('node:assert/strict');
const row = require(process.argv[2]).tasks.find(r => r.id === 'invoice-check');
const later = row.plan.history.at(-1);
assert.deepEqual([row.basis.reading,later.reading,later.delta,later.status,later.movement],
  [200,450,-50,'within-tolerance','closer']);
JS
```

The check targets the latest receipt on this task's recheck. It accepts evidence from the due date onward using the forecast's native workbench, tool, stable row, metric, unit and currency. A missing source or a native unavailable reading keeps the check open for a later filing. A measured zero is numerical evidence. The first numeric reading closes the check.

`movement` compares the absolute distances of the original and later readings from the committed expected value. A reading can be closer and still miss tolerance. An unchanged or farther distance can also be informative. The observed change alone does not establish that completing the task caused the change.

## Compare two counterexamples

Start two separate workshops at the same prospective plan, then file a different later native quote in each.

```sh
for cost in 2065 1700; do
  other="$t/recheck-cost-$cost"
  ws restore "$other" "$t/recheck-plan.json"
  make_observation "$cost" > "$t/recheck-cost-$cost.json"
  ws recheck "$other" invoice-check 36 2027-04-02 "$t/recheck-cost-$cost.json" "Synthetic April quote."
  ws rechecks "$other" > "$t/recheck-result-$cost.json"
done
node --input-type=commonjs - "$t/recheck-result-2065.json" "$t/recheck-result-1700.json" <<'JS'
const assert = require('node:assert/strict');
const result = path => require(path).tasks.find(t => t.id === 'invoice-check').plan.history.at(-1);
const a = result(process.argv[2]), b = result(process.argv[3]);
assert.deepEqual([a.reading,a.status,a.movement],[435,'outside-tolerance','closer']);
assert.deepEqual([b.reading,b.status,b.movement],[800,'outside-tolerance','same-distance']);
JS
```

## Recover the two measurements

```sh
ws backup "$w" > "$t/recheck-backup.json"
copy="$t/recheck-restored"
ws restore "$copy" "$t/recheck-backup.json"
ws rechecks "$copy" 35 > "$t/recheck-eligible-restored.json"
cmp "$t/recheck-eligible.json" "$t/recheck-eligible-restored.json"
ws rechecks "$copy" 38 > "$t/recheck-closed-restored.json"
cmp "$t/recheck-closed.json" "$t/recheck-closed-restored.json"
ws review-packet "$copy" questioned-cost 25 > "$t/recheck-original-native.json"
ws recheck-packet "$copy" invoice-check 38 > "$t/recheck-april-native.json"
cmp "$t/recheck-original-native.json" "$t/missed-packet.json"
cmp "$t/recheck-april-native.json" "$t/april-quote.json"
```

The basis always points to the forecast observation that prompted the assignment, even after a correction or withdrawal. Its `current` flag is evaluated at the requested journal revision. Missing filings have no packet. Both unavailable and numeric native filings can be exported by task ID and filing revision. Catalog 2.10 reads earlier workshop backups directly. Journals containing recheck events require a 2.10-capable reader.

When the evidence for an existing numerical recheck changes, [correct or withdraw that filing](RECHECK_AMENDMENTS.md).

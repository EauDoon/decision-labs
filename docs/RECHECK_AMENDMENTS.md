# Amend a closed recheck

The [post-completion recheck](TASK_RECHECKS.md) recorded an April 2 reading of 450 at revision 38. That reading met the forecast's 500 ± 50 range. Suppose the invoice was assigned to the wrong line and a reviewer obtains a corrected source for the **same April 2 measurement**. An amendment keeps that measurement date, identifies the superseded receipt, and records the filing date, reviewer and reason. It recomputes the verdict against the original expectation and compares distance with the original assigned miss of 200.

Run the recheck guide and its prerequisites from the repository root in one shell. Keep its synthetic `t` directory and `ws` function.

## Correct the reading

```sh
w="$t/amended-recheck"
ws restore "$w" "$t/recheck-backup.json"
ws report "$w" > "$t/recheck-report-38.txt"
ws reviews "$w" questioned-cost > "$t/recheck-forecast-original.json"
ws correct-recheck "$w" invoice-check 38 2027-04-04 Verifier \
  "$t/recheck-cost-2065.json" "April invoice allocation" "The original allocation missed a fixed cost."
ws rechecks "$w" > "$t/amendment-39.json"
node --input-type=commonjs - "$t/amendment-39.json" <<'JS'
const assert = require('node:assert/strict');
const row = require(process.argv[2]).tasks.find(r => r.id === 'invoice-check');
const h = row.plan.history.at(-1);
assert.deepEqual([row.basis.reading,h.originalReadingRevision,h.supersedesRevision,h.date,h.filingDate],
  [200,38,38,'2027-04-02','2027-04-04']);
assert.deepEqual([h.reading,h.delta,h.status,h.movement],[435,-65,'outside-tolerance','closer']);
JS
```

Use the latest receipt on the specific recheck. A second ordinarily filed measurement cannot replace the original reading. A corrected packet must replay in the same native workbench, tool, row, metric, currency and unit. A new source label on an identical packet cannot establish changed evidence.

## Withdraw disputed evidence and reinstate a verified source

```sh
ws withdraw-recheck "$w" invoice-check 39 2027-04-05 Verifier \
  "The supplier disputes attribution of that invoice line."
ws rechecks "$w" > "$t/amendment-40.json"
if ws correct-recheck "$w" invoice-check 39 2027-04-06 Verifier \
  "$t/april-quote.json" "Confirmed original quote" "This response used a stale receipt."; then
  exit 1
fi
ws correct-recheck "$w" invoice-check 40 2027-04-06 Verifier \
  "$t/april-quote.json" "Confirmed original quote" "The supplier reconciled the original allocation."
ws rechecks "$w" > "$t/amendment-41.json"
node --input-type=commonjs - "$t/amendment-40.json" "$t/amendment-41.json" <<'JS'
const assert = require('node:assert/strict');
const row = path => require(path).tasks.find(r => r.id === 'invoice-check');
const gone = row(process.argv[2]).plan.history.at(-1);
assert.equal(gone.status,'withdrawn');
assert.equal(Object.hasOwn(gone,'reading'),false);
const restored = row(process.argv[3]).plan.history.at(-1);
assert.deepEqual([restored.reading,restored.status,restored.originalReadingRevision,restored.supersedesRevision],
  [450,'within-tolerance',38,40]);
JS
ws reviews "$w" questioned-cost > "$t/recheck-forecast-final.json"
cmp "$t/recheck-forecast-original.json" "$t/recheck-forecast-final.json"
```

A withdrawal has a reason and no native packet. If a correction supplies a valid packet whose native reading is unavailable, its packet remains recoverable and its status is `unavailable`. In both cases, further evidence requires another explicit correction against the current amendment receipt. A numerical zero is assessed normally. The filing date must be on or after the previous filing. Revisions order same-day amendments. Reviewer names are local attributions.

## Recover the evidence and prior verdicts

```sh
ws backup "$w" > "$t/amendment-backup.json"
copy="$t/amendment-restored"
ws restore "$copy" "$t/amendment-backup.json"
ws report "$copy" 38 > "$t/amendment-original-report.txt"
cmp "$t/recheck-report-38.txt" "$t/amendment-original-report.txt"
for rev in 39 40 41; do
  ws rechecks "$copy" "$rev" > "$t/amendment-restored-$rev.json"
  cmp "$t/amendment-$rev.json" "$t/amendment-restored-$rev.json"
done
ws recheck-packet "$copy" invoice-check 38 > "$t/amendment-native-38.json"
ws recheck-packet "$copy" invoice-check 39 > "$t/amendment-native-39.json"
ws recheck-packet "$copy" invoice-check 41 > "$t/amendment-native-41.json"
cmp "$t/april-quote.json" "$t/amendment-native-38.json"
cmp "$t/recheck-cost-2065.json" "$t/amendment-native-39.json"
cmp "$t/april-quote.json" "$t/amendment-native-41.json"
ws review-packet "$copy" questioned-cost 25 > "$t/amendment-assigned-miss.json"
cmp "$t/missed-packet.json" "$t/amendment-assigned-miss.json"
```

Catalog 2.11 reads older journals and backups directly. A journal containing a recheck correction or withdrawal requires a 2.11-capable reader. Recheck amendments leave the original forecast, assigned observation, completed task, recheck plan and earlier receipts available at their original revisions.

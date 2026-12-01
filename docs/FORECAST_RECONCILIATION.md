# Reconcile evidence due on a review day

The [forecast scorecard](FORECAST_SCORECARD.md) closes its two-round example with four chosen forecasts. Two have numeric outcomes, one awaits a missing capacity submission, and one cost reading has been withdrawn. A facilitator now needs to know which evidence to collect on March 1 and March 2, and how to file each response against the correct forecast.

Complete the scorecard guide and its prerequisites from the repository root in one POSIX shell. The commands below use its synthetic journal, packets and shell functions. They work on a restored copy.

## Compare the two review days

```sh
j="$t/reconciliation-journal"
ws restore "$j" "$t/scorecard-backup.json"
ws reconcile "$j" 2027-03-01 > "$t/march-1.json"
ws reconcile "$j" 2027-03-02 > "$t/march-2.json"
node --input-type=commonjs - "$t/march-1.json" "$t/march-2.json" <<'JS'
const assert = require('node:assert/strict');
const [first, second] = process.argv.slice(2).map(file => require(file));
assert.deepEqual(first.queue.map(r => [r.id,r.status,r.timing]), [['capacity','missing','due-today']]);
assert.deepEqual(second.queue.map(r => [r.id,r.status,r.nextCommand,r.daysPastDue]), [
  ['capacity','missing','observe',1], ['questioned-cost','withdrawn','correct',1]
]);
console.table(second.queue.map(({id,owner,due,action,nextCommand,targetRevision}) =>
  ({id,owner,due,action,nextCommand,targetRevision})));
JS
```

March 1 has one item because the cost reading still stood on that day. The March 2 withdrawal brought it back into the queue. Numeric outcomes close the evidence request even when they miss the forecast. Completed forecasts and rejected alternatives stay outside the work list. The separate `upcoming` list contains open selected forecasts with a later due date.

## Compare the evidence and file a replacement

The questioned cost forecast used a native reference with 500 units/month of profit headroom. Its withdrawn observation had 450. Retrieve both packets using the queue's forecast and revision locators, and verify them with the casebook.

```sh
field_from_queue() {
  node -p 'require(process.argv[1]).queue.find(row => row.id === process.argv[2])[process.argv[3]]' "$t/march-2.json" "$1" "$2"
}
cutoff=$(node -p 'require(process.argv[1]).revision' "$t/march-2.json")
target=$(field_from_queue questioned-cost targetRevision)
previous=$(field_from_queue questioned-cost previousPacketRevision)
ws reference-packet "$j" questioned-cost "$cutoff" > "$t/forecast-reference.json"
ws review-packet "$j" questioned-cost "$previous" > "$t/withdrawn-observation.json"
node scripts/casebook.mjs pack reference="$t/forecast-reference.json" previous="$t/withdrawn-observation.json" > "$t/reconciliation-sources.json"
node scripts/casebook.mjs verify "$t/reconciliation-sources.json"
ws --expect "$cutoff" correct "$j" questioned-cost "$target" 2027-03-03 "$t/weaker-quote.json" \
  "Reconciled simulated quote" "The later cost sheet identifies the approved scenario."
ws reconcile "$j" 2027-03-03 > "$t/after-replacement.json"
node -e 'const c=require(process.argv[1]); require("node:assert/strict").deepEqual(c.queue.map(r=>r.id),["capacity"]); console.log(c.summary)' "$t/after-replacement.json"
```

The checked replacement reads 200, outside tolerance. Its evidence request is now complete. The capacity request remains overdue. A native null in an initial submission needs another `observe`; a null filed as a correction needs `correct` with its own amendment receipt. A withdrawal has no active packet. `previousPacketRevision` names the nearest earlier visible native submission, which can itself contain a null. Use `reviews DIR ID REVISION` for the full earlier history.

## Recover the earlier work list

```sh
ws backup "$j" > "$t/reconciled-backup.json"
copy="$t/reconciled-copy"
ws restore "$copy" "$t/reconciled-backup.json"
ws reconcile "$copy" 2027-03-02 "$cutoff" > "$t/recovered-queue.json"
cmp "$t/march-2.json" "$t/recovered-queue.json"
ws reference-packet "$copy" questioned-cost "$cutoff" > "$t/recovered-reference.json"
cmp "$t/forecast-reference.json" "$t/recovered-reference.json"
```

**Two cutoffs.** The revision specifies which commitments and decisions are known. Decisions have no calendar date in the journal. The supplied review day determines whether each commitment is due, and which observation or amendment filing dates are visible. A backdated filing added to a later revision can therefore change a past-day query at that later revision. To reproduce an earlier work list, save both its day and its revision. On the same day the last visible journal filing takes precedence.

**Handoff.** Rows sort by earliest due date, then originating round and forecast ID. Each names the original decision owner, option, native metric, frozen reference, and any current or prior packet. The supplied next command identifies the kind of submission required. Use the latest queue for a live journal edit, `--expect` for the journal revision, and the exact `targetRevision` for an amendment. Days use UTC calendar arithmetic, with zero days past due on the due date.

The reconciliation view and reference export are read-only in catalog 2.6. Existing journals and backups open directly. They use local modeled evidence, reviewer-supplied dates and unsigned source labels.

To file several replies together, [freeze a handoff, preview every answer and recover a single atomic receipt](REVIEW_INTAKE.md).

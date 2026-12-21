# Decide how to handle a forecast miss

The [review intake](REVIEW_INTAKE.md) closes two requests for evidence. Its cost reading of 200 units/month is below the precommitted 500 ± 50 range. The facilitator now needs a record of whether the team accepts that variance or assigns someone to investigate it. The evidence, decision and subsequent task each have a separate receipt.

From the repository root, complete the intake guide and its prerequisites in one POSIX shell. Keep its synthetic backup, `t`, `ws` and `make_observation` shell function. The commands below work on a restored copy.

## Locate the two outstanding misses

```sh
w="$t/exception-workshop"
ws restore "$w" "$t/batch-backup.json"
ws exceptions "$w" > "$t/open-misses.json"
node --input-type=commonjs - "$t/open-misses.json" <<'JS'
const assert = require('node:assert/strict');
const x = require(process.argv[2]);
console.table(x.cases.map(({id,observationRevision,expected,tolerance,reading,delta}) =>
  ({id,observationRevision,expected,tolerance,reading,delta})));
assert.deepEqual(x.cases.map(r => [r.id,r.observationRevision,r.reading,r.delta]), [
  ['second-cost',21,200,-300], ['questioned-cost',25,200,-300]
]);
JS
ws review-packet "$w" questioned-cost 25 > "$t/missed-packet.json"
cmp "$t/missed-packet.json" "$t/control-cost.json"
```

The two cost forecasts refer to separate commitments with the same measured value. The capacity result at shared intake revision 25 was exactly on target and has no exception. Use the forecast ID and the observation revision together when filing a disposition.

## Accept one miss and assign the other

```sh
ws --expect 25 accept-miss "$w" second-cost 21 2027-03-04 Facilitator \
  "The pilot can absorb this one-month variance."
ws --expect 26 assign-miss "$w" questioned-cost 25 2027-03-04 Facilitator \
  invoice-check Analyst 2027-03-08 "Reconcile the fixed cost against the simulated ledger." \
  "The disputed quote needs attribution before the next budget review."
ws exceptions "$w" > "$t/dispositions-at-27.json"
ws report "$w" > "$t/exception-report-at-27.txt"
node -e 'const s=require(process.argv[1]).summary; require("node:assert/strict").deepEqual([s.unreviewed,s.accepted,s.assigned,s.openTasks],[0,1,1,1])' "$t/dispositions-at-27.json"
```

The second command records the disposition and creates the ordinary workshop task `invoice-check` in a single revision. The task belongs to the forecast's originating round, even when someone files it during a later round. The reviewer is responsible for the disposition. The task owner is responsible for the assigned work. A used task ID or a second disposition for the same forecast and receipt is rejected before publication.

## Review revised evidence and complete the existing task

Suppose an amended fixed cost of 2,065 yields 435 units/month of headroom. The reading is now 65 below expectation and still misses the accepted range. The previous assignment remains open. The revised evidence needs its own disposition.

```sh
ws reopen "$w" "Start the next synthetic budget round."
make_observation 2065 > "$t/revised-cost.json"
ws correct "$w" questioned-cost 25 2027-03-05 "$t/revised-cost.json" \
  "Reconciled monthly cost sheet" "The corrected quote changes profit headroom."
ws exceptions "$w" > "$t/revised-misses.json"
node --input-type=commonjs - "$t/revised-misses.json" <<'JS'
const assert = require('node:assert/strict');
const x = require(process.argv[2]);
const miss = x.cases.find(r => r.id === 'questioned-cost');
const old = x.dispositions.find(r => r.taskId === 'invoice-check');
assert.deepEqual([miss.observationRevision,miss.reading,miss.dispositionRevision],[29,435,null]);
assert.deepEqual([old.basis.reading,old.basisCurrent,old.task.completion],[200,false,null]);
JS
ws complete "$w" invoice-check "Matched the revised invoice to the modeled fixed cost."
ws accept-miss "$w" questioned-cost 29 2027-03-06 Facilitator \
  "The remaining 65-unit variance is documented for the next budget."
ws exceptions "$w" > "$t/final-exceptions.json"
ws backup "$w" > "$t/exception-backup.json"
```

`cases` lists current numeric misses only. A native zero can be a miss if it falls outside its own committed tolerance. Missing, withdrawn, and unavailable evidence cannot establish a numeric miss. Each historic disposition retains the original source, reading, units, evidence fingerprints, reviewer and reason. The `basisCurrent` flag tells whether that exact measurement is still current. `openTasks` and `completedTasks` include all linked assignments, including ones attached to superseded evidence. Accepting a variance records the reviewer's judgment; the original forecast and evidence verdict remain intact.

Check `reopenedMisses` before filing another disposition. At revision 29
the revised reading of 435 is closer to 500 than the previously reviewed
200. The list compares unreviewed misses with the last disposition on the
same forecast. `changedSide` flags a crossing of the expected value even
when the distance stays the same. The old decision does not carry forward.

If you assign another investigation while the first is open, check
`overlappingInvestigations` for the current owners, deadlines and
observations behind each assignment. The group remains until fewer than
two tasks for that forecast are open, even if someone withdraws the
measurement. Coordinate with those owners before closing any task.

## Recover what the team knew

```sh
copy="$t/exception-restored"
ws restore "$copy" "$t/exception-backup.json"
ws exceptions "$copy" 27 > "$t/recovered-at-27.json"
cmp "$t/dispositions-at-27.json" "$t/recovered-at-27.json"
ws report "$copy" 27 > "$t/recovered-report-27.txt"
cmp "$t/exception-report-at-27.txt" "$t/recovered-report-27.txt"
ws exceptions "$copy" > "$t/recovered-exceptions.json"
cmp "$t/final-exceptions.json" "$t/recovered-exceptions.json"
ws review-packet "$copy" questioned-cost 25 > "$t/recovered-missed-packet.json"
cmp "$t/missed-packet.json" "$t/recovered-missed-packet.json"
```

A disposition requires a current outside-tolerance reading and the exact observation revision. The disposition date must reach the evidence filing date, including the correction date for an amended reading. An assignment due date must reach the disposition date. Two competing writers can file only one disposition for a given forecast and observation. Catalog 2.8 opens earlier workshop journals and backups directly. A journal containing a miss disposition needs a 2.8-capable reader. This guide records local synthetic decisions and assignments.

When responsibility for an open task changes, [record its proposed transfer and the recipient’s reply](TASK_TRANSFERS.md).

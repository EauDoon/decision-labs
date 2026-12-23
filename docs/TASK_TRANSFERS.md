# Transfer responsibility for an open commitment

The [forecast exception review](FORECAST_EXCEPTIONS.md) assigned an invoice investigation to Analyst after a synthetic budget forecast missed. A proposed transfer should leave someone responsible while the next owner considers it. The original evidence, assignment, offer and reply each have their own receipt.

Use the same shell and temporary directory as the exception review. These commands reconstruct its open revision 27 from the genuine intake backup and compare it to the saved assignment before trying a different course.

```sh
w="$t/transfer-workshop"
ws restore "$w" "$t/batch-backup.json"
ws accept-miss "$w" second-cost 21 2027-03-04 Facilitator \
  "The pilot can absorb this one-month variance."
ws assign-miss "$w" questioned-cost 25 2027-03-04 Facilitator \
  invoice-check Analyst 2027-03-08 "Reconcile the fixed cost against the simulated ledger." \
  "The disputed quote needs attribution before the next budget review."
ws exceptions "$w" > "$t/transfer-baseline.json"
cmp "$t/transfer-baseline.json" "$t/dispositions-at-27.json"
ws task-board "$w" 2027-03-08 > "$t/transfer-at-27.json"
```

## Check one person's commitments and incoming offers

Run `ws task-inbox "$w" 2027-03-08 Billing` after the offer below. Use the
exact owner or recipient label and quote names with spaces. Append a saved
revision to inspect an earlier state. The date measures lateness at that
revision.

- `owned` lists open commitments by binding due date. An offer awaiting a
  reply still belongs to its current owner, with the recipient in `offeredTo`.
- `outgoing` lists the offers you made that still await a reply. Check
  `to`, `proposedDue` and `daysOverdue` to see whose proposed deadline is
  closest or has passed. The list uses the proposed date for ordering and
  lateness. The commitment stays in `owned` under its current deadline.
  Use `offerRevision` with `cancel-offer` if you need to withdraw an offer.
- `incoming` sorts offers by proposed due date and calculates lateness
  against that proposed date. The current owner's due date remains in
  `currentDue`. Use `offerRevision` when replying with `answer-task`.

If the observation behind an open assignment was corrected or withdrawn,
both inboxes include `supersededEvidence`. Check the original
`observationRevision` and `currentOutcomeRevision` with `reviews` before
acting. The warning follows the assignment after a transfer. Earlier
revisions still show what was known then.

Accepting moves the task into the recipient's commitments. Declining or
cancelling removes the offer. Completion removes the task from all three lists.
Reading an inbox changes no ownership and sends no messages.

## Keep the current owner while an offer is pending

```sh
ws offer-task "$w" invoice-check 27 2027-03-06 Analyst Billing 2027-03-09 \
  "Billing can check the supplier line items."
ws reopen "$w" "Start the next synthetic budget round."
ws task-board "$w" 2027-03-08 > "$t/transfer-pending.json"
node --input-type=commonjs - "$t/transfer-pending.json" <<'JS'
const assert = require('node:assert/strict');
const board = require(process.argv[2]);
const row = board.tasks.find(t => t.id === 'invoice-check');
assert.deepEqual([board.revision,row.taskRevision,row.owner,row.due,row.status],
  [29,28,'Analyst','2027-03-08','due-today']);
assert.deepEqual([row.pendingOffer.to,row.pendingOffer.due],['Billing','2027-03-09']);
JS
ws answer-task "$w" invoice-check 28 2027-03-08 Billing decline "The shift has no invoice coverage."
ws offer-task "$w" invoice-check 30 2027-03-08 Analyst Controller 2027-03-09 \
  "Controller has the supplier schedule."
ws answer-task "$w" invoice-check 31 2027-03-11 Controller accept \
  "Taking the overdue reconciliation today."
ws task-board "$w" 2027-03-11 > "$t/transfer-accepted.json"
node --input-type=commonjs - "$t/transfer-accepted.json" <<'JS'
const assert = require('node:assert/strict');
const row = require(process.argv[2]).tasks.find(t => t.id === 'invoice-check');
assert.deepEqual([row.taskRevision,row.owner,row.due,row.daysOverdue],
  [32,'Controller','2027-03-09',2]);
assert.deepEqual(row.original,{owner:'Analyst',due:'2027-03-08'});
assert.deepEqual(row.source,{forecastId:'questioned-cost',observationRevision:25,dispositionRevision:27});
assert.deepEqual(row.history.map(e => e.kind),['created','offered','declined','offered','accepted']);
JS
```

The task receipt changes on an offer, reply, cancellation or completion. An unrelated journal entry can advance the workshop revision while the task receipt stays valid. Use the task's `taskRevision` for a new offer and its `pendingOffer.revision` for a reply. Global `--expect REVISION` is also available. The named owner and recipient are local attributions entered by the operator. Nobody is contacted and the CLI does not authenticate identities.

## Correct a mistaken offer and recover the evidence

```sh
ws offer-task "$w" invoice-check 32 2027-03-11 Controller "Night shift" 2027-03-12 \
  "Cover the final check."
ws cancel-offer "$w" invoice-check 33 2027-03-11 Controller \
  "The invoice belongs to the day shift."
if ws answer-task "$w" invoice-check 33 2027-03-12 "Night shift" accept "Obsolete reply."; then
  exit 1
fi
ws complete "$w" invoice-check "Matched the invoice to the simulated ledger."
ws backup "$w" > "$t/transfer-backup.json"
copy="$t/transfer-restored"
ws restore "$copy" "$t/transfer-backup.json"
ws task-board "$copy" 2027-03-08 27 > "$t/transfer-at-27-restored.json"
cmp "$t/transfer-at-27.json" "$t/transfer-at-27-restored.json"
ws task-board "$copy" 2027-03-08 29 > "$t/transfer-pending-restored.json"
cmp "$t/transfer-pending.json" "$t/transfer-pending-restored.json"
ws task-board "$copy" 2027-03-11 32 > "$t/transfer-accepted-restored.json"
cmp "$t/transfer-accepted.json" "$t/transfer-accepted-restored.json"
ws review-packet "$copy" questioned-cost 25 > "$t/transfer-origin.json"
cmp "$t/transfer-origin.json" "$t/missed-packet.json"
ws report "$copy" 27 > "$t/transfer-original-report.txt"
cmp "$t/transfer-original-report.txt" "$t/exception-report-at-27.txt"
ws task-board "$copy" 2027-03-12 > "$t/transfer-final.json"
node --input-type=commonjs - "$t/transfer-final.json" <<'JS'
const assert = require('node:assert/strict');
const board = require(process.argv[2]);
const row = board.tasks.find(t => t.id === 'invoice-check');
assert.deepEqual([board.revision,row.status,row.owner,row.daysOverdue,row.history.at(-1).date],
  [35,'completed','Controller',null,null]);
JS
```

## Read the board

`task-board DIRECTORY DAY [REVISION]` includes ordinary commitments and forecast-linked assignments, ordered by overdue, due today, upcoming, then completed. Each group sorts by binding deadline and task ID. The revision selects the journal snapshot. The day only measures the distance to the binding deadline in UTC calendar days. To reconstruct what was known on an earlier day, supply the journal revision from that day. Undated ordinary task creations and completion notes carry a null filing date.

An offer requires the current owner's name, a different recipient and a proposed deadline on or after the offer date. Names are case-sensitive. An offer may be accepted after its deadline, which makes the transferred task immediately overdue. One open offer is allowed per task. The current owner may cancel it with a reason. Completion during a pending offer closes it without changing the effective owner or deadline. The reply and cancellation dates must reach the offer date, and later offers must reach the last dated task event.

Catalog 2.9 reads earlier workshop journals and backups directly. A journal containing a transfer requires a 2.9-capable reader. The board preserves original task terms and, for a forecast assignment, the exact observation and disposition receipts even if the forecast is later corrected or withdrawn.

After a forecast-linked investigation closes, [schedule a later native recheck](TASK_RECHECKS.md).

## Check deadlines across the team

Run `ws task-load "$w" 2027-03-08` to compare each person's current
deadlines with the result if everyone accepted every pending offer.
Append a revision number to review an earlier journal snapshot.

Each row groups an exact owner label and due date. `current` counts open
tasks and unresolved rechecks assigned to that reviewer. `ifAllAccepted`
subtracts outgoing tasks from their current dates and adds incoming tasks
on their proposed dates. A row with zero current commitments can therefore
show a new deadline. Rechecks stay with the assigned reviewer. The counts
measure commitments, without estimating effort or capacity. The report
leaves every offer, assignment and deadline unchanged.

## Check a subset of offers

Copy the offer revisions from the inbox. For example, if offers 29 and 31
are pending, run `ws task-preview "$w" 2027-03-08 29 31` to see the effect
of accepting only those two. Compare `current`, `projected` and
`ifAllAccepted` by owner and date. The `receiving` and `releasing` lists
name the tasks that move in this preview. Other offers stay pending and
rechecks stay with their assigned reviewers.

A duplicate, closed or superseded offer revision invalidates the entire
preview. The date is for measuring deadlines. The preview reads the current
journal without answering any offer. Use `--expect REVISION` before the
command to require a specific current workshop revision.

## Check conflicts and trace what changed

Run `ws task-capacity "$w" 2027-03-08 1 29 31` to check offers 29 and
31 against one commitment per owner per due date. The limit can be zero.
Each conflict shows the excess count before and after the selected
transfers. Positive change adds pressure and negative change relieves it.
With two incoming tasks and one existing commitment on the same day,
the projected excess is two. Rechecks count toward the same limit.
These counts do not estimate hours or accept offers.

Run `ws task-diff "$w" 2027-03-11 27 32` to compare tasks at revisions 27
and 32 using a single calendar day for both sets of deadlines. Omit 32
to compare with the latest revision. Check the event sequence for offers
and responses between the snapshots. An offer alone keeps the original
owner and due date. New tasks have a null before value. The report
includes transfer reasons and completion notes, so review it before sharing.

## Review a deadline change

On both sides of a pending offer, `task-inbox` shows the binding deadline
in `currentDue`, `currentStatus` and `currentDaysOverdue`. The proposed
date has its own `status` and `daysOverdue`. A positive `deadlineShiftDays`
means an extension, a negative value means an acceleration and zero leaves
the date unchanged. A later proposed date can hide an overdue commitment
if you only read the proposed status. Acceptance ends the pending comparison.

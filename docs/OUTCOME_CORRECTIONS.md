# Correct a closed outcome

A simulated February 1 quote closed the chosen forecast at 450 units/month, inside the committed 500 ± 50 range. A reviewer later discovers that the evidence came from an earlier quote. This worked example files a replacement, withdraws it when its attribution is challenged, then records the checked original. The forecast, chosen alternative and observation date stay fixed throughout.

From the repository root, complete the [prospective outcome review](OUTCOME_REVIEW.md), including its setup, in one POSIX shell. Keep the same shell for the commands below. `$t/outcome-backup.json` is the sealed journal through revision 11. The source packets and dates are fictional.

## File a replacement against the current receipt

```sh
c="$t/correction-journal"
ws restore "$c" "$t/outcome-backup.json"
receipt_revision() { node -p 'require(process.argv[1]).revision' "$1"; }
original=$(receipt_revision "$t/observation-receipt.json")
ws correct "$c" buffer-check "$original" 2027-02-03 "$t/weaker-quote.json" \
  "February cost sheet B" "The initial cost came from an earlier quote." > "$t/correction.json"
replaced=$(receipt_revision "$t/correction.json")
ws reviews "$c" buffer-check "$original"
ws reviews "$c" buffer-check "$replaced"
ws report "$c" "$original" > "$t/original-cutoff.txt"
cmp "$t/original-cutoff.txt" "$t/outcome.txt"
```

The original reading is 450 with a delta of -50. The corrected reading is 200 with a delta of -300 and a verdict of `outside-tolerance`. Both entries describe February 1. The replacement records its filing date of February 3, its source, reason, and the revision it supersedes. Comparing the historical report with the original verifies what the reviewer saw before the change.

## Withdraw evidence and reinstate a checked reading

```sh
ws withdraw "$c" buffer-check "$replaced" 2027-02-04 \
  "The attribution of cost sheet B is disputed." > "$t/withdrawal.json"
withdrawn=$(receipt_revision "$t/withdrawal.json")
ws reviews "$c" buffer-check "$withdrawn"
ws correct "$c" buffer-check "$withdrawn" 2027-02-05 "$t/updated-quote.json" \
  "Reconciled February cost sheet A" "The ledger confirms A belongs to this simulated quote." > "$t/reinstated.json"
reinstated=$(receipt_revision "$t/reinstated.json")
ws reviews "$c" buffer-check "$reinstated"
```

| Journal revision in this example | Evidence for February 1 | Current verdict |
| --- | --- | --- |
| 11 | Original packet, 450 | Within tolerance |
| 12 | Replacement packet, 200 | Outside tolerance |
| 13 | Attribution disputed, no current packet | Withdrawn |
| 14 | Reinstated packet, 450 | Within tolerance |

A withdrawal retains its reason and earlier evidence. A packet with a native null records `unavailable` and retains the supplied packet. A numeric zero receives the same tolerance comparison as every other number. Once any numeric outcome closes the forecast, subsequent changes use `correct` or `withdraw` with that forecast's current outcome revision. Find it in `reviews DIR ID` as `currentOutcomeRevision`. A stale receipt fails even if both reviewers submit on the same date.

## Recover both sources from the amended backup

```sh
ws backup "$c" > "$t/amended-backup.json"
restored="$t/amended-copy"
ws restore "$restored" "$t/amended-backup.json"
ws report "$restored" "$original" > "$t/recovered-before.txt"
cmp "$t/outcome.txt" "$t/recovered-before.txt"
ws report "$c" > "$t/amended-report.txt"
ws report "$restored" > "$t/recovered-after.txt"
cmp "$t/amended-report.txt" "$t/recovered-after.txt"
ws review-packet "$restored" buffer-check "$original" > "$t/filed-original.json"
ws review-packet "$restored" buffer-check "$replaced" > "$t/filed-replacement.json"
node scripts/casebook.mjs pack original="$t/filed-original.json" replacement="$t/filed-replacement.json" > "$t/amendment-evidence.json"
node scripts/casebook.mjs verify "$t/amendment-evidence.json"
```

Each replacement must replay in the original native workbench, review, currency, row and unit. It needs a source label, a reason for superseding the current evidence and a filing date on or after the previous filing. An identical packet cannot replace itself. After a withdrawal the reviewer can explicitly reinstate an earlier packet. `review-packet DIR ID REVISION` retrieves the evidence for any original or replacement revision. Withdrawals have no packet.

Corrections can be filed against the original chosen forecast after the workshop opens a later round. If the only numeric outcome is withdrawn before reopening, record a supported outcome before opening the next round. For migrations from 2.3, open an existing journal or restore its backup directly. Readers of journals containing correction events need catalog 2.4 or newer. Replay verifies the declared model inputs and results. Dates, reasons and source labels are the reviewer’s local account.

To count outcomes across multiple decisions and trace each current verdict to its evidence, use the [forecast scorecard](FORECAST_SCORECARD.md).

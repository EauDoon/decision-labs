# Collect a review handoff and file all responses together

Two reviewers have answered the [March reconciliation](FORECAST_RECONCILIATION.md). One supplied a native capacity reading; the other corrected a withdrawn cost observation. They want one receipt showing what was filed, even if the submitting process loses its reply. A bad second answer should leave the first answer unfiled.

Complete the reconciliation walkthrough and its prerequisites from the repository root in one POSIX shell. Use its synthetic revision-24 backup, before the individual March 3 correction. Keep `t` and `ws`. Each new directory below starts from the same backup.

## Plan larger collections

After restoring the workshop below, run `ws handoff-plan "$batch" 2027-03-02`.
The read-only report groups due forecast IDs by the original decision owner,
keeping deadline order within each owner's list. Each batch has at most 16
IDs. A request with a newer filing than the selected day appears separately
in `laterFilings`. Inspect its `latestRevision` with `reviews` or choose a
more recent day. Upcoming requests stay off the plan.

Use one batch's IDs with `ws --expect REVISION handoff DIR YYYY-MM-DD ID...`,
substituting the plan's revision. Each intake changes the journal revision.
Run the plan again after each commit before preparing the next handoff.
Planning sends nothing and leaves the journal unchanged.

## Freeze the requests and collect the answers

```sh
batch="$t/batch-workshop"
control="$t/single-response-control"
ws restore "$batch" "$t/scorecard-backup.json"
ws restore "$control" "$t/scorecard-backup.json"
ws handoff "$batch" 2027-03-02 capacity questioned-cost > "$t/handoff.json"
node --input-type=module - "$t" <<'JS'
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {clonePreset,createPartnershipReviewPacket} from './apps/partnership-breakpoint/src/model.js';
const dir = process.argv[2];
const read = name => JSON.parse(readFileSync(join(dir,name),'utf8'));
const save = (name,value) => writeFileSync(join(dir,name),JSON.stringify(value));
const h = read('handoff.json');
const scenario = clonePreset('balanced');
scenario.participants[0].capacity = 100000;
const zero = createPartnershipReviewPacket(scenario,'slack');
save('capacity-packet.json',zero);
const date = '2027-03-03';
const sheet = {format:'decision-labs-review-responses/v1',handoffSha256:h.sha256,responses:[
  {id:'capacity',kind:'observe',date,source:'Declared capacity',packet:zero},
  {id:'questioned-cost',kind:'correct',date,source:'Replacement quote',reason:'Checked the fixed cost.',packet:read('weaker-quote.json')}
]};
save('answer-sheet.json',sheet);
sheet.responses[1].source = '';
save('incomplete-sheet.json',sheet);
JS
```

Choose 1 to 16 distinct forecast IDs that are due on the handoff day. The handoff binds the current event history, revision, date and selected requests. Selecting a historical projection with later filings already in the journal fails. The response document carries the handoff fingerprint and one answer per selected ID. Packet fields contain the native JSON export itself. No path or URL is followed from an answer sheet.

## Catch a bad answer, then apply the complete set

```sh
ws backup "$batch" > "$t/before-intake.json"
ws intake-check "$batch" "$t/handoff.json" "$t/incomplete-sheet.json" > "$t/per-item-errors.json"
node -e 'const p=require(process.argv[1]); require("node:assert/strict").deepEqual([p.valid,p.errors.map(e=>e.id)],[false,["questioned-cost"]]); console.log(p.errors)' "$t/per-item-errors.json"
if ws intake-apply "$batch" "$t/handoff.json" "$t/incomplete-sheet.json"; then exit 1; fi
ws backup "$batch" > "$t/after-rejection.json"
cmp "$t/before-intake.json" "$t/after-rejection.json"
ws intake-check "$batch" "$t/handoff.json" "$t/answer-sheet.json" > "$t/preview.json"
node -e 'if (require(process.argv[1]).valid !== true) process.exit(1)' "$t/preview.json"
ws intake-apply "$batch" "$t/handoff.json" "$t/answer-sheet.json" > "$t/intake.json"
node -e 'const r=require(process.argv[1]); console.table(r.items.map(({id,reading,status,packetRevision})=>({id,reading,status,packetRevision})))' "$t/intake.json"
```

A completed preview exits successfully and reports item-level validity in the JSON **`valid`** field. Gate submission on `valid === true`. Invalid envelopes, stale handoffs, malformed input files and journal-limit failures exit nonzero. Applying any invalid response set exits nonzero. A preview reserves no revision. An intervening write requires a fresh handoff and response confirmation.

| Forecast | Answer | Committed verdict | Packet receipt |
| --- | --- | --- | --- |
| capacity | Native 0 transactions/month | Within tolerance | capacity, 25 |
| questioned-cost | Native 200 units/month | Outside tolerance | questioned-cost, 25 |

The workshop publishes one journal record for the complete set. Forecast ID plus revision identifies each packet. Response order can differ from handoff order. `observe` accepts a packet and source; a forecast awaiting observation can also receive `missing` with a reason. A correction needs its packet, source and reason. The handoff supplies the exact superseded revision. Response dates must be on or after the handoff day.

## Compare individual submissions and recover the receipt

```sh
ws observe "$control" capacity 2027-03-03 "$t/capacity-packet.json" "Declared capacity"
ws correct "$control" questioned-cost 23 2027-03-03 "$t/weaker-quote.json" "Replacement quote" "Checked the fixed cost."
ws review-packet "$control" capacity 25 > "$t/control-capacity.json"
ws review-packet "$control" questioned-cost 26 > "$t/control-cost.json"
ws backup "$batch" > "$t/batch-backup.json"
recovered="$t/batch-restored"
ws restore "$recovered" "$t/batch-backup.json"
ws intake-receipt "$recovered" 25 > "$t/restored-receipt.json"
cmp "$t/intake.json" "$t/restored-receipt.json"
ws review-packet "$recovered" capacity 25 > "$t/batch-capacity.json"
ws review-packet "$recovered" questioned-cost 25 > "$t/batch-cost.json"
cmp "$t/control-capacity.json" "$t/batch-capacity.json"
cmp "$t/control-cost.json" "$t/batch-cost.json"
ws reconcile "$recovered" 2027-03-03 24 > "$t/prior-queue.json"
ws reconcile "$recovered" 2027-03-03 25 > "$t/filed-queue.json"
node -e 'const [a,b]=process.argv.slice(1).map(x=>require(x));require("node:assert/strict").deepEqual([a.queue.length,b.queue.length],[2,0])' "$t/prior-queue.json" "$t/filed-queue.json"
```

A lost success reply can be reconstructed with `intake-receipt DIR BASE_REVISION_PLUS_ONE`. Compare its handoff fingerprint and response fingerprint with the valid preview. Both fingerprints must match, including when two reviewers submit different answers against the same handoff. A retry of a consumed handoff is stale. Missing responses create a reason receipt without a packet. Subsequent corrections and intakes preserve earlier receipts. The handoff and response fingerprints detect content changes; the local workflow provides no signer identity.

Catalog 2.7 opens prior journals and backups directly. Journals containing an intake event need a 2.7-capable reader. The existing 512-revision and 32 MiB journal limits apply, with up to 1 MiB per embedded native packet and 17 MiB per response file. Keep handoffs and response files local alongside the journal.

For a numeric result outside the original tolerance, [review the miss and record its disposition](FORECAST_EXCEPTIONS.md).

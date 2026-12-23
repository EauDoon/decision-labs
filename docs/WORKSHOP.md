# Decide what to review next

A workshop keeps the question, cited evidence, competing choices, dissent and eventual outcome together. In this example a team has one review slot. In the Common Cart coffee preset, one of five buyer rows shows zero merchant options. In the Partnership Breakpoint balanced preset, all three participants currently hold, with different margins above their floors. Which case should get the slot?

## Build and inspect the evidence

Run these blocks in order from the repository root, using Node 20+ and a POSIX shell. The example creates both review packets with the workbenches' native models. Each invocation of the workshop CLI starts a new process. The directory printed below holds everything needed to resume later.

```sh
umask 077
work=$(mktemp -d)
printf 'Workshop files: %s\n' "$work"
journal="$work/workshop"
ws() { node scripts/workshop.mjs "$@"; }
node scripts/workshop-example.mjs > "$work/cases.json"
node scripts/casebook.mjs verify "$work/cases.json"
node scripts/casebook.mjs index "$work/cases.json"
ws init "$journal" "Which case gets the next review slot?" facilitator
ws --expect 1 import "$journal" "$work/cases.json"
```

To migrate your own V1 casebook, substitute its path in the import command. A V2 workshop replays all packets and retains the original scenarios, rows and aliases in its journal. The V1 file stays usable with the casebook CLI. Further imports need distinct aliases. To make a V1 book from individual native exports, see the [casebook guide](CASEBOOK.md).

To create and attach a measured baseline/variant pair, follow the [paired scenario guide](EXPERIMENTS.md).

## Compare the two choices

The team assigns each choice an urgency and a readiness score from 0 to 4. Positive weights express the importance of each criterion. These scores and rationales are illustrative judgments. Only the cited native rows are reproducible model output.

```sh
ws option "$journal" buyer "Review buyer coverage"
ws option "$journal" partner "Review partnership slack"
ws criterion "$journal" urgency 3 "How urgently does this case need review?"
ws criterion "$journal" readiness 1 "How readily can the reviewer investigate?"
ws rate "$journal" buyer urgency 4 "One synthetic buyer has no eligible merchant options" coffee
ws rate "$journal" buyer readiness 2 "The uncovered buyer needs a closer look at eligibility" coffee
ws rate "$journal" partner urgency 1 "All three participants currently hold" split
ws rate "$journal" partner readiness 4 "Three slack rows identify specific constraints to inspect" split
ws compare "$journal"
ws sensitivity "$journal"
ws weight-ranges "$journal"
```

Buyer coverage scores 14 of 16 weighted points and partnership slack scores 7. Removing urgency makes partnership slack the leader. Incomplete scorecards show the missing criteria and withhold ranks. Tied leaders share first place.

To replay the ranking and criterion removals as JSON after a reweight,
run `ws compare "$journal" 10` and `ws sensitivity "$journal" 10`.
Both commands default to the current revision.

Run `ws score-bounds "$journal" 9` to revisit the moment before the last
rating. Buyer already has 14 points. Partner can earn 3 to 7, even allowing
the missing readiness rating to range from 0 through 4. Omit the revision
to inspect the current workshop. The report lists each option's minimum,
maximum and missing criteria. `canLead` includes a possible tie,
`canLeadAlone` requires an outright win and `alwaysLeads` means at least a
tie for first in every completion. These bounds hold recorded scores and
weights fixed. They fill no cells and do not unlock a decision. Without two
options and a criterion the report has no rows.

Use `score-ranges DIR [REVISION]` to challenge a recorded rating. Each
alternative changes one score from 0 through 4, keeping every other score and
weight fixed. Compare its new total with `bestRivalPoints`. The `changed`
flag includes ties that add or drop a leader. An incomplete scorecard lists
the missing criteria and withholds alternatives. The journal stays unchanged.

Use `weight-ranges DIR [REVISION]` to see how far one criterion's weight
could change before a different option takes first place. In this example,
buyer coverage stays ahead for readiness weights 1 through 4. Partnership
slack takes the lead at 5 and keeps it through 100. Each range includes
both endpoints. A tie lists every leader, even when it lasts just one weight.

The command holds other weights and scores fixed and leaves the journal
unchanged. An incomplete comparison lists missing ratings and withholds
ranges. Omit the revision for the current round, or supply a saved revision
to revisit a choice after the scoring changes.

## Record the decision and revisit it

Run `node scripts/workshop.mjs ranking-diff DIR FROM_REVISION [TO_REVISION]` to
compare two saved rankings. Omitting the second revision compares against the
current journal head. Each option carries its points, possible points, missing
ratings and rank at both revisions. The report lists the scoring edits in journal
order. A newly added option has a null earlier row. If either comparison lacks
a complete scorecard, the change in leaders is unknown.

Check `leaderTransitions` for temporary changes between those endpoints.
Each row gives the revision and the leaders immediately after the scoring
edit, including ties. Adding an unrated criterion can interrupt the ranking.
That revision has `complete: false` and no leaders. The next complete
comparison appears when the last missing score arrives. Match the revision
to `scoringEdits` to see what changed. The endpoints can have the same
leader even if a different option led in between.

An open challenge blocks a decision. A decision requires complete ratings and an explicit override rationale if the team chooses a lower-ranked alternative. Each successful edit returns the new revision.

```sh
ws challenge "$journal" thin buyer "Does the zero apply to the whole market?"
ws resolve "$journal" thin "It applies only to the offers and constraints in this synthetic room"
ws decide "$journal" buyer facilitator "Investigate the uncovered buyer first"
ws report "$journal" 13 > "$work/decision.txt"
ws task "$journal" inspect reviewer 2026-12-07 "Inspect the uncovered row and eligible offers"
ws complete "$journal" inspect "Reviewed the synthetic buyer and offer constraints"
ws outcome "$journal" "The coverage question was reviewed; the partnership case still needs attention"
ws reopen "$journal" "Choose the next case with reviewer readiness weighted more heavily"
ws reweight "$journal" readiness 5
ws compare "$journal"
ws report "$journal" > "$work/current.txt"
```

The new weights put partnership slack first, 23 to 22 out of 32. The report for revision 13 retains the original evidence, weights and 14-to-7 decision. Reopening carries forward the case data and retains the previous round. The later weights only affect the current round's comparison.

## Back up and restore

```sh
ws backup "$journal" > "$work/backup.json"
ws compare-backup "$journal" "$work/backup.json"
ws restore "$work/restored" "$work/backup.json"
ws report "$work/restored" > "$work/restored.txt"
cmp "$work/current.txt" "$work/restored.txt"
```

To recover the earlier workshop separately, run
`ws backup "$journal" 10 > "$work/first-ranking.json"` with a fresh filename,
then `ws restore "$work/first-ranking" "$work/first-ranking.json"`.
The backup contains events through revision 10, including private evidence
recorded up to that point. Later events stay in the source workshop.
Omit the revision for the entire journal.

The current backup includes a revision count and event-stream checksum. Earlier V2.0 backups are accepted with full event replay.

Before restoring, run `compare-backup` against the journal you have. Both histories must replay successfully. The comparison reads the events in order and ignores the order of fields within each object. It prints revision counts and event types without the contents of the events.

| Relation | What to check |
| --- | --- |
| `identical` | Every event matches. |
| `workshop-ahead` | The live journal extends the backup. Save a new backup to a fresh file to keep the extra events. |
| `backup-ahead` | The backup extends the live journal. Restore to a new directory to inspect the extra events. |
| `diverged` | The histories disagree. Keep both copies and inspect the first difference before deciding which work to retain. |

For example, two copies might show revision 18 and the same ranking even though one accepted a task and the other declined it. Look for `sharedRevisions` of 17, `firstDifference` of 18 and `answer-task` under both `nextType` fields. Each `remaining` count includes all events after the common prefix. The command never combines the histories or chooses a winner.

A silent `cmp` confirms the restored report is byte-for-byte identical. Use a new output filename for each backup. Redirection overwrites existing files before the command runs. Both initialization and restoration require a new journal directory. After a restart, point `status`, `compare` or `report` at the same directory. If creation was interrupted before the first record committed, initialize or restore at a fresh path. After an interrupted edit, read `status` to see the last committed revision before retrying.

When two processes edit concurrently, only one can publish the same next revision. To condition an edit on the exact revision you reviewed, put `--expect REVISION` **before** the command, as in the import above. On a conflict, inspect the latest state and reconsider the edit.

## Storage limits and trust

- Use a private directory under a trusted parent on a local filesystem that supports hard links. Keep other files outside the managed journal. Up to 512 events and 32 MiB of journal records are supported.
- A workshop holds up to 64 distinct entries per evidence, alternative, criterion, challenge or commitment register. Each V1 import accepts up to 16 cases and 1 MiB per native packet.
- Journal and backup contents are unencrypted. Reports contain private decisions, judgments and evidence identifiers. Local owners and reviewer names are user-entered labels. Native replay and journal checksums detect inconsistent records but provide no proof of authorship, approval or protection against someone rewriting the data.

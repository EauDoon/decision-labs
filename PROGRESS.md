# Progress: decision-labs consolidation and depth session

> **Historical record (note added 2026-10-09).** This is the log of the
> 2026-09-12 consolidation and depth session, merged in PR #322 on
> 2026-09-19. It is not current status. The catalog copy controls, key
> bindings, `?` help and Esc handling it describes are no longer in the
> catalog, which is now a static page with no scripts or key handlers (see
> `tests/hub-page.test.mjs`). For current state, read the README, the root
> CHANGELOG.md and each app's CHANGELOG.md.

Started 2026-09-12. Branch: `improve/consolidation-and-depth-20260912`.

## Baseline (recorded, all green)

- Root `npm test`: hub 503 tests (502 pass, 1 skip) + apps 485/887/418/826, all pass.
- Root `npm run check`: green; every standalone.html current and deterministic.
- Node v26.7.0 local. Headless Chrome (Google Chrome Beta) available for driving pages.

## Diagnosis (why this session's direction)

~2,900 commits since 2026-09-08, mostly generated one-control-per-commit work:
- weekend-gap Gantt card: 23 gate-specific hide checkboxes (bound to Insert, PageUp,
  ArrowUp, Backspace, F2-F12...) plus 25 single-purpose copy buttons each paired with a
  hidden textarea fallback; ~40 global single-key bindings including punctuation.
- Hub catalog: ~40 first/last copy controls, ~90 key bindings (PageUp, Insert, F-keys,
  Shift+F-keys), a 55-entry What's new list of skip-copy features, and a README of
  1,139 lines documenting the key wall.
- Tests assert markup (a button exists) rather than outcomes, locking in the clutter.

## Completed this session

### 1. Weekend Gap 1.6.0 (commit 92a6d5e3)
- One Show hours select replaces the 23 per-gate hide checkboxes
  (any-closed / every-closed / any-open / weekend / weekday / queued).
  Model gains `GANTT_HOUR_FILTERS`, `ganttHourMatchesFilter`; SVG builder takes
  `{ hourFilter, gateFilter }`.
- Four gate hour evidence buttons replace the 25 first/last open-closed-hour copy
  buttons (`gateHourEvidenceToMarkdown`: first/last open and closed + counts per gate).
- Keydown trimmed to the ? list (Space, J, F, P, S, D, Q, G, H, M, A, T, K, Y, N, I,
  B, O, W, C, U, R, E, Esc). Browsers regain Find/F11/F12/Backspace/arrows/PageUp.
- Workspace schema: writes `ganttHourFilter`; import still accepts legacy
  `hide*GanttHours` flags and maps them (`legacyHourFilterFromKeys`). Invalid
  `ganttHourFilter` values rejected without touching the active workspace.
- app.js 3,222 -> ~2,050 lines; standalone rebuilt; 421/421 tests pass (258
  markup-mirror tests retired; outcome tests added for filter semantics, legacy
  mapping, evidence buttons, keyboard set, workspace round trip).

### 2. Hub catalog (commits 7b5c238c, 20000e01)
- ~40 copy controls + ~90 key bindings replaced by a coherent toolset: Copy intro /
  versions / jobs / How it works / Trust, keys 1-4, section focus keys h/m/n/w/k/t,
  last-launched l/o/x, print p, ? help, Esc close. What's new collapsed to 5 real
  entries. How-it-works and shortcut lists now match the printed contract.
- serve.mjs: 404 page keeps one copy tool per printed list; retired skip-copy
  accessors removed (1,983 -> ~360 lines); fixed an unterminated-string escape in
  the emitted inline script found by browser verification.
- index.html 3,868 -> ~820 lines; README 1,139 -> ~200 lines.
- Root tests rewritten to assert outcomes: every listed shortcut has a handler and
  every handled key is listed; banned browser keys unbound; 404 copy derives from
  printed content; PUBLIC_PATHS/CSP/host/method boundary preserved.

### 3. Partnership Breakpoint 1.6.0 (commit 2f627239)
- `calculatePartnership` returns `rankingDisagreement`: a deterministic comparison of
  the least-volume-headroom ranking and the first-relative-shock ranking, with honest
  reasons for agreement, disagreement, and unbounded cases. The First breakpoint panel
  prints "Not the least-headroom participant" plus the reason when they differ.
  Growth at a Cost preset demonstrates the disagreement; verified in-browser via a
  share link (note renders naming both participants, 0 resource requests).

### 4. The Smallest Agreement 1.5.34 (commit 319147f3)
- New tests cross-check `findSmallestAgreement` against an independent exhaustive
  brute-force reference on fixed small cases (thresholds, budgets, single clause,
  locked clause). Status and change cost agree everywhere; infeasible cases proven
  genuine; the already_passing / found / infeasible boundaries pinned. No model code
  changed; the standing evidence that the reported minimum is exact within the bound.

## Verification actually performed

- Root `npm test`: 37 (hub) + 485 + 887 + 418 + 421, all pass, 0 fail.
- Root `npm run check`: green; weekend-gap standalone current and deterministic;
  all four rebuilt where sources changed.
- Headless Chrome (CDP drive, zero deps):
  - hub: 4 cards, 6 copy buttons, copy fallbacks fill with printed content, ?
    opens and Esc closes help, 0 resource requests.
  - weekend-gap standalone: filter every-closed 13 -> 49 gantt rows and back;
    gate evidence copy yields first/last open/closed + counts; ?/Esc work;
    workspace persists `ganttHourFilter`; presets apply (Weekend Rush);
    0 resource requests; no console errors on any app or hub (served + file://).
- partnership/common-cart/smallest-agreement standalones: render, accept edits,
  review panels present, 0 resource requests, no console errors.
- partnership disagreement note verified in-browser on the Balanced (agreement)
  and Growth-at-a-Cost (disagreement, via share link) cases.
- file:// standalone operation verified via headless Chrome on all four apps.

## Depth campaign M1-M8 (2026-09-12, commits 9771384f-8fd880c9-db00eb1a)

Substantive capability milestones, one version bump each, all with model/UI/CLI/docs/tests and rebuilt standalones:

### M1. Partnership Breakpoint 1.7.0 (commit 9771384f)
- Multi-period commercial planning: cash lags, recovery/funding, review/CLI/brief/CSV.

### M2. Partnership Breakpoint 1.8.0 (commit 79473a79)
- Negotiation alternatives on a declared grid (fee levels, share modes, commitment relief, up to 3 capacity investments); grids above 120 rejected; apply flow with undo; CSV export.

### M3. Common Cart 1.5.0 (commit 402ebfc8)
- Bounded exact multi-merchant procurement planner (250k-node bound), reference agreement, privacy-safe merchant summary.

### M4. Common Cart 1.6.0 (commit 134744b3)
- Supplier contingency experiments, standard withdrawal set, organizer/merchant exports, review/CLI.

### M5. The Smallest Agreement 1.5.35 (commit 7ce28939)
- Explicit option relationships: requires/excludes/linked, validation, search integration, editor, reference tests.

### M6. The Smallest Agreement 1.6.0 (commit 0bcd8dc6)
- Negotiation rounds with immutable baselines, human notes/decision separation, workspace rounds, CLI rounds.

### M7. Weekend Gap 1.7.0 (commit 8fd880c9)
- Configurable horizons (24-336 whole hours, default 72 byte-identical) and calendar overrides (max 32, half-open ranges, later-wins-per-field, reject-don't-clamp). Fixed mid-verification: override editor escaping the scenario form (typing reset rows), focus loss on valid edits, invalid-range status messaging.
- Catalog/README versions bumped; hub whats-new pin test tracks the release.

### M8. Weekend Gap 1.8.0 (commit db00eb1a)
- Scheduled funding tranches (max 16) with cost accounting; costs never reduce reserve; planner deadline-scoped; comparisons list schedule changes; CLI `funding` command; CLI accepts dated schedule fields (previously rejected `calendarOverrides` files).
- Also fixed: review tools hardcoded to 72h (crashed below 72, rejected scheduled scenarios), comparison change lists omitting schedule keys, horizon-pinned labels and headings.
- Caught during verification: unconditional hourly cent-rounding of the reserve broke the planner's cent-exact recurrence; fixed to add-only-when-funded so no-tranche runs stay byte-identical.

## Final review M9 (2026-09-12)

- Root `npm test`: hub 37 (36 pass, 1 skip) + apps 523 + 917 + 448 + 454, all pass, 0 fail. Root `npm run check`: green; all standalones current.
- Headless Chrome (CDP drives, zero deps), served and `file://`: hub 4 version cards, all four standalones render with 0 resource requests and no console errors; 12-button click sweep plus an input edit on partnership/agreement/cart clean.
- Finding: Common Cart standalone was dead on load since M4 - `let contingencyRuns` sat after the load-time `refresh()` call, so every load died with a temporal-dead-zone ReferenceError. Cart tests only read app.js as text; nothing executed it. Fixed by moving the declaration above first use; verified in-browser (contingency experiment runs) and via a new executing regression test with a negative control.
- Gap closed: partnership, cart, and agreement had no test executing their app modules (only weekend-gap did). Each now has an `app-boots` test that evaluates the real module top-to-bottom in a stub DOM and fails on any load-time throw. Stubs are deliberately tolerant (unknown selectors yield generic nodes): they guard evaluation order, not behavior.
- file:// verified for all four standalones after the fix.

## Remaining limitations and next actions

1. Common Cart retains many hide-first/last filter controls and copy buttons
   (M3/M4 shipped around them). Same consolidation recipe applies.
2. Weekend-gap bottleneck card: reserve vs timing vs throughput distinction is
   documented but could get a dedicated constraint analysis card.
3. App-local keyboard sets in partnership/smallest-agreement still have some
   legacy single-letter bindings (checked by their own tests, unchanged).
4. Smallest-agreement outcome taxonomy is covered by copy-level alert text and
   now by reference tests; a dedicated status chip in the result header is an
   optional polish.
5. Boot-test stubs are tolerant by design: they catch load-time evaluation
   crashes, not behavioral regressions. Behavioral coverage still rests on
   model tests, markup tests, and browser drives.

## Next concrete action

Campaign complete on branch `improve/consolidation-and-depth-20260912`.
Suggested next work: Common Cart filter/copy consolidation (item 1), or merge
the branch after review.

## Decision workshop V2, November 30, 2026

Before this change, reviewers packed, replayed and compared exported evidence. They recorded the actual choice and follow-up elsewhere. The local workshop now carries that evidence into a human decision, preserves the reasoning at decision time, and reopens a later round with its original evidence intact.

| Milestone | Acceptance evidence |
| --- | --- |
| Durable workshop | Each CLI command starts a fresh process. Concurrent writes to the same revision produce a single winner. Process termination before and after publication preserves a complete readable revision. |
| Cross-workbench evidence import | All four packet formats replay through the V1 validator. A damaged packet rejects the complete import. |
| Alternatives register | The walkthrough creates two named alternatives, cites them by stable ID and rejects an unknown option. |
| Weighted rubric | Reviewers enter criteria and revisit their weights in a second round. A report at the original revision retains the original weights. |
| Evidence-backed assessments | Each rating records a rationale and one or more evidence aliases. Unknown and repeated references are rejected. A zero score remains distinct from a missing rating. |
| Complete comparison | The first four-workbench decision scores 8/12 versus 6/12. A missing cell prevents ranking. Tied options share a rank. |
| Sensitivity analysis | Removing delivery changes the leader. Removing timing preserves it. Removing the only criterion leaves the result unassessable. |
| Dissent and resolution | An open objection blocks decision capture until a reviewer records its resolution. |
| Recorded decision | A lower-ranked choice needs a written override. Owner, reason, revision and the contemporaneous ranking are retained. |
| Follow-up commitments | Assign a dated action and record its completion. Invalid calendar dates are rejected. |
| Retrospective review | A subsequent observation unlocks a new round. It can change assessments and criterion weights while keeping earlier decisions reviewable. |
| Decision reports and portable recovery | Render any historical revision. Restore a backup to a fresh directory and reproduce the report byte for byte. Reject a malformed history before creating the target. |

Reproduce the scenarios with `node --test tests/workshop-*.test.mjs` (POSIX shell), or run `npm test` on all supported platforms. The [worked guide](docs/WORKSHOP.md) follows two actual native packets from generation to a portable decision. Storage limits, recovery from interrupted initialization and local filesystem requirements are documented there.

## Paired scenario experiments, November 30, 2026

Starting at `d9ebb2c`, the published workshop guide restored its revision-18 report byte for byte. The 13 workshop process, report and journal tests passed before edits. A recovery probe removed the final event from an otherwise valid legacy backup. Restore accepted the shortened history at revision 17. New backups now verify the event count and fingerprint before creating a destination.

The second pass connects declared scenario changes to a model outcome a reviewer can cite. A plan freezes the baseline, proposed numeric changes, reasons and a prediction. Native replay returns the original and variant measurements, per-row unit-aware deltas and a matched, contradicted or unavailable verdict. Each workshop attachment publishes the pair and its experiment record together. Historical reports and portable restoration retain the measured evidence.

The [worked experiment](docs/EXPERIMENTS.md) reproduces a 200-unit/month reduction in partnership profit slack. The automated workflow covers all four native review contracts, competing predictions, unavailable capacity, ambiguous identities, altered packets, stale starting values, duplicate paths, malformed backups and legacy import. An independent CLI run raised fixed monthly cost from 1,800 to 2,211 and contradicted its prediction with a -411-unit/month result. A separate buyer quantity change returned +2 units. Both paired casebooks passed native verification.

## Native threshold sweeps, November 30, 2026

Starting at `803d2b0`, the published paired workflow verified its two native evidence packets, recorded the choice and restored the revision-8 report byte for byte. All nine paired/measurement tests passed before edits. Changing only the prediction in an existing 2.1 plan silently changed its replayed verdict. New plans now check the full baseline and design, while archived paired plans still replay.

The [threshold workflow](docs/SWEEPS.md) varies one assumption over a bounded grid and attaches both the measurements and their evidence to the decision. A four-point cost sweep returned 900, 700, 500 and 200 units/month; equality met the owner's 500-unit requirement. A seven-point native agreement sweep changed leader packages and crossed its margin threshold five times. Unavailable readings remain gaps. A separate five-quote run reproduced an inclusive at-most crossing from 1,800 to 1,964, verified both its five-packet book and two-packet bracket, and restored its decision report exactly.

A pre-merge test recursively alphabetized all keys in a sealed plan made from a retained 2.1 packet. Its fingerprint still matched, but native replay rejected the reordered scenario. The final implementation regenerates the native packet from its original input snapshot and requires every stored field to match, including the exact snapshot string, ordered rows and model output. The test covers paired and sweep plans across all four workbenches, byte-identical results and evidence books after reformatting, and rejection of altered inputs, results and array order.

## Prospective outcome review acceptance plan, November 30, 2026

The baseline is public main `1eae727`. Before editing, the [threshold sweep](docs/SWEEPS.md) produced profit headroom of 900, 700, 500 and 200 units/month for quotes 1,600 through 2,300. The crossing book verified both native packets at 2,000 and 2,300. The guide's restored revision-8 decision report matched the original byte for byte. All eight existing sweep tests passed.

The missing practitioner step is following up on a chosen option against a prediction committed before the decision. The existing journal records a free-text outcome. The proposed flow binds a dated expectation and absolute tolerance to the alternative, native case alias, row and metric. After a choice, a dated synthetic native observation or explicit missing-evidence record should leave the original commitment and historical report recoverable.

The acceptance case uses the 2,000 quote, expects 500 monthly units and sets a tolerance of 50. A reading of 450 must fall within tolerance; 200 must fall outside. A measured zero must remain distinct from missing evidence. A cross-contract or early observation, a post-decision forecast, or a change to the prior decision report would falsify the result. The method uses fresh CLI processes, strict native packet replay, revision checks and portable restoration against private synthetic fixtures.

The completed [outcome-review guide](docs/OUTCOME_REVIEW.md) identifies the planned input by case alias, row and metric, and the observed input by forecast ID and journal revision. Tests exercise all four native measurement contracts. Two branches of the same pre-decision journal gave 450 within tolerance and 200 outside. An independent capacity sequence recorded missing, then native null, then numeric zero; it reproduced the cutoff and final reports after restore. Further checks covered a rejected alternative, early and backdated observations, an original-round forecast followed up after reopening, exact decimal boundaries, a genuine near miss and retrieval after the input file was deleted.

Pre-merge review found that entering `1.0000000000000001` could silently store `1` and change an exact-match verdict. Forecast creation now compares the normalized decimal significand and exponent with the stored number's canonical representation. Both expected value and tolerance reject rounding and underflow before a revision can be published. Equivalent spellings such as `1.00`, `1e0` and `0.1` retain their declared values.

## Correcting a closed observation, final-round acceptance plan

Public main `f4fa05e` reproduced the [prospective review](docs/OUTCOME_REVIEW.md) before editing. Its journal recorded missing evidence at revision 10 and native headroom of 450 at revision 11 against 500 ± 50. A separate branch measured 200 outside tolerance. The restored report matched the original and the recovered observation passed native casebook verification. All five prospective-review tests passed. Attempting to record the corrected 200 reading on the closed 450 journal was rejected.

The practitioner needs to correct a bad source after closing a numerical review, including after reopening a later round. The proposed workflow appends a replacement that names the exact current forecast revision, source, reason and correction date. It retains the original observation date, forecast, choice, source packet and verdict. If no valid replacement is available, a withdrawal should explicitly reopen the evidence question; reinstatement must name that withdrawal.

The falsifiers are a 200 reading that still reports within tolerance, a changed original packet or historical report, a stale/cross-forecast target or backdated correction that advances the journal, and a withdrawal presented as a numeric result. Fresh CLI processes, the real synthetic native packets, independent casebook replay, forked backups and exact report comparisons will test the current outcome and both historical cutoffs.

## Closed outcome correction acceptance

The [worked amendment](docs/OUTCOME_CORRECTIONS.md) passed in fresh CLI processes. The original February 1 reading was 450 within tolerance at revision 11. The corrected cost yielded 200 outside at revision 12. Withdrawing it at 13 removed the active verdict, and a documented reinstatement at 14 restored 450 within tolerance. Casebook verification replayed both recovered native packets. The historical and current reports matched after backup and restore.

Two independent fixture runs checked different evidence. The unmodified 2.3 revision-11 report matched the amended journal's historical bytes (SHA-256 `500ee3a123818fc4c67461841b1e57e0879ed2e1257783090ce3bd9c43f18722`). A Smallest Agreement forecast of 70% ± 5 percentage points went from native 60% outside to 75% on the inclusive upper edge, then 45% outside. A withdrawal and reinstatement preserved seven report cutoffs and four packet exports. A second migration distinguished a genuine zero, a corrected null and a later reading of two.

Three new regression tests exercise revision-specific evidence, null and zero, two competing writers, bad provenance, invalid native packet contents, stale targets, and recovery across a reopened round. All eight outcome-review tests passed. The standalone examples use synthetic data and local Node processes.

## Forecast accountability across rounds, acceptance plan

On public main `5e1ba3b`, the complete correction guide reproduced the native headroom sequence 450, 200, withdrawal, and reinstated 450. Both recovered packets verified. All eight existing outcome tests passed. The journal could show each forecast's history. Comparing forecast performance across decisions required the practitioner to assemble their own denominator from individual reviews.

The new read-only scorecard will replay a chosen revision, count each forecast once at its then-current status, and reconcile coverage and tolerance hits to individual forecast/packet receipts. Separate totals for pending, missing, native unavailable and withdrawn evidence will make incomplete follow-up visible. Group by decision round and exact native metric identity. The acceptance fixture needs one hit, one miss, one missing and one withdrawn to produce measured coverage 2/4, measured hit fraction 1/2, and all-selected hit fraction 1/4. Future corrections or choices appearing in an older cutoff, a lost zero or a combined cross-unit error estimate would falsify the implementation.

## Forecast scorecard acceptance

The [two-round guide](docs/FORECAST_SCORECARD.md) expands the previous correction journal with a numeric miss, a withdrawn reading, a missing capacity submission and a rejected alternative. Its four selected forecasts produce 2/4 measured coverage, 1/2 hits among measured outcomes and 1/4 among all selected. The scorecard locates the native source for the miss. Historical and restored exports match byte for byte.

An independent reviewer compared 29 original and restored cutoffs, 153 individual forecast/cutoff rows and seven native metric identities. One fixture had three measured of seven chosen forecasts, two hits and one each awaiting, missing, unavailable and withdrawn. Following a later round and retrospective amendments, the counts were 3/8 measured, 2/3 hits among measured and 2/8 among all selected. AUD and SGD capacity groups stayed distinct. Two SGD profit forecasts in different rounds reconciled to the same metric group. Six native packets replayed, and five invalid cutoff attempts left the backup unchanged. A second review reproduced the unmodified 2.4 journal at each revision 8 through 14.

The scorecard reads journals without adding events. Its fractions describe the people and options represented in these synthetic forecasts. The repository's native models and the journal format retain their existing versions.

## Dated evidence reconciliation, acceptance plan

The public 2.5 journal at `f6fed6d` passed the published scorecard walkthrough and both scorecard tests before changes. Revision 24 held two measured forecasts, one missing and one withdrawn across four selected commitments. Historical and restored scorecards matched. Its totals could tell the facilitator that evidence was missing, but identifying which packets to collect on a particular day required interpreting every forecast's history manually.

The proposed reconciliation queue uses an explicit review date and journal revision. It will show which selected forecasts need attention, the original decision owner, how overdue the evidence is, which native packet the commitment used and whether the reviewer needs an initial observation or an amendment. As a falsifier, the same revision 24 should show one due missing-capacity item on March 1 and two overdue items on March 2 after the cost withdrawal. A measured zero, rejected alternative, or future filing in the due queue would fail acceptance. A correction naming the withdrawn revision should close the cost item while preserving the original queue, prior source and frozen reference across restore.

## Dated evidence reconciliation acceptance

The [dated evidence workflow](docs/FORECAST_RECONCILIATION.md) reproduced the March 1 missing capacity case and March 2 capacity/withdrawn cost pair in the genuine 2.5 journal. The cost forecast's reference and prior observation recovered separately and verified by native replay. Filing a new 200 reading closed that evidence request even though it fell outside tolerance. The restored earlier queue and original reference matched the pre-amendment bytes.

A separate Python ledger and calendar oracle checked 208 original/restored date-revision pairs, all 525 projected open rows and nine reference packets. The 2028 leap-day case distinguished initial nulls (observe) from corrected nulls (correct), same-day withdrawal and replacement, and a measured zero. Acting on an actual historical prefix closed the case. A stale target on the fully amended journal failed without a write. Six invalid dates and four invalid cutoffs left the backup unchanged. Another reviewer compared 40 date-revision pairs using the shipped scorecard journal, including a fourteen-day-overdue case.

Two CLI regression tests cover selecting work across rounds, obtaining evidence, filing an amendment, recovering old queues, distinct commands for two forms of unavailable evidence, due boundaries, stable ordering and misuse. All examples are local and synthetic. Existing journal and casebook formats continue to replay.

## Review handoff and intake, acceptance plan

Public main `99ab71e` reproduced the full dated queue guide and its two targeted regressions before editing. At revision 24 the March 2 queue had a missing capacity and a withdrawn cost. The guarded single correction advanced to revision 25 and left the capacity outstanding. The workflow required separate submissions for each outstanding forecast, allowing a valid first item to persist if the second failed.

The proposed handoff freezes named due requests, their revision, journal history and native correction receipts. Check all responses against this exact handoff, then commit the whole set as one revision. A read-only preview must identify each erroneous item. An independent sequential journal serves as the comparator for individual readings, verdicts and native packets. A bad second packet, stale same-revision branch, duplicate retry or racing submission must never create an incomplete or duplicate batch. A restored journal must reproduce the original pre-intake queue, the joint receipt and both forecast-specific evidence packets.

## Review intake acceptance

The [complete handoff example](docs/REVIEW_INTAKE.md) succeeded on a restored 2.6 journal. A deliberately incomplete second answer produced an item-level error and a byte-identical backup. The corrected sheet filed two native packets in revision 25, with capacity of zero within tolerance and headroom of 200 outside. Independent submissions used revisions 25 and 26. Both extracted packets were byte-identical to that control. The restored queue switched from two outstanding items to none at the single committed cutoff.

An independent fixture used three responses. A wrong-currency last packet left both earlier answers unfiled. The shuffled valid set recorded 0 within tolerance, 3 outside and a missing submission at revision 22. Three ordinary submissions at 22, 23 and 24 reproduced the same per-forecast results. A same-number journal with a different earlier note, a stale retry, missing/duplicate IDs and a backdated filing were refused. Exactly one of two competing writers committed. A second batch and later individual changes preserved the earlier missing receipt and both historical native packet lookups after restore.

The read-only preview explicitly exposes item validity and, when valid, the response fingerprint expected in the committed receipt. It checks the same journal revision, count, byte and nesting limits as publication. Workbench versions and native packet formats are unchanged. The examples use synthetic local evidence.

## Disposition of forecast misses, research plan

Before editing, public main `5def8a2` passed the published intake workflow and both focused intake tests. Its revision-25 receipt measured capacity 0 within tolerance and cost headroom 200 outside the precommitted 500 ± 50 range. The admissions matched separate ordinary submissions at 25 and 26; a rejected batch left the journal unchanged. Both evidence requests were complete. The workshop did not record whether a reviewer accepted the variance or assigned work on that particular measurement.

The new workflow will bind either a reasoned acceptance or an owned follow-up task to a forecast ID and its current missed numeric revision. A later correction that still misses requires a new decision about the revised evidence. The original assignment remains available after a withdrawal or a later round. Disposition filing and task creation must be atomic.

Falsifiers include accepting the other, within-tolerance forecast at the same intake revision, inheriting a disposition across corrections, losing an outstanding task when evidence changes, or changing state on a task-ID collision. Compare two current outcomes against their native packets and locked tolerances, compare linked task behavior with the normal task/complete workflow, and compare reports at every adjudication cutoff before and after restore.

## Forecast exception review acceptance

The [worked review](docs/FORECAST_EXCEPTIONS.md) uses the prior intake's original native packet and its separate ordinary-command comparator. Two different cost forecasts read 200 against 500 ± 50. Accepting the revision-21 observation and assigning a task against the revision-25 observation cleared the outstanding reviews. A corrected 435 reading required a new disposition. The earlier task remained open under its originating round until explicitly completed. The restored historic exception list, current exception list, revision-27 text report and original packet matched their originals byte for byte.

An independent synthetic fixture closed two misses in one revision in different native units. Native 700 AUD/month missed by 2; capacity 3 transactions/month missed by 7. Reviewers accepted the first and assigned the second. A revised 695 reading needed a fresh disposition. Withdrawal, reinstatement and a later decision round preserved the linked work. A separate oracle matched 26 original and restored journal cutoffs, 21 current miss rows and 28 historic disposition measurements, including input and result fingerprints. A competing acceptance and assignment produced one event, one adjudication and exactly its winning task. Stale evidence, duplicate reviews, invalid dates, used task IDs and a forged backup were refused.

The CLI regressions also checked that a measured zero can either miss or meet its own forecast, that a task remains closable after its evidence is withdrawn, and that a new assignment made in a later round retains its originating round. All examples use synthetic local evidence.

## Workshop 2.9 — agreed transfers of open work

- Baseline at `3d78c6dd207e98b61f92d4e3a6a65687cbedc84c`. Replayed the public forecast exception walkthrough through revision 31. The Analyst owned invoice-check from revision 27 until a completion note at 30. The original owner and deadline could never be transferred, even when the investigation moved to another round.
- Acceptance plan before implementation. Offer that specific task to a second named owner, check the original deadline while waiting, decline, reoffer, then accept after the proposed deadline. Independently derive the binding owner, due date and overdue days from the original task and answered offers. Competing replies must yield one receipt. Completion during a pending offer must keep the original terms.
- Falsifiers include a transfer on offer or decline, a stale or wrong recipient response that appends a revision, lost forecast evidence provenance, or different historical views after restoring a clean backup. Only synthetic local journals are used.

- Implemented `task-board`, `offer-task`, `answer-task` and `cancel-offer`. The [worked transfer](docs/TASK_TRANSFERS.md) replays the 2.8 assignment at 27, declines one offer, accepts another two days past its proposed due date, cancels a third and restores the completed commitment at revision 35. The source packet and original report matched byte for byte.
- A separate calendar and event ledger matched 294 date/revision boards on the original and restored journals, including 616 task rows and 1,316 historical transitions. Racing opposing replies produced one new event. The 2.8 reader reproduced the original 7,953-byte report and rejected a backup containing new events. The catalog version and deterministic workbench checks passed.

## Workshop 2.10 prospective checks after a completed assignment

- Before edits, the public 2.9 task-transfer walkthrough on `a60fa5943d4ff9e6ed4253d129f2d00f72d44071` ended with a restored, completed invoice-check at revision 35. Its assigned native reading of 200 missed the original 500 ± 50 range. A later scientific observation had no separate destination once the task was complete.
- Acceptance plan: schedule a date after completion of a miss-linked task, file absence or a native unavailable result if necessary, then measure a new observation without modifying the original forecast. Recover both native packets and historical cutoffs on a fresh restore.
- Comparator: use Python decimal arithmetic on the baseline and later native readings. A subsequent 435 is closer but outside, 450 is closer and within, and 800 remains equally far from 500 on the opposite side. Refuse wrong native identity, premature or stale filings and duplicate closure without advancing the journal.

- Implemented the recheck plan, response, history and native receipt commands. The worked guide recovered the original 200 and the later 450 after a missing filing. Separate restored plans yielded 435 outside/closer and 800 outside/same-distance. A stale receipt appended nothing. The original and later packet files each matched their recovered bytes.
- Tests exercised native unavailable followed by zero, a superseded assignment, conflicting concurrent final readings, malformed restore and foreign currency. Python Decimal independently matched 4,096 distance classifications including subnormal and overflowing differences. A genuine 2.9 reader produced four byte-identical pre-feature views and refused a new-event backup without creating its destination.

## Workshop 2.11 amendments to closed rechecks

- Baseline before edits: replayed the published 2.10 guides on `b6957089c1c3331ce95b095f7a78aecc9bc4a51e` into a new local workshop. An April 2 reading of 450 met the committed 500 ± 50 range at revision 38. An attempted replacement using the genuine 435 packet was refused because that recheck had closed.
- Acceptance plan: correct the original result to 435, withdraw it when its source is disputed, and reinstate the original 450 packet if confirmed. Track original measurement day, later filing days, reviewers, reasons and superseded receipts. Compare all readings with the original assigned observation of 200 using Python Decimal arithmetic.
- Falsifiers: a 435 result remains inside tolerance, a withdrawal counts as zero, a stale or cross-task filing appends an event, a corrected null can be overwritten by ordinary intake, or a fresh restore changes an original packet or historical report.

- The 2.11 guide reached revision 41, recovered the original assigned packet and the r38/r39/r41 recheck packets, and reproduced the r38 text report. A separately scripted Python Decimal ledger matched nine native filings, two withdrawals and twelve historical revision projections on a clean restore, including opposite-side/zero and exact-boundary readings. Four pre-amendment views matched the 2.10 reader byte for byte. That reader refused the new-event backup before creating a destination.
- The five recheck tests passed, including opposing concurrent amendments, corrected native nulls, cross-task targets, same-day reinstatement, stale receipts and semantic rejection of a malformed backup.

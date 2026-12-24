# Offline scenario analysis

Run commands from this app directory with Node.js 20 or later. No installation, browser, network, or account is required. The CLI reads exported scenario JSON and writes results to standard output. It never modifies input files. Use shell redirection to save results to a **different** path, since redirecting to an input path can truncate it before the command starts.

File inputs must use ordinary local paths. UNC/network paths, Windows device aliases and alternate data streams are rejected before opening. Opened descriptors must identify regular files; directories, devices and FIFOs are rejected. Nonblocking open is used where supported so a FIFO cannot wait for a writer. A dash remains the explicit route for bounded piped input. Mapped drives and filesystem links are governed by your operating system; the CLI does not certify the storage behind an ordinary path.

If the receiving process closes stdout or an output write fails, the CLI exits 1 and writes a JSON error to stderr without a runtime stack. Output may be incomplete in that case; rerun after repairing the destination.

```sh
npm run analyze -- summary scenario.json
node scripts/analyze.mjs summary scenario.json
node scripts/analyze.mjs summary - < scenario.json
```

Use the direct `node` command in pipelines to avoid npm's banner. A dash reads standard input. UTF-8 BOM files are accepted. A UTF-16 file is refused. Windows PowerShell 5.1 writes one when `>` saves a result, so use Command Prompt or PowerShell 7.4 or later there. Success exits 0; invalid arguments, unreadable files, malformed JSON and model validation errors exit 1, with a JSON `error` on standard error and no result on standard output. `--help` lists commands. `node scripts/analyze.mjs --version` prints `partnership-breakpoint` and the package version on one line; quote it in bug reports. Calculations reuse the browser model, including its tolerances and limits. JSON represents nonfinite calculated numbers as `null`; they are not zero. Results reflect declared assumptions, not likelihoods, forecasts, or financial advice.

`summary` returns the current participant ledger, aggregate economics, viability and first breakpoint. It validates the complete case first, including revenue shares and identifiers. A nonviable but valid scenario is a successful analysis, not an input error.

## Compound stress evidence

```sh
node scripts/analyze.mjs stress scenario.json
node scripts/analyze.mjs stress scenario.json --failed-only
node scripts/analyze.mjs stress scenario.json --csv --failed-only > failures.csv
```

Stress uses the saved settings, or the model's illustrative defaults if omitted. JSON keeps whole-grid `caseCount`, `passCount` and negotiation evidence even when `--failed-only` selects a subset of `scenarios`; `selectedCaseCount` names the subset size. CSV has one row per participant per selected case and uses the existing spreadsheet formula escaping. No failures yields an empty JSON subset or a header-only CSV. Counts describe tested combinations, not probabilities.

## Holding boundaries

```sh
node scripts/analyze.mjs solve scenario.json fee
node scripts/analyze.mjs solve scenario.json share participant-id
node scripts/analyze.mjs solve scenario.json volume participant-id
```

Use a participant's stable `id` from the scenario, not their display name. `fee` holds volume and shares fixed and finds the common fee floor. `share` finds one participant's minimum share while redistributing others' leftover proportionally; this can make another participant fail. `volume` finds that participant's minimum planned monthly volume within demand and capacity limits. These return the existing model's `possible` or `impossible` status and explanation. Impossibility is a valid result with exit 0; no proposal is applied or saved automatically. Capacity and commitment constraints remain visible.

## Multi-period commercial plan

```sh
node scripts/analyze.mjs plan scenario.json
node scripts/analyze.mjs plan scenario.json --csv
node scripts/analyze.mjs plan scenario.json --brief
```

`plan` evaluates the case's `plan` object: per-period profit and hold status, cumulative contribution, the first constrained period per participant, the recovery verdict, and the cash schedule with lags, receivables, payables, and the funding requirement. `--csv` writes the period ledger with separate P&L, total, cash, recovery, and funding sections. `--brief` writes the reproducible commercial brief with canonical inputs, the evaluated plan, and the monthly run-rate for comparison. A case without a plan fails closed with exit 1. Results describe declared inputs, not forecasts or funding commitments.

## Negotiation alternatives

```sh
node scripts/analyze.mjs alternatives scenario.json
node scripts/analyze.mjs alternatives scenario.json --csv
node scripts/analyze.mjs apply-alternative scenario.json alt-3
```

`alternatives` compares the declared grid of fee levels, share modes, commitment relief, and single capacity investments under identical assumptions, ranked by the stated objective. `--csv` writes one row per candidate with viability, stress holds, economics, and per-participant deltas against the current case, plus skipped grid points as memo rows. `apply-alternative` returns the case with one viable candidate's fee, shares, commitments, capacity, and fixed costs applied; it refuses failing candidates and unknown ids with exit 1. The ranking covers the declared grid only and is not an optimum over continuous terms.

## Compare saved negotiations

```sh
node scripts/analyze.mjs compare current.json first.json
node scripts/analyze.mjs compare current.json first.json second.json
```

Two-case output uses `current` and `imported`; three-case output uses `current`, `first` and `second`. Alignment uses stable participant IDs regardless of roster ordering. Missing participants remain `null` with `rosterMismatch`, never zero profit. At most one scenario may come from stdin. All currency labels must match, including omitted labels. The CLI performs no currency conversion, and matching labels do not certify compatible assumptions.

## Reproducible constraint review

```sh
node scripts/analyze.mjs review scenario.json interval > interval-review.json
node scripts/analyze.mjs replay interval-review.json
```

`review` emits the browser-compatible version 1 review packet: validated scenario, exact input snapshot and derived table. `--help` lists the model's available review IDs. `replay` recomputes the packet and rejects changed inputs, fields or result cells with exit 1. A successful replay returns the verified packet. This checks internal reproducibility, not authorship or real-world truth; a consistently regenerated replacement packet can still contain different assumptions. The model's packet-size limit remains in force.

## Inspect one stress case as a baseline

```sh
node scripts/analyze.mjs stress scenario.json
node scripts/analyze.mjs case scenario.json case-14 > stressed-scenario.json
node scripts/analyze.mjs summary stressed-scenario.json
```

Choose an ID from this scenario's current stress output. Extraction writes importable scenario inputs with that case's effective volume, fee and variable costs. The baseline volume shock is reset to zero so it is not applied twice. Saved stress settings remain, so a later `stress` command tests additional shocks around this new baseline. Unknown case IDs fail without output. The original file is unchanged.

## Export a tested revenue split

```sh
node scripts/analyze.mjs proposal scenario.json > proposed-scenario.json
node scripts/analyze.mjs stress proposed-scenario.json
```

The explicit `proposal` command uses the model's revalidated fixed-share proposal and exports a new browser-importable scenario. Other economics stay fixed. Operational breaches, insufficient revenue and precision failures produce exit 1 with no scenario. To inspect those causes first, run `stress`. A successful proposal means all discrete tested cases hold under the model; it does not establish counterparty acceptance or protection in untested conditions. For a synthetic feasible example, start with Balanced and set volume drop to 5%, with growth, fee drop and variable-cost rise all zero.

## Spreadsheet roster round trips

```sh
node scripts/analyze.mjs roster scenario.json > participants.csv
node scripts/analyze.mjs roster scenario.json edited-roster.tsv > revised-scenario.json
```

With one input, `roster` exports the existing import columns and escapes formula-like names. With a second file, it detects CSV or TSV, validates the whole replacement and emits a scenario with unchanged deal terms. The existing roster size, numeric and share validation applies. Invalid replacement produces no scenario. At most one input may be stdin. The exported CSV ends with an `id` column, so an unchanged export imports back with the same IDs and commercial-plan overrides or capacity investments that name a participant stay valid. Renaming a participant keeps its ID. A blank `id` cell, or a file without the column, generates the ID from the name as before. A duplicate or longer than 64 characters ID is rejected with its row. This is the same behavior as browser roster import.

## Remove labels before sharing

```sh
node scripts/analyze.mjs redact scenario.json > redacted-scenario.json
node scripts/analyze.mjs review redacted-scenario.json slack > redacted-review.json
```

Redaction removes the title and notes, replaces names with Participant 1 through N, and replaces IDs with `participant-1` through `participant-N`, including references in commercial-plan overrides and negotiation capacity investments. The browser's redacted JSON export produces the same document. Economics, currency, stress settings, commercial plans, negotiation explorations and display preferences remain. This is label removal, not anonymization: amounts or circumstances may still identify a deal, so review the output before sharing. Generate any review packets or CSV from the redacted scenario, since existing artifacts are not rewritten. Remapped IDs prevent reliable alignment with the original roster by ID; roster position is preserved. No file is uploaded or changed.

## Batch checks for repeatable reviews

```sh
node scripts/analyze.mjs batch first.json second.json
node scripts/analyze.mjs batch --require-hold first.json second.json
```

Batch calculates each scenario independently and returns compact economics, viability and first breakpoint in argument order. `inputIndex` is one-based and identifies the argument without copying local filesystem paths into the report. Monetary totals are per scenario, never summed across files or currencies. Input files are read separately, not as an atomic filesystem snapshot.

Unlike single-input commands, batch input failures are included alongside successful results on stdout. `invalidCount`, `analyzedCount` and `holdingCount` make completeness explicit. Any invalid input exits 1; otherwise `--require-hold` exits 2 if any current scenario fails, and 0 if all hold. Without that flag, valid nonholding scenarios exit 0 and `gatePassed` is null. Argument errors still use stderr with no report. At most one input may be stdin. The flag must precede inputs; prefix filenames beginning with `--` with `./`.

The hold gate checks current declared conditions only, not compound stress, future viability or commercial acceptance. Inspect `stress` separately for tested adverse cases. Fix invalid files and rerun the same command to recover; one bad input does not suppress the remaining analyses. All commands read at most 1 MiB plus one detection byte per input and reject oversized inputs before parsing. Roster import retains its stricter model limit. Inputs must be valid UTF-8. JSON object members must be unique within each object, including names spelled with equivalent Unicode escapes. Ambiguous duplicate members are rejected before calculations or packet replay; repeated keys in separate participant objects remain valid.

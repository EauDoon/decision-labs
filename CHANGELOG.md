# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

The catalog version names a release of all four workbenches together. Each
workbench keeps its own version and detailed notes in `apps/<id>/CHANGELOG.md`.

## [Unreleased]

### Added

- The README links the hosted catalog at https://eaudoon.github.io/decision-labs/.

### Fixed

- Links on the hosted 404 page pointed outside the catalog. They now open the catalog and the four workbenches there, and still work through the local launcher.
- The casebook, sweep, experiment and workshop commands, and the analyst CLI of each workbench, now say why they refuse a file saved with `>` in Windows PowerShell 5.1 (it is UTF-16) and how to make one they can read.
- Weekend Gap 1.10.1 finds a payout more than seven days away when the horizon is longer than a week.

## [2.28.0] - 2026-12-23

### Added

- The Smallest Agreement 1.10.0 adds downside margins for uncertain scores, a chart of what broader agreement would cost, and the lowest passing cost when a budget blocks every package.

### Fixed

- The Smallest Agreement gives the same recommendation for every option order, shows small costs without rounding them to zero, and keeps large exports under its import limit.

## [2.27.0] - 2026-12-23

### Added

- Common Cart 1.13.0 plans a group purchase inside a budget, a minimum number of units or buyers, a maximum number of offers and a list of buyers who must be included. When no plan fits, it says which single limit to change.
- Common Cart compares two plans buyer by buyer and opens files from its earlier standalone edition.

### Changed

- Common Cart's multi-merchant plan proves the best answer for many rooms that used to stop at the search bound.

## [2.26.0] - 2026-12-23

### Added

- Test how individual score revisions change the leaders and show binding deadline risk on pending offers.
- Check deadline conflicts before accepting transfers and compare task histories at two revisions.
- Check required review tools separately for each casebook input.
- Replay each experiment change alone against the original scenario.
- Find the smallest change to a named sweep threshold that admits a tested sample.
- Preview deadline load for selected pending transfers before answering offers.
- The catalog page shows a worked case and one result from each workbench. `npm run previews` draws them from the shipped models, and the checks fail if a model changes and the page does not.
- The browser check opens every menu at four window widths and confirms that no tour covers the first result.

### Changed

- All four workbenches put the answer first and move filters, copy tools and evidence tables into menus and panels. Partnership Breakpoint 1.10.0, Common Cart 1.12.0, The Smallest Agreement 1.9.0 and Weekend Gap 1.10.0 list their changes.
- Each catalog card links to its workbench's model notes. The 404 and architecture pages share the catalog's colors and type.
- The README links to each single-file tool, and the workbench READMEs are short guides. Their earlier reference text is in each `RELEASE_NOTES.md`.

### Fixed

- Common Cart's printed one-pager showed the names of unserved buyers.
- Weekend Gap drew a baseline with a different horizon on the wrong hours.
- Workflow comments no longer say the Weekend Gap tests take ten minutes. They take about one.

## [2.25.0] - 2026-12-19

### Added

- Identify which threshold combinations rule out every sampled value in a joint sweep, even when some readings are unavailable.

## [2.24.0] - 2026-12-19

### Added

- Compare current deadlines with projected commitments if pending transfers are accepted, including unresolved rechecks.

## [2.23.0] - 2026-12-19

### Added

- Find sampled inputs that meet multiple thresholds with `sweep.mjs intersect` and see which target rules out each alternative.

## [2.22.0] - 2026-12-19

### Added

- Plan batches of due forecasts by decision owner and flag requests with later filings before creating a handoff.

## [2.21.0] - 2026-12-19

### Added

- Find temporary leader changes, ties and scoring gaps between two workshop revisions with ranking-diff.

## [2.20.0] - 2026-12-19

### Added

- Find unresolved rechecks by reviewer in the task inbox, with the due date and latest filing receipt.

## [2.19.0] - 2026-12-19

### Added

- Use `score-bounds` to see which choices can still lead before every rating is in.

## [2.18.1] - 2026-12-18

### Fixed

- Task inboxes now flag assignments whose original forecast reading has since been corrected or withdrawn.

## [2.18.0] - 2026-12-18

### Added

- Compare a workshop with a backup before restoring. The read-only report locates the first different event and distinguishes a longer history from conflicting edits.

## [2.17.0] - 2026-12-18

### Added

- Use `task-inbox` to review open commitments and incoming offers separately, ordered by the deadlines that apply to each list.

## [2.16.0] - 2026-12-18

### Added

- The workshop's `weight-ranges` command shows which integer weights keep or change the leading options, including ties at a single weight and historical revisions.

## [2.15.22] - 2026-12-17

### Fixed

- Partnership Breakpoint 1.9.3 finds viable monthly volumes when rounding a post-shock limit previously led the solver to report no solution.

## [2.15.21] - 2026-12-17

### Changed

- Weekend Gap 1.9.2 speeds up reserve edits and comparisons by reusing the scenario during payout searches and skipping hours without funding.

## [2.15.20] - 2026-12-12

### Fixed

- Common Cart 1.11.20 reopens saved workspaces and keeps snapshot selections when display filters change.

## [2.15.19] - 2026-12-12

### Fixed

- Common Cart 1.11.19 reports how many offers or buyers are visible when several filters are active.

## [2.15.18] - 2026-12-12

### Fixed

- Common Cart 1.11.18 lets merchants reverse a fulfillment choice with the arrow keys while an offer filter is active.

## [2.15.17] - 2026-12-12

### Fixed

- Common Cart 1.11.17 restores the correct sort preview when you finish fixing an invalid room.

## [2.15.16] - 2026-12-12

### Fixed

- Common Cart 1.11.16 updates a sort preview when you finish editing the field used to sort the table.

## [2.15.15] - 2026-12-12

### Fixed

- Common Cart 1.11.15 clears the comparison when you change either room file.

## [2.15.14] - 2026-12-12

### Fixed

- Common Cart 1.11.14 keeps reviews available when applying an unchanged sort order.

## [2.15.13] - 2026-12-12

### Fixed

- Common Cart 1.11.13 updates the accessible names of row and tier actions when buyers or merchants are renamed.

## [2.15.12] - 2026-12-12

### Fixed

- Common Cart 1.11.12 keeps active sort previews in sync with the selected order.

## [2.15.11] - 2026-12-12

### Fixed

- Common Cart 1.11.11 displays the saved order when a replacement room reuses buyer or offer IDs.

## [2.15.10] - 2026-12-12

### Fixed

- Common Cart 1.11.10 keeps keyboard focus on a visible control when restoring examples to a filtered room.

## [2.15.9] - 2026-12-12

### Fixed

- Common Cart 1.11.9 keeps keyboard focus in reach when a merchant adds or removes a price tier under active filters.

## [2.15.8] - 2026-12-12

### Fixed

- Common Cart 1.11.8 keeps keyboard focus on new, copied and restored entries that would otherwise be hidden by filters.

## [2.15.7] - 2026-12-12

### Fixed

- Common Cart 1.11.7 keeps keyboard focus in the filtered buyer or offer list when a row is removed.

## [2.15.6] - 2026-12-12

### Fixed

- Common Cart 1.11.6 keeps the active offer or price tier visible when a partial edit changes which offers qualify.

## [2.15.5] - 2026-12-12

### Fixed

- Common Cart 1.11.5 lets buyers finish editing quantities, limits and other fields before filtering their rows.

## [2.15.4] - 2026-12-12

### Fixed

- Common Cart 1.11.4 keeps filtered rows visible while typing a variant name and updates the filter choices when the edit finishes.

## [2.15.3] - 2026-12-12

### Fixed

- Common Cart 1.11.3 separates the All buyers control from literal variant names.

## [2.15.2] - 2026-12-12

### Fixed

- Common Cart 1.11.2 distinguishes a single compound variant from separate choices in the merchant demand summary.

## [2.15.1] - 2026-12-12

### Fixed

- Common Cart 1.11.1 preserves compound variant names and offer matches when editing an imported roster.

## [2.15.0] - 2026-12-11

### Fixed

- Common Cart 1.11.0 keeps buyer variants containing commas intact across roster exports, CSV imports and spreadsheet pastes.

## [2.14.0] - 2026-12-11

### Fixed

- Common Cart 1.10.0 preserves buyer identities when organizers edit, reorder and reimport a buyer roster.

## [2.13.0] - 2026-12-11

### Changed

- Common Cart 1.9.0 identifies the standalone and CLI that preserve offer IDs and price tiers through CSV edits.
- The Smallest Agreement 1.8.0 identifies the standalone and CLI with group-ID round trips and analyst imports for edited proposal tables.

## [2.12.0] - 2026-12-11

### Added

- Compare workshop rankings across journal revisions, including scores, available points, ties and the intervening scoring edits.

## [2.11.0] - 2026-12-03

### Added

- Correct or withdraw a closed recheck when its source changes. The [worked recheck amendment](docs/RECHECK_AMENDMENTS.md) preserves the original reading and each replacement, dates the filings, and recovers their native packets and earlier verdicts from backup.

## [2.10.0] - 2026-12-02

### Added

- Schedule a later native measurement for a completed forecast investigation. The [worked recheck](docs/TASK_RECHECKS.md) compares the later reading against the original expected value and tolerance, preserves the evidence that prompted the investigation, and recovers both dates' packets from backup.

## [2.9.0] - 2026-12-01

### Added

- Transfer an open commitment to a named recipient after recording their acceptance. The [worked task transfer](docs/TASK_TRANSFERS.md) follows a declined offer, a late acceptance, and the original forecast evidence through a backup restore. The dated board shows who owns each task and which deadlines have passed at a chosen journal revision.

## [2.8.0] - 2026-12-01

### Added

- Review the forecast's current numerical miss, accept it with a rationale or assign an owned commitment in one journal event. The [worked exception review](docs/FORECAST_EXCEPTIONS.md) follows an amended miss across a later round and recovers the original evidence, task and historical disposition.

## [2.7.0] - 2026-12-01

### Added

- Freeze a dated handoff of selected forecasts, check every response, and file the complete set in one journal revision. Historical receipts and per-forecast native packets can be recovered after a restart or backup restore. See the [worked review intake](docs/REVIEW_INTAKE.md).

## [2.6.0] - 2026-12-01

### Added

- Reconcile outstanding selected forecasts against a review day and journal revision. The [dated evidence queue](docs/FORECAST_RECONCILIATION.md) identifies due and overdue submissions, distinguishes initial observations from amendments, and recovers the original forecast packet separately from later evidence.

## [2.5.0] - 2026-12-01

### Added

- Review forecast coverage and tolerance hits across decision rounds at any journal revision. The [scorecard](docs/FORECAST_SCORECARD.md) includes missing, unavailable and withdrawn evidence, separates native metric identities, and traces each active measurement to its replayable source.

## [2.4.0] - 2026-11-30

### Added

- Correct, withdraw or reinstate a closed numerical outcome using its exact forecast and revision. Historical reports and raw evidence remain recoverable after the source files move or a later decision round opens. The [worked correction](docs/OUTCOME_CORRECTIONS.md) replays the original verdict, a changed verdict, a withdrawal and a reinstatement.

## [2.3.0] - 2026-11-30

### Added

- Commit a dated, option-specific expectation before a workshop decision. Compare a later native observation with a fixed absolute tolerance, record missing evidence and retrieve the original packet using the forecast ID and observation revision. See the [prospective outcome review](docs/OUTCOME_REVIEW.md).

## [2.2.0] - 2026-11-30

### Added

- Sweep 2 to 12 declared values of a native input against an inclusive decision threshold. Review sampled crossings, export their replayable endpoints and attach the evidence to a workshop decision. See the [worked threshold sweep](docs/SWEEPS.md).

### Fixed

- A copied 2.1 paired design could acquire a changed prediction and still replay without detecting the edit. New paired and sweep plans verify a SHA-256 fingerprint covering the baseline and complete design. The existing paired format stays readable.

## [2.1.0] - 2026-11-30

### Added

- Plan reproducible, paired numeric scenarios for four native model reviews. Inspect supported assumptions and measurements, record a prediction, rerun the two models and attach the observed result and both replayable packets to a decision. See the [worked experiment](docs/EXPERIMENTS.md).

### Fixed

- A structurally valid V2.0 backup could lose its final event and still restore silently. New backups verify a revision count and event-stream fingerprint before restoration. Existing V2.0 backups continue to replay.

## [2.0.0] - 2026-11-30

### Added

- A persistent local workshop connects native review packets from all four workbenches to alternatives, weighted criteria, cited reviewer assessments and sensitivity analysis. Record objections, decisions, override rationales, commitments and retrospective outcomes. Reopen a round or restore a revision from a backup.
- The workshop replays complete evidence before import, checks revisions for concurrent updates and renders the reasoning behind historical decisions. Existing V1 casebooks import directly. See [the worked migration and recovery guide](docs/WORKSHOP.md).

### Catalog architecture

- Explore the model, interface, builder, standalone artifact and analyst CLI for each decision workbench in an offline 3D graph. Follow connected components, open their source, inspect a JSON graph and share a component link. The script-free directory includes the command to analyze each exported case and a written dependency list.
- Manifest verification reports which known workbench or catalog field differs, so a reviewer can identify the artifact to recopy.

- Corrected release checks that treated distinct numeric version components above JavaScript's safe integer limit as equal.

### Local maintenance

- Verify the exact portable catalog offline against a saved manifest with `--verify`; invalid or missing version metadata can no longer produce a successful partial inventory.

- Changelog validation and release-note extraction respect tilde fences, longer backtick fences and indented fences; code examples no longer invent releases or truncate notes.

- Read-only standalone artifact manifest CLI with per-workbench versions, exact byte sizes and SHA-256 digests.


### Added

- The Smallest Agreement: an analyst CLI `import` command,
  `import <proposal.json|workspace.json|-> <support|groups|options> <table>`,
  applies an edited support, groups or options table (CSV or TSV) offline
  through the browser's validation. The CLI could export these tables but not
  read them back, so spreadsheet edits could only be applied in a browser. A
  workspace input keeps its rounds and display settings and only its
  proposal is replaced. An invalid table exits 2 with no output and lists
  every named error, with its row where known, on stderr.
- `node scripts/versions.mjs check --since <ref>` compares the committed
  HEAD with a previous release and fails when a workbench's shipped files
  changed without a version bump, when a version went backwards, or when
  anything changed while the catalog version did not rise. App tests and
  Markdown are ignored, because no standalone page embeds them. The Release
  workflow now fetches full history and runs it against the newest earlier
  `vX.Y.Z` tag, failing closed when there is none. Without it, The Smallest
  Agreement's changes since 1.0.0 passed every check while its version stayed
  1.7.0, so the next release would have attached a second, different
  `smallest-agreement-1.7.0.html`.

### Fixed

- Weekend Gap 1.9.1: a reserve outside its allowed range is no longer also
  reported as exceeding nominal liquidity.
- Partnership Breakpoint 1.9.2: the Jump in results navigation lists
  Three-snapshot compare only while that section is rendered, so the link
  always has a target.
- The catalog launcher checks canonical file paths as well as request paths,
  refusing symlinks and directory junctions that redirect a public filename to
  another file. Private drafts and files outside the catalog are not served.
- Missing, unreadable or redirected 404 pages use a safe text fallback rather
  than terminating the request handler or exposing a nonpublic file.
- Consistent native path resolution keeps ordinary public files available when
  Windows exposes the checkout through an equivalent short-name path.
- The Smallest Agreement: importing participant group or clause option CSV
  keeps a leading apostrophe that belongs to a group name, clause title,
  option label or note, such as `'s-Hertogenbosch`. Only an apostrophe that
  escapes a spreadsheet formula prefix is removed, which is the only place
  the exporters add one, so an exported table imports back unchanged.
- `npm run test:browser` reads a relative `PLAYWRIGHT_MODULE` directory from
  the current directory, as it already did for `AXE_MODULE`, instead of from
  `scripts/`, where the documented package directory was not found.
- Weekend Gap's model limits no longer say that holidays are not simulated
  and that other public holidays are outside the model, which the calendar
  overrides added in 1.7.0 contradict. They now say the model has no holiday
  calendar, the Monday and Saturday flags are synthetic, and any other
  closure is declared as a calendar override. Documentation only; Weekend Gap
  stays 1.9.0 and its standalone page is unchanged.
- Common Cart: the exported offer CSV imports back without changing the
  decision. It wrote only six columns, so a re-import reset every minimum to
  1 and every delivery to 7 days, dropped all quantity price tiers and
  renumbered offers by row; the winner changed on 56 of the 60 examples. The
  export now adds `category`, `minimum`, `delivery`, `tiers` and `id` after
  the original six columns. A tiers cell lists `minimum@unit price` pairs
  separated by semicolons (`10@24; 18@20`), and a malformed pair names the
  CSV offer and tier. A non-blank id is kept and must be unique; a blank id
  takes the first unused `O` number. Six-column files and the template import
  exactly as before, and the CLI `import --kind offers` reads the new columns.
- Partnership Breakpoint: participant identifiers survive the roster CSV
  round trip. Import rebuilt every identifier from the name, so re-importing
  an unchanged export broke any commercial-plan override or capacity
  investment that named a participant (`overrides unknown participant id`)
  and split participants in `compare`; 46 of the 61 examples changed
  identifiers. The export now ends with an `id` column. A non-blank id is
  kept (at most 64 characters, unique in the file) and a renamed participant
  keeps its id; a blank cell or a file without the column generates the id
  from the name as before.
- Partnership Breakpoint: the browser's redacted JSON export kept participant
  identifiers, so an identifier derived from a real name, such as
  `acme-bank`, travelled beside `Participant 1`. It now replaces identifiers
  with `participant-1` through `participant-N` and re-keys plan overrides
  and capacity investments, producing the same document as the CLI `redact`
  command.
- The Smallest Agreement: the participant groups CSV keeps group ids. Import
  rebuilt every id from the name, so re-importing an unchanged export renamed
  groups (Neighbourhood Plan's `stewards` became `park-stewards`) and the
  support CSV of the same draft then failed with `Unknown group column`; 60
  of the 61 examples renamed a group. The export now writes an `id` column
  after `veto`. A non-blank id follows the JSON group id rule and may equal a
  clause or option id; a bad or repeated id is a named `invalid_id` or
  `duplicate_id` error with its row. A blank cell or a table without the
  column generates the id from the name as before.

## [1.0.0] - 2026-10-09

The first versioned catalog release. It ships Partnership Breakpoint 1.9.0,
Common Cart 1.8.0, The Smallest Agreement 1.7.0 and Weekend Gap 1.9.0.

### Added

- Release workflow: pushing a `vX.Y.Z` tag verifies that the tag, every
  package version, every changelog, the catalog pages and the standalone
  stamps agree, runs the catalog tests and `npm run check`, then publishes a
  GitHub release with this changelog section as its notes and the four
  standalone pages attached as `<app>-<version>.html`. A manual run on `main`
  is a dry run that never publishes.
- `scripts/versions.mjs`, with `npm run versions:sync` and
  `npm run versions:check`: one implementation that writes the catalog
  version list, cards and footer, the 404 page line and the README table from
  the app packages, and verifies them together with every app changelog (one
  title, unique entries in descending SemVer order, the package version on
  top), this changelog and each standalone stamp. `npm run check` runs it. It
  also verifies a release tag, extracts release notes and packages the
  release files.
- `--version` in all four analyst CLIs, and a generator meta tag naming the
  workbench and its version in every standalone page.
- Browser acceptance in CI: the 18 workbench journeys, a catalog journey
  through the loopback launcher, and an axe-core pass that fails on any
  violation on the catalog, the 404 page and the four standalone pages.
- Tests for the WCAG AA text contrast of each workbench's colour tokens, the
  analyst CLI contracts and the worked case study numbers, busy and invalid
  ports for every dev server and launcher, the version contract and the
  release workflow guards.
- Dependabot for the SHA-pinned GitHub Actions, weekly and grouped.
- `.gitattributes`: text is stored and checked out with LF, the Windows
  launchers with CRLF, images are binary and the standalone pages are marked
  generated.
- Catalog test discovery: `npm test` runs every `tests/*.test.mjs`, and the
  hub check covers every script, test and workflow.
- SECURITY.md describing how to report vulnerabilities privately.
- CONTRIBUTING.md outlining the pull request and review process, the local
  checks and the release procedure.
- CHANGELOG.md tracking notable changes per release.
- CODEOWNERS assigning review ownership to the maintainer.

### Changed

- Workbench releases: Partnership Breakpoint 1.9.0, Common Cart 1.8.0,
  The Smallest Agreement 1.7.0 and Weekend Gap 1.9.0.
- CI: the integration workflow runs the catalog on Ubuntu and Windows with
  Node 20 and 24 and every workbench in parallel on Node 24; each app
  workflow covers Ubuntu and Windows on Node 20, 22 and 24 with separate test
  and check steps; superseded pull request runs are cancelled.
- The four workbench changelogs are back in SemVer order with one title
  each, and app tests derive their release assertions from `package.json`
  instead of 53 literal version pins.
- Common Cart's `npm run check` no longer reruns its whole test suite.
- README, CONTRIBUTING and the pull request template describe the commands
  and checks the repository actually has. PROGRESS.md is marked as a
  historical record.

### Fixed

- The Common Cart, The Smallest Agreement and Weekend Gap dev servers report
  a busy port and exit 1 instead of crashing with a stack trace or exiting 0
  silently, Weekend Gap validates `PORT`, and all four launchers exit nonzero
  when their server stops before it is ready.
- WCAG AA text contrast in Partnership Breakpoint, Common Cart and The
  Smallest Agreement, and Weekend Gap's assumptions panel is no longer a
  complementary landmark nested inside `main`.
- CODEOWNERS names a valid owner, so review ownership applies.
- The pull request template no longer pastes issue template front matter
  into every pull request.

### Security

- SECURITY.md sends reporters to GitHub private vulnerability reporting when
  it is enabled, and otherwise to a public contact request with no technical
  detail, instead of a reporting form that is not enabled and an email
  contact that CODEOWNERS does not list.

[2.11.0]: docs/RECHECK_AMENDMENTS.md
[2.28.0]: apps/smallest-agreement/CHANGELOG.md
[2.27.0]: apps/common-cart/CHANGELOG.md
[2.26.0]: apps/weekend-gap/CHANGELOG.md
[2.25.0]: docs/SWEEPS.md
[2.24.0]: docs/TASK_TRANSFERS.md
[2.23.0]: docs/SWEEPS.md
[2.22.0]: docs/REVIEW_INTAKE.md
[2.21.0]: docs/WORKSHOP.md
[2.20.0]: docs/TASK_RECHECKS.md
[2.19.0]: docs/WORKSHOP.md
[2.18.1]: docs/TASK_TRANSFERS.md
[2.18.0]: docs/WORKSHOP.md
[2.17.0]: docs/TASK_TRANSFERS.md
[2.16.0]: docs/WORKSHOP.md
[2.15.22]: apps/partnership-breakpoint/MODEL.md
[2.15.21]: apps/weekend-gap/MODEL.md
[2.15.20]: apps/common-cart/MODEL.md
[2.15.19]: apps/common-cart/MODEL.md
[2.15.18]: apps/common-cart/MODEL.md
[2.15.17]: apps/common-cart/MODEL.md
[2.15.7]: apps/common-cart/MODEL.md
[2.15.6]: apps/common-cart/MODEL.md
[2.15.5]: apps/common-cart/MODEL.md
[2.15.4]: apps/common-cart/MODEL.md
[2.15.3]: apps/common-cart/MODEL.md
[2.15.2]: apps/common-cart/MODEL.md
[2.15.1]: apps/common-cart/MODEL.md
[2.15.0]: apps/common-cart/CLI.md
[2.14.0]: apps/common-cart/CLI.md
[2.13.0]: CONTRIBUTING.md#releasing
[2.12.0]: docs/WORKSHOP.md
[2.10.0]: docs/TASK_RECHECKS.md
[Unreleased]: https://github.com/EauDoon/decision-labs/commits/main
[1.0.0]: https://github.com/EauDoon/decision-labs/releases/tag/v1.0.0

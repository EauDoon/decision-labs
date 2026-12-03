<p align="center"><img src=".github/assets/banner.svg" alt="Decision Labs. Four independent, offline browser workbenches: Partnership Breakpoint, Common Cart, The Smallest Agreement and Weekend Gap. Change an input, inspect the effect, and carry a JSON export into the discussion. Shown as four blocks of columns that rise and fall." width="100%"></p>

# Decision Labs

[![build](https://img.shields.io/github/actions/workflow/status/EauDoon/decision-labs/decision-labs.yml?branch=main)](https://github.com/EauDoon/decision-labs/actions/workflows/decision-labs.yml)
[![license](https://img.shields.io/github/license/EauDoon/decision-labs)](https://github.com/EauDoon/decision-labs/blob/main/LICENSE)
[![last commit](https://img.shields.io/github/last-commit/EauDoon/decision-labs)](https://github.com/EauDoon/decision-labs)

Decision Labs is a small catalog of four independent, offline workbenches for
making assumptions visible before a high stakes conversation. Change an input,
inspect the effect, and carry a deliberate JSON export into the discussion.

The catalog launches each workbench and provides a local decision workshop for their exported evidence. Each workbench keeps its own
model, draft storage, version, standalone build, documentation, and tests.

## The workbenches

| Workbench | Version | Question | Starting case |
| --- | --- | --- | --- |
| [Partnership Breakpoint](apps/partnership-breakpoint/) | 1.9.2 | Which participant in a revenue split reaches an exit threshold first as volume, fees, or costs move? | **Balanced** |
| [Common Cart](apps/common-cart/) | 1.8.0 | How can buyer constraints be pooled and conditional merchant offers compared without exposing individual buyer records? | **Coffee**, Neighbourhood coffee run |
| [The Smallest Agreement](apps/smallest-agreement/) | 1.7.0 | What is the lowest-cost set of clause changes that crosses an approval threshold while respecting floors, locks, and a change budget? | **Neighbourhood Plan** |
| [Weekend Gap](apps/weekend-gap/) | 1.9.1 | How does synthetic AUD redemption demand move from Friday to Monday when reserves and settlement windows do not fully overlap? | **Normal Friday**, 72-hour case |

Replay any single workbench export with its analyst CLI, or [assemble, compare and audit native review packets](docs/CASEBOOK.md) across workbenches using an offline casebook.

Source model notes: [Partnership Breakpoint MODEL.md](apps/partnership-breakpoint/MODEL.md), [Common Cart MODEL.md](apps/common-cart/MODEL.md), [The Smallest Agreement MODEL.md](apps/smallest-agreement/MODEL.md), and [Weekend Gap MODEL.md](apps/weekend-gap/MODEL.md).

## Record a decision

Run `npm run workshop -- --help` for the offline CLI. The [worked decision workshop](docs/WORKSHOP.md) starts with two synthetic workbench packets, compares alternatives, records dissent and a decision, then restores a second round from backup. Existing casebooks can be imported directly. The [paired scenario guide](docs/EXPERIMENTS.md) tests a declared assumption with native model measurements, then attaches both scenarios and their result to the same decision. For more than two scenarios, the [threshold sweep](docs/SWEEPS.md) locates sampled crossings and exports their evidence. A [prospective outcome review](docs/OUTCOME_REVIEW.md) commits a dated expectation before a choice, then checks a later native observation against it. If the source changes, [correct or withdraw the outcome](docs/OUTCOME_CORRECTIONS.md) and recover the verdict and evidence at either revision.

Use the [forecast scorecard](docs/FORECAST_SCORECARD.md) to review how often chosen forecasts met tolerance, which lack measurements, and how those counts changed across decision rounds. On a review day, [reconcile outstanding evidence](docs/FORECAST_RECONCILIATION.md), recover the original reference, and file a response against the right forecast. For several replies, [check and submit a review handoff](docs/REVIEW_INTAKE.md) with one recoverable receipt. After a measured miss, [record an acceptance or assign follow-up work](docs/FORECAST_EXCEPTIONS.md) against the exact evidence revision. When a commitment changes hands, [record the offer and its reply](docs/TASK_TRANSFERS.md) and check the binding owner and deadline. After the investigation closes, [schedule a later measurement](docs/TASK_RECHECKS.md) to see whether the new reading is closer to the original expectation. If its source changes, [amend the closed recheck](docs/RECHECK_AMENDMENTS.md) and recover any earlier verdict.

## Quickstart

Open [index.html](index.html), choose a workbench, and start with its built-in
synthetic case. Each app also has a generated `standalone.html` with the
interface, styles, and model in one file. Open it directly in a browser; it
makes no network requests. Use **Export JSON** when a draft needs to move to
another person or device.

The optional local launcher serves the catalog, the architecture page and the four standalone
pages on loopback:

```bash
npm start
```

Or run the launcher directly: `node scripts/serve.mjs`. Node.js 20 or newer is
needed for the launcher and checks. There are no runtime package dependencies
and no `npm install` step.

Open [Workbench architecture](architecture.html) from disk or the catalog to trace each
workbench from model and interface through its standalone builder, browser page and analyst CLI.
Select a component to follow its dependencies, jump to the source file or copy the **Link to this view** address.
The four starting cases and written build relationships work with JavaScript disabled.
The JSON inspector shows the selected workbench as a local read-only `data.workbench` projection.
The page requires no installation or network access. Source and model-note links open GitHub when selected.

For a worked example, read the [CASE_STUDY.md repository documentation](https://github.com/EauDoon/decision-labs/blob/main/docs/CASE_STUDY.md).

## Release notes

Each workbench ships its own version and release notes:
[Partnership Breakpoint](apps/partnership-breakpoint/CHANGELOG.md),
[Common Cart](apps/common-cart/CHANGELOG.md),
[The Smallest Agreement](apps/smallest-agreement/CHANGELOG.md), and
[Weekend Gap](apps/weekend-gap/CHANGELOG.md). Catalog-level changes are in
[CHANGELOG.md](CHANGELOG.md).

Catalog releases are tagged `vX.Y.Z`. Each GitHub release attaches the four
standalone pages as `<app>-<version>.html`, ready to open without a clone.

## Model limits

- The workbenches are deterministic decision aids. They do not forecast,
  sample, or assign probabilities, prices, fairness, or legitimacy.
- Inputs and outputs describe the bounded case entered by the reviewer. They
  are not a live market, merchant, bank, partnership, vote, or account feed.
- A result is evidence for a conversation. People keep judgment, governing
  rules, and accountability, and the tools do not execute transactions.
- Drafts stay in browser storage until explicitly exported. Browser storage is
  not a backup. Do not share drafts containing sensitive information.
- Each app documents its formulas, units, assumptions, and non-goals beside
  its interface. The launcher does not serve source or model files.
  It checks canonical file paths and rejects file symlinks or directory
  junctions that redirect public filenames; a symlink to the whole checkout
  is supported. This is a local development server, not a sandbox against
  another process replacing files or directories during a request. Keep the
  checkout under your control and stop the launcher before reorganizing it.

## Checks

From the repository root:

```text
npm test
npm run check
```

`npm test` runs the root catalog and all workbench tests. `npm run check`
validates the catalog and each app's standalone build. Before a release,
`node scripts/versions.mjs check --tag vX.Y.Z --since <previous tag>` also
refuses a workbench whose shipped files changed since the previous release
without a version bump, so one version never names two different builds. See
[CONTRIBUTING.md](CONTRIBUTING.md) for the full local workflow.

The optional [browser acceptance check](docs/BROWSER_CHECKS.md) exercises all
four actual standalone pages, including JSON round trips and unavailable storage.
It uses separately installed browser tooling and adds no application dependency.

The repository is released under the [MIT License](LICENSE).

## Portable artifact manifest

Run `node scripts/manifest.mjs > manifest.json` to record the catalog and
workbench versions, standalone paths, byte sizes and SHA-256 digests. This
offline, read-only command emits deterministic JSON and fails if an artifact
is missing or a version is malformed. For the next catalog release, verify a transferred checkout with `node scripts/manifest.mjs --verify manifest.json`. It exits 0 only when the independently saved inventory matches every expected artifact and its metadata, or 1 on mismatch or unreadable input. A mismatch identifies the catalog field or workbench record to inspect. Paths in the saved manifest are never opened.
A matching digest establishes byte equality, not provenance, model validity
or a successful build; run the checks above before distributing artifacts.

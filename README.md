<p align="center"><img src=".github/assets/banner.svg" alt="Decision Labs. Four independent, offline browser workbenches: Partnership Breakpoint, Common Cart, The Smallest Agreement and Weekend Gap. Change an input, inspect the effect, and carry a JSON export into the discussion. Shown as four blocks of columns that rise and fall." width="100%"></p>

# Decision Labs

[![build](https://img.shields.io/github/actions/workflow/status/EauDoon/decision-labs/decision-labs.yml?branch=main)](https://github.com/EauDoon/decision-labs/actions/workflows/decision-labs.yml)
[![license](https://img.shields.io/github/license/EauDoon/decision-labs)](https://github.com/EauDoon/decision-labs/blob/main/LICENSE)
[![last commit](https://img.shields.io/github/last-commit/EauDoon/decision-labs)](https://github.com/EauDoon/decision-labs)

Four offline browser tools help a team test an assumption before deciding. Change one input, compare the result and export the evidence for discussion.

![The Decision Labs catalog. A worked case shows a deal that still earns 2,100 a month after a 5% fee cut while one partner drops below its profit floor.](.github/assets/catalog.jpg)

## Quick start

Use the tools now at **[eaudoon.github.io/decision-labs](https://eaudoon.github.io/decision-labs/)**. Nothing to install, and what you enter stays in your browser.

To keep a copy that works offline:

1. Pick a tool in the table below, open its **Get the file** link and select **Download raw file**. Each tool is one HTML file. Packaged copies with checksums are in [Releases](https://github.com/EauDoon/decision-labs/releases), which can be older than this page.
2. Open the file in your browser. No install, account or network connection is needed. Every tool opens on a built-in example with its answer on screen.
3. Change an assumption, read what moved, and use **Export JSON** to keep or share the result.

From a checkout, open `index.html` to browse all four tools. To serve the catalog on your own computer, run `npm start` with Node.js 20 or newer. No `npm install` step is needed.

## Choose a workbench

| Workbench | Version | What you can test | Model | Download |
| --- | --- | --- | --- | --- |
| [Partnership Breakpoint](apps/partnership-breakpoint/) | 1.10.0 | Which partner drops below its profit floor first if fees, costs or volume change? | [Formulas](apps/partnership-breakpoint/MODEL.md) | [Get the file](apps/partnership-breakpoint/standalone.html) |
| [Common Cart](apps/common-cart/) | 1.13.0 | Which merchant offer fits a buyer group's constraints without exposing individual records in the merchant view? | [Formulas](apps/common-cart/MODEL.md) | [Get the file](apps/common-cart/standalone.html) |
| [The Smallest Agreement](apps/smallest-agreement/) | 1.10.0 | Which affordable clause changes can reach the approval threshold without breaking a locked condition? | [Formulas](apps/smallest-agreement/MODEL.md) | [Get the file](apps/smallest-agreement/standalone.html) |
| [Weekend Gap](apps/weekend-gap/) | 1.10.0 | How much fictional AUD redemption demand stays in the queue while banks are closed? | [Formulas](apps/weekend-gap/MODEL.md) | [Get the file](apps/weekend-gap/standalone.html) |

[Worked example: a profitable deal with a failing partner](docs/CASE_STUDY.md)

## Record a decision

Use the [decision workshop](docs/WORKSHOP.md) to compare options, record dissent and keep the evidence behind a choice. Use a [paired experiment](docs/EXPERIMENTS.md) to test one assumption or an [outcome review](docs/OUTCOME_REVIEW.md) to compare a later observation with what you expected. The [casebook](docs/CASEBOOK.md) explains how to replay and audit exports offline. For CLI options, run `npm run workshop -- --help`.

**Limits:** Results follow from the assumptions you enter. They are not forecasts, live market data, approval decisions or transactions. Drafts stay in browser storage, which is not a backup. Check JSON exports for sensitive data before sharing them.

## Development

Run `npm test` and `npm run check` from the repository root. See the [contribution guide](CONTRIBUTING.md), [browser checks](docs/BROWSER_CHECKS.md), [workbench architecture](architecture.html) and [changelog](CHANGELOG.md). [MIT license](LICENSE).

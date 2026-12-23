# Partnership Breakpoint

Which participant leaves a revenue split first when fees, costs or volume move, and how small is the change that does it?

![Partnership Breakpoint on the built-in Balanced case. The first breakpoint is named above the participant results.](.github/assets/project-preview.jpg)

*Built-in synthetic Balanced case.*

## Start here

1. Open [standalone.html](standalone.html), or run `npm start` from this app directory with Node.js 20 or newer. No install is required.
2. Load **Balanced**. Change **Fee / transaction** from 0.20 to 0.19. The Liquidity Partner falls below its profit floor although total monthly profit remains positive. The [worked case](../../docs/CASE_STUDY.md) gives reproducible inputs and results.
3. Use **Export JSON** for a portable case, then **Import JSON** to reopen it. Use the redacted export when names, participant identifiers and the deal title should be removed. A participant CSV export ends with an `id` column, so editing it in a spreadsheet and importing it back keeps every participant identifier.

Drafts stay in browser storage until deliberately shared or exported. Browser storage is not a backup. The app does not open a tour by itself; choose **Help**, then **Show tour**. Press `?` for the keyboard shortcuts. Page and arrow keys, Home, End and F1 through F12 keep their normal browser behavior.

## Read the result

| Result | What it tells you |
| --- | --- |
| First breakpoint | The smallest percentage move in volume, fee or variable cost that makes one participant fail. A reachable capacity limit counts as a volume increase. |
| Viability card | The participant with the least volume headroom now. It can name a different participant than the first breakpoint. |
| Participant ledger | Profit, exit volume, headroom and the limit that binds for each participant. |
| Contribution waterfall | How each participant's revenue turns into profit after variable, fixed and risk cost. |
| Tornado and operating region | Which shock is smallest for each participant, and where fee and volume combinations hold. |
| Compound stress | Up to 27 combinations of volume, fee and cost changes. The counts describe tested combinations and are not likelihoods. |

[MODEL.md](MODEL.md) defines every term and formula.

## Go further

- **Solve for a floor.** Preview the smallest share, volume or fee at which a participant holds. Nothing changes until you select Apply. A fee change cannot repair a capacity or commitment failure.
- **Test a fixed split.** When one split can fund every participant in every tested case, preview it and select **Apply tested revenue split**. Balanced with a 5% volume decline and the other stress settings at 0% shows a feasible proposal.
- **Compare cases.** Keep up to 12 snapshots in this browser, pin two against the current draft, or compare with an imported JSON file.
- **Negotiation alternatives.** Declare fee levels, share modes, commitment relief and capacity investments. Each candidate shows who gains and who loses against the current case. The ranking covers the declared grid only.
- **Commercial plan.** Spread the deal over up to 24 periods with setup cost, cash timing and a recovery verdict.
- **Review constraints and negotiation room.** Run one of ten bounded reviews and export a packet that another copy of the app can replay. Packets are unsigned consistency records.
- **Share it.** Export a Markdown report, a negotiation brief, CSV evidence or SVG charts, or print a one-page report with names or with Participant 1 through N.

The [offline CLI](CLI.md) runs the same model on saved JSON files.

## Run from source

| Task | Command |
| --- | --- |
| Start the local server | `npm start`, normally at `http://127.0.0.1:4173` |
| Start it and open a browser | `npm run launch`, or double-click `launch-windows.cmd` on Windows |
| Rebuild the single file | `npm run build:standalone` (`-- --check` verifies it) |
| Test | `npm test` and `npm run check` |

The server listens on loopback only. Set `PORT` to an integer from 1 through 65535 to change the port. Set `PARTNERSHIP_BREAKPOINT_NO_OPEN=1` to print the address without opening a browser.

## Limits

This is a deterministic monthly model. It does not forecast, assign probabilities, or prove that a contract is enforceable or that a counterparty will leave at the stated threshold. It does not model taxes, credit losses, correlations or strategic value beyond the profit floor you enter.

Read [formulas and limits](MODEL.md), [CLI commands](CLI.md), [security limits](SECURITY.md) and the [contribution guide](CONTRIBUTING.md). The [changelog](CHANGELOG.md) lists each version, and [release notes](RELEASE_NOTES.md) keep the earlier long-form reference. The [catalog](../../README.md) lists current versions.

# The Smallest Agreement

What is the lowest-cost set of clause changes that meets a group's approval rules?

![The Smallest Agreement with the built-in neighborhood proposal, its approval meter and the threshold line.](.github/assets/project-preview.jpg)

*Built-in synthetic neighborhood-plan scenario.*

## Start here

1. Open [standalone.html](standalone.html), or run `npm start` from this app directory with Node.js 20 or newer. No install is required.
2. Load **Neighbourhood Plan**. Raise **Exact threshold (%)** from 68 to 75 and compare the recommendation with the original proposal. Scores, weights and costs are synthetic assumptions, not observed consent.
3. Use **Export JSON** to preserve the proposal and **Import**, then **Import JSON**, to reopen it. Export the brief for a readable explanation, or workspace JSON when the saved workspace settings matter.
4. To edit in a spreadsheet, export the groups, support or options CSV, change it, and import it back. The groups CSV carries an `id` column after `veto`, so group ids survive the round trip and the support CSV, which is keyed by group id, still imports afterwards. A blank `id` cell takes an id generated from the name. The analyst CLI applies the same edits offline: `node scripts/analyze.mjs import proposal.json groups groups.csv` prints the revised proposal, and a workspace input keeps its rounds. See [analyst commands](ANALYST.md#apply-spreadsheet-edits).

Drafts stay in browser storage, which is not a backup. Press `?` for the keyboard shortcuts. Page and arrow keys, Home, End and F1 through F12 keep their normal browser behavior.

## Set up a proposal

1. Add participant groups and give each one a weight. A group can also have a minimum average support, be marked as a veto group, or carry a downside margin when its scores may be too high.
2. Add clauses. Each clause keeps one original option and at least two alternatives.
3. Give every option a support score from 0 to 100 for each group, and give each alternative a change cost. The original option always costs 0.
4. Set the approval threshold and, if you need one, a maximum total change cost. A blank limit means no limit; zero is an active limit.
5. Lock an option that must stay, or declare prerequisites, incompatible pairs and linked sets between options.

**Uncertain Support** shows a downside margin at work: the original passes as entered, and fails once the margins apply.

**Protected Access** shows why this matters. Majority-weighted approval alone can miss a small group. Its recommendation costs 3 and gives new participants 70% average support; lower the budget to 2 to see an infeasible result.

## Read the result

- **Approval meter.** The original and the recommended package against the threshold.
- **What would broader agreement cost?** The lowest cost of each higher approval level. Pick a package to see who gains and who loses, then lock or export it.
- **Ranked packages.** Up to five passing packages, cheapest first, with the lowest group support and the groups that lose support.
- **Near misses.** Packages that meet every constraint and still miss the threshold, shown when nothing passes.
- **Custom package.** Choose your own options and pin them beside the original and the recommendation.
- **Test the recommendation.** Reduce support by a chosen number of points, or leave one group out, to see whether the package still passes. The stress test also states the largest drop the package survives.
- **Rounds.** Save named negotiation rounds with notes and compare them later. A saved round is not a recorded vote unless its outcome says so.
- **Review the package before discussion.** Run one bounded review at a time and export a packet that another copy of the app can replay.

The solver checks up to 50,000 combinations exhaustively. Above that it returns an explicit `too_large` result and makes no recommendation. It does not sample or guess. [MODEL.md](MODEL.md) has the formula and the ordering rules.

## Files and sharing

Import accepts JSON files of 250 KB or smaller that pass structural validation. Unknown fields are discarded, and duplicate identifiers and non-finite numbers are rejected.

When the app is served locally, **Share link** puts the complete proposal in the URL fragment. Anyone with the link can read it. Share links longer than 60,000 characters are rejected; export JSON for larger drafts. The standalone file does not create share links, because a `file://` address is not portable.

The [analyst commands](ANALYST.md) run the same solver on saved files.

## Run from source

| Task | Command |
| --- | --- |
| Start the local server | `npm start`, normally at `http://127.0.0.1:4173` |
| Start it and open a browser | `npm run launch`, or double-click `launch-windows.cmd` on Windows |
| Rebuild the single file | `npm run build:standalone` (`-- --check` verifies it) |
| Test | `npm test` and `npm run check` |

The server listens on loopback only. Set `PORT` to an integer from 1 through 65535 to change the port. `npm run launch -- --no-open` prints the address without opening a browser.

## Limits

A score can be incomplete, a weight can be contested, and a low change cost can hide a large shift in meaning. A passing result does not confer legitimacy, consent, fairness, legal validity or authority to adopt the proposal. Floors and veto marks protect only the averages you enter. People define the rules and make the decision.

Read [model limits](MODEL.md), [analyst commands](ANALYST.md), [security limits](SECURITY.md) and the [contribution guide](CONTRIBUTING.md). The [changelog](CHANGELOG.md) lists each version, and [release notes](RELEASE_NOTES.md) keep the earlier long-form reference. The [catalog](../../README.md) lists current versions.

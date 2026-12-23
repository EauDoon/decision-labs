# Weekend Gap

When can redemption demand settle if the ledger never closes but the issuer, banks, FX and payouts do?

![Weekend Gap on the built-in Normal Friday case, with the queue that builds until Monday morning.](.github/assets/project-preview.jpg)

*Built-in synthetic Normal Friday case.*

## Start here

1. Open [standalone.html](standalone.html), or run `npm start` from this app directory with Node.js 20 or newer. No install is required.
2. Start with **Normal Friday**. Set reserve cash to 0 and inspect the settled total and residual queue. With no funding tranches, zero reserve prevents settlement even when operating windows overlap.
3. Use **Export JSON** for the scenario or **Export workspace** for the baseline, notes and review settings. Reopen the matching export through its corresponding import control.

These are deterministic synthetic scenarios, not live issuer data or liquidity recommendations. Browser storage is not a backup. Press `?` for the keyboard shortcuts. Page and arrow keys, Home, End and F1 through F12 keep their normal browser behavior.

## Read the result

| Result | What it tells you |
| --- | --- |
| Outcome | How much demand settled, what is left at the close, and why. |
| Queue chart | Demand waiting hour by hour, with a dashed line for the pinned baseline. Drag the timeline or press Play to read any hour. |
| Gate calendar | When the issuer, bank, FX and payout gates are open. Closed hours are hatched. |
| Run totals | Peak queue and its time, hours to first settlement, and hours to clear the queue. |

Queued demand settles only while the issuer, bank and payout windows overlap. Each hour is limited by the smallest of issuer throughput, FX depth, payout throughput and remaining reserve. At weekends FX depth falls and the spread widens. [MODEL.md](MODEL.md) has the formulas and units.

## Go further

- **Try an example.** Five common cases are on the page, and **More examples** holds 55 more, grouped by gate.
- **Compare with a baseline.** Select **Pin current as baseline**, change one assumption and read the signed differences. A smaller queue is not evidence of a better plan if the scenarios use different demand.
- **Plan the reserve.** Find the minimum starting reserve that settles a chosen share of demand by a chosen hour. Targets that no reserve can reach are reported as unreachable.
- **Schedule funding.** Add up to 16 cash tranches before named hours. Their cost is tracked and never reduces the reserve.
- **Change the calendar.** Set a horizon from 24 to 336 hours from Friday 15:00, and add up to 32 dated closures, delayed openings or capacity changes. When entries overlap, the later one wins.
- **Review the timing.** Run one bounded review at a time and export a packet that another copy of the app can replay.

The [offline CLI](CLI.md) runs the same model on saved JSON files.

## Files and recovery

Exported scenario JSON uses this envelope. Imports accept the envelope or a raw scenario object, and reject an unsupported format or version.

```json
{
  "format": "weekend-gap-scenario",
  "version": 1,
  "scenario": {
    "name": "Normal Friday",
    "nominalLiquidityAud": 10000000
  }
}
```

If you edit while a file is being read, the import is cancelled and your edits stay. If a saved workspace cannot be read, autosave pauses and **Download preserved workspace** saves the original data for recovery. Share links work when the app is served locally; the standalone file uses JSON exports.

## Run from source

| Task | Command |
| --- | --- |
| Start the local server | `npm start`, normally at `http://127.0.0.1:5173` |
| Start it and open a browser | `npm run launch`, or double-click `launch-windows.cmd` on Windows |
| Rebuild the single file | `npm run build:standalone` (`-- --check` verifies it) |
| Test | `npm test` and `npm run check` |

The server listens on loopback only. With `PORT` unset it uses 5173, or the next free port up to 5183. Set `PORT` to an integer from 0 through 65535 to use that port only; 0 lets the operating system choose. `npm run launch -- --no-open` prints the address without opening a browser.

## Limits

The simulator uses no live market, issuer or account data. It does not claim that any real stablecoin, issuer, bank or off-ramp works this way, and it cannot establish redemption rights, reserve quality or actual liquidity. It is not financial advice.

Read [formulas and limits](MODEL.md), [CLI commands](CLI.md), [security limits](SECURITY.md) and the [contribution guide](CONTRIBUTING.md). The [changelog](CHANGELOG.md) lists each version, and [release notes](RELEASE_NOTES.md) keep the earlier long-form reference. The [catalog](../../README.md) lists current versions.

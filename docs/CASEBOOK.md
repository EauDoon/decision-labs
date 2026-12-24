# Review a casebook across workbenches

A casebook groups the native review packets you deliberately export. It is
private by default in the sense that the CLI never sends it anywhere. The
file itself is **not encrypted** and includes the scenarios and rows.
Run from this checkout, using short aliases that contain no names:

```sh
node scripts/casebook.mjs tools
node scripts/casebook.mjs pack base=first-packet.json alternate=second-packet.json > cases.json
node scripts/casebook.mjs verify cases.json
node scripts/casebook.mjs index cases.json
node scripts/casebook.mjs coverage cases.json
node scripts/casebook.mjs require cases.json common-cart:coverage
node scripts/casebook.mjs cohorts cases.json
node scripts/casebook.mjs duplicates cases.json
node scripts/casebook.mjs unique cases.json > unique.json
node scripts/casebook.mjs summary cases.json
node scripts/casebook.mjs subset cases.json common-cart > cart-only.json
node scripts/casebook.mjs extract cases.json base > native-packet.json
node scripts/casebook.mjs diff old-cases.json cases.json
node scripts/casebook.mjs changed old-cases.json cases.json > updates.json
node scripts/casebook.mjs merge old-cases.json cases.json > combined.json
```

On Windows, run the lines with `>` in Command Prompt or PowerShell 7.4 or
later. Windows PowerShell 5.1 saves UTF-16, which these commands refuse.

To check the same set of tools on **every** scenario for a workbench, run
`node scripts/casebook.mjs require-each cases.json partnership-breakpoint:slack partnership-breakpoint:interval`.
A slack review at 100,000 units and an interval review at 105,000 pass the
pooled `require` check but leave two gaps here. Each gap lists all aliases
for one input and its missing tools. An empty alias list means the requested
workbench is absent. Repeated aliases of the same input share coverage.
Both commands exit 0 for success, 2 for gaps and 1 for invalid input.

Every read replays all packets with the native app model, including when
filtering or exporting. Tools lists the supported app/tool pairs. Index shows
scenario and result SHA-256 fingerprints; coverage lists represented and
unrepresented tools, not a completeness score. Require exits 2 for a missing
requested tool and 1 for malformed input. Cohorts groups cases with the same
app and input; duplicates finds identical reviews under different aliases.
Diff distinguishes changed inputs, changed results and repurposed aliases.
Unique keeps the first alias in sorted order for each identical review.
Changed exports all added or modified cases from the second book, including
repurposed aliases. Use diff to see removals. With no additions or changes,
changed exits 1 without emitting an empty book. Both exports include private
scenarios and can be replayed with verify. Keep the originals.
Merge deduplicates matching aliases and refuses conflicts. Summary emits counts
only. Subset and extract retain private scenario data. Redirection can overwrite
files: always choose a new output path. Up to 16 cases, 1 MiB per native packet.

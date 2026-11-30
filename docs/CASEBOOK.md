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
node scripts/casebook.mjs summary cases.json
node scripts/casebook.mjs subset cases.json common-cart > cart-only.json
node scripts/casebook.mjs extract cases.json base > native-packet.json
node scripts/casebook.mjs diff old-cases.json cases.json
node scripts/casebook.mjs merge old-cases.json cases.json > combined.json
```

Every read replays all packets with the native app model, including when
filtering or exporting. Tools lists the supported app/tool pairs. Index shows
scenario and result SHA-256 fingerprints; coverage lists represented and
unrepresented tools, not a completeness score. Require exits 2 for a missing
requested tool and 1 for malformed input. Cohorts groups cases with the same
app and input; duplicates finds identical reviews under different aliases.
Diff distinguishes changed inputs, changed results and repurposed aliases.
Merge deduplicates matching aliases and refuses conflicts. Summary emits counts
only. Subset and extract retain private scenario data. Redirection can overwrite
files: always choose a new output path. Up to 16 cases, 1 MiB per native packet.

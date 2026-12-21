# Implementation handoff · autobyteus-144 · architecture-scan-bounds

## Test Impact Plan

At `e6f4550264`, before test edits. Base `origin/personal` at `2e9eb4e7d2`. S = `autobyteus-server-ts`; APC and AFB are its agent-provider-composition and application-framework boundary tests. [IMP-00](evidence/IMP-00-impact.log) lists scope and tracked caller search; [SD-01](evidence/SD-01-classify.tsv) and [AR-02](evidence/AR-02-files-read-per-case.txt) classify the scans.

- **Update** 27 whole-root cases in nine files in the catalog's `others` architecture group. One test helper supplies their shared third argument. The two old timeout constants, superseded comments and 30 uncalled declarations go; no reachable assertion, case name, skip or filter changes. AC-001/004/005: inspect every case against base and check grep, names, bounds, diff and unchanged rule files.
- **Keep** all other architecture cases. The narrower walks, fixture case, packaging hook and codegen subprocess do different work. No outside code calls the removed declarations; only this group imports the helper. No product behavior, test setup, client, API or policy changes reach other groups.
- **Exercise** the whole architecture suite with `--testTimeout=1000 --maxWorkers=1` (AC-002), and `pnpm -C autobyteus-server-ts test:unit` at normal load (AC-003), alone. Compare failures to the [base measurements](evidence/SD-02-durations.md). No generated load. AC-004: compare raw test diagnostics and check unused locals and parameters in every touched file, server and web type gates, cycles and repository checks. No E2E, live or product behavior affected.

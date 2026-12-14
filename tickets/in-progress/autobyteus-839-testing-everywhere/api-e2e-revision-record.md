# API/E2E Revision Record — autobyteus-839

## API-REV-001 — 2026-12-14 — Round 1: Fail

- Trigger: implementation handoff IR-001 (direct route, Medium / Low)
- Validated: LR `bba0c63`, PL `8197053`, WEB `5705a4f`; website `origin/main` `6346051` in a trial merge
- Prior result: none (baseline)
- Result: `Fail`; final confidence 92% (requirement and acceptance proof 75%)
- Passed: catalogs, runner selection, the check's refusals, `TESTING.md` text, moves, public history; every moved test
  runs and passes (Lead Radar 42/42 real-node, website 236/236 browser, Proofline 138/138 on Linux)
- Failed: E-07 (F-1, `Local Fix`: the website's `main` moved; 5 new tests outside the catalog, 3 document conflicts);
  E-14 (F-2, `Design Impact`: Lead Radar's by-group commands skip the upgrade and phone suites and pass)
- Durable coverage changed: none
- Next: `/code_reviewer`, failure-origin review

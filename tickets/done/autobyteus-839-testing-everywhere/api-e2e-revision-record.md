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

## API-REV-002 — 2026-12-14 — Round 2: Pass

- Trigger: implementation handoff IR-002, after code review CRR-001 and design revision SR-003 (direct route, Medium / Low)
- Validated: LR `4e1d1e6`, PL `8197053` (unchanged), WEB `634860b` (merge `3e0fb1d` of `origin/main` `6346051`); all 0 behind `main`
- Prior result: `API-REV-001`, `Fail`, 92%
- Result: `Pass`; final confidence 95% (no category below 90%)
- Prior failures:
  - E-07 / F-1 / CR-001: **resolved**. The merged website's unit run passes 300/300 with the catalog check; the 5
    Apps-page tests are in group `apps-page`; the three documents keep both sides; 45 moved files differ from `main`
    only in paths.
  - E-14 / F-2 / CR-002: **resolved**. The four documented group commands run all 42 real-node cases with 0 skipped,
    one node at a time.
- Rerun delta: E-07, E-14, E-05 (Lead Radar), E-01 and E-06 (website), E-08 (new commit). Added: E-17, E-18, E-19
  (reused IMP-34), E-20 (reused IMP-35). E-02–E-04, E-09–E-13, E-15, E-16 stand.
- Durable coverage changed: none
- Notes, none blocking: the "skipped, and exits 0" sentence does not hold for the shared Codex login, which fails the
  run (E-17); CRLF checkouts fail the catalog check; FU-003 (main's strict type check) recorded.
- Next: `/delivery_engineer`

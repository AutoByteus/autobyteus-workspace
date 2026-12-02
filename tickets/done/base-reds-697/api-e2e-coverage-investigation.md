# API/E2E Coverage Investigation — autobyteus-697 (base-reds-697)

- Package: requirements-doc.md (REQ-001…004, AC-001…005), design-spec.md (SR-001, SR-002), implementation-handoff.md
  (IR-001, commit `6e53f9df7b`, base `9a77fba5bc`; I-6 is `99ba1dd86f`), follow-ups.md.
- Classification: Medium / Low, direct route. The change is test code (probes, a gate helper and its spec, the launcher
  tests) and one TESTING.md sentence. No product source changed.
- Testing guideline: `TESTING.md` (rerun by impact, cheap gates and whole suites, machine load, Docker). I own TESTING.md:
  the I-6 sentence review is mine.
- **Validated tree:** my own checkout of `6e53f9df7b` (`/tmp/api697/clone`).
- Whole suites (TESTING.md table, by what the ticket changed): no source changed, so only the web guards apply ("anything").
  The cheap gates apply too: the server typecheck, which the implementer skipped for load.

## Reuse decisions (the implementer's Checks Run, on this round's tree; edits after them were comments only)

| Check | Decision | Why |
| --- | --- | --- |
| IMP-I1-01/02 (BTR-01 bisect never green; green on the decided behavior) | Reused | ran on this tree; the log reads "Blocked team root reason probe: Pass", with a screenshot. I read the new assertions: they keep the admission's code, add its text and close 4004, and assert the refused root is absent from both the listing and the page |
| IMP-I2 (ARP-11 red on the head with a real `dsh` row; pinned green) | Reused | the log shows the cause and "Pass ARP-11"; the diff adds a pinned `DEEPSEEK_HARNESS_COMMAND` and a stronger wait (Codex too) |
| IMP-I3 (MRP 5 red; pinned 7/7) | Reused | "Pass MRP-01 … MRP-07", "no assertion changed" |
| IMP-I5-02/03 (the whole probe; LRL-001 red/green under the forced condition) | Reused | the log shows the forced red and green; the diff counts only the opened Team's requests and keeps the others in `othersAtOpen` |
| IMP-I7-02 (the Windows smoke with portable pwsh; mutation) | Reused | no `pwsh` on this machine; the log shows PASS, then FAIL on the mutation |
| IMP-I4-01/02 (the gate, its spec) | rerun (cheap) | own checkout |
| IMP-I7-01 (the launcher test, its mutation) | rerun (cheap) | own checkout |

## Plan (what no record covers yet)

| Case | Proves | How |
| --- | --- | --- |
| API-001 | AC-003 | `git diff 9a77fba5bc 6e53f9df7b -- TESTING.md`, read against REQ-003 |
| API-002 | AC-002 | the gate spec; the upgrade file with the setting unset and empty; **with a released build (v1.5.15-beta.4, built in its own clone)**, which the implementer could not run for load |
| API-003 | AC-004 | the launcher test file, and the same with `-e DB_TYPE=sqlite` put back (fake Docker only) |
| API-004 | gates | the server `typecheck`; the web guards and audit |
| API-005 | AC-001 | Reused, as above |

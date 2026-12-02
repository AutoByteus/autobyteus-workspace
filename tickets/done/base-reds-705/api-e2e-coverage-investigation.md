# API/E2E Coverage Investigation — autobyteus-705 (base-reds-705)

- Package: requirements-doc.md (REQ-001, REQ-002; AC-001…004), design-spec.md (SR-001, SR-002), implementation-handoff.md
  (IR-001, commit `5f7b4203a9`, base `f63dbee98d` plus the designer's document commits), follow-ups.md.
- Classification: Medium / Low, direct route.
  - Product: `autobyteus-server-ts/src/config/environment-assignment-lines.ts` (SIR-002).
  - Tests: a new spec, and the `delegated-launch-defaults` probe (DLP-006, G5-001).
- Testing guideline: `TESTING.md`. Server source changed, so the whole server suites are due once per ticket:
  - unit and `test:integration` (implementation's row; not run in IR-001);
  - the whole server E2E (mine).
- **Validated tree:** my own checkout of `5f7b4203a9` (`/tmp/api705/clone`). The base `f63dbee98d` (`/tmp/api705/base`) is
  used for failures the change did not cause.

## Reuse decisions

| Check | Decision | Why |
| --- | --- | --- |
| IMP-02/03 (the base reproductions and bisects) | Reused | the commits do not change; the logs name each red commit |
| IMP-04 (each case alone and in the failing pair, green) and IMP-05 (the whole probe 32/32) | Reused | ran on this round's tree; "Summary: {"pass": 32, "fail": 0}"; I read the probe diff: setup only (every Team group expanded; stripped members carry the Team's launch as an upgrade gives them), no assertion changed |
| IMP-01 (spec red/green), IMP-06 (config units) | rerun (cheap) | own checkout |

## Plan (what no record covers)

| Case | Proves | How |
| --- | --- | --- |
| API-001 | AC-002, AC-004 | the new spec green; red with the base helper; the config units |
| API-002 | REQ-002 at the real server | my `env-roundtrip.mjs`: the built server on a test `.env` (comment, `export`, a quoted value, a blank line) in four shapes (LF and CRLF, with and without a final newline); `updateServerSetting` then `deleteServerSetting` through GraphQL; bytes compared. On the fix, and on a build with the base helper (the control) |
| API-003 | AC-001 | Reused, as above |
| API-004 | gates | the server typecheck; the web guards |
| API-005 | whole suites | the whole server E2E, the unit suite, `test:integration`; failures run on the base |

# API/E2E Execution Coverage Report — small-reds-725, Round B

## Round

- Investigation: `api-e2e-coverage-investigation.md`; record: `api-e2e-revision-record.md` (`API-REV-001`).
- Round 1; trigger IR-001 (direct, Medium/Low). Base merged since the prior round: `No`. The implementation's rebase onto `5838dae16b` was checked: its runs stand.
- Evidence: `/Users/normy/autobyteus_org/autobyteus-worktrees/small-reds-725-round-b/tickets/in-progress/small-reds-725-round-b/evidence/` (`api/API-01-*`; the implementation's `B1/`, `B2/`, `B3/`, `setup/`).

## Routing Classification

- `Medium` / `Low`, `Direct Low-Risk`. Output: `Delivery`. Test-code review: `Not Required — direct low-risk route`.

## Cases

| Case ID | Criteria | Command | Env | Result | Evidence | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-B2a | `env -i PATH HOME TMPDIR=<default /var/folders/…> node --test scripts/desktop-package/*.test.mjs`; `… python3 -m unittest discover -s scripts/tests -p 'test_desktop_release*.py'` | macOS, `ec86f0a7e3`, load 59.87 (cheap check) | Pass | `evidence/api/API-01-release-scripts-default-tmpdir.log` | `# tests 84` / `# pass 84` / `# fail 0`; `Ran 24 tests`, `OK` | the unresolved default `TMPDIR` (`/var/…`) that failed 27 and 2 cases before |
| API-02 | B1, B3b, follow-ups | review (see the investigation) | — | Pass | investigation, "Review Findings" | readers via `agentStreamFramesOf`; the Org batch unpacking matches the product shape; the probes' preflight runs after their server is up | — |
| API-R1 | AC-B1, AC-B1g, AC-B2b, AC-B3a, AC-B3b, AC-BZ | the implementation's B1, B2, B3 and setup evidence | — | Reused | (handoff) | lifecycle `4/4` live (both CLIs, idle and loaded); transport `9/9`; the 16 files load (90 gated skips); AGY unit `7/7`; retired-model red at the preflight naming the offered models; B2b answer; B3a model list; typecheck at baseline | still holds after the rebase (above) |

## Acceptance-Criteria Proof

| Criterion | Critical | Proven By | Result |
| --- | --- | --- | --- |
| AC-B1 | Yes | API-R1, API-02 | Proven |
| AC-B1g | No | API-R1 | "Not run: Grok usage" (429 `free-usage-exhausted`), as the AC allows |
| AC-B2a | Yes | API-01 (+ the implementation's run) | Proven independently |
| AC-B2b | Yes | API-R1 (`evidence/B2/IMP-B2b-beta8-pretag-answer.md`) | Proven (reused) |
| AC-B2c | — | — | Out of the round (SR-002 / DEC-B3); FU-001 |
| AC-B3a | Yes | API-R1 | Proven (reused): `gemini-3.8-flash` still offered, so no change |
| AC-B3b | Yes | API-R1, API-02 | Proven (reused) |
| AC-BZ | Yes | API-R1 | Proven (reused); the web typecheck was not run (only `.mjs` probes changed there) |

## Validation Confidence Scorecard (Mandatory)

| Category | Final |
| --- | --- |
| requirement proof | 94% |
| boundary directness | 92% (most B1 live suites ran only as gated loads; the AGY probes only to their preflight) |
| realism | 92% |
| environment | 94% |
| failure and recovery | 92% |
| user surface | N/A |
| durable regression | 93% |

- Overall: **92.8%**. No category is below 90%, and every critical criterion is proven.

## Broader Validation Decision

- `Not Required`: the round is test code and test support. The changed boundaries ran: a live suite, scripted transport, release-script tests and the preflight.

## Durable Coverage Changed In The Codebase

- None by API/E2E.

## Cleanup

- The release-script tests clean up their own temp folders. Nothing else was run.

## Latest Authoritative Result

- Result: `Pass`. Next: `/delivery_engineer`.
- New base reds (from the handoff; none new by API/E2E): the AGY probes' start (fixed here), FU-001 (product), FU-002 (stale test). FU-001 and FU-002 are urgent and not yet marked Sent.
- Release only on the founder's word.

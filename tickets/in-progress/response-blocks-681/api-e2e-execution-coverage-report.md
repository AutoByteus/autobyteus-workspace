# API/E2E Execution Coverage Report

## Round

- Coverage investigation: `tickets/in-progress/response-blocks-681/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `tickets/in-progress/response-blocks-681/api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `tickets/in-progress/response-blocks-681/api-e2e-test-progress.md`
- Round and trigger: round 1; IR-002 (head `c00f45d3e8`), direct from implementation.
- Prior round reviewed: none.
- Deviations from the plan:
  - My first RB-004 tried to unfold the Workspaces tree before it had loaded. It now waits for the row.
  - My first RB-005 assertion used the probe's "block of one call" count, which flags any one-call turn. It now asserts
    that the one block holds both the text and the call.
  - Both reran green.
- Evidence folder: `tickets/in-progress/response-blocks-681/evidence/api-e2e/`
- Server isolation (design S-5): every server under `env -i` with an allowlist, never on `~/.autobyteus` data (the probe's
  backend allowlist and refusal; the probe, builds and suites launched under `env -i`).

## Routing Classification

- Task size: `Medium`
- Architectural risk: `Low`
- Input route: `Direct`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not required` by policy (direct route)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings |
| --- | --- | --- | --- | --- |
| ENV-1 | `c00f45d3e8`, plus my probe edits | macOS arm64, Node 22, headless Chrome | server `prebuild` and `build`, `build:mobile-web` (02:23); `response-blocks-probe.mjs`: the built node on its own data root and HOME, the in-process scripted LM Studio model, `nuxt dev` | desktop 1440×900, phone 390×844; synthetic pictures |
| ENV-2 | base `1131b41003` (fresh `--no-local` clone `/tmp/api681/base`, frozen install, server and phone builds) with the branch's probe file | same | same | same |
| ENV-3 | ENV-1 | macOS arm64, Node 22 | web suite, typechecks, guards, audit | `env -i`, HOME fresh; load 50–180 |

## Cases

| Case ID | Criteria | Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-001 | AC-001, AC-002, AC-003, AC-005, REQ-004, DEC-004 | desktop (live member load, direct open, reload) and phone; Team, standalone, Org | `env -i … node autobyteus-web/tests/e2e/response-blocks-probe.mjs --output-dir <dir>` (RB-001…RB-005; RB-004 and RB-005 new) | ENV-1 | Pass | `API-001-probe-branch/response-blocks-probe.json`, 19 screenshots | `5 passed`. RB-002: `agentBlocks 1`, `oneToolBlocks 0` at the desktop live member load, the phone, the direct open, finished and reloaded. RB-003: 1 block, desktop and phone. **RB-004 (Org member):** 1 block, 0 one-call blocks at the desktop live member load, the phone, finished and reopened. **RB-005:** opened: 1 block holding "Checking note 1 first." and the pending `read_file` with `{"disabled": false, "inAgentBlock": true}` Approve; approved in the feed: 1 block, no control left, "Note 1 checked." in it. RB-001: `turnId` on every agent output (standalone, Team member, Org member) | phone console: 11 × 401 on `/favicon.ico` only (backend log) |
| API-002 | old vs new | as API-001 | the same probe file on the base | ENV-2 | Pass (the base fails as required) | `API-002-probe-base/response-blocks-probe-base.json`, screenshots | base: RB-002 `the turn shows as 10 agent blocks`; **RB-004 `agentBlocks: 10, oneToolBlocks: 9`**; **RB-005: approved → 2 agent blocks** (the turn's continuation after the approval starts a new block: C-2); RB-003 and RB-001 pass on the base too (as IMP-012 noted for RB-003) | |
| API-003 | AC-004 | suites and gates | `test:nuxt --run`; web and server `typecheck`; `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | ENV-3 | Pass | `API-003-suites/*` | web `835 passed`, `6498 passed`; typechecks production 0, tests at baseline (web 85, server 971); guards and audit pass | the web suite holds 674's and 677's row specs |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By | Result | Notes |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-001 (RB-002, RB-004, RB-005), API-002, unit specs | Proven | Team and Org rendered; the pending approval in the block with its controls (W-3) |
| AC-002 | Yes | API-001 (RB-003, RB-005 approved), unit specs | Proven | |
| AC-003 | Yes | API-001, API-002 | Proven | Team, Org and standalone; desktop and phone; before and after |
| AC-004 | Yes | API-003 | Proven | |
| AC-005 | Yes | API-001 (RB-002 direct open and phone), unit specs | Proven | the window-eviction and repeated input state case: unit specs |

## Test-Code Changes

| File | Change |
| --- | --- |
| `autobyteus-web/tests/e2e/response-blocks-probe.mjs` | RB-004 (an Org of two agents; the reader's 130-call turn; desktop live member load, phone, released, reopened); RB-005 (a Team with approvals on; the pending call at a live member load; approved in the feed); the `ORGB` release at cleanup; header lines |

## Confidence

- Result: **Pass**. Confidence: **96%**.
- Every criterion is proven rendered on a real node, on Team, Org and standalone runs, desktop and phone. The same probe
  fails on the base for the Team, the Org and the approval flow.
- What lowers confidence: the window-eviction / repeated-input-state case of AC-005 is spec-only.

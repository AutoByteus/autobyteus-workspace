# API/E2E Coverage Investigation — conversation-order-688 (autobyteus-688), Part A

## Investigation Meta

- Requirements: `requirements-doc.md` (Part A: REQ-A1 … REQ-A5; DEC-005, DEC-007/010, DEC-008). Design spec: `design-spec.md`.
- Implementation handoff: `implementation-handoff.md` (IR-001, Part A). Route: direct (Medium / Low). Part B is a later package.
- API/E2E revision record: `api-e2e-revision-record.md`. Current revision ID: `API-REV-001`.
- Round 1. Trigger: IR-001 (`15a626a095`; base `origin/personal` `373d9e42cd`).
- Testing guideline: `TESTING.md` (root), plus the package's rules:
  - one heavy run at a time with `--maxWorkers=2`, waiting while the load is over 40;
  - every test server and the harness under `env -i`;
  - synthesized data only.
- Build inputs: the root `package.json` gained a script. The implementation's fresh-start build (IMP-06) covers it, and nothing that build reads changed since.

## Current Requirement And Design Basis

- **A-1:** an invariant harness. One synthetic history goes through every way a conversation is opened, with the real node writers and readers and the real web parsers and handlers. Part B's known defects (F-2, F-3, F-4) are recorded as `it.fails` (DEC-008). Phone case MSP-688-1 (DEC-010).
- **A-2:** the run list's live activity time is the frame's node time; a frame with no node time leaves it unchanged (DEC-005).
- **A-3:** a doc sentence.
- **F-1 (REQ-A5):** the direct inter-agent builder writes `inter_agent_delivery`.

## Supported Scenarios And Real Usage

- SC-1 … SC-6 (requirements).
- For A-2: every live frame of an open run moves the run list's time. For F-1: an agent messages another run with `send_message_to`, and the receiver's conversation is read back after a reload.

## Changed Surface And Boundary Classification

| Surface | Affected | Repository evidence | Not exercised by it | Broader mode |
| --- | --- | --- | --- | --- |
| A-1 harness (node writers/readers + web parsers/handlers, no socket) | New | IMP-03 (33/33; founder's case fails on beta.5) | the real wire | MSP-688-1, the whole phone probe |
| A-2: every live frame's run-list effect (web) | Yes | IMP-01 spec | real frames carrying the node times DEC-005 reads | the contract requires them (`serverTimeSchema`); the whole phone probe exercises live frames on real nodes |
| F-1: the direct inter-agent builder (server) | Yes | IMP-02 unit; H-mixed (harness) | a real `send_message_to` stored and read back on a built node | new built-server case MS-E2E-005, with a control |
| A-3 doc | Yes | — | — | read against the code |
| Phone (MSP-688-1) | New | IMP-04 (alone) | the rest of the phone probe on this branch | the whole phone probe |

## Existing Durable Coverage Inventory

| Path / Test | Decision | Action |
| --- | --- | --- |
| `test-support/conversation-order/` (`pnpm test:conversation-order`) | New (implementation) | rerun |
| `services/agentStreaming/__tests__/agentStreamMessageProjector.spec.ts`, `services/runHydration/__tests__/handOverReadingMemberLoad.spec.ts` | Valid | rerun |
| `autobyteus-server-ts/tests/e2e/agent-collaboration/message-sender-built-server.e2e.test.ts` (MS-E2E-001…004, autobyteus-677) | Valid; no message between two runs | add MS-E2E-005 |
| `autobyteus-web/tests/e2e/mobile-conversation-order-688-cases.mjs` (MSP-688-1) | New (implementation) | the whole probe |

## Planned Cases

| Case ID | Criteria | Boundary | Kind | Command |
| --- | --- | --- | --- | --- |
| API-01 | AC-A1 | the invariant harness | Existing (new suite) | `env -i … pnpm test:conversation-order --maxWorkers=2` |
| API-02 | AC-A2, AC-A4's spec | web specs | Existing | `vitest run agentStreamMessageProjector.spec.ts handOverReadingMemberLoad.spec.ts` |
| API-03 | AC-A5 (REQ-A5's outcome) | two built nodes' suite; a message between two standalone runs; an AGY receiver | Durable (new MS-E2E-005) + control | `env -i … vitest run tests/e2e/agent-collaboration/message-sender-built-server.e2e.test.ts` |
| API-04 | AC-A3 | doc against code | Review | read |
| API-05 | AC-A1 (phone), A-2 regression | the whole phone probe (MSP-688-1 included) | Existing | `build:mobile-web`; `test:e2e:mobile-shell --output-dir=<dir>` |
| API-06 | — | neighbouring server unit tests (F-1); hygiene | Existing | `vitest run tests/unit/agent-communication tests/unit/agent-memory`; hygiene script |

## Not Tested / Infeasible / Deferred (planned)

| Behavior | Reason | Risk |
| --- | --- | --- |
| AC-A4 (merge after the PM's word) | Delivery's step (beta.6 is out, SR-011) | — |
| Eleven reads and a runtime switch on the phone | DEC-010 (the integration layer proves them, IMP-03) | Low |
| The beta.5 control of the founder's case | IMP-03 ran it with this harness; the harness and product are unchanged since | — |

## Investigation Decision

- Proceed: `Yes`. Durable coverage added: `Yes` (MS-E2E-005). Reroute: `No`.

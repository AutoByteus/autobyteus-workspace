# API/E2E Coverage Investigation — org-view-live-684 (autobyteus-684)

## Investigation Meta

- Requirements: `requirements-doc.md` (SR-001, Approved). Design spec: `design-spec.md` (SR-001).
- Implementation handoff: `implementation-handoff.md` (IR-001). Route: direct (Small / Low; no independent review).
- API/E2E revision record: `api-e2e-revision-record.md`. Current revision ID: `API-REV-001`.
- Round 1. Trigger: the implementation engineer's IR-001 (fix `49f35eda9a`, documents `566cb2e691`).
- Testing guideline: `TESTING.md` (root).
  - The phone probe runs on its own nodes (scripted AGY; no model, no keys); its desktop pages run on a Nuxt dev server from source.
  - Builds used: the server `dist` (no server change in this ticket) and the phone bundle, rebuilt by me after the fix.
  - No build input changed (`git diff --name-only` of the fix: one store, one spec), so no fresh start is needed.

## Current Requirement And Design Basis

An Org member's composer access is derived from the Org store's pending-send registry. That registry was a plain `Map`, so a view snapshot taken during a send left the access read-only after the send ended. On the phone, Stop stayed disabled (MSP-82) and Send didn't come back (MSP-87); the desktop had the same defect. The fix makes the registry tracked (`shallowReactive`). Nothing else changes: no contract, no server change.

## Supported Scenarios And Real Usage

- A person opens a new Org (never started) in its own view, picks a member and sends the first message. The Org starts, and its view takes a snapshot of the newly live unit during the send. The person then needs to stop the member, or send again once it is idle.
- Two clients: the phone (MSP-82, MSP-87) and the desktop (AC-003).

## Changed Surface And Boundary Classification

| Surface | Affected | Repository evidence | Not exercised by it | Broader mode |
| --- | --- | --- | --- | --- |
| Org store → composer (web) | Yes | AC-001 spec (fails on the base), IMP-01 | a real node's in-band snapshot during a real send | phone and desktop probes on a real stack |
| Phone (MSP-82, MSP-87) | Yes | IMP-02 (alone), IMP-03 (whole probe, 117/120) | — | the whole phone probe, rerun by me |
| Desktop (AC-003) | Yes | IMP-04, a temporary case (not committed) | Send after a turn that ends by itself (in IMP-04 the person pressed Stop first); durable coverage | new durable case MSP-684-1, with a base control |
| Server, contracts, persisted data | No | — | — | none |

## Existing Durable Coverage Inventory

| Path / Test | Decision | Action |
| --- | --- | --- |
| `services/agentOrgExecution/__tests__/agentOrgComposerSubmission.spec.ts` (`autobyteus-684` describe) | Valid (AC-001) | rerun |
| `tests/e2e/mobile-send-delivery-cases.mjs`, `mobile-stop-generation-cases.mjs` (MSP-82, MSP-87) | Valid; they were red before this fix | rerun in the whole probe |
| A desktop case for an Org started from its own view | Missing | new `tests/e2e/desktop-org-composer-cases.mjs` (MSP-684-1), wired into the phone probe |

## Planned Cases

| Case ID | Criteria | Boundary | Kind | Command |
| --- | --- | --- | --- | --- |
| API-01 | AC-001 | web spec (real store, stream service over a fake socket, mounted composer) | Existing | `pnpm exec vitest run services/agentOrgExecution/__tests__/agentOrgComposerSubmission.spec.ts` |
| API-02 | AC-003 | desktop browser on the probe's stack | Durable (new MSP-684-1) + base control | `pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-684-1 --output-dir=<dir>` |
| API-03 | AC-002 | the whole phone probe (MSP-82, MSP-87, MSP-684-1 included) | Existing + new | `pnpm -C autobyteus-web build:mobile-web`; `test:e2e:mobile-shell --output-dir=<dir>` |
| API-04 | — | the probe's case-ID spec; web typecheck; guards | Existing | `vitest run tests/e2e/__tests__/mobile-shell-case-ids.spec.ts`; `pnpm typecheck`; `guard:*` |

## Not Tested / Infeasible / Deferred (planned)

| Behavior | Reason | Risk |
| --- | --- | --- |
| Electron's packaged window | The desktop renderer is the same web app; no Electron code changed | — |
| An Org's own Team member on the desktop | MSP-82's second journey covers it on the phone; the store path is the same | — |

## Investigation Decision

- Proceed: `Yes`. Durable coverage added: `Yes` (MSP-684-1). Reroute: `No`.

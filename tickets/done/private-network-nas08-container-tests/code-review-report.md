# Code Review Report — autobyteus-107 / Task 98 Round 12 `private-network-nas08-container-tests`

## CRR-001: Implementation Review of IR-001 (latest authoritative result)

### Review Round Meta

- Review Entry Point: `Implementation Review`, round 1. Scope: `Full Review` of `81bc988980..7f3367f53f` outside `tickets/`. That is one test file, five added lines, all in commit `0529a7fe98`.
- Trigger: the user's standing rule DEC-004 requires an independent code review before merge. The user chose this review; the ticket was not reclassified. The ticket is urgent: it is FU-001 of Round 11.
- What I reviewed:
  - Ticket documents: `requirements-doc.md`, `design-spec.md` (SR-002, including its Rejection Log), `design-review-report.md` (ARCH-REV-001 Pass 9.9, with AR-001 applied), `implementation-handoff.md` (IR-001) and `follow-ups.md` (FU-001).
  - Evidence: IMP-03/05 (the file before and after), IMP-06 (two mutants), IMP-07 (a probe of who calls the check), IMP-08 (the marker file really absent), IMP-11/11b (the whole server unit suite compared before and after, and the flaky case), IMP-12 and IMP-15.
  - Code:
    - `server-addressing/runs-in-container.ts`
    - every place `src` imports it (five)
    - `private-network-composition.ts:136` (the role's wiring)
    - `remote-collaboration-services.ts:107` (the peer directory's default)
    - `node-network-service.ts` (the admission facts)
    - `private-network-role.test.ts:72–95` (where the container state is tested)
    - the two other test files that import the module
- Classification: Small / Low. Confirmed: a test-only stand-in, with no change under `src`.

### Use Cases And Behavior Basis

- **The defect.** `runsInContainer()` reads `/.dockerenv` once per process. `composePrivateNetwork` passes this real function to `PrivateNetworkRole`. The role's `vpnOverview` puts `container` first in its rule order, so in any container the two NAS-08 overview cases received `container` where they expect `notRouted`. These cases test the resolver, not the machine. The result depended on the host, so the test was wrong; the product was not.
- **The fix.** A file-level `vi.mock` of the module returns `runsInContainer: () => false`.
  - The factory returns a plain function, not a `vi.fn`, so the `vi.restoreAllMocks()` in the file's `afterEach` leaves it in place.
  - The mocked module path resolves to the same module that `src` imports, which IMP-07 confirms. With the stand-in in place the real `fs.existsSync('/.dockerenv')` call is made 0 times, and in the positive control without it, 1 time.
- **Container coverage is kept.** `private-network-role.test.ts:95` still checks `container` → `{ state: "container", … }` through an injected `runsInContainer`. That file is untouched and passes (IMP-09).
- **The comment is accurate.** All three readers it names exist and take the check from this module:
  - the VPN overview, through the role's wiring
  - the admission facts (`node-network-service.ts`)
  - the peer directory (`remote-collaboration-services.ts:107`, the default)

  IMP-07 shows that only the overview is asked in the six cases today. The file-level stand-in also covers the other two for later cases.

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | Injecting `runsInContainer` into `composePrivateNetwork` would avoid mocking a module | Reject | The design's Rejection Log rejects this as a `src` change outside the Scope Guardrail. Mocking a module that reads the host at a module boundary is proportionate here. The role itself already accepts the function by injection, and its own test uses that |
| C-2 | Nothing checks that the composition wires the real `runsInContainer` into the role | Reject (this ticket) | This was already true at the base, and this change neither adds nor hides it. It is already recorded as autobyteus-98 FU-009 |
| C-3 | The suite comparison shows one "newly failing" case in `user-file-routes.test.ts` (ETag F-cases) | Reject (this ticket) | A test-file stand-in in a different file cannot affect it. IMP-11b runs that file alone: 3 to 5 cases fail per run, and a different set each time. It is a known flaky case (autobyteus-55 FU-009) |
| C-4 | 21 other cases in 7 server unit files fail in this container | Reject (this ticket) | The same cases fail before and after the change (IMP-11). They are already recorded as FU-001 and were sent to the Solution Designer |

### Structural Checks

- **Runtime correctness (category 1):** Pass.
  - The file goes from 2 failed and 4 passed to 6 passed (IMP-03, IMP-05).
  - With `/.dockerenv` really absent, in a private mount namespace where the machine's file is untouched, it passes 6 of 6 both with and without the stand-in (IMP-08). The stand-in therefore matches an ordinary machine and hides nothing.
- **Data contract, spines (categories 2–3):** N/A. No product code changed.
- **Ownership (category 4):** Pass. The host fact is stood in where the test enters the code, and the container behavior stays with the role's own test.
- **Dependencies (category 5):** Pass. There are no `src` edges, and the cycle counts are identical before and after (IMP-12).
- **Interfaces, files, naming (categories 6–8):** Pass. The comment says why and points to where container coverage lives. AR-001's wording fix is applied.
- **Legacy and cleanup (categories 9–10):** Pass. Nothing was left behind or skipped.
- **Tests and readiness (category 11):** Pass.
  - Each of the two mutants (stand-in removed; stand-in answering `true`) fails exactly the two NAS-08 cases (IMP-06).
  - The typechecks match the baselines: server production 0 and tests 848 in 275; web production 0 and tests 85 in 35.
  - The catalog, licensing, hygiene, secret gate and scope oracle all pass. The scope oracle confirms the only change is the five added lines.

Source size: no implementation source changed.

### Review Scorecard

All 11 categories score 10. Overall **10/10**, `Pass`. No findings, no Low.

### Follow-ups

None added. FU-001 (the 21 other cases that fail on the base) is already recorded and sent.

### Recipient

`/api_e2e_engineer` (primary). `/implementation_engineer` (informational).

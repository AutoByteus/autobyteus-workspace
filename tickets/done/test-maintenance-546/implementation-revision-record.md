# Implementation Revision Record

The current code and `implementation-handoff.md` are the authority. This record locates each implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, `handoff-implementation-round-a.md`, SR-002 (Round A, direct route) | N/A | `Initial Baseline` | SR-001, SR-002; ARCH-REV N/A; CRR N/A; API-REV N/A; DR N/A | A1–A15 done or recorded; A1 and A2 were test drift (no product defect); one possible product defect found (FU-004, large-hub L-010) → Solution Designer |

| IR-002 | Solution Designer, SR-003 decisions (DEC-005, DEC-006) on IR-001's open points | N/A | `Solution Revision` | SR-003 | No code change; L-010 known and owned by Round C (REQ-014); A13 journey known and owned by Round B (REQ-015); Round A → API/E2E |
| IR-003 | Delivery Engineer, `delivery-revision-record.md` DR-001 (Blocked) | WEB-CHAT-A race on the merged head | `Local Fix` | SR-003; DR-001 | `github-skill-sources-probe.mjs` waits for every runtime's availability before opening the model menu and for the opening's re-check before choosing a runtime; 6/6 on the merged head; → API/E2E |

## Revision Entries

### IR-001 — Round A: test, probe, fixture and asset items A1–A15

- Triggering role, report path, and round: Solution Designer, `tickets/in-progress/test-maintenance-546/handoff-implementation-round-a.md`, Round A, implementation round 1.
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: the Round A commits on `codex/test-maintenance-546` and `implementation-handoff.md`.
- Related solution revision IDs: `SR-001`, `SR-002`. Architecture-review, code-review, API/E2E and delivery: `N/A`.
- Why this baseline is recorded: the initial implementation of Round A.
- Approved behavior or requirement IDs affected: REQ-002..REQ-008 (AC-002..AC-008).
- Implementation delta: tests, probes, fixtures, the iOS icon set and TESTING.md only; no product source changed. Per item in the handoff.
- Changed files or areas: `autobyteus-server-ts/tests/**`, `autobyteus-web/tests/e2e/**`, `autobyteus-ios/…/AppIcon.appiconset`, `TESTING.md`.
- Local validation and result: per item (IMP-A1 … IMP-A15) in the handoff's Checks Run.
- Next recipient or routing: `get_handoff_rules`. FU-004 is a possible product defect (DEC-004), so the result goes to the Solution Designer.
- Remaining limitations or risks: L-010 (FU-004) open; RR-11 skipped (needs a pre-526 build); the root-skip cases not run as root.

### IR-002 — SR-003 decisions on IR-001's open points

- Triggering role, report path, and round: Solution Designer, `solution-revision-record.md` SR-003 (`requirements-doc.md` DEC-005, DEC-006), Round A, implementation round 2.
- Triggering finding IDs: N/A (IR-001's open points: FU-004 and A13).
- Classification: `Solution Revision`
- Prior authoritative result: IR-001 (`9b826a0d31` and earlier).
- Current authoritative result: the same code. `implementation-handoff.md` § Known And Owned Elsewhere.
- Related solution revision IDs: `SR-003`.
- Why this revision is recorded: the open points are decided. L-010 is a product defect owned by Round C (REQ-014), with the cause found first; it stays failing and is not loosened. The A13 journey rebuild is owned by Round B (REQ-015); Round A keeps the three repairs.
- Approved behavior or requirement IDs affected: REQ-014 and REQ-015 (new, other rounds). Round A's REQ-002..REQ-008 are unchanged.
- Implementation delta: none in code. FU-004 in `follow-ups.md` is marked as taken into the ticket (REQ-014).
- Local validation and result: unchanged from IR-001.
- Next recipient or routing: `get_handoff_rules`, Medium/Low direct route → `/api_e2e_engineer`.
- Remaining limitations or risks: L-010 and N-001..N-009 fail on this branch by decision; RR-11 skipped (needs a pre-526 build); the root-skip cases not run as root.

### IR-003 — WEB-CHAT-A waits for runtime availability (Local Fix, delivery DR-001)

- Triggering role, report path, and round: Delivery Engineer, `delivery-revision-record.md` DR-001 and `evidence/delivery/rerun-API-R1-github-skill-sources-WEB-CHAT-A-race.txt`, after the merge of `origin/personal` (`2da617c87d`).
- Triggering finding IDs: WEB-CHAT-A (A15) failing 2 of 4 runs on the merged head.
- Classification: `Local Fix` (a race in test code).
- Prior authoritative result: IR-002.
- Current authoritative result: the IR-003 commit and `implementation-handoff.md` § "IR-003: WEB-CHAT-A".
- Cause: the probe opened the model menu before every runtime's availability had answered. The menu opens upward, so later answers moved the runtime rows under the resting pointer, and the hovered row replaced Codex's models with its own. Reproduced with an instrumented throwaway copy, now deleted.
- Implementation delta: `autobyteus-web/tests/e2e/github-skill-sources-probe.mjs` adds `runtimeAvailabilitySettled` (the page's `runtimeAvailability` store) and waits on it before opening the menu and again before choosing the runtime. It waits for the Codex list before the option click. No assertion changed.
- Other probes checked: listed in the handoff. Only WEB-CHAT-A was unguarded.
- Local validation and result: 6 of 6 full runs on the merged head at loads 41–185 (`evidence/IMP-A15-webchat-race.log`).
- Next recipient or routing: `get_handoff_rules`, Medium/Low direct route → `/api_e2e_engineer`, which re-validates A15 on the merged state for delivery.
- Remaining limitations or risks: unchanged from IR-002.

# Implementation Revision Record

The current code and `implementation-handoff.md` are authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, design spec SR-001 (direct); I-1 decided in SR-002 | N/A | `Initial Baseline` | SR-001, SR-002 | I-1…I-7 done; every probe item green on the head, each with its cause; no product change |

## Revision Entries

### IR-001 — the base's reds of 623, each traced and fixed in its test

- Triggering role, report path, and round: Solution Designer, `design-spec.md` (SR-001), direct route; I-1's Design Impact answered by SR-002.
- Triggering finding IDs: N/A (the items are FU-623-03…07).
- Classification: `Initial Baseline`.
- Prior authoritative result: N/A.
- Current authoritative result: see `implementation-handoff.md`. Every red was a test's, none the product's:
  - I-1 BTR-01: never green; asserts 461's decided behavior (O-10a), per SR-002;
  - I-2 ARP-11 and I-3 MRP-01/02/04/05/06: a real `dsh` (DeepSeek Harness) on this computer's PATH added a sixth runtime row; the probes now pin its command like every other runtime's; ARP-11's wait also covers the Codex account it reads;
  - I-4: the gate reads the setting before resolving it (a helper with a unit spec); the released-build run is left to API/E2E (load);
  - I-5 LRL-001: counts only its own Team's requests; the run history's sync also opens every Team run earlier cases left active, by design (`reconcileDiscoveredActiveRuns`);
  - I-6: TESTING.md's Docker sentence, in its own `docs(testing)` commit;
  - I-7: the launcher test and the Windows smoke assert no `DB_TYPE`/`DATABASE_URL` in `docker run`.
- Related solution revision IDs: SR-001, SR-002.
- Related architecture-review revision IDs: N/A.
- Related code-review revision IDs: N/A.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this baseline or implementation revision is recorded: the initial implementation.
- Approved behavior or requirement IDs affected: REQ-001…REQ-004, AC-001…AC-005.
- Implementation delta: test code and one TESTING.md sentence; no product source.
- Changed files or areas: see `implementation-handoff.md`, Key Files Or Areas.
- Local validation and result: `implementation-handoff.md`, Checks Run.
- Next recipient or routing: `/api_e2e_engineer` (Medium / Low, direct).
- Remaining limitations or risks: `implementation-handoff.md`, Known Risks.

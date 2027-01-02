# autobyteus-163 · `runtime-management` no longer imports `agent-execution`

**What changed.** A server refactor with no change in behavior. Four small readers of Claude SDK values now live in the Claude SDK client's folder, our own permission-mode type gave way to the SDK's, and dead code in the touched files is gone. The dependency between the two folders now runs one way.

40 files outside the ticket folder, +264 −519 (25 source, 15 test).

**Route.** Small / Low, direct route after API/E2E. By the user's standing rule: architecture review (ARCH-REV-002, Pass) and independent code review (CRR-004, Pass).

**Proof.** API-REV-001 Pass, 95%. All four acceptance criteria proven; delivery verified them from the evidence. Twelve journeys on the built server answered the same on the old and the new build, with the real `claude` CLI and a scripted model. No user check needed, no accepted risk.

**Base.** `personal` had moved 35 commits (autobyteus-7 and `1.5.24-beta.8`). No file changed on both sides; autobyteus-7 changes the Claude session start, so delivery merged it and reran the gates and the places where the two changes meet. All passed.

**Not tested.** A real model or a signed-in account, live suites that need a vault key, macOS, Windows.

**Follow-ups** ([follow-ups.md](follow-ups.md)). FU-009 (urgent, already sent on 2027-01-02): the gated `claude-api-key` live scenario cannot pass, on the base as well. FU-001, FU-002, FU-003 and FU-005 to FU-008 are pending, none urgent. FU-004 was done here.

**Release.** None.

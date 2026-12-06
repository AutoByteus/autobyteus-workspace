# Handoff — architecture review, autobyteus-60 (compaction-card-placement-60)

- From: Solution Designer, 2026-12-06
- To: `/architecture_reviewer` (rule: Architecture Design Complete with `architectural_risk=High`)
- Classification: task_size `Small`, architectural_risk `High`. The full route applies: the Task says "This change is not 'low risk': take an independent code review; do not use the shortened route."
- Worktree: `/home/autobyteus/workspace/autobyteus-60`, branch `autobyteus-60-compaction-card-placement` (no push remote), base `origin/personal` `db4d07c775`
- Requester: `/project_task_manager` (run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`), Project Task autobyteus-60. No release in this Task. The manager wants the merge commit and the first beta that carries it.

## Package

All files are in `tickets/in-progress/compaction-card-placement-60/`:
- `requirements-doc.md`: Approved, within the direction.
- `investigation-notes.md`: the evidence, and the census the Task requires of every block continuer, closer and reader.
- `design-spec.md`: Ready.
- `solution-revision-record.md`: SR-001.
- `follow-ups.md`: FU-001, the card's look, for the user.
- `probes/`: the P1–P3 and R1–R3 reproductions.

## In one paragraph

Since 681 (`dc8cfcd886`, v1.5.15-beta.6), `findOrCreateAIMessage` continues a complete block of the same turn. That is right after a load, but wrong after a provider compaction ended the block: Claude, Grok, DeepSeek Harness and Antigravity keep the turn id, so the rest of the turn joins the "before" block. The card, placed by time before the next later block, then falls to the end, live and after a reload.

The design:
- the block records `endedAtCompaction`, set by the existing compaction close **whenever it applies, even on an already-complete block** (the reload-then-live-compaction case, E-7);
- the continue rule does not continue such a block.

The change is three web files, with no wire, stored-data or look change. A prototype (reverted) turned P1, P2 and R1–R3 green. P3, `turnBlockContinuation.spec.ts`, `AgentCompactionLiveFlow.spec.ts` and 361 tests in `services/agentStreaming` and `services/eventMonitor` stayed green.

## Points worth the reviewer's attention

1. DEC-001: a compaction splits one response into two blocks again. This is the tested contract from June, not a contradiction of 681's goal (681 targeted the load split).
2. The census, investigation §A–C: B6, the tool-error close, is deliberately unchanged.
3. ASM-001: the card at an equal millisecond goes after the block. This is accepted, with a check in the rendered run.

## Constraints for every later stage

- Do not touch `autobyteus-web/services/agentStreaming/agentRunStreamReconnection.ts` or its spec (another manager's uncommitted autobyteus-738 work). The manager has already been told the fix does not touch them.
- Known failures on the base that are not ours (autobyteus-16):
  - the three tests that fail as root;
  - `autobyteus-web/stores/__tests__/projectRunsStore.spec.ts`, "keeps one read per Project in flight and one queued; an older answer never replaces a newer one" (flaky).

  Do not fix them here.
- Do not commit `autobyteus-application-sdk-contracts/dist/`, which the test setup builds. Do not use the user's running agents or nodes. Do not run `autobyteus-docker update`. Rule files change only with the user's yes.
- Shared worktree: commit only your own paths (`git commit --only -- <paths>`).

# IMP-01: an unspoken application conversation switched by Save (design Change Sequence step 2)

- Command: `env -i … node tickets/in-progress/configure-switches-running-98/probes/implementation-switch-at-save.mjs <output>` (server built from the worktree)
- Commit: 377b379941 plus the uncommitted steps 1-3 ("before"); the same plus `IMP-01-trial-fix.patch` ("after")
- Environment: Linux, built server, the configuration probe application, scripted Codex app-server (two models; no rollout for a thread without a turn, as Codex answers) and a scripted LM Studio host; no key
- Date: 2026-12-26
- Full results: `IMP-01-probe-before.json`, `IMP-01-probe-after-trial-fix.json`

| Check | Before | With the trial fix |
| --- | --- | --- |
| S0 an unspoken AutoByteus run reopens | Fail | Pass |
| S1 switched, live, no end, nothing sent | Pass | Pass |
| S1 the first message is answered by the saved model | Pass | Pass |
| S2 switched, live, no end | Pass | Pass |
| S2 the empty chat gets no notice and the run no marker | Fail | Pass |
| S2 the first message is answered by the saved model, with no hand-over | Fail | Pass |
| S3 switched, live, no end | Pass | Pass |
| S3 the first message is answered by the saved model | Pass | Pass |
| S4 not switched, with the reason | Pass | Pass |
| S4 live on the old launch, which is stored | Pass | Pass |
| S4 nobody has spoken, another runtime that does not start ran to its end | Fail | Pass |
| S5 not switched, with the reason | Pass | Pass |
| S5 live on the old launch, which is stored | Pass | Pass |
| S5 the old model answers | Pass | Pass |
| S6 both saves switch and keep the chat live | Pass | Pass |
| S6 the next message is answered by the last saved model, with the hand-over | Pass | Pass |
| S4 the old model answers | not reached | Pass |

Server log, before (excerpt):

```
WorkingContextSnapshotRestoreStep failed: Error: Explicit WorkingContext restore requires a current snapshot for agent 'probe_solo_fdc690fd478e47b9998fd047d568ae4a'.
Agent 'probe_solo_fdc690fd478e47b9998fd047d568ae4a': Bootstrap step WorkingContextSnapshotRestoreStep failed.
Agent 'probe_solo_fdc690fd478e47b9998fd047d568ae4a' entered an error state while waiting for idle: [object Object]
RUNTIME_SESSION_LOST {
WorkingContextSnapshotRestoreStep failed: Error: Explicit WorkingContext restore requires a current snapshot for agent 'probe_solo_be8bd95a43e24deb97980a3083b58e19'.
Agent 'probe_solo_be8bd95a43e24deb97980a3083b58e19': Bootstrap step WorkingContextSnapshotRestoreStep failed.
Agent 'probe_solo_be8bd95a43e24deb97980a3083b58e19' entered an error state while waiting for idle: [object Object]
RUNTIME_SWITCH_RESTART_FAILED {
  reason: "Agent 'probe_solo_be8bd95a43e24deb97980a3083b58e19' entered an error state while waiting for idle: [object Object]"
Binding '14cd257b-8323-4bbb-bf57-957c9fe0e239' could not be switched: Codex app server RPC error -32603: stand-in: this model does not start
```

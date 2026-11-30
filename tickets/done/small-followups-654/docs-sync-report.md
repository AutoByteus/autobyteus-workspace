# Docs Sync Report — small-followups-654 (autobyteus-654)

## Scope

- Ticket: `small-followups-654` (autobyteus-654), `task_size: Large`, `architectural_risk: High`, route `Reviewed` (architecture review ARCH-REV-001 Fail, ARCH-REV-002 Fail, ARCH-REV-003 Pass; source reviews CRR-001 Fail, CRR-002 Pass 9.5/10, CRR-005 Pass; API/E2E API-REV-001 … 004; test-code reviews CRR-003 Fail, CRR-004, CRR-006, CRR-007 and CRR-008 Pass). It merges the small follow-ups of the base's earlier tickets: items A, B, C, D, E, H2–H4, I1–I3, J1, K1–K3, L1–L11, M, P, Q (O, J2 and N verified already fine or dropped; F and G left by the Task).
- Trigger: the code reviewer's message after CRR-008 (the MSP-124 collision fixed and reviewed), which returned the package after delivery's rounds 1 (hold for DEC-002) and 2 (the duplicate phone case ID).
- Bootstrap base reference: `origin/personal` @ `0fdf69b620`.
- Integrated base reference used for docs sync: `origin/personal` @ `393eb49593` (74 commits), merged as `e751b8b6bc` (textually clean, kept as a merge commit; reviewed as an exact union in CRR-007). The base did not move after it. Delivery docs edits started only after that merge.
- Post-integration verification reference: HEAD `87052bc3b1`; see `release-deployment-report.md` § Initial Delivery Integration Refresh and `evidence/DEL-post-integration/`.

## Why Docs Were Updated

- Summary: the ticket changes behavior that long-lived docs state: a user file's ETag (J1), `read_file`'s size handling (K1), the Team stream recovery state machine (H2–H4), a runtime switch to the native runtime on reload (I1), the Nodes page row (P), markdown rendering (L8), background tasks of an ended run (L2), the phone and desktop view of a stopped tool call (L7). Several of those statements were true before this ticket and false after it, and one (autobyteus-646's `run_events.md`) named this ticket's I1 as a known issue.
- Why this should live in long-lived project docs: the module docs are what the next change to file serving, the file tools, the Team stream, the Nodes page or the native projection reads first.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project design rules | No change | The ticket follows the rules and adds none. Dead code from L6 (the Claude projection provider and the session reads it left, CR-654-02) was removed in the ticket. |
| `TESTING.md` | New suites and probe cases; a probe case ID collision | No change | The per-ticket case ID form (`MSP-<ticket>-<n>`) and the duplicate-ID guard it names already exist; the collision was caught by that guard and fixed (`MSP-654-1`). Its rule that `HOME` be a resolved path already covers the terminal-test failure API/E2E hit. The fresh-start build for build inputs ran (API-09). |
| `RELEASE.md` | Finalization and release rules | No change | Followed as written. |
| `GLOSSARY.md` | Terms | No change | The "Switch marker" entry is accurate; I1 is a projection rule, not a new term. |
| `autobyteus-server-ts/docs/features/remote_access.md` | User file serving, the ETag | Updated (delivery) | It said a route hands over "its `size` and `modifiedMs`" and that the strong `ETag` is `"<size>-<mtimeMs>"`. J1 changed both: a route hands over its own `stat` and the version is `"<size>-<mtimeMs>-<ctimeMs>-<ino>"`, so a same-size rewrite within the same second changes it. Verified in `user-file-reply.ts`. |
| `autobyteus-ts/docs/tool_schema_and_configuration.md` | The `read_file` surface | Updated (delivery) | "Any other file is read once" was no longer true. K1: a text file is checked by size first; one call returns at most 2 MiB; a whole read of a larger file is refused with a hint; a line range is streamed and stops at the limit with the line to continue from; a single line over the limit is refused; line terminators are kept; the binary rule uses a 64 KiB prefix for a file above the limit. Verified in `read-file.ts` and `read-file-text.ts`. |
| `autobyteus-web/docs/agent_execution_architecture.md` | The Team stream recovery; background tasks | Updated (delivery) | H3 (an invalid in-band snapshot enters `reopen_required`), H4 (`TEAM_STREAM_RECOVERY_WAIT` is waited for every 10 s and never counted as a failure; it said "each is a failed attempt"), H2 (a member open that meets the retry message waits for the recovery to end, up to 30 s, then retries once under the same intent) and L2 (an Offline run's running tasks end as stopped with `run_ended`). Verified in `teamStreamAutoRecovery.ts`, `liveStreamReconnectScheduler.ts`, `TeamStreamingService.ts`, `runHistorySelectionActions.ts`, `agentRuntimeStatusState.ts`. |
| `autobyteus-web/docs/settings.md` | The Nodes page row | Updated (delivery) | The "Layout" paragraph described the pre-654 row (64 rem and 38 rem breakpoints). P, DEC-002 (b): a compact grid, two lines from 48 rem of the card (who, collaboration, actions; server and offer beneath) and stacked below it. Verified in `NodeRow.vue`. |
| `autobyteus-web/docs/content_rendering.md` | Markdown rendering | Updated (delivery) | L8: the markdown typographer is off, so `(c)`, `--` and straight quotes read as written. |
| `autobyteus-web/docs/remote_access.md` | The phone's Activity detail | Updated (delivery) | L7: a stopped call's "Tool execution interrupted." shows as a neutral Note section, not an Error (phone detail and the desktop card). |
| `autobyteus-server-ts/docs/modules/run_events.md` | Run events (autobyteus-646, on the base) | Updated (delivery) | It said "On AutoByteus the hand-over preface also shows as a notice after a reload (FU-646-02, pre-existing)". I1 fixes exactly that; it now says only the marker shows. |
| `autobyteus-server-ts/docs/modules/run_history.md` | The replay projection; the L6 removal | Updated (ticket and delivery) | The ticket's own edit (no runtime-native projection provider exists: the Codex one removed in 609, the Claude one in 654) verified against the code (no caller of `getSessionMessages` except the SDK's own function in a test helper). Delivery added I1's rule: native ingest keeps only the input trace for a notice tagged not to be recorded, and the replay leaves out a stored hand-over preface (`isStoredNativeHandoverPreface`). |
| `autobyteus-server-ts/docs/design/agent_websocket_streaming_protocol.md` | A stopped Org's snapshot | No change | It already says a stopped Org carries no statuses; L9's fix (`AgentOrgContainers.storedSnapshot` returns none) makes the code match it. |
| `autobyteus-web/docs/localization.md`, `TESTING.md` § Web guards | The guards A, B, E extended | No change | They name the commands (`guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals`), not their rule lists; the new Font Awesome rule states itself in the guard's failure message ("use an Iconify `<Icon>` from the local bundle"). |
| `autobyteus-web/docs/agent_teams.md`, `chat.md`, `agent_artifacts.md`, `file_explorer.md`, `projects.md` | Items L1, L3, L10, M, K2, K3, Q, C, D, E, I2, I3, L4 – L5, L11 | No change | Searched for statements these items make false: none. They are internals, tests or comments, or already described (the phone's relative link, `file_explorer.md`). |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/run_history.md` | Update (ticket, delivery) | L6's removal wording; I1's rule | Behavior and removal |
| `autobyteus-server-ts/docs/features/remote_access.md` | Update (delivery) | The version of a user file | J1 |
| `autobyteus-ts/docs/tool_schema_and_configuration.md` | Update (delivery) | `read_file`'s limit, range and binary rule | K1 |
| `autobyteus-web/docs/agent_execution_architecture.md` | Update (delivery) | The Team stream recovery (H2–H4); background tasks (L2) | State machine and L2 |
| `autobyteus-web/docs/settings.md` | Update (delivery) | The Nodes row layout | P |
| `autobyteus-web/docs/content_rendering.md` | Update (delivery) | The typographer is off | L8 |
| `autobyteus-web/docs/remote_access.md` | Update (delivery) | The interrupted note | L7 |
| `autobyteus-server-ts/docs/modules/run_events.md` | Update (delivery) | The known issue FU-646-02 is fixed | I1 |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| A file's version | An ETag made of size, mtime, ctime and inode, so a same-size rewrite within one second changes it | requirements REQ-J1 | `remote_access.md` |
| `read_file`'s limit | 2 MiB of returned text per call, a size check before reading, a streamed range, kept line terminators | requirements REQ-K1, DEC-004 | `tool_schema_and_configuration.md` |
| Waiting is not failing | A Team still in its turn is asked again every 10 s and never exhausts the recovery; an invalid snapshot is a gap; a member open retries once after a recovery | design R-3, R-9, R-10 | `agent_execution_architecture.md` |
| One marker, no second row | A runtime switch to native AutoByteus shows the marker only; the preface is not stored as a notice and an older stored one is skipped on replay | design R-1, R-6 | `run_history.md`, `run_events.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The Claude run view projection provider and `ClaudeSessionManager.getSessionMessages` (dead since L6) | Nothing: no runtime-native projection provider exists | `run_history.md` |
| The two Nodes row layouts and `nodeRowLayout.ts` (the decision switch of round 1) | The compact row, DEC-002 (b) | `settings.md` |
| A failed recovery attempt for a Team still in its turn | A wait, not counted | `agent_execution_architecture.md` |
| The phone case ID `MSP-124` for H4 | `MSP-654-1` (`MSP-124` is autobyteus-674's) | the case files; `TESTING.md` already holds the rule |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: verify from the evidence (done: `release-deployment-report.md` § Verification), commit, archive, finalize.
- Notes: no out-of-scope doc problem found; `follow-ups.md` keeps FU-002, FU-003, FU-005 … FU-008 (FU-001 and FU-004 were resolved in this ticket).

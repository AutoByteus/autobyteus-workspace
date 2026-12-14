# Investigation Notes

## Investigation Meta

- Package identifier: `anthropic-thinking-prefix-binding` (Project Task autobyteus-102)
- Request / ticket: autobyteus-102, "Native runtime on Claude: a long run suddenly fails for good with 400 'Invalid signature in thinking block ... bound to a different conversation', and Continue fails the same way"
- Workspace root: `/home/autobyteus/workspace/.codex/worktrees/anthropic-thinking-prefix-binding`
- Repository mode: `Git`
- Task worktree / branch: the path above, branch `codex/anthropic-thinking-prefix-binding`
- Resolved base remote / branch / revision: `origin/personal` at `0de9c32a7c`, fetched 2026-12-14 just before `git worktree add`
- Finalization target remote / branch: `origin/personal`
- Bootstrap result: worktree created
- Bootstrap blocker: none
- Current solution revision ID: SR-001
- Authorities read (requirements reading gate; 2026-12-14): `references/requirements-engineering.md`, `references/finding-the-cause.md`, `references/ticket-scope.md`, `references/handoff.md`; AGENTS.md
- Investigation status: cause established (`Reproduced`); architecture investigation pending

## Privacy Rule For This Ticket

The failing run belongs to the founder's Job Application Team. It holds his personal data, and this repository is public. These notes and all evidence contain only error text, ids, counts, timestamps, lengths, block types and hashes of paths. Every probe that read the run's files printed structure only (`probes/shape.py`, `probes/apimap.py`). The live probes use synthetic content only.

## Initial Request And Clarifications

- Original request: the Task text (read with `get_project_task`, 2026-12-14); evidence file `ctx_a0e07e48b3aa__thinking-signature-error-evidence.md`; two phone screenshots of the error.
- User-supplied facts and constraints: do not touch the Job Application Team; no personal content in tickets, evidence or commits; never print a key; prove recovery on a COPY of the run's stored history in our own scratch node; check the neighbours (compaction, intake, media drop after a failed call, runtime switch, restore, other providers); merge with independent code review; no release.
- Initial ambiguity: what changed the history before the thinking block between request 4 and request 5. Resolved below.

## Product And Domain Understanding

- Product area: the native AutoByteus runtime (autobyteus-ts agent loop) on Anthropic Claude models; the working context (history) the runtime builds and replays on each model request.
- Affected actors: any native-runtime agent on Claude that reads images (screenshots, attachments) while the model keeps thinking blocks, above all computer-use agents that save screenshots to a fixed file.
- Terms: *kept thinking* = signed `thinking`/`redacted_thinking` blocks stored in a provider-native assistant turn and sent back on later requests. *Prefix binding* = Anthropic binds each thinking block to everything before it (system, tools, earlier messages). On accounts created on or after 2026-08-31 a mismatch is rejected with a 400 by default (anthropic-prompt-caching ticket, `investigation-notes.md:211`).

## Source Log

| Date | Source Type | Exact Source / Command / Query | Why Consulted | Relevant Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-12-14 | Data | `<run memory dir>/working_context_snapshot.json` through `probes/shape.py` (structure only) | Which stored messages hold thinking | 326 messages. Thinking blocks only in stored messages 318 (`thinking[sig1520],text,tool_use,tool_use`) and 322 (`thinking[sig1324],text,tool_use,tool_use`), both turn_0024. Thinking text is empty (Anthropic's default display `omitted`). | — |
| 2026-12-14 | Data | `probes/apimap.py` on the snapshot (the renderer's grouping: leading system dropped, tool results grouped after their call) | Map the API's `messages.293` onto stored messages | API 290 = stored 318, API 291 = results 319/320, API 292 = stored 321 (user: text + 1 image), **API 293 = stored 322** (the failing block), API 294 = results 323/324, API 295 = stored 325 | — |
| 2026-12-14 | Data | Provenance of composed user messages (counts and ranges only) | What happened to inputs around the failure | 321 = tool continuation of turn_0024, text 278 chars, 1 image, no raw trace. 325 = request 5's continuation with its image **removed** (imageRange 0..0, the rollback's media drop) merged with the Continue message (40 chars) of turn_0025 | — |
| 2026-12-14 | Data | `raw_traces_active.jsonl` rows 448-469 (types, ids, timestamps only) | Timeline of turn_0024 | Requests 1-4 OK; request 3's calls: rows 456 run_bash + 457 read_file (results 13:37:20.176); request 4's calls: rows 461 run_bash + 462 read_file (results 13:37:30.199); 465 `llm_request_recovery` "turn_0024:llm:5 rolled back"; 466 turn_failure; 467 Continue (system.failed_turn_continue); 468/469 the same failure | — |
| 2026-12-14 | Data | sha1 of the read_file `path` argument (rows 457, 462) and of stored 321's image path; `os.stat` mtime | Did the image behind API 292 change between request 4 and 5? | **Rows 457 and 462 read the same path** (hash `0c7dc7f822`), the path in 321. Both run_bash commands (rows 456, 461) contain that file's basename. The file's mtime is **13:37:30.178**, inside request 4's tool execution (13:37:28.9 to 13:37:30.199), after request 4 had sent the earlier picture | — |
| 2026-12-14 | Data | read_file calls on `.png` in the active segment | How often a path is reused | 21 PNG reads, 20 distinct paths, 1 path read twice: the one that failed | — |
| 2026-12-14 | Runtime | `ps`, `node /opt/autobyteus/starter/cli.mjs status`; `git rev-list -n1 v1.5.17-beta.3` | Which build node 8001 runs | v1.5.17-beta.3 = `f386c171d3` since 11:18 UTC (update restart). In `autobyteus-ts/src`, only `560aae86da` (refactor of the interruption source event) lies between it and the base: the code read here is what ran | — |
| 2026-12-14 | Runtime | `/home/autobyteus/data/logs/server.log` lines 1010307-1010530 (13:36:30 to 13:40) | What happened at the node | At 13:36:56 the operator run was **restored** (stopped earlier) on the incoming message: new AgentRuntime, `WorkingContextSnapshotRestoreStep`, system prompt length 11540 (same as the stored one). Then requests 1-5 with tool continuations ("Final content length 46/46/69/69"), the error at request 5. At 13:39 the run was still live (no restore) when Continue failed | — |
| 2026-12-14 | Data | `team_run_execution_tree.json` member launch configuration | The run's model config | `runtimeKind: autobyteus`, `claude-sonnet-5-5`, `llmConfig: { reasoning_effort: "medium" }`: no `thinking` param is sent (model default adaptive thinking) | — |
| 2026-12-14 | Code | `autobyteus-ts/src/llm/prompt-renderers/anthropic-prompt-renderer.ts` `renderNonToolMessage`; `llm/utils/media-input-sanitizer.ts`; `llm/utils/media-payload-formatter.ts` (`mediaSourceToBase64`) | How images reach the request | The working context stores image **paths/URLs**. Every request re-reads each local file (sanitizer checks size and readability; renderer base64-encodes it). Nothing pins the bytes sent the first time | Root cause |
| 2026-12-14 | Code | `memory/retained-reasoning-prefix-binding.ts`, `agent/llm-request-assembler.ts` `bindRequestPrefix`, `agent/llm-request-prefix-digest.ts` | The existing guard | Strips all prefix-bound reasoning once when the digest of (leading system + tools) changes, and on the first request of a new in-memory agent (creation or restore: digest not persisted). Messages are not part of the digest by design (history is meant to be append-only) | — |
| 2026-12-14 | Code | `agent/loop/llm-phase.ts` `settleFailed`; `agent/loop/agent-turn-runner.ts` size-refusal branch; `llm/errors/context-length-refusal.ts` | How a provider refusal is handled | A context-length refusal is classified and gets one compaction + resend. Every other provider error rolls the request back (`LlmRequestRecoveryBoundary.restore`, accepted inputs lose their media) and ends the turn. Nothing reacts to the binding refusal | Safety-net seam |
| 2026-12-14 | Code | `memory/accepted-input-media.ts`, `memory/llm-request-recovery.ts` | Media drop after a failed call | Confirms 325: the failed request's accepted input keeps its text and loses its image | — |
| 2026-12-14 | Code | `agent/pipelines/agent-input-pipeline.ts` `processForLlm`; `agent/loop/tool-continuation-input-builder.ts`; `agent/message/multimodal-message-builder.ts` | Where tool images come from | A tool result carrying a context file (read_file of an image) becomes a SenderType.TOOL continuation; only one with context files becomes a working-context user message (text + image path), appended by `LLMRequestAssembler.assembleRequest` | The single intake point of media |
| 2026-12-14 | Code | `llm/provider-native/*`, `llm/api/anthropic-native-history-policy.ts` | Which providers keep prefix-bound reasoning | Only Anthropic has a provider-native history policy. Other native-runtime providers store no signed reasoning, so no 400, but they also re-read images (history and cache effects) | — |
| 2026-12-14 | Doc | `tickets/done/anthropic-prompt-caching/investigation-notes.md` (lines 195-260) and `design-spec.md` | What the team decided before | Append-only history + the prefix guard; `drop_block` rejected (DEC in its design: "Production drop_block beta … Rejected"); residual risk P-004 recorded: "images are read from disk on every request. A changed image file under kept thinking would give a 400. No supported workflow rewrites an attached image in place." That premise was wrong: the computer-use workflow does it | — |
| 2026-12-14 | Doc | autobyteus-90 designer's journal, `work_journal_000001.md` lines 1810-1872 | Case D probe | Any change to content before a kept thinking block gives this exact 400 on the test account without the beta header (the test account is enforced) | — |
| 2026-12-14 | Code | `autobyteus-server-ts/src/memory-sync/source/local-memory-export-scanner.ts`, `memory-sync/shared/memory-sync-path-policy.ts` | Would run-owned media copies leave the node? | Memory sync exports every regular file under `memory/agents` and `memory/agent_teams`, except excluded leaves (`.DS_Store`, the received-files folder, disallowed suffixes). A new folder in a run's memory dir would be synced unless excluded | DEC-004 |
| 2026-12-14 | Command | `git worktree list`; per-worktree `git diff --name-only <merge-base>` filtered to the change area; `git branch -a` | Overlap with autobyteus-83/44/92 | No worktree changes `autobyteus-ts/src/{memory,llm/api/anthropic*,llm/prompt-renderers,agent/llm-request-assembler,llm/utils/media*,agent/loop/llm-phase,llm/provider-native}`. The 44 worktree (`runtime-switch-reliability`, 3120f750b9) changes nothing in autobyteus-ts; 83 and 92 have no local worktree or branch. Reported to the manager 2026-12-14 | — |

## Existing Use Cases And Supported Product Paths

| UC ID | Kind | Supported Trigger | Current Path | Current Outcome | Evidence | Confidence |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | System | A native-runtime agent takes an image into its history: a tool result with an image (read_file of a screenshot), an attachment, an image in a waiting message | The input is appended with the image's path; every later request re-reads the path | If the file changes afterwards, later requests send the new picture in the old message's place. Under kept Anthropic thinking after that message: 400 on every request (stuck). Without kept thinking: the model's earlier observation silently changes, and the prompt cache restarts from that message | Reproduced (run3), founder's run | High |
| UC-002 | System | Any request whose history before a kept thinking block differs from when the block was created (an image change, or an edit not yet known) | `settleFailed` → rollback → turn fails with the provider text | Stuck until the agent is restored (the restore's one-time strip) | Founder's run, run3 | High |
| UC-003 | User | The user presses Continue (or sends a message) on a run that failed this way | Same request, same history | Same 400 while the agent stays live in memory. After a stop and reopen (restore) the first request strips all thinking and goes through; the next path reuse under fresh thinking fails again | run3 "restored" step | High |

## Relevant Codebase And Technical Facts

| Path / Component | Current Behavior | Requirement Implication | Architecture Question |
| --- | --- | --- | --- |
| `LLMRequestAssembler.assembleRequest` | Single point where request inputs (turn input, in-turn inputs, tool continuations) enter the working context | The natural place to pin media at intake | Does any other writer add media to the working context (runtime switch, compaction rebuild, restore)? |
| `anthropic-prompt-renderer.ts`, `media-input-sanitizer.ts` | Read each local media file on every request | Pinned media must be what they read | Other renderers (OpenAI, Gemini, …) read the same paths |
| `RetainedReasoningPrefixBinding` | One-time strip on prefix-digest change and on first request after creation/restore | Recovery for already-stuck runs after an upgrade (restart = restore) exists today | The safety net can reuse its strip-all operation |
| `llm-phase.ts` / `agent-turn-runner.ts` | Classified size refusal → one resend | A classified binding refusal can take the same shape | New outcome kind vs inside the call |
| `LlmRequestRecoveryBoundary.restore` | Drops accepted inputs' media unless `keep` | A binding refusal is not caused by the new media; whether to keep it is a design question | — |
| memory sync | Syncs every file under run memory dirs | Pinned copies would be synced unless excluded | Exclusion folder |

## Structural And Payload Surface Inventory

### Payload Or Content Surfaces

- Working-context snapshot (`working_context_snapshot.json`): messages with `image_urls`/`audio_urls`/`video_urls` (paths or URLs), provider-native assistant turns (`metadata.provider_native_assistant_turn`).
- Readers: the prompt renderers of every provider, the media sanitizer, compaction (message units), restore bootstrapper, run-history/replay readers of the snapshot (to check in design).

### Structural Surfaces

- autobyteus-ts: `agent/llm-request-assembler.ts`, `memory/*` (memory manager, binding, recovery boundary, store), `agent/loop/llm-phase.ts`, `agent/loop/agent-turn-runner.ts`, `llm/errors/*`.
- autobyteus-server-ts: memory sync path policy (exclusion), possibly run deletion and run copy paths (to check).

### Potential Structural Impacts To Investigate

- Persistence: a new run-owned media folder in the run's memory dir; snapshot paths point into it. Compatibility with snapshots written before (paths outside it): must keep working.
- Lifecycle: removal of pinned media no longer referenced (compaction), run deletion, memory sync.
- Concurrency: none new (one agent loop per run).

## Runtime, Probe, Or Reproduction Findings

| Method / Command | Scenario | Observation | Established | Requirement Implication | Artifact |
| --- | --- | --- | --- | --- | --- |
| `probes/turn-replay-probe.ts` (product path: MemoryManager + LLMRequestAssembler + AnthropicLLM streaming, claude-sonnet-5-5, test vault key), effort medium, 8 panels read with distinct paths | Baseline | No thinking produced at medium effort; all OK | Measured | Thinking is intermittent at medium (the run kept thinking only in turn_0024) | `/tmp/ab102/run1` (not kept) |
| Same, effort high, distinct paths | Kept thinking across image continuations, no overwrite | 6 requests OK with thinking kept at API 6, 9, 12 | Reproduced (green control) | The pattern itself (image continuation after tool results, interleaved thinking) is valid | `evidence/probe-run2-no-overwrite-green.json` |
| Same, effort high, each step `cp panelN.png screen.png` then read_file `screen.png` | **Founder's case**: the image file is overwritten in place | Request 3: **400 `messages.4.content.0: Invalid signature in thinking block. The block is bound to a different conversation …`**; Continue (new turn): the same 400; after a restore (new MemoryManager from the snapshot): request 1 OK (all thinking stripped), request 2 (next overwrite under fresh thinking): the same 400 again | **Reproduced (red)** | Root cause confirmed; restore recovers only once; a fix must pin media and must not leave a stuck state | `evidence/probe-run3-overwrite-red.json` |

- Temporary diagnostics: none (probes outside the repository; no product code edited).
- Reproduction for implementation to start from: `probes/turn-replay-probe.ts`. Run from `autobyteus-ts`: `AB_RESTORE=1 AB_EFFORT=high AB_TASK="<the overwrite task in evidence/probe-run3-overwrite-red.json's run>" AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault node <vite-node.mjs> <probe> <outdir>`. It needs `/tmp/ab102/img/panel1..8.png` (any 8 small PNGs). A deterministic unit test (fake SDK, file overwritten between two requests, assert the second request's earlier image bytes equal the first's) is the implementation's red test.

## External Contracts, Standards, And Dependencies

| Contract | Authority | Behavior | Evidence | Unknown / Risk |
| --- | --- | --- | --- | --- |
| Anthropic preserved-thinking binding | Anthropic Messages API; claude-api skill model-migration guidance cited in the prompt-caching ticket | Thinking blocks are bound to the prefix. Valid: append-only, appended system messages, removing a leading run of thinking blocks, changing cache_control. Invalid: editing earlier turns, changing system/tools, removing a middle thinking block. Enforced by default for accounts created ≥ 2026-08-31. Stripping all thinking is the provider's recommended one-time recovery | prompt-caching notes:211-217; probes P2/P3; a90 case D; run3 | The beta `thinking-binding-controls-2026-08-01` with `prefix_mismatch_behavior: "drop_block"` drops silently; requires a `thinking` object in every request |
| Anthropic error text | Observed 400 body | `messages.N.content.M: Invalid \`signature\` in \`thinking\` block. The block is bound to a different conversation. … Content before this block differs from when it was created.` (variant for tools: "The `tools` list differs …") | founder's run, P2, run3 | Wording may change; classification must key on stable parts |

## Persisted Data And State Facts

- Affected stored subject: the working-context snapshot's media references; a new run-owned media folder.
- Location and shape: `<memoryDir>/agents/<run>/` or `<memoryDir>/agent_teams/<team>/<member>/`; images today referenced by absolute path into the workspace or into `context_files/`.
- Volume: this run: 20 images in the current context, 76 KB to 637 KB each (≈ 4.5 MB). A computer-use run reads one or two screenshots per step.
- Readers/writers: snapshot writer (memory manager), restore bootstrapper, renderers, compaction.
- Must be preserved: existing snapshots load and run unchanged (their paths stay as they are).
- Acceptable: old messages of existing runs keep pointing at their original paths (the original bytes are gone).
- Privacy: screenshots may hold personal data; today they are not synced (only their paths are). DEC-004.

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Scope | Related IDs | Status | Approval |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/turn-replay-probe.ts` | Solution Designer | Live reproduction through the product path | UC-001..003 | AC-001, AC-004 | Complete | Evidence only |
| `probes/shape.py`, `probes/apimap.py` | Solution Designer | Structure-only reading of a stored snapshot | — | — | Complete | Evidence only |
| `evidence/probe-run2-no-overwrite-green.json`, `evidence/probe-run3-overwrite-red.json` | Solution Designer | Probe logs (synthetic content) | UC-001..003 | AC-001 | Complete | Evidence only |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| U-001 | Unknown | Whether other native-runtime Claude runs on this node have hit this | Scope of impact | Grep of all raw traces on this node for "bound to a different conversation", keeping only `turn_failure` rows: only the founder's run, 2 rows (13:37 and the Continue at 13:39). Other hits were mentions in agents' own conversation text (this ticket's work), not failures | Resolved |
| R-001 | Risk | Anthropic may reword the 400 text | The safety net's classifier | Key on stable fragments plus status 400 `invalid_request_error`; a unit test pins the observed text | Design |
| R-002 | Risk | Storage growth from pinned media in long runs | Disk use | QR-001 | Design |

## Architecture Investigation Findings

Base for these findings: `origin/personal` 2a697882e3 (the merges after 0de9c32a7c were docs only).

| ID | Question | Finding | Evidence |
| --- | --- | --- | --- |
| AF-001 | Writers of media into the working context | One: `MemoryManagerWorkingContextController.append` (`memory/memory-manager-working-context-controller.ts:568-585`), reached through `MemoryManager.appendWorkingContextUserMessage` (`memory/memory-manager.ts:220`) from the assembler's accepted inputs (turn input, in-turn inputs, tool image continuations) and the raw-trace ingestion at `memory-manager.ts:441`. `replace`/`install`/`installOwned` only move whole contexts already holding urls (restore, compaction commit at `memory-manager-compaction-coordinator.ts:396`, recovery restore, reasoning strip). The runtime switch builds a new history with no media | `grep image_urls` over `autobyteus-ts/src/memory`, `agent` |
| AF-002 | Readers of media paths | Per request: `sanitizeMediaInputMessages` (`llm/utils/media-input-sanitizer.ts:113`, on a copy; canonical memory unchanged; drops unsupported/too-large/invalid per request) and each provider renderer through `mediaSourceToBase64` (`llm/utils/media-payload-formatter.ts:125`, local path = media extension + existing regular file; mime from the extension). Compaction: token estimate and unit builder carry urls as strings; the summary port sanitizes again (`agent/loop/llm-phase-summary-port.ts:104`). The server's live code does not read snapshot media (only frozen migrations) | grep; files read |
| AF-003 | Who owns the run's working-context folder | `WorkingContextSnapshotStore` (`memory/store/working-context-snapshot-store.ts`, 44 lines): `<base>/<subdir>/<agentId>/working_context_snapshot.json`, or `<base>/working_context_snapshot.json` with an explicit memory dir (`agentRootSubdir: ''`, `agent/factory/agent-factory.ts:107-113`). The factory always creates one | files read |
| AF-004 | Request recovery and pruning safety | The recovery snapshot is captured after the accepted inputs are appended (`llm-request-recovery.ts:64-80`); between capture and settle no message or media is removed: strip and compaction run before capture, and the pre-render protocol repair after capture (`agent/llm-request-assembler.ts:96-99` → `memory/memory-manager-tool-protocol-safety.ts:102-103`, a replace and persist) keeps every message and its media (wording corrected after ARCH-REV-001). Restore sets the context and persists (`:83-101`); `drop` removes only the accepted inputs' urls by constituent index (`accepted-input-media.ts`), so pinning must keep url count and order | files read |
| AF-005 | Failure path for the new recovery | `LlmPhase.settleFailed` (`agent/loop/llm-phase.ts:381-421`) classifies the size refusal first, restores with `keep` and returns `size_refused`; the runner resends with `llmUserMessage: null` (`agent/loop/agent-turn-runner.ts:81-87`) and its switch is exhaustive (`:100-103`). `LlmPhaseOutcome` (`llm-phase.ts:32-43`) is imported only by the runner. `llm-phase.ts` is 495 lines | grep; `wc -l` |
| AF-006 | Error text helpers | `context-length-refusal.ts` keeps a file-local `textsOf(error)` over `extractProviderErrorEvidence` (`llm/errors/provider-error.ts`, 76 lines); a second classifier needs the same texts | file read |
| AF-007 | Memory sync and run folders | The export scanner skips leaves by `shouldExcludeMemorySyncLeaf` (`autobyteus-server-ts/src/memory-sync/shared/memory-sync-path-policy.ts:77-88`; `received_files` excluded the same way, autobyteus-587). Run deletion removes the run folder recursively. No server code copies a run folder. Run-folder discovery walks subfolders looking for raw-trace files (`agent-memory/services/run-folder-discovery.ts:324-331`); a media folder holds none, so it is walked but never listed as a run. The run-package validator lists only family roots | grep; files read |
| AF-008 | Docs that the change makes wrong or incomplete | `autobyteus-ts/docs/agent_memory_design.md` §6 ("Reasoning … is removed only when the request would otherwise be rejected" names only the digest cases) and §8 (recovery; size refusal); `autobyteus-server-ts/docs/modules/agent_memory.md` file list (no media folder); `autobyteus-server-ts/docs/features/memory_sync.md:179` (exclusions). `tickets/done/anthropic-prompt-caching` residual risk P-004 is history and stays | grep |
| AF-009 | Who writes the snapshot (ARCH-REV-001 AR-001) | Two live writers: `MemoryManagerWorkingContextController.persist` and `AcceptedCompactionCommitter.commit` (`memory/compaction/accepted-compaction-committer.ts:29`); after the commit the coordinator calls `installOwned` with no persist (`memory/memory-manager-compaction-coordinator.ts:393-396`), and an after-final-response compaction ends the turn. `RunMemoryFileStore.writeWorkingContextSnapshot(State)` (`memory/store/run-memory-file-store.ts:453-466`) has no production caller (tests only) | `grep -rn "snapshotStore.write\|writeWorkingContextSnapshot"` |
| AF-010 | The readers' local media test (AR-002) | `isValidMediaPath` (`llm/utils/media-payload-formatter.ts:48-58`): media extension, existing regular file; called by the Anthropic, OpenAI chat, Mistral and OpenAI Responses renderers, the sanitizer (`:71`) and the formatter (`:155`); one formatter unit test | `grep -rn isValidMediaPath` |
| AF-011 | Run-folder moves (AR-003, MP-001) | Released app-data migrations moved run folders (`team-agent-memory-layout`, `task-agent-own-run-v1`, `agent-org-flat-team-families-v1`); folder-moving migrations rewrite only the references they list. DESIGN.md requires answering the Data Migration Guideline checklist (§ 2) for persisted-data changes | ARCH-REV-001 MP-001; `DESIGN.md:539-546` |

## Requirement Implications

- The defect is ours: the history the runtime replays is not append-only for media, although the prefix-binding design assumed it is.
- Two layers are needed: pin what the model saw (root cause, also fixes the silent history change and the cache restarts for every provider), and a one-time recovery on the binding refusal (the class: any unknown edit must not leave a run stuck).
- Restore already recovers an existing stuck run once (upgrade restart = restore), but the same workflow fails again without pinning.

## Notes For Architecture Design

- Confirm every writer of media into the working context (assembler inputs; runtime-switch history build; compaction; restore; output-limit/other notes).
- Confirm every reader of media paths (all renderers, sanitizer, compaction's token estimation, run replay/history views of the snapshot).
- The binding refusal's recovery must be a different next attempt (strip all prefix-bound reasoning, persisted) and must happen at most once per call.

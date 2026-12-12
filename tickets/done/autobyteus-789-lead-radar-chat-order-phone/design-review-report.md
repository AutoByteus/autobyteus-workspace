# Design Review Report — autobyteus-789

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (unchanged by SR-013: no requirement or behavior change)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001..SR-013)
- Reviewed Design Spec: `design-spec.md` (SR-013, commit `2722b4718c`), section "Delivery Response (DR-001): Folder Cycles", plus the Ownership Map, Dependency Rules, Folder Boundary Check and File Mapping rows it changes
- Supplemental Task Artifacts Reviewed:
  - `handoff-architecture-review-round-5.md`;
  - `evidence/delivery/dr-001/check-module-cycles.log`;
  - `follow-ups.md` (FU-010);
  - `docs/design-cases.md` Case 45.
- Relevant Solution Revision IDs: SR-013 (SR-010..SR-012 between rounds 4 and 5 were not sent for review: base update, evidence decision and SDK version)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-005`
- Current Review Round: 5
- Trigger: Solution Designer handoff, round 5, 2026-12-12. It answers delivery DR-001 (Blocked, Design Impact): the strict `pnpm check:module-cycles` exited 1 with four new reciprocal folder pairs.
- Prior Review Round Reviewed: 4 (`ARCH-REV-004`, Pass)
- Latest Authoritative Round: 5
- Current-State Evidence Basis:
  - Worktree `autobyteus-789-api-e2e`, branch `codex/autobyteus-789-api-e2e` at `1fca4e1566`. It is the integrated `22179edc85` plus the design commits, 0 behind `origin/personal`.
  - The delivery log (strict check on `22179edc85`).
  - Code opened at the lines below.
  - Load was about 55–65; reads only, no heavy run.
- The ticket folder now lives in this worktree. ARCH-REV-001..004 are recorded in the record here.

## Routing Classification Review

- `Large` / `High`, unchanged; review required. No requirement change; approval by the founder's standing rule.

## Review Order And Weight

- Dependencies only. That is where DR-001 found the problem, and the revision changes nothing else.
- Each pair and each review item in the log is checked against the design's disposition and the code.

## Prior Findings

AR-001..AR-009 stay resolved. SR-013 changes no behavior, contract or spine.

## Why The Earlier Rounds Missed It

- My rounds 1–2 built the module graph with madge at top-folder depth for `autobyteus-server-ts/src` only.
- The frontend SDK root-entry pair (`src/agent-chat.ts` at `.` ↔ `agent-chat/`) sits inside a package I did not graph.
- The server pair came from the SR-005 placement of the history port in the platform's scope contracts. That is the Case 45 shape: the asker's module (`application-agent-communication`) depends back on the implementer's module (`application-platform`), which builds it. I reviewed the edge as "both inside the 77 group" and did not check the direct reciprocal pair.
- The project's strict check now catches both kinds. Lesson recorded.

## Dependency Graph Verdict

| Log item | Design disposition | Verified | Verdict |
| --- | --- | --- | --- |
| SDK depths 1–3: `.` ↔ `agent-chat` | Repair 1: the entry moves to `src/agent-chat/index.ts`; `exports["./agent-chat"]` → `dist/agent-chat/index.js` + `.d.ts`; no root file imports `agent-chat/` | The only root importer of `agent-chat/` is the root entry `src/agent-chat.ts:5-7`. `agent-chat/agent-chat.ts:4` → root `application-agent-conversation-client.ts` stays, with no reverse edge, so no pair. The `tsc` build (rootDir `src`) emits `dist/agent-chat/index.js`. Two places must follow: `package.json:45-48` and `tests/typed-backend-calls.type-test.ts:10` (the design names both). The public subpath is unchanged, so Lead Radar and the guide are unaffected | Pass |
| Server depth 1: `application-agent-communication` ↔ `application-platform` | Repair 2 (Case 45): the port `ApplicationAgentConversationHistory` moves to `application-agent-communication/domain/`; the scope's `history` implements it; the platform imports the type | The only import from communication into the platform is `application-agent-conversation-service.ts:9`, the port type, which moves. The remaining direction (platform → communication: the composition and now the port type) has no reverse, so no pair. The port's types come from `run-history/projection` (an existing planned edge, no reverse). AFB-004 is unchanged: the scope still implements over `ApplicationRunAccess` | Pass |
| Depth 1–3 edges into `run-history/projection` (`application-agent-communication`, `api/rest`, `application-platform/execution`) | Kept: the planned history read (DS-F3); no reverse edge | The log reports no pair; group membership is unchanged (77 / 240 / 273) | Pass |
| Server file group 397 → 400 | Kept; the closing paths are traced; FU-010 (Case 45: longer cycles closed by existing edges go to a follow-up) | Path (b) checked: `team-member-run-view-projection-service.ts:7-11` → `run-file-change-projection-service.ts:2` (`AgentRunManager`). Both files are unchanged by this ticket. The ticket's new edge is `application-run-access` → the run-view projections, the planned `runViews` (AFB-004). Path (a) runs through the host's existing type chains, and the continuation service's imports are type-only (`application-run-binding-continuation-service.ts:1-12`). The ticket adds members through planned edges; the closing chains pre-exist | Pass (recorded, FU-010) |

- Planned graph after the repair: no new reciprocal folder pair at any depth. The review items remaining are exactly the table's rows above.
- Each new break is traced to its ownership cause:
  - SDK: the subpath entry is placed outside its folder;
  - server: the port is declared beside its implementer.
- Each is answered by moving the misplaced piece, not by reversing an edge or copying types.

## Other Categories

Unchanged since ARCH-REV-004; all Pass. The file mapping now includes the moved entry, the port file and the export and test path updates. The Folder Boundary Check and Dependency Rules carry the new rule that no root SDK file imports `agent-chat/`.

## Checks Asked Of The Repair

These are adequate and proportionate:
- `pnpm check:module-cycles --ticket` on the implementation commit, then strict on the integrated commit (exit 0; the remaining review items match the table);
- SDK build, test, type tests and `verify-packed`; devkit tests; Lead Radar building the subpath from the packed tarballs;
- server `typecheck`, the AFB boundaries test, and the conversation service and route tests;
- API/E2E reruns only where the change reaches: the panel import and the conversation reads.

## Material Premise Validation

None needed: no behavior is involved.

## Review Decision

**`Pass`.**

## Findings

None open. No `Low` findings.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: 10 / 10.

## Residual Risks (not findings)

1. FU-010: the server file-level group (400) through pre-existing type chains. It is recorded with its paths and belongs to a later ticket.
2. Carried from ARCH-REV-004:
   - the settle re-read's persistence barrier;
   - the trailing-end drop keyed per member on team subscriptions;
   - the `not_quiet` background-task case;
   - Codex `baseInstructions` on resume;
   - the team `unrestorableRoot` text.

   The implementation or validation records may already have closed some of these; this round did not re-check them.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10 / 10; no category below 10.
- Notes:
  - Ready for the implementation of repairs 1 and 2, then the checks above.
  - Releases follow DEC-016, each RELEASE.md and the founder's word.

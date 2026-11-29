# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/context-file-limit-673/tickets/in-progress/context-file-limit-673/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `/Users/normy/autobyteus_org/autobyteus-worktrees/context-file-limit-673/tickets/in-progress/context-file-limit-673/investigation-notes.md`
- Upstream Solution Revision Record: `/Users/normy/autobyteus_org/autobyteus-worktrees/context-file-limit-673/tickets/in-progress/context-file-limit-673/solution-revision-record.md`
- Reviewed Design Spec: `/Users/normy/autobyteus_org/autobyteus-worktrees/context-file-limit-673/tickets/in-progress/context-file-limit-673/design-spec.md` (SR-002)
- Supplemental Task Artifacts Reviewed: `follow-ups.md` (FU-001)
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `/Users/normy/autobyteus_org/autobyteus-worktrees/context-file-limit-673/tickets/in-progress/context-file-limit-673/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: Solution Designer's revised package SR-002 after ARCH-REV-001 (committed at `ca7352553b`), 2026-11-29
- Prior Review Round Reviewed: 1 (ARCH-REV-001, Fail, AR-001)
- Latest Authoritative Round: 2
- Current-State Evidence Basis (round 2): `api/rest/context-files.ts:109` and `api/rest/project-task-context-files.ts:40` (both pass `limits.fileSize` from the cap owner); `api/rest/upload-file.ts:88` (the avatar route's explicit `UPLOAD_FILE_MAX_BYTES`).
- Round 1 basis: branch `codex/context-file-limit-673` at `2d4c66eb17` (base `origin/personal` `8625dd2787`). Opened:
  - server `compositions/build-studio-server.ts:428-453` (`fastify({…})` with no `bodyLimit`; `app.register(multipart)` with no options; comment "No plugin-wide limit");
  - `api/rest/context-files.ts:95-100`; `api/rest/project-task-context-files.ts:39-42` (`r.file({limits: {fileSize: contextFileUploadCapBytes(limits)}})`);
  - the installed `@fastify/multipart` 10.1.6 `index.js:51-54` (`fileSize: options.limits?.fileSize ?? fastify.initialConfig.bodyLimit`), `:276-286` (`deepmergeAll({ headers }, options, opts)`), `:397-420,462-464` (`throwFileSizeLimit` → `FST_REQ_FILE_TOO_LARGE` 413).
  - **Ran** `@fastify/deepmerge({ all: true })` (the plugin's merge): a request `limits: { fileSize: undefined }` yields `fileSize: undefined` (the plugin default replaced); a request with no `fileSize` key, or no `limits`, keeps the plugin default (`1048576`). Scratch only in `/tmp/arch-review-673/`; nothing in the repository.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: it removes a default safety cap, making disk the only bound; a REST field type changes; a new error code.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed` (round 2: S-2 returns an explicit `Number.POSITIVE_INFINITY` for no cap, passed by both routes; AR-001 resolved).
- Approved requirements / intended behavior understood: Yes (REQ-001…006; DEC-001 no default cap; DEC-002 disk as the bound, with a clear 507; DEC-003 the received-file limit unchanged).
- Relevant existing behavior and evidence confirmed: Yes. The settings, policy, writer and routes are as read; the 25 MiB default's reasons are retired (inline guards, documents by path, Memory Sync batching, streaming measured in the archived P2).
- Scope guardrail confirmed: Yes.
- Every prospective blocking `Design Impact` finding is traceable: `Yes` (AR-001 → REQ-001, AC-001).
- Statements about existing code the design relies on:
  - **"`contextFileUploadCapBytes` returns undefined when either limit is null, so the multipart part has no `fileSize` and streams unbounded" — not true as stated.**
    - `@fastify/multipart` fills a missing `fileSize` with `fastify.initialConfig.bodyLimit` at registration (`index.js:54`). The app sets no `bodyLimit`, so that is Fastify's default, 1 MiB.
    - A request's limits are deep-merged over the plugin's (`:280`). Measured: only an **explicit** `fileSize: undefined` replaces the 1 MiB. A part with "no `fileSize`" (no key, or no `limits`) keeps it.
    - The plugin then truncates at 1 MiB and throws `FST_REQ_FILE_TOO_LARGE` 413 (`throwFileSizeLimit` defaults to true, `:397-420`).
    - So whether the founder gets "no limit" or "1 MiB for everything" depends on how a call site spells an absent value. See AR-001.
  - The server's own comment "No plugin-wide limit: each multipart route passes its own `limits.fileSize`" (`build-studio-server.ts:452`) has the same misreading: the plugin-wide default is `bodyLimit`.
  - "Fastify's `bodyLimit` does not apply to the multipart stream": true for the body parser. But `bodyLimit` does reach the multipart file through the plugin's default `fileSize`, as above.
  - Disk-full handling: the writer removes the created file on any write error (read); a `507` code on `ENOSPC`/`EDQUOT` is a sound addition.

| Behavior / REQ | Kind | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 (no default cap) | User | Pass | Pass | Pass (explicit Infinity cap; a spec through the real plugin at 2 MiB and 40 MiB) | Confirmed | AR-001 resolved |
| REQ-002 (settings stay, no default) | Contract | Pass | Pass | Pass | Confirmed | — |
| REQ-003 (`null` = no limit; clients skip) | Contract | Pass | Pass | Pass | Confirmed | — |
| REQ-004 (the refusal names the limit and the place) | User | Pass | Pass | Pass | Confirmed | — |
| REQ-005 (507 disk full; no partial file) | User | Pass | Pass | Pass | Confirmed | — |
| REQ-006 (docs) | Docs | Pass | Pass | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `follow-ups.md` FU-001 (`read_file` whole read) | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present and evidence-backed | Pass | Each reason for the old default is checked against current code | — |
| Refactor decision explicit | Pass | Bounded changes in the existing owners | — |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies It Relies On? | The Layers Above Follow It Without Mappings, Recomputed Facts Or Second Copies? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Settings (no default; invalid means no limit, logged once per value) | Pass | Pass | Pass | Pass (stored values kept; no migration) | Pass | Pass |
| `ContextFileSizeLimits` / `size-limits` (`number \| null`) | Pass (readers: web pre-check, the Project Task client, the demo node) | Pass | Pass | Pass (no native reader) | Pass | Pass |
| The multipart part limit (`contextFileUploadCapBytes`: a number; `Infinity` = no cap) | Pass | Pass | Pass | Pass (the plugin's default and merge cited; checked by a run in round 1; a real-plugin spec required) | Pass | Pass |
| `413 CONTEXT_FILE_TOO_LARGE` (when set) / `507 CONTEXT_FILE_DISK_FULL` | Pass | Pass | Pass | Pass | Pass | Pass |

## Spine Inventory Verdict

| Spine ID | Scope | Readable? | Narrative Clear? | Facade Vs Owner? | Naming? | One Owner Per Node, In Order? | Off-Spine Off Main Line? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Composer / Project Task upload → route (`r.file({limits: {fileSize: cap}})`) → multipart plugin → writer (count, `wx`, cleanup) → 200 / 413 / 507 | Primary | Pass | Pass (the plugin's default named; S-6) | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear? | Internals Stay Internal? | Bypass Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `context-file-upload-policy` (the one cap rule) | Pass | Pass | Pass | Pass | — |
| `context-file-upload-writer` (count, cleanup, disk full) | Pass | Pass | Pass | Pass | — |

## Dependency Direction / Forbidden Shortcut Verdict

`Pass`. Principle 16: `Pass` (settings read at each upload, a read-only value).

## Interface Boundary Verdict

| Interface | Subject Clear? | Singular? | Identity Explicit? | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `contextFileMaxBytesFor(mime, limits): number \| null` | Pass | Pass | Pass | Low | Pass |
| `contextFileUploadCapBytes(limits): number` | Pass (`Infinity` for no cap) | Pass | Pass | Low | Pass |
| `GET /rest/context-files/size-limits` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `N/A`.

## Existing Capability / Subsystem Reuse Verdict

`Pass` (existing settings, policy, writer and error shapes are extended).

## Subsystem / Capability-Area Allocation Verdict

`Pass`.

## Reusable Owned Structures Verdict

`N/A`.

## Shared Structure Tightness Verdict

`Pass` (null means one thing: no limit). Derived consumers listed: `Pass`.

## File Responsibility Mapping Verdict

`Pass` (S-1…S-5, W-1…W-3, D-1); `build-studio-server.ts`'s misleading comment should be corrected with AR-001.

## Subsystem / Folder / File Placement Verdict

`Pass`.

## Removal / Decommission Completeness Verdict

| Item | Named? | Replacement Clear? | Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `defaultMb` | Pass | Pass (no limit) | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

`Pass` (rule 9; nullable field shipped with its readers).

## Persisted-Data Transition Verdict (When Applicable)

| Area / Stored Subject | Approved Decision | Evidence Sufficient? | Choice Proportionate? | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Stored setting values | Not affected (kept as set) | Pass | Pass | N/A | Pass | — |

## Change / Refactor Safety Verdict

`Pass` (the built-server E2E at 600 MiB and 3 GiB would expose AR-001, but the design should not depend on finding it there).

## Example Adequacy Verdict

| Topic | Needed? | Present? | Bad Shape? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The no-cap multipart call | Yes | Pass (`request.file({ limits: { fileSize: cap } })`) | Pass (never omit) | Pass | — |

## Material Premise Validation (Only When Needed)

None. AR-001 rests on the dependency's code and a run of its merge, on the approved scenario itself (an upload over 1 MiB under the default settings).

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass` (round 2)

## Findings

None open. AR-001 below is `Resolved` (ARCH-REV-002) and kept for traceability.

### AR-001 — "No `fileSize`" means 1 MiB to `@fastify/multipart`; the unbounded upload must be stated in a form the plugin honors

- Status: `Resolved` (SR-002 S-2, S-6 and the real-plugin spec; verified in ARCH-REV-002)
- Type: Design Impact
- Severity: High (blocking in round 1; small fix)
- Protects: REQ-001 ("under the default settings no context file is refused for its size"), AC-001 (600 MiB and 3 GiB attach with no size error).
- Scope status: Within Approved Scope. Changes approved behavior: No.
- Concrete problem: S-2 returns `undefined` "so the multipart part has no `fileSize` and streams unbounded". The plugin fills a missing per-part `fileSize` with the server's `bodyLimit` (`@fastify/multipart` 10.1.6 `index.js:54`). The app sets none, so that is 1 MiB. Measured with the plugin's own merge:
  - only an explicit `fileSize: undefined` key replaces it;
  - an omitted key or an omitted `limits` keeps 1 MiB;
  - over that, the plugin truncates and throws `FST_REQ_FILE_TOO_LARGE` 413.
  An implementation that follows the design's words (the part "has no `fileSize`") would refuse every context file over 1 MiB, on desktop and phone. That is far below today's 25 MiB, the opposite of REQ-001. The one that happens to pass `undefined` explicitly works only through a merge detail. Either way the outcome rests on how an absent value is spelled (Principle 13: behavior decided by absence).
- Evidence: the basis section above (files, lines, and the merge run).
- Required update: make "no cap" an explicit value of the one cap owner, passed the same way on both upload routes.
  - For example, `contextFileUploadCapBytes` returns `Number.POSITIVE_INFINITY` when either limit is null. Busboy accepts any number, so the routes keep passing `{ limits: { fileSize: cap } }` unchanged.
  - Alternatively, register the plugin with an explicit plugin-wide `limits.fileSize` that the routes always override.
  - Correct the `build-studio-server.ts:452` comment, so the plugin-wide default (`bodyLimit`) is stated.
  - Add a route or integration spec that sends a file over 1 MiB, and over 25 MiB, through the real registered plugin under default settings and expects 200. A unit test of the policy alone would not catch this.
- Why proportionate: one value in the one cap owner, plus a comment and one spec.
- Recommended recipient: Solution Designer.

## Classification

N/A (Pass). Round 1: `Design Impact` (AR-001, resolved).

## Recommended Recipient

Implementation Engineer (`/implementation_engineer`); informational pass notice to the Solution Designer.

## Residual Risks

- Round 2: N-1 (the docs record the shared disk and the 507), N-2 (the settings' text says an invalid value means no limit) and N-3 (the avatar route's explicit 25 MiB, `upload-file.ts:88`, unchanged) are adopted.

- N-1 (non-blocking, DEC-002, recorded): disk is now the only bound. A very large upload can fill the volume the node's own data lives on, so other writes (run files, the database) can fail during the upload. The writer removes the partial file on `ENOSPC`, which frees the space again. A free-space reserve would be new policy and is not required; record the risk in the docs (D-1).
- N-2 (non-blocking): "an invalid stored value means no limit, logged once per distinct value". Today an invalid value falls back to the 25 MiB default. The new outcome follows DEC-001 and REQ-002. Mention it in the settings description (W-3), so an owner who mistyped a value knows it means "no limit".
- N-3 (non-blocking): the avatar route (`upload-file.ts`) keeps its own limit (out of scope). It uses the same plugin, so it is a natural check that AR-001's fix does not change it.

## Latest Authoritative Result

- Review Decision: `Pass` (round 2, SR-002)
- Material-Premise Gate: `Pass` (no added premise)
- Round 2 notes: AR-001 is resolved by an explicit `Number.POSITIVE_INFINITY` from the one cap owner, passed by both multipart routes (never omitted), the corrected composition comment (S-6), and a spec through the real registered plugin under default settings. N-1…N-3 are adopted.
- Round 1 decision: `Fail`
- Notes: the decision (no default cap; disk as the bound with a clear 507; the received-file limit unchanged) and its evidence are sound, as are the settings, the nullable contract, the client handling and the docs. Only the multipart "no cap" must be made explicit in a form the plugin honors (AR-001).

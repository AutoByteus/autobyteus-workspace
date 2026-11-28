# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/agent-avatars-669/tickets/in-progress/agent-avatars-669/requirements-doc.md` (SR-002, Approved; REQ-003 made precise within the direction)
- Upstream Investigation Notes: `/Users/normy/autobyteus_org/autobyteus-worktrees/agent-avatars-669/tickets/in-progress/agent-avatars-669/investigation-notes.md`
- Upstream Solution Revision Record: `/Users/normy/autobyteus_org/autobyteus-worktrees/agent-avatars-669/tickets/in-progress/agent-avatars-669/solution-revision-record.md`
- Reviewed Design Spec: `/Users/normy/autobyteus_org/autobyteus-worktrees/agent-avatars-669/tickets/in-progress/agent-avatars-669/design-spec.md` (SR-002)
- Supplemental Task Artifacts Reviewed: None
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `/Users/normy/autobyteus_org/autobyteus-worktrees/agent-avatars-669/tickets/in-progress/agent-avatars-669/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: Solution Designer's revised package SR-002 after ARCH-REV-001 (committed at `7234ae4a2c`), 2026-11-28
- Prior Review Round Reviewed: 1 (ARCH-REV-001, Fail, AR-001)
- Latest Authoritative Round: 2
- Current-State Evidence Basis (round 2): `run-history/store/run-own-agents-reader.ts:90-116` (`containerTreeOf`: agent units from the container file, team units from their team file) and `agent-org-execution/domain/agent-org-container-file.ts:13-17` (`AgentOrgUnit.definitionId`).
- Round 1 basis: branch `codex/agent-avatars-669` at `57bbd0f8e0` (base `origin/personal` `ea787a37b1`). Opened:
  - server `agent-collaboration/delegation/run-tree-records.ts:1-130` (agent records read `AgentRunMetadataStore`; team records read the team file's nodes);
  - `run-history/store/agent-run-metadata-store.ts:54` and `run-history/domain/run-execution-tree-shared-records.ts:12,24,60` (`agentDefinitionId`, `teamDefinitionId` in the files already read);
  - `agent-collaboration/delegation/run-tree-view.ts:56` (`RunOwnMember` has no definition ID);
  - web `components/agents/AgentDefinitionForm.vue:69-100,377-514` (avatar preview, "Remove avatar", reset, save);
  - `components/agentOrgs/AgentOrgPersonalSettings.vue:4,28-38`;
  - `rg avatarUrl` over `components/agentTeams`, `components/agentOrgs`.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed:
  - a new node route reading files from disk for phones (security);
  - a shared contract change (tracked `dist`);
  - the meaning of `avatarUrl` changes for every reader;
  - about 15 renderers replaced.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed` (round 2: `userAvatarUrl` owns the user's picture; the forms edit only it; AR-001 resolved).
- Approved requirements / intended behavior understood: Yes. REQ-001…008: the package file convention; the order user picture → package picture → fallback; every surface on desktop and phone; one fetch per address; peers get the fallback.
- Relevant existing behavior and evidence confirmed: Yes (investigation, read).
- Scope guardrail confirmed: Yes. Preserved: the personal setting and its reset, the own definitions' config `avatarUrl`, the fallbacks, the rows' structure, and the access model.
- Every prospective blocking `Design Impact` finding is traceable: `Yes` (AR-001 → REQ-003, AC-003, Preserved "the personal setting and its reset").
- Statements about existing code the design relies on:
  - S-4: the records already read files that hold the definition IDs. An agent child reads its metadata (`run-tree-records.ts:83`; `agentDefinitionId`, `agent-run-metadata-store.ts:54`). A team child reads its team file, whose nodes carry `agentDefinitionId` and whose root carries `teamDefinitionId` (`run-tree-records.ts:89-100`; `run-execution-tree-shared-records.ts:12,24,60`). True: no extra read is needed. `RunOwnMember` (`run-tree-view.ts:56`) has no ID, so a member's ID comes from the matched team-file node, as the design says.
  - S-3: the file path is the definition's folder plus one of four fixed names chosen by the reader; the request contributes only the kind and a definition ID that must resolve through its kind's service. So no request text reaches the path. The default `OWNER_AND_PHONE` rule refuses a peer. True.
  - The effective `avatarUrl` keeps its type but changes meaning: from "the user's picture, or null" to "the picture to show". Its readers that act on it, beyond rendering, are the definition forms. See AR-001.

| Behavior / REQ | Kind | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001/002 (convention, invalid ignored) | Contract | Pass | Pass | Pass | Confirmed | — |
| REQ-003 (order; reset; fallback; Remove only for the user's picture) | User | Pass | Pass | Pass (SR-002 `userAvatarUrl`, W-6, walks) | Confirmed | AR-001 resolved |
| REQ-004/005/007 (every surface; one picture; the slot) | User | Pass | Pass | Pass | Confirmed | — |
| REQ-006 (phone header, one fetch, peer 403) | User / Security | Pass | Pass | Pass | Confirmed | — |
| REQ-008 (docs) | Docs | Pass | Pass | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

None.

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present and evidence-backed | Pass | About 15 duplicated renderers; relative addresses; rows naming no definition | — |
| Refactor decision explicit | Pass | One renderer (W-1), one cache (W-2), one row source (W-3) | — |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies It Relies On? | The Layers Above Follow It Without Mappings, Recomputed Facts Or Second Copies? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Package `avatar.*` file | Pass | Pass (one per folder; version = SHA-256 prefix) | Pass (import, update, invalid cases in AC-001/002) | Pass (0 of 79 packages carry one today; nothing to migrate) | Pass | Pass |
| Domain `packageAvatar` (derived) | Pass | Pass | Pass | N/A | Pass | Pass |
| GraphQL `avatarUrl` (effective, display-only) and `userAvatarUrl` (the user's picture) | Pass (each field one meaning, its readers named: renderers vs forms) | Pass | Pass (walks for package and own, every kind) | Pass | Pass (no form recomputes "user or package?"; the server refuses a definition-avatar address by path through one helper) | Pass |
| REST `GET /rest/definition-avatars/:kind/:definitionId` | Pass | Pass | Pass | Pass (`sendUserFile`; the default access rule) | Pass | Pass |
| `RunTreeRowDto.definitionId` (optional) | Pass (writer S-4; readers W-4/W-5) | Pass (absent for peers) | Pass | Pass (the IDs are in the files the records already read) | Pass | Pass |

## Spine Inventory Verdict

| Spine ID | Scope | Readable? | Narrative Clear? | Facade Vs Owner? | Naming? | One Owner Per Node, In Order? | Off-Spine Off Main Line? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Package file → reader → effective address → GraphQL → client → `DefinitionAvatar` → W-2 → slot | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| Row (tree) → `definitionId` → W-3 → `DefinitionAvatar` | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| Form → `userAvatarUrl` → upload / remove / reset → save (input rule) → effective address | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear? | Internals Stay Internal? | Bypass Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `readDefinitionAvatar` (one rule, three kinds) | Pass | Pass | Pass | Pass | — |
| `effectiveBaseAvatarUrl` (S-2) | Pass | Pass | Pass | Pass | The order is computed once on the node |
| `DefinitionAvatar` + `useAvatarObjectUrl` | Pass | Pass | Pass | Pass | Replaces every renderer's own state |

## Dependency Direction / Forbidden Shortcut Verdict

| Owner | Allowed Clear? | Forbidden Explicit? | Coherent? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Route → definition service → `sendUserFile` | Pass | Pass (the path never comes from the request) | Pass | Pass | — |
| Rows → W-3 store → GraphQL | Pass | Pass | Pass | Pass | — |

Principle 16: `Pass` (W-2's module-level cache is a page-wide value holder, not an owner lookup: nothing can use it before it exists, and its absence cannot be silent).

## Interface Boundary Verdict

| Interface | Subject Clear? | Singular? | Identity Explicit? | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `GET /rest/definition-avatars/:kind/:definitionId` | Pass | Pass | Pass (kind + ID) | Low | Pass |
| `DefinitionAvatar({kind, name, avatarUrl, size, shape})` | Pass | Pass | Pass | Low | Pass |
| `definitionAvatarStore.avatarOf(kind, id)` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`.

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked? | Decision Sound? | New Piece Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Protected image on the phone | Pass (`fetchAuthorizedResourceBlob`, 574's way) | Pass | Pass (a shared cache: one fetch per address) | Pass | — |
| File serving | Pass (`sendUserFile`) | Pass | N/A | Pass | — |
| Reload detection | Pass (`fingerprintOf`) | Pass | N/A | Pass | Note N-3 |

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation Clear? | Decision Sound? | Supports Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Server: agent-package-definitions, REST, delegation records, contracts; Web: common component, composable, store, rows | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

| Structure | Evaluated? | Shared File Sound? | Ownership Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| One avatar renderer and one cache | Pass | Pass | Pass | Pass | Replaces about 15 copies |

## Shared Structure Tightness Verdict

| Structure | One Meaning Per Field? | Redundant Removed? | Overlap Controlled? | Core Vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `avatarUrl` / `userAvatarUrl` | Pass (display vs the user's own picture) | Pass | Pass | N/A | Pass | AR-001 resolved |

Derived consumers listed: `Pass` (round 2, W-6 lists the forms and their edit pages). Round 1: `Fail` for the forms. `AgentDefinitionForm.vue` (preview `:76-77`, "Remove avatar" `:95-100`, `:482`, save `:514`, reset `:429`), the team form, and the org forms (`AgentOrgExperience.vue:95`, `AgentOrgPersonalSettings.vue:38`) read and write `avatarUrl`. The design names their previews (W-1) and the save of an unchanged package address (S-2), not their Remove and save rules.

Vocabulary: `Pass` (`packageAvatar`, `definition-avatars`, `DefinitionAvatar`).

## File Responsibility Mapping Verdict

| File | Singular? | Matches Owner? | Re-Tightened? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| S-1…S-4, W-1…W-5 | Pass | Pass | Pass | Pass | — |

## Subsystem / Folder / File Placement Verdict

| Path | Clear? | Folder Matches Owner? | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `agent-package-definitions/domain/definition-avatar-file.ts`, `api/rest/definition-avatars.ts`, `components/common/DefinitionAvatar.vue`, `composables/useAvatarObjectUrl.ts`, `stores/definitionAvatarStore.ts` | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item | Named? | Replacement Clear? | Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Per-component `<img>` and broken state; `useRunHistoryAvatarState`'s broken maps; the phone row's hard-coded marks | Pass | Pass | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Retention Exists? | Clean-Cut Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Optional `definitionId` (absent for peers by meaning, not a version shim) | No | Pass | Pass | — |

## Persisted-Data Transition Verdict (When Applicable)

| Area / Stored Subject | Approved Decision | Evidence Sufficient? | Choice Proportionate? | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Personal settings, configs, run files | Not affected | Pass | Pass | N/A | Pass | AR-001 must keep it so: no new stored meaning, such as an empty-string avatar |

## Change / Refactor Safety Verdict

| Area | Realistic? | Seams Explicit? | Cleanup Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Server readers → route → contract → web component, cache, store → rows; rule 12 via `check:contract-dist` | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed? | Present? | Bad Shape? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The effective address and the route | Yes | Pass (the address shape) | N/A | Pass | — |
| The forms' avatar controls with a package picture | Yes | Pass (walks table) | Pass | Pass | — |

## Material Premise Validation (Only When Needed)

### `MP-001` — A user opens the edit form of a definition whose shown picture is the package's

- Related approved requirement: REQ-003 (the order; "Reset removes the user's picture and the package's shows again"); AC-003; Preserved: the personal setting and its reset.
- Initiating basis kind: `User`.
- Trigger: the user opens Edit on a package agent, team or org that carries `avatar.png` and has no user picture. This is the normal case after this ticket for any package with a picture.
- Forward path:
  - The form fills `avatar_url` from the effective `avatarUrl`, which is the package address (`AgentDefinitionForm.vue:388,405`).
  - So it shows "Remove avatar" (`:95-100`), as if the picture were the user's. Pressing it sets `avatar_url = ''` (`:482`), and Save sends `avatarUrl: ''` (`:514`).
  - S-2 defines only "an edit whose `avatarUrl` equals the package address". For `''` the design says nothing. A package definition would then either store `''` as a personal setting, a new stored meaning ("hide the package picture") that no requirement names and that survives until Reset, or `''` is normalized away and Remove does nothing visible.
  - An own definition with a folder `avatar.png` has the same question for its config's `avatarUrl`.
  - A stale address also slips past S-2's equality test: the form was opened, the package updated its picture (new `?v=`), then the user saved another field. The saved value no longer equals the current address, so it is pinned as a user picture.
- Consequence: the form offers to remove a picture the user never set, and the result is undefined or invisible. The "user picture" can end up pinned to the package route. That breaks the order REQ-003 states, and the personal setting's meaning.
- Reachability: `Reachable` (the edit form of any package definition with a picture).
- Review consequence: AR-001 (round 1). Round 2: the forms fill and save `userAvatarUrl` only, Remove is offered only when it is set, and the server clears `''`/null and refuses the route by path, so the premise's consequences are covered by the walks.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass` (round 2)

## Findings

None open. AR-001 below is `Resolved` (ARCH-REV-002) and kept for traceability.

### AR-001 — The forms' avatar controls are not designed for the new meaning of `avatarUrl`: Remove and save of a package picture are undefined

- Status: `Resolved` (SR-002; verified in ARCH-REV-002)
- Type: Design Impact
- Severity: Medium (blocking in round 1)
- Protects: REQ-003 (user picture → package picture → fallback; reset brings back the package's), AC-003, Preserved "the personal setting and its reset" (no new stored meaning).
- Scope status: Within Approved Scope. Changes approved behavior: No (it makes the forms follow REQ-003).
- Concrete problem: S-2 makes `avatarUrl` the effective picture and defines one form case, saving back the unchanged package address. The forms also decide from `avatarUrl` whether there is a picture to remove, and save whatever they hold (MP-001):
  - "Remove avatar" is offered for a package picture;
  - its `''` has no defined meaning (a new stored "hide" value, or a no-op);
  - a stale `?v=` address escapes S-2's equality and pins the route as a user picture.
- Evidence: MP-001; `AgentDefinitionForm.vue:69-100,388,405,429,482,514`; `AgentOrgPersonalSettings.vue:38`; `AgentOrgExperience.vue:95`; team form (`rg avatarUrl components/agentTeams`).
- Required update: define the forms' avatar rules, with one owner for the fact "is the shown picture the user's?".
  - **Give the form the fact.** Expose it beside `avatarUrl`, so no form recomputes it from the URL (Principle 11). For example `avatarSource: 'user' | 'package' | null` on the three definition types, or a `userAvatarUrl` holding only the user's value. Otherwise state one shared helper that recognizes the package route by path, ignoring `?v=`, used by both S-2 and the forms.
  - **The form rules:**
    - "Remove avatar" is offered only when the picture is the user's, and it means "no user picture": null, so the personal setting or the config value is cleared, and the package's or the fallback shows (REQ-003).
    - A save never writes the package route as a user picture, whatever its `?v=`.
    - No `''` reaches storage.
  - **Walk the cases** for an agent, a team and an org (package and own definition): package picture shown → Remove not offered; upload → Remove offered → Remove → the package's again; stale `?v=` → a save of another field pins nothing.
  - **List the forms as derived consumers.**
- Why proportionate: one field or one helper plus the forms' three rules; no stored-data change.
- Recommended recipient: Solution Designer.

## Classification

N/A (Pass). Round 1: `Design Impact` (AR-001, resolved).

## Recommended Recipient

Implementation Engineer (`/implementation_engineer`); informational pass notice to the Solution Designer.

## Residual Risks

- Round 2: N-1 (regular files only, `lstat`), N-2 (warn only when a folder's reason changes), N-3 (hash reused while size and mtime are unchanged), N-4 (verified: personal-setting changes publish through the package definitions publisher) and N-5 are adopted.
- N-6 (round 2, citation precision for N-5): an Org's agent unit needs no metadata read. Its definition ID is already on the container file's unit (`AgentOrgUnit.definitionId`, `agent-org-container-file.ts:13-17`), which `containerTreeOf` reads. A team unit's members come from the team file it already reads (`run-own-agents-reader.ts:104`). Take the IDs from there.

- N-1 (non-blocking, S-3 hardening): a package folder can contain `avatar.png` as a symlink to another file on the node. The byte-signature check limits it to images, and the route serves only owner and phone, who can already read node files, so it adds no exposure. Still, have the reader refuse a symlink (`lstat`), or require the real path to stay inside the folder, so a package cannot make the node serve a picture from elsewhere on disk.
- N-2 (non-blocking, REQ-002): "logs once per read". If definition lists are read often, an invalid picture logs on every list read. Log once per folder fingerprint, or accept it as approved.
- N-3 (non-blocking, DESIGN.md rule 3): hashing every package picture (≤ 1 MiB each) joins each definition read's fingerprint. If the definition readers run on every list or watcher scan, reuse the hash while the file's size and mtime are unchanged.
- N-4 (non-blocking, W-3): the light store re-reads on the package definitions feed and on this page's own saves. A picture changed from another window (desktop upload, phone open) shows after the next feed event or reload. Confirm that the feed also fires on personal-setting changes, or note the limit.
- N-5 (non-blocking): org rows (`org_agent`, `org_team`) get `definitionId` "from their own run files". The org records are not in `run-tree-records.ts`, so name the reader that supplies them, as was done for agent and team rows.

## Latest Authoritative Result

- Review Decision: `Pass` (round 2, SR-002)
- Material-Premise Gate: `Pass` (MP-001's consequences covered by W-6 and the input rule)
- Round 2 notes: AR-001 resolved. `userAvatarUrl` is the one owner of the user's picture, `avatarUrl` stays display-only, the forms edit only `userAvatarUrl` (Remove only when set; null clears), and the server stores no `''` and refuses any definition-avatar address via `isDefinitionAvatarAddress`. N-1…N-5 are adopted; N-6 is a citation note.
- Round 1 decision: `Fail`
- Notes: these pass:
  - the package convention and its validation (S-1);
  - the effective order computed once on the node (S-2's read side);
  - the route's path safety and access (S-3);
  - the rows' definition IDs from files already read (S-4);
  - the one renderer, cache and row store (W-1…W-5), with the relative-address resolution holding in both windows.
  Only the forms' Remove and save rules under the new `avatarUrl` meaning need designing (AR-001).

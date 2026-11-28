# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Architecture Design Complete (2026-11-28) | SR-001 | N/A | Fail (Design Impact) | AR-001 |
| ARCH-REV-002 | Round 2 / Revised package SR-002 (2026-11-28) | SR-002 | Fail | Pass | AR-001 (resolved) |

## Revision Entries

### ARCH-REV-001 — Baseline review: the forms need rules for the effective `avatarUrl`

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/agent-avatars-669/tickets/in-progress/agent-avatars-669/design-review-report.md`
- Review round and trigger: round 1; design-spec.md (the handoff file) at `57bbd0f8e0`.
- Triggering role, report path, and finding IDs: Solution Designer; `design-spec.md` at SR-001; N/A.
- Relevant solution revision IDs: SR-001.
- Prior authoritative decision: N/A.
- Current authoritative decision: `Fail` — `Design Impact`.
- What changed in the review result or what baseline was established: baseline.
  - These pass:
    - the package file convention;
    - the order computed once on the node;
    - the route's path safety and access (owner and phone; a peer gets 403);
    - the rows' definition IDs from the files already read (verified in `run-tree-records.ts`);
    - the one renderer, cache and row store;
    - the classification (Large / High).
  - AR-001: `avatarUrl` becomes the effective picture, but the forms also use it to offer "Remove avatar" and save it back. For a package picture, Remove is offered and its `''` is undefined (a new stored meaning or a no-op), and a stale `?v=` address escapes S-2's equality and pins the route as a user picture (MP-001; REQ-003).

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001.
- Material classification changes: None.
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: N-1 (symlink), N-2 (log frequency), N-3 (hash cost), N-4 (cross-window refresh), N-5 (org rows' reader).

### ARCH-REV-002 — `userAvatarUrl` owns the user's picture: Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/agent-avatars-669/tickets/in-progress/agent-avatars-669/design-review-report.md`
- Review round and trigger: round 2; SR-002 (committed at `7234ae4a2c`).
- Triggering role, report path, and finding IDs: Solution Designer; `design-spec.md` (Data Contract, S-1…S-4, W-3, W-6, walks) and `requirements-doc.md` REQ-003 at SR-002; AR-001.
- Relevant solution revision IDs: SR-002.
- Prior authoritative decision: Fail (ARCH-REV-001).
- Current authoritative decision: Pass.
- What changed in the review result:
  - AR-001 resolved:
    - the new GraphQL `userAvatarUrl` is the one owner of "is there a user picture", and `avatarUrl` stays display-only;
    - the forms and their edit pages fill and save only `userAvatarUrl`, Remove is offered only when it is set, and it saves null;
    - the server stores no `''` and refuses a definition-avatar address by path, any `?v=`, through one helper;
    - walks cover every kind, package and own.
  - N-1…N-5 adopted.
  - N-6 (citation): Org agent units take the ID from `AgentOrgUnit.definitionId` in the container file, with no metadata read.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (blocking) | Resolved | SR-002 Data Contract (`userAvatarUrl`, mutation input rule), S-2, W-6, walks, REQ-003 | Read at `7234ae4a2c`, against `AgentDefinitionForm.vue:69-100,388,405,482,514` |

- New or remaining finding IDs: None.
- Material classification changes: None (Large / High).
- Recommended recipient: Implementation Engineer; informational notice to the Solution Designer.
- Remaining risks or uncertainty: the installed `file://` window premise (the design holds either way; API/E2E checks it).

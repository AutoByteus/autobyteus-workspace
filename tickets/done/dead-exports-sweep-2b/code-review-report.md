# Code Review Report — autobyteus-145 `dead-exports-sweep-2b` (Task 98 Round 33)

## CRR-001: Implementation Review of IR-001 (latest authoritative result)

### Review Round Meta

- **Review entry point:** `Implementation Review`, round 1.
- **Scope:** `Full Review` of `7003bfef84..edc1ed2d8f` outside this ticket's folder. That is the single source commit `ff1d4e7a52`: 25 server `src` files, +31 −84. It changes no tests and no baseline.
- **Trigger:** the user's standing rule (DEC-006) requires independent review before merge. ARCH-REV-001 passed at 10.
- **Classification:** Small / Low. Confirmed: only export keywords change, plus two declarations nothing used, one private type nothing used, and six imports.

### Use Cases And Behavior Basis

- **UC-001 and UC-002 (REQ-001–003).** Each name is exported only where something outside its file uses it (Principle 17). No runtime behavior changes.
- **Matches the design.** With `index` lines ignored, the branch's code diff is byte-identical to the design's `SD-00-trial.diff` (422 = 422 lines).
- **Independent reference check.** A whole-word `git grep` at HEAD over the repository, outside the ticket folder, covered all 35 names.
  - Each of the 31 un-exported names appears only in its own file. Nothing else in src, tests, web or the other packages names any of them.
  - `RelayReplyMarker`, `AgentOrgRunCollaborators` and `ConfiguredMcpRegistryToolAdapterDeps` appear nowhere.
- **Deleting `AgentOrgRunCollaborators` (DEC-002).**
  - Nothing constructed the class.
  - The single Org collaborator port, `agentOrgCollaboratorPortFor`, stays. Both real users still call it: the live Org container (`live-agent-org-container.ts:121`) and history (`run-collaborator-port.ts:50`).
  - The six imports only the class used go with it.
  - Its one runtime import, `collaborator-definition-catalog.js`, is still imported by seven other modules, so when that module loads does not change for any path. The conversation-order harness (IMP-12, 85/85) confirms this.
- **Removing `ConfiguredMcpRegistryToolAdapterDeps` (DEC-004).** It was a private type nothing used. `ToolRegistry` is still used in the constructor input, so no import became stale. The `=(` spacing on `resolveExecutionAgentId` is also corrected.
- **Kept names (DEC-003).** `parseRelayedNodeSettings` and `createProviderRelayTable` stay exported: production uses them in their file, and tests assert their values, which this Task does not allow to change.
- **Evidence reused (no code changed after `ff1d4e7a52`).**
  - IMP-04: emitted JavaScript. 19 files are identical, 5 lose only export keywords, and 1 loses only the dead class and its import. Declaration emit is clean.
  - Typechecks are at baseline: server 0 production / 840 in 272, web 85 in 35. No unused names in the touched files.
  - The 3 gated files pass 264 with 61 skipped.
  - Architecture: 85 passed, with only NAS-80 failing (827 B).
  - Cycles are 76/220/254, with no new pair.
  - The conversation harness passes 85/85 on a rebuilt server, and the web and repository checks pass.

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | `ProviderRelaySettingsError` is no longer exported, so code outside its file cannot check `instanceof` | Reject | Nothing outside its file names it (grep). Callers see it by its `PROVIDER_RELAY_SETTINGS_INVALID:` message and its `name`, which are unchanged. If a consumer ever needs it, the export comes back with that consumer |
| C-2 | Some now-local types shape exported signatures (`CreateAgentOrgRunCommand`, `OrgMembershipPlan`, `AgentOrgRunManagerOptions`), so callers cannot name them | Reject | No caller names them today (grep). Callers pass object literals that TypeScript checks structurally, and declaration emit is clean (IMP-04). This is Principle 17: export what a consumer uses |
| C-3 | Removing a runtime import could change when a module loads | Reject | Seven other modules import `collaborator-definition-catalog.js`. The emitted JavaScript differs only in that one file, and the conversation harness passes |

### Structural Checks

- **Runtime correctness (category 1): Pass.** The emitted JavaScript is identical except for export keywords and the dead class. Both live and history paths still go through the one port.
- **Data contract, spines (categories 2–3): N/A.** No stored data and no change to a data flow.
- **Ownership (category 4): Pass.** The dead class looked like a second owner of the Org collaborator questions. With it gone, `agentOrgCollaboratorPortFor` is the only one.
- **Dependencies (category 5): Pass.** One runtime edge and five type edges, all from `agent-org-run-collaborators.ts`, are removed and none added. The cycle check shows no new pair.
- **Interfaces, files and naming (categories 6–8): Pass.** Each module's public surface is now what its consumers use.
- **Legacy and cleanup (categories 9–10): Pass.** Two dead declarations and one unused private type are deleted. The flag tool now reports only the 2 names DEC-003 keeps in these folders.
- **Tests and readiness (category 11): Pass.** AC-001 through AC-003 have evidence at `ff1d4e7a52`. API/E2E can reuse the unchanged results.

### Review Scorecard

All 11 categories score 10 (categories 2 and 3 are N/A). Overall **10/10**, `Pass`. No findings, no Low.

### Follow-ups

None added. FU-001 (the sweep continues, 1,746 flags remaining) and FU-002 (58 unused locals in untouched files) stand.

### Recipient

`/api_e2e_engineer` (primary). `/implementation_engineer` (informational).

# Implementation Revision Record — autobyteus-737

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | `/solution_designer`, SR-001 (direct route) | N/A | `Initial Baseline` | SR-001 | app `78b92a7e09`, RELEASE.md `abc9c6d195`, fixture and docs (this commit); extensions repo `52f1cd2` |
| IR-002 | `/solution_designer`, SR-003/SR-004 after ARCH-REV-002 (Large / High) | N/A (new solution revision; REQ-017 rename completeness) | `Solution Revision` | SR-003, SR-004, ARCH-REV-002; CRR N/A; API-REV N/A; DR N/A | this repository: `462d4d0698` (after `8f0de7ddeb`); extensions `390eb8d`; program `c0ab487` |

### IR-001

- Trigger: the Solution Designer's handoff, 2026-12-05 (the founder approved the design and the RELEASE.md wording).
- Prior result: N/A. Current: the commits above, after `b441ecbb5c` (this repository) and `0f3077a` (extensions).
- Requirements affected: REQ-001…008; AC-001…009 (AC-007 by the extension's test; the real-tailnet update waits for the founder).
- Delta and files: handoff → Reviewed Behavior Implementation Trace.
- Validation: handoff IMP-01…IMP-07.
- Next: `/api_e2e_engineer` (direct route).
- Limitations: R-1 (zh-CN wording), R-2 (real-tailnet update); FU-737-01 unchanged.

### IR-002

- **Trigger:** the Solution Designer's SR-003/SR-004 handoff after ARCH-REV-002 passed (2026-12-06). It covers one private network with one extension per provider, the prefixed id, the program renamed, and REQ-017 (the rename complete across the three repositories).
- **Prior result:** IR-001, round 1, on hold in API/E2E. **Current:** this commit and the two other repositories' commits above. None are pushed.
- **Requirements affected:** REQ-010…017, AC-011…018.
- **Delta and locations:** see the handoff's Reviewed Behavior Implementation Trace. In short:
  - two startup migrations (`20261206_extension_private_network_tailscale_id`, `20261206_peer_private_network_provider`);
  - `provider` through the peer store, the directory, the listener stamp, the gate, the verifier (NAS-47), pairing, the connector and GraphQL;
  - the web card shows installed providers only, the Extensions page groups "Network providers", and the paired row shows "Paired over {{name}}" and "{{name}} is not on";
  - the docs;
  - the extension's id, 1.1.0, pinning program 0.2.0;
  - the program renamed to `autobyteus-tailscale`;
  - the rename-search edits.
- **Deviations:** the handoff's "Key Decisions While Building" 1–10. Among them: underscore ids, `requiredOnStartup: true`, and a left-out row is kept on write.
- **Validation:** handoff IMP-11…IMP-19, and the rename searches.
- **Next:** `/code_reviewer`.
- **Limitations:**
  - RELEASE.md is unchanged until the founder's yes (DEC-737-12), so its "AutoByteus Network" and `private-network` hits remain;
  - no repository rename, release or catalog run (delivery, on his word);
  - the e2e suites whose fixtures changed were not run here (API/E2E).

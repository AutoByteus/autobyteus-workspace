# Implementation Revision Record — Key Vault

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, [design review](design-review-report.md), round 3 | N/A | Initial Baseline | SR-029–031, ARCH-REV-003; CRR/API-REV/DR N/A | Implemented; source review required, downstream checks open |
| IR-002 | Code Reviewer, CRR-001 round 1 | CR-001, CR-002, CR-003, CR-004 | Local Fix | SR-029–031, ARCH-REV-003, CRR-001; API-REV/DR N/A | Targeted source re-review requested |
| IR-003 | Architecture Reviewer, ARCH-REV-006 after CRR-003 | API-F01, CR-005, AR-013; CR-004 | Design Impact | SR-032–034, ARCH-REV-004–006, CRR-002/003, API-REV-001; DR N/A | Partial implementation; IMP-24 returned to Solution Designer |
| IR-004 | Architecture Reviewer, [ARCH-REV-007](design-review-report.md) after IR-003 | IMP-24, AR-014, CR-005, API-F01 | Design Impact resolved in implementation | SR-032–035, ARCH-REV-004–007, CRR-002/003, API-REV-001; DR N/A | Ready for independent source review, API-04h remains open |
| IR-005 | Solution Designer, PRE-001 following [CRR-005](code-review-report.md) | CR-006, API-F02, API-08h–08h4 | Prerequisite satisfied on base; merge | SR-035, ARCH-REV-007 unchanged, CRR-004/005, API-REV-002, DR N/A | Source review requested; Grok E2E and server test gate open |
| IR-006 | Architecture Reviewer, [ARCH-REV-008](design-review-report.md) after CRR-007 | CR-007, API-F03, API-03f/g, AR-015; AR-014 already addressed | Design Impact resolved in implementation | SR-036, ARCH-REV-008, CRR-006/007, API-REV-003, DR N/A | Source review requested; E2E import and API-03f rerun open |

## Revision Entries

### IR-001 — Keys and Sharing

- Trigger: ARCH-REV-003 Pass for SR-029, followed by SR-030 release decision and SR-031 separation of live provisioning (DEC-042). No implementation rework or triggering finding. Prior result: N/A. Current: initial Large / High implementation at `3419d9633f`, for independent Code Review.
- Scope: UC-001–010 and UC-013–020; REQ-001–010,012,013,015–021. Removed cases not restored. REQ-022 is Delivery's gate after merge.
- Delta: `2435819d10` migration-order fixture baseline repair. **Step 1 `deafd36340`** (snapshot for the Solution Designer's separate operator action): TS provider handling, server keyrings, run access and relay, migration, settings and failure UI. Catalog/style cleanup `f5015d4289`, `7772becce3`. **Step 2** `da871dfc91` verified sharing, admission, connected choice and UI; `942a2393e1` address-based test selection and legacy removal. `28a8486a23` rename persistence and same-tick invalidation; `4059af41a8`, `3419d9633f` affected fixtures and desktop contract resource.
- Validation: [handoff](implementation-handoff.md) IMP-01–14. Builds, focused units and in-process checks, two-node visual loop with throwaway credentials, web type gate, catalog and module check. Red: server +20 E2E-only diagnostics and six stale imports; three desktop marker source checks passed but a pre-existing packaged artifact still advertises the old capability.
- Next: independent Code Review, then API/E2E investigation and E2E changes. No real vault read/copy, live keys, release or merged-base validation here. Step 2 live checks, fresh packaging, platform and real runtime cases remain open.

### IR-002 — Case-safe protected paths, regression fixtures and current guidance

- Trigger: Code Reviewer [report](code-review-report.md) and [record](code-review-revision-record.md), CRR-001 (`f362e96c8e`) after IR-001. Prior result Fail (9.5). **Local Fix**, CR-001/002/003/004. Related SR-029–031, ARCH-REV-003, CRR-001; API-REV and DR N/A.
- Current result: rework complete through `306d6d04e7`, Large / High unchanged. No revised requirement or contract. Return to Code Reviewer for targeted source review.
- **CR-001 / CR-004** (`80655e0a32`, AC-013, REQ-001/012). `autobyteus-ts/src/tools/file/workspace-path-utils.ts` uses native realpath on the longest existing ancestor and folds the full comparison on macOS/Windows, including a not-yet-created suffix. Output path and sibling handling unchanged. `tools/search/vertex-ai-search-strategy.ts` directs invalid serving configs to Key Vault. Both have focused ts-tools tests; IMP-15 red then green.
- **CR-002** (`5798316a1d`, REQ-003/017, C8, NA-3). Updated server tests `provider-relay.integration` (RunKeys shares the management double; held run vs missing current key), `server-runtime-app-data-migration-gate` (both C8 paths) and `studio-preclose-order` (pending handovers last). All 8 reported failures pass. Separate test-name-only baseline fix `306d6d04e7`: NAS-80 now named explicitly in the existing NAS-79/80 voice-input case; no change to voice behavior or assertions.
- **CR-003** (`5798316a1d` and handoff). Updated Test Impact Plan for all five missing groups plus catalog search hits. `TEST-CATALOG.md` now calls out app-pages for Settings section renames and skills for Codex thread config.
- Validation and limits: [Checks Run](implementation-handoff.md#checks-run) IMP-15–20. Selected unit and in-process integration layers, prepared dependencies, no enabled live gates. No new UI. Real Windows case behavior, live tests, packaging and cross-system API/E2E remain open. No baseline changes; old E2E/harness errors still require API/E2E action after source review.

### IR-003 — Owner/application error texts and refused-start boundary

- Trigger: [API-REV-001](api-e2e-revision-record.md) Fail API-F01 (API-04g/h), [CRR-003](code-review-revision-record.md) Design Impact CR-005. Prior source [CRR-002](code-review-report.md) Pass (9.95, CR-004 Low). SR-032–034; [ARCH-REV-004–006](architecture-review-revision-record.md), AR-013, round 6 Pass. DR N/A.
- Delta: `cd0eeb16f5` removes the repeated “like” in Vertex AI Search guidance and strengthens the test (CR-004). `398461e116` implements C11 for UC-003/008/009, REQ-003/017 and AC-002/006: both texts in TS, lifecycle and presentation contract, web strict parser, application stream and conversation mappers, both failure listeners and relay → AgentCreationError → binding creation. No intended behavior change or migration.
- [Handoff](implementation-handoff.md) IMP-21–23: owner 401 red → green in isolated units, 47 focused and 214 adjacent server checks, TS and contract builds/tests, 45 Nuxt cases. Scope-limited type diagnostics, catalog and diff check; not a full build, type gate, rendered check or API/E2E rerun.
- **Blocked, Design Impact (Large / High retained)**: [IMP-24](evidence/IMP-24-start-gap.log) reproduced disclosure to an application on a lazy member start (input rejection, failed binding and RUN_FAILED) and an ended agent’s reopen (RUN_NOT_RESTORED). These bypass the reviewed launch-service boundary. Return to Solution Designer before further changes. Independent source review and API-04h still required. No merge or release.

### IR-004 — Refused inputs, recovery and wrapped errors

- Trigger: [ARCH-REV-007](architecture-review-revision-record.md) Pass 9.95, AR-014 Low, on [SR-035](solution-revision-record.md). Previous IR-003: Design Impact, IMP-24, after SR-032–034 and ARCH-REV-004–006 (AR-013). Upstream [API-REV-001](api-e2e-revision-record.md) Fail API-F01, API-04g/h, [CRR-003](code-review-revision-record.md) CR-005. CRR-002 Pass with CR-004 fixed in IR-003. DR N/A.
- Delta for UC-003/008/009, REQ-003/017, AC-002/006, C11: `5427587427` carries the problem through nested and aggregate errors, member activation, reservation/post, readiness ERROR, returned restore refusal, REJECTED (AR-014), Continue and switch. Projects text before application launch and input errors, RUN_NOT_RESTORED, stop, recovery and quarantine. `c664113f97` keeps input projection at the host to remove a type-only cycle. Exact locations in the [IR-004 map](implementation-handoff.md#ir-004-refused-starts-inputs-and-restore-sr-035).
- [Checks Run](implementation-handoff.md#checks-run) IMP-25–28: the two IMP-24 cases red → green. Isolated TS, server unit/architecture and in-process integration checks; server build, both type gates, contract dist, catalog, licensing, hygiene and cycles. No baseline change.
- **Ready for independent source review, Large / High retained.** No approval or intended behavior change. Review both IR-003 and IR-004. API-04h remains failed pending API/E2E rerun. No use of real keys, no merge or release.

### IR-005 — Base refresh for PRE-001

- Trigger: Solution Designer `bea9be9978` following [CRR-005](code-review-revision-record.md) CR-006, [API-REV-002](api-e2e-revision-record.md) Fail 76%, API-F02 (API-08h–08h4), UC-014, REQ-015, AC-015. Previous implementation CRR-004 Pass 10/10, CR-004/005 closed. API-REV-002 resolved API-F01. No new SR or ARCH-REV (current SR-035 / ARCH-REV-007); DR N/A.
- Delta: `08450c177b` merges `02ef7b30b0` into `bea9be9978` to take autobyteus-882 (`7d95038b99`). Four hand resolutions preserve the nullable proxy integrations, mandatory relay routes, vault auth and session-side model/effort with AutoByteus tool-list reads. `58b7928b5c` restores the now-consumed PassHolder export and exercises a relayed Grok handshake. No parallel runtime fix. See [handoff](implementation-handoff.md#ir-005-bring-autobyteus-882-into-the-ticket-pre-001) for each path and the post-merge rerun plan.
- Checks IMP-29–33: build, 518 focused server units, 69 in-process integrations, 11 Nuxt cases, web typecheck, codegen, contracts, catalog, licensing, hygiene and integrated cycles pass. **Server test gate fails** by one in the incoming Grok real-versions E2E (TS2367); production zero. API/E2E must update the test's vault guard and synthetic credential setup. No test baseline edits.
- **Ready for independent merge/source review, Large / High retained.** Grok live acceptance remains open pending API/E2E. No operator data, release, target-branch change or deployment.

### IR-006 — Refresh the saved MCP server for gateway calls

- Trigger: [ARCH-REV-008](design-review-report.md) Pass 9.9 on SR-036 (`73b7a9d293`, C12 wording `d6089a39b2`), AR-015. Previous implementation IR-005 passed [CRR-006](code-review-revision-record.md), 10/10. [API-REV-003](api-e2e-revision-record.md) resolved API-F02 then failed on API-F03 (API-03f/g). [CRR-007](code-review-report.md) CR-007: Design Impact. AR-014 already implemented IR-004. DR N/A.
- Delta: `31c37f4ffa` implements DS-008/C12 for UC-019, REQ-019 and AC-019. One gateway scope constant, post-commit `McpConfigService.saveDraft` refresh, targeted detach in `McpServerInstanceManager` with shared close logging, and `BaseManagedMcpServer.connect` cleanup of a session completing after close. Existing native instances survive. No stored-shape or approval change. [Implementation map and checks](implementation-handoff.md#ir-006-next-use-of-a-saved-mcp-server-sr-036).
- IMP-34–38: reproduced the two stale reads and a late connection, then 105 TS units, 32 TS integrations, 209 server unit/architecture and 43 server integrations passed (four gated skips). Build, web and repository gates pass. Server production clean; test baseline exceeded by one moved-scope import in `mcp-run-session-cleanup.e2e.test.ts:30` (TS2459). No compatibility export or baseline edit.
- **Ready for independent source review, Large / High retained.** API/E2E to update the E2E import and rerun API-03f on current dist; not an AC-019 pass. No real vault, live provider, release or deployment.

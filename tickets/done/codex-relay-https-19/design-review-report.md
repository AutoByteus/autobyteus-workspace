# Design Review Report: autobyteus-19 (codex-relay-https-19)

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (Approved, SR-002, user 2026-12-02)
- Upstream Investigation Notes: `investigation-notes.md` (SR-003; A-1..A-11)
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001..SR-003)
- Reviewed Design Spec: `design-spec.md` (SR-003, Design status Ready)
- Supplemental Task Artifacts Reviewed: `evidence/P19-probe-summary.md`; relay logs `evidence/P19-c2-relay.jsonl`, `P19-m1-relay.jsonl`, `P19-lr-noapps-relay.jsonl`, `P19-lr-future-relay.jsonl` (method/path/status counted); `follow-ups.md`; `handoff-architecture-review.md`
- Relevant Solution Revision IDs: SR-002 (requirements basis), SR-003 (design)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete (SR-003), Medium / High
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis: worktree `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/codex-relay-https-19`, branch `feature/codex-relay-https-19` @ `d902872e14` (base `origin/personal` @ `5dd41fbd33`); 581 removal commit `b2e7e0d3bd` and its parent read; source files opened at the cited lines (below).

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: about ten source files inside existing owners (`credential-proxy` relays and peer side, Codex launch config), no new subsystem, route, listener or persistence → Medium. High because the relay node starts lending a new credential (its ChatGPT login) to a new upstream (`chatgpt.com`), C1's accepted values change (a startup contract read by sandboxes and Docker nodes), and the behavior depends on Codex internals (R-1). Confirmed against the code.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: Codex becomes a login-token runtime on relayed nodes and runs on the relay node's own Codex ChatGPT login, over the existing loopback HTTP relay as a custom provider (DEC-001 = B, no HTTPS). The relayed node holds no credential. The relay node reads its login on each call and never renews it, and refuses when C2 is off or the login is missing or expired. Sandboxes are offered Codex. Everything else is unchanged.
- Relevant existing behavior and evidence confirmed: `LOGIN_TOKEN_RUNTIME_KINDS` = Claude, Grok (`provider-relay-settings.ts:20-23`); `parseRelayedNodeSettings` refuses unknown runtimes (`:68-71`); `routeFor` (`provider-relay-access.ts:136-148`); `RelayedRuntimeKind` with a separate `"codex_app_server"` (`:19`); `openai` has no login-token route (`provider-relays.ts:116-118`); the peer handler's `credentialOf` hard-codes Grok for non-vault sources (`provider-relay-peer-handler.ts:146-166`); the offer loop (`relay-offer.ts:28-47`); the Codex relayed launch is API key only (`codex-app-server-launch-config.ts:72-84`); the launch is built synchronously per folder (`codex-app-server-client-manager.ts:30-35`); one node pass per process, extended per relay (`run-pass-registry.ts:58-66`); only Codex grants `openai` on the node pass (the only callers of `processNodeRelayAccess` are the Claude client → `anthropic`, the Codex launch → `openai` and Grok → `xai`), so `openai → loginToken` on the node pass collides with no other grant; credential headers are `set` over the caller's (`credential-proxy-forwarder.ts:151`); the local relay reads the pass from `Authorization: Bearer` (`provider-relay-proxy-routes.ts:59-62`); host wiring of `logins` (`credential-proxy-host.ts:108-123`); sandbox start variables (`sandbox-manager.ts:228-231`).
- Scope guardrail confirmed: In-scope UC-001..003; Out of Scope (other runtimes' transport, Antigravity, renewal by AutoByteus, UI, Codex API-key, unrelayed nodes); Non-Goals (HTTPS/TLS, ChatGPT apps); Preserved BEH-005/REQ-006/AC-005/AC-006, and the invariant that a relayed node never stores a credential; Review Authority recorded.
- Approved change, preserved behavior, and outside scope understood: Yes.
- Every prospective blocking `Design Impact` finding is traceable: Yes (none raised).
- Remaining material ambiguity: none blocking (see Residual Risks N-1..N-5).
- Statements about existing code the design relies on, opened at their cited lines: all checked and accurate. Small citation offsets only (`provider-relay-process-access.ts` function at 29-36; `routeFor` ends at 148).

| Behavior ID | Kind | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | Operational | Pass | Pass | Pass (DS-004: list widened; unknown names still refused) | Confirmed | — |
| BEH-002 | User | Pass | Pass (P19-05/07 on 0.173 and 0.172; noapps log shows only `wham/*` GET and `codex/*` GET/POST, all inside the path rules) | Pass (DS-001: launch → local relay → peer forwarder → DS-002) | Confirmed | — |
| BEH-003 | System | Pass | Pass (581 reader at `b2e7e0d3bd^`; handler order C2 → route → path → credential before any upstream call) | Pass (DS-002) | Confirmed | N-1 (evidence breadth, non-blocking) |
| BEH-004 | System | Pass | Pass | Pass (DS-003) | Confirmed | — |
| BEH-005 | User | Pass | Pass (API-key branch, default home, unrelayed branch untouched; only the type of `forwardWithVaultKey`'s credential changes) | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/P19-probe-summary.md` + `P19-*` logs | Pass | Pass (requirements, investigation inventory, design evidence table) | Pass | Pass (the method/path counts in the relay logs match the design's path rules) | Pass (evidence, not behavior-defining) | — |
| `probes/` | Pass | Pass | Pass | Pass | Pass (disposable) | — |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Feature (restored capability, new launch shape) | — |
| Root-cause classification is explicit and evidence-backed | Pass | No Design Issue Found: 581 failed because of the Codex provider mode (P19-06 reproduces IMP-12; P19-05/07 succeed with a custom provider) | — |
| Refactor needed now / no refactor needed / deferred decision is explicit | Pass | No refactor | — |
| Refactor decision is supported by the concrete design sections or residual-risk rationale | Pass | Every concern already has an owner (Ownership Map), and the code confirms it | — |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies It Relies On? | The Layers Above Follow It Without Mappings, Recomputed Facts Or Second Copies? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| C1 runtime list / relay offer | Pass | Pass | Pass (SCN-001, SCN-004) | Pass | Pass | Pass |
| Relay table row `openai.loginToken` | Pass | Pass | Pass (path rules checked against the P19 relay logs) | Pass | Pass | Pass |
| Relay node's Codex login (read only) | Pass | Pass | Pass (found / missing / expired) | Pass (desktop key names and `exp` read; 581 reader) | Pass | Pass (see N-2) |
| Placeholder Codex login | Pass (every field has a Codex reader; `last_refresh` choice measured, P19-L stale/future) | Pass (one per process, rewritten each launch, same pass) | Pass | Pass (P19-04/05/07, P19-L) | Pass | Pass |
| Codex launch arguments | Pass | Pass | Pass (example given) | Pass except `capabilities.remote_compaction` (not measured; AC-002 live) | Pass | Pass (see N-3) |
| `RelayCredential.accountId` | Pass (one writer, the Codex reader; one reader, Codex `attach`) | Pass | Pass | Pass | Pass | Pass |
| Relay activity line | Pass (unchanged fields) | Pass | Pass | Pass | Pass | Pass |

## Spine Inventory Verdict

| Spine ID | Scope | Spine Is Readable? | Narrative Is Clear? | Facade Vs Governing Owner Is Clear? | Main Domain Subject Naming Is Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Stay Off Main Line? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary (relayed node) | Pass | Pass | Pass | Pass | Pass. The inventory row names two governing owners, one for the launch shape and one for the call, but the arrow chain gives each node exactly one owner, so the split is only how the row is worded. | Pass | Pass |
| DS-002 | Primary (relay node) | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-003 | Primary (sandbox offer) | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| DS-004 | Bounded local (C1 parse) | Pass | Pass | N/A | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `ProviderRelayAccess` | Pass | Pass | Pass | Pass | The launch reads the kind from `prepareForNode`, never from C1 (581's launch read `relayedNodeSettings()` directly; that bypass is not restored) |
| `ProviderRelayPeerHandler` | Pass | Pass | Pass | Pass | The only reader of the Codex login for forwarding |
| `RelayLoginTokenReader` | Pass | Pass | Pass | Pass | Only the handler and the offer use it, through host injection |

## Dependency Direction / Forbidden Shortcut Verdict

| Owner / Boundary | Allowed Dependencies Are Clear? | Forbidden Shortcuts Are Explicit? | Direction Is Coherent With Ownership? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `runtime-management/codex` → `credential-proxy/provider-relays`, `config` | Pass | Pass | Pass | Pass | Existing directions |
| peer handler / offer → reader | Pass | Pass | Pass | Pass | Injected by `createCredentialProxyHost` |

Composition root / hidden dependencies (Principle 16): `Pass`. No new lookup. `processNodeRelayAccess` already exists: the studio sets it before the proxy listens, and a missing slot throws `PROVIDER_RELAY_UNAVAILABLE`. The app-data path is read-only configuration. Its defaulted parameter is the same seam as the existing `relay` parameter and 581's accepted shape, and production uses it with its default value.

## Interface Boundary Verdict

| Interface / API / Query / Command / Method | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `RelayLoginTokenReader.readCodexLogin()` | Pass | Pass | Pass | Low | Pass |
| `RelayCredential { secret; accountId: string \| null }` | Pass | Pass | Pass | Low | Pass |
| `resolveCodexAppServerLaunch(relay?, appDataDir?)` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `N/A` (no interface, port, adapter or wrapper added).

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Login reading | Pass | Pass | N/A | Pass | Extends the reader that already owns Grok's login |
| Route + attach | Pass | Pass | N/A | Pass | Relay table (C3) |
| Refusals / activity | Pass | Pass | N/A | Pass | Existing codes and envelope |
| Transport | Pass | Pass | N/A | Pass | Existing loopback HTTP relay and peer channel (DEC-001) |

## Subsystem / Capability-Area Allocation Verdict

| Subsystem / Capability Area | Ownership Allocation Is Clear? | Reuse / Extend / Create-New Decision Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `credential-proxy/provider-relays` | Pass | Pass | Pass | Pass | — |
| `credential-proxy/provider-relay-peer` | Pass | Pass | Pass | Pass | — |
| `runtime-management/codex/client` | Pass | Pass | Pass | Pass | Both credential kinds are traced (API key unchanged, login token new); the unrelayed launch is unchanged |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Extraction Need Was Evaluated? | Shared File Choice Is Sound? | Ownership Of Shared Structure Is Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| JWT `exp` read | Pass | N/A | Pass | Pass | Only the reader uses it |
| `tomlString` | Pass | N/A | Pass | Pass | Existing helper, reused |

## Shared Structure Tightness Verdict

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlapping Representation Risk Is Controlled? | Shared Core Vs Specialized Variant / Composition Decision Is Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `RelayCredential` | Pass | Pass | Pass | Pass | Pass | One explicit nullable field, not an optional bag |
| `RelayCredentialSource` | Pass | Pass | Pass | N/A | Pass | `codexLogin` beside `grokLogin` |
| `LoginTokenRuntimeKind` / `RelayedRuntimeKind` | Pass | Pass (the duplicate Codex member is removed) | Pass | N/A | Pass | — |

Derived consumers listed with a decision for each: `Pass`. The C1 parser, `isLoginTokenRuntimeKind`/`routeFor`, the offer loop and the `RelayedRuntimeKind` type are all listed, as are `credentialOf`/`configured` and every `attach` constructor, including `forwardWithVaultKey`. Additional readers of `routeFor` such as `statusOf` and runtime availability follow automatically: Codex shows `signedIn` once it is listed.

Vocabulary (Principle 15): `Pass`. "Login token" keeps its glossary meaning and gains Codex. `codexLogin` parallels `grokLogin`.

## File Responsibility Mapping Verdict

| File | Responsibility Is Singular And Clear? | Responsibility Matches The Intended Owner/Boundary? | Re-Tightened After Extraction? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All files in the Final File Responsibility Mapping | Pass | Pass | N/A | Pass | Each change stays in the file that already owns the concern; the placeholder writer is a private function of the launch file, as in 581 |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Target Placement Is Clear? | Folder Matches Owning Boundary? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| No new files or folders | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item / Area | Redundant / Obsolete Piece To Remove Is Named? | Replacement Owner / Structure Is Clear? | Removal / Decommission Scope Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `RelayedRuntimeKind`'s separate Codex member | Pass | Pass | Pass | Pass | — |
| DEC-115/IMP-12 statements in code, tests, docs and glossary | Pass | Pass | Pass | Pass | A grep for `DEC-115\|DEC-116\|IMP-12` in the server source, tests and docs, the web localization and `GLOSSARY.md` finds exactly the places listed in the plan plus the docs (`credential_proxy.md:255,274,295,346`, `GLOSSARY.md:471`). Step 4 of the sequence covers those docs. |
| 581 pieces deliberately not restored (built-in provider launch, account ID setting, `ps/*` rule, `dropFromCaller`) | Pass | Pass | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path / Legacy Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Codex launch modes | No (one branch per credential kind, chosen by `routeFor`; no fallback from `loginToken` to `apiKey`) | Pass | Pass | — |
| HTTPS route / account ID setting | No | Pass | Pass | Rejection log recorded |

## Persisted-Data Transition Verdict

| Area / Stored Subject | Approved Decision | Representative Reader / Semantic / Invariant Evidence Is Sufficient? | Direct Use, Rebuild, Or Migration Choice Is Proportionate? | Migration Safety Is Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Placeholder Codex home (new, regenerable) | Not Affected / rebuilt each launch | Pass | Pass | N/A | Pass | — |
| Existing relayed Codex history (default home) | Not Affected | Pass (the API-key mode keeps the default home) | Pass | N/A | Pass | Threads do not carry over when a node switches between the API key and the login token; the approved Data Continuity accepts this and the docs will state it |
| Relay node's `auth.json` | Read only | Pass | Pass | N/A | Pass | AC-004 |

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Steps 1–5 | Pass | Pass (none) | Pass | Pass |

## Example Adequacy Verdict

| Topic / Area | Example Was Needed? | Example Is Present And Clear? | Bad / Avoided Shape Is Explained When Helpful? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Codex launch shape | Yes | Pass | Pass (built-in provider shape rejected, P19-06) | Pass | — |
| Relayed call at the relay node | Yes | Pass | N/A | Pass | — |
| Placeholder login | Yes | Pass | Pass | Pass | — |

## Material Premise Validation

### `P-1` — A found relay-node Codex login without `tokens.account_id`

- Related approved requirement or established contract: REQ-003 (the relay node attaches its own login)
- Relevant behavior ID(s): BEH-003
- Initiating basis kind: `System`
- Independent product-supported initiating trigger: a relayed `openai` `loginToken` call while the relay node's ChatGPT-mode `auth.json` has an `access_token` but no `account_id`
- Support evidence: the desktop's login has `account_id` (investigation notes, key names). Codex's ChatGPT login writes it from the `id_token` claim. No supported flow is shown that produces a ChatGPT login without one.
- Forward path: 581's reader returns `found` with `accountId: null`. 581's `attach` then omits the header, so the caller's placeholder `chatgpt-account-id` would pass to `chatgpt.com`.
- Lifecycle preconditions and consequence: at worst, an upstream error that Codex shows to the owner. No credential leaks.
- Reachability: `Unclear`, likely not reachable
- Review consequence: non-blocking. It drives no machinery and no finding. N-2 asks the implementation to say what the code does in this case.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`

## Findings

None blocking. Non-blocking recommendations are in Residual Risks (N-1..N-5).

## Classification

N/A (Pass)

## Recommended Recipient

`/implementation_engineer` (primary pass rule); informational notice to `/solution_designer`.

## Residual Risks

- **N-1: refusal display rests on narrower evidence than the design claims (AC-003, SCN-003).** The design's Data Contract Validation says "Refusal shown to the owner: Yes (P19-L refused)". But the probe refused only `codex/responses`. When C2 is off or the login is missing or expired, the relay node refuses every path, including `wham/accounts/check` and `codex/models`, which the app-server calls at start. Nothing has measured how Codex app-server behaves when those calls are refused: whether it shows the text on the turn, or fails earlier (model list, account state) with a less clear message. AC-003 plans an integration test with the real gate and handler, but no real Codex. Recommendation for implementation and validation: observe it once with real Codex, either with a probe-relay mode that refuses every path or with C2 off on the DEC-006 test pair. If Codex does not show the text, that is the design's own escalation trigger.
- **N-2: a found Codex login with no `account_id` (P-1).** The design does not say what happens here. The implementation should choose and state it: attach only when present, as 581 did, or read the login as `missing`. It should not drop the caller's header, which needs no new machinery.
- **N-3: the R-1 mitigation statement has no source.** "A config key Codex no longer knows fails the app-server start loudly" has no citation. `capabilities.remote_compaction` and `features.apps/plugins` were read in Codex at `a3bca8a1b5`, not pinned to 0.172/0.173. If Codex ignores an unknown key, the result is silent: compaction runs locally, or `ps/*` calls come back and are refused by the path rules. The live proof on the image's Codex 0.172 (AC-001/AC-002) covers the shipped version. The doc should drop or correct the sentence.
- **N-4 (suggestion): placeholder write.** It is rewritten at every app-server launch while other app-servers of the same process may be running. The content is the same each time, but a plain truncate-and-write leaves a short window with a partial file. A temporary file followed by a rename, or skipping the write when the content is unchanged, costs nothing. There is no evidence that Codex re-reads the file at that moment, so this is not a finding.
- **N-5 (suggestion): redaction list.** 581 also redacted `accountId` from reply headers. The design attaches it but does not say whether it joins `secrets`. QR-003 concerns logs and activity lines, which carry no headers, so either choice meets the requirement. State the choice in the implementation handoff.
- R-1 and R-2 are inherent and recorded upstream. Remote compaction over the relay is still unmeasured (AC-002). The node pass sits in a file the relayed node's agents can read, as it already does in the process arguments in API-key mode.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (P-1 Unclear/likely not reachable, drives nothing)
- Notes: task_size `Medium`, architectural_risk `High`; ARCH-REV-001; SR-002/SR-003.

# Code Review Report: autobyteus-19 (codex-relay-https-19)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (Approved, SR-002, user 2026-12-02)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (cited sections only)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-001..SR-004)
- Design Spec Reviewed As Context: `design-spec.md` (SR-003 with SR-004 corrections)
- Supplemental Task Artifacts Reviewed As Context: `evidence/P19-probe-summary.md`; `evidence/IMP-02..IMP-08` logs; `evidence/IMP-05-live-driver.integration.test.ts.txt` (not a committed test)
- Relevant Solution Revision IDs: SR-002, SR-003, SR-004
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-001 Pass, N-1..N-5)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-001
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Trigger: implementation ready (IR-001), Medium / High
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Code reviewed: `git diff 44170f7e25 ccc09d2282` on `feature/codex-relay-https-19` (19 files, +369/−70)

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. Ten `src` files, all inside the owners the design names; no new file, listener, route or persisted state. High stays right: a new lent credential (ChatGPT login) to a new upstream (`chatgpt.com`) and a changed C1 startup contract.

## Review Scope

- Changed implementation and behavior reviewed: C1 runtime list; `RelayCredential.accountId`; `codexLogin` source and `openai` login-token route; `readCodexLogin`; peer handler `credentialOf` and redaction secrets; relay offer; host `logins` type; `forwardWithVaultKey` type follow-through; Codex `loginToken` launch and placeholder login; setting descriptions (server, en, zh-CN); `credential_proxy.md`, `codex_integration.md`, `GLOSSARY.md`; unit and two-node integration tests.
- Files / areas reviewed: every file in the diff; unchanged paths read to trace the spines: `provider-relay-proxy-routes.ts` (local route: pass, kind, path check, peer forward), `provider-relay-peer-handler.ts` (whole `handle`), `credential-proxy-forwarder.ts` (header set order, redaction), `codex-app-server-client-manager.ts:32` (the only launch caller), `runtime-default-skill-folders.ts` and `codex-workspace-skill-request-planner.ts` (other `CODEX_HOME` readers).
- Explicit exclusions: DEC-006 Docker pair (not run; API/E2E scope, see API/E2E readiness).

## Upstream Behavior And Production-Path Basis Confirmation

- Approved requirements basis understood: Yes. DEC-001 = B (no HTTPS, custom provider on the ChatGPT login), DEC-006 = a.
- Design-spec behavior map verified against the implementation: Yes (table below).
- Design review report and round confirmed: ARCH-REV-001, round 1, Pass; N-1..N-5 each answered in the handoff with evidence.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none
- Remaining material ambiguity: none

| Behavior ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting / New Evidence |
| --- | --- | --- | --- |
| BEH-001 | Confirmed | `provider-relay-settings.ts` `LOGIN_TOKEN_RUNTIME_KINDS` adds `codex_app_server`; parser unchanged, unknown names still throw (test: `codex_app_server,antigravity_cli` → "names 'antigravity_cli'") | — |
| BEH-002 | Confirmed | `CodexAppServerClientManager` → `resolveCodexAppServerLaunch` (default `processNodeRelayAccess("openai","codex_app_server")` → kind from `routeFor`, never C1 directly) → `loginToken` branch writes placeholder, sets `CODEX_HOME`, args per design example → Codex → local route `/relay/openai/backend-api/…` (pass from Bearer, grant `openai→loginToken`, path check against `chatGptPaths`) → peer forwarder. Live IMP-05 on 0.172/0.173 | — |
| BEH-003 | Confirmed | Peer handler order unchanged (route/kind → C2 → path → `credentialOf`); `codexLogin` → `readCodexLogin` per call; texts as design step 2; `attach` sets Bearer + `chatgpt-account-id`, forwarder sets route headers after caller's (`credential-proxy-forwarder.ts:150-151`). IMP-03, IMP-06 | — |
| BEH-004 | Confirmed | `relay-offer.ts` `LOGIN_TOKEN_RELAY.codex_app_server = "openai"`; `configured` reads `readCodexLogin` for `codexLogin` | — |
| BEH-005 | Confirmed | API-key branch byte-identical apart from the doc comment; unrelayed branch unchanged; `forwardWithVaultKey` gains only `accountId: null`; Claude/Grok routes unchanged; IMP-08 full unit suite | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related | Kind | Actor | Goal / Event | Entry | Shape | Forward Path | Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | BEH-001..003, AC-001, AC-009 | User | Node owner | Codex agent on a relayed node on the desktop's ChatGPT login | C1 setting + Codex run | Normal | DS-001 → DS-002 | Answer; activity `openai`/`loginToken`/200 | Requirements; IMP-05 | Supported Normal Scenario | Use |
| SCN-002 | REQ-007, AC-002 | User | Node owner | Multi-turn, shell, compaction | Codex run | Normal | DS-001 | Completes | IMP-05 (turns, shell exit 0, `contextCompaction`, recall after) | Supported Normal Scenario | Use |
| SCN-003 | REQ-003, AC-003 | System | Relay node | Refuse: C2 off / missing / expired | Relayed call | Explicit Edge | DS-002 refusal before upstream | Text visible to owner | IMP-03, IMP-06 | Supported Explicit Edge Scenario | Use |
| SCN-004 | REQ-004, AC-007 | System | Relay node | Sandbox start | `create_sandbox` | Normal | DS-003 | Codex offered when available | IMP-02 | Supported Normal Scenario | Use |
| SCN-005 | REQ-006, AC-005/006 | User | Node owner | Everything else unchanged | Normal use | Normal | unchanged paths | Unchanged | IMP-02, IMP-08 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CR-C1 | `attach`'s `credential.accountId ? {…} : {}` branch never runs for `codexLogin` (reader returns `found` only with an account) | Design contract `RelayCredential.accountId: string \| null` (approved, ARCH-REV-001) | — | Type narrowing of the approved nullable field; the alternative would be a non-null assertion or an empty header | `provider-relays.ts` diff; handoff N-2 | Reject | — | Not a removable path: it is the cost of the approved shared type, not dead behavior |
| CR-C2 | Relayed login-token Codex uses `codex-relay-home`, so it does not see the node's `~/.codex/config.toml` or `~/.codex/skills` | Design D-3 (separate home), approved Data Continuity | SCN-001 | AutoByteus skill exposure asks Codex itself (`skills/list`, `codex-workspace-skill-request-planner.ts`), so materialization follows Codex's real home; `runtime-default-skill-folders.ts` only ranks user-added folders | Code read | Reject | — | Approved design trade-off; no AutoByteus reader assumes `~/.codex` for the app-server's state |
| CR-C3 | Upstream 401 while the relay node's token is unexpired (e.g. revoked) makes relayed Codex try renewal at `auth.openai.com` directly with the placeholder refresh token | REQ-003 | Not shown as a supported flow; consequence measured in P19-L stale: non-fatal 401s, no credential sent (refresh body carries only the placeholder) | — | P19-L stale | Reject | — | No credential exposure, no failed run; no machinery warranted |
| CR-C4 | `mkdirSync(…, mode 0o700)` does not re-mode an existing folder | Design data contract (folder 0700) | The product creates the folder itself; no supported flow creates it otherwise | — | Code read; IMP-02 asserts 0700 | Reject | — | Contrived (pre-existing folder with other mode) |
| CR-C5 | DEC-006 Docker pair (design step 5) not run by implementation | Design sequence step 5; AC-001 container side, AC-005 live | — | Live validation of an environment the API/E2E role brings up | Handoff "Not run"; AC-001/AC-005 verification intent "Live" | Reject as a source finding | — | Validation ownership belongs to API/E2E; recorded under API/E2E readiness so it is not dropped |

## Structural / Design Checks

| Check | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Task design health assessment preserved | Pass | Feature, No Design Issue Found; each change extends the named owner | — |
| Matches approved behavior-defining supplements | Pass | None are behavior-defining; P19 shapes kept (`chatgpt_base_url` ends `/backend-api/`, `base_url` ends `/backend-api/codex`) | — |
| Data-flow spine inventory | Pass | DS-001..DS-004 traced in code as designed (Basis table) | — |
| Ownership boundary preservation | Pass | Launch takes the kind from `ProviderRelayAccess` (581's direct `relayedNodeSettings()` read not restored); only the peer handler and offer read the Codex login, via host-injected reader | — |
| Off-spine concern clarity | Pass | Placeholder writer is a private function of the launch file; JWT `exp` a private function of the reader | — |
| Existing capability reuse | Pass | Reader, relay table, refusals, activity log, transport all reused | — |
| Reusable owned structures | Pass | `tomlString` reused; no copied structures | — |
| Shared-structure tightness | Pass | `RelayCredential.accountId` one explicit nullable field (design-approved); `RelayedRuntimeKind` loses its duplicate Codex member | — |
| Repeated coordination ownership | Pass | Credential-source branching stays in `credentialOf` and `configured`, the two existing owners | — |
| Empty indirection | Pass | No interface, port, adapter or wrapper added | — |
| Separation of concerns / file responsibility | Pass | Each file's change matches its concern | — |
| Ownership-driven dependency | Pass | `runtime-management/codex` → `credential-proxy/provider-relays`, `config`: existing directions | — |
| Visible dependencies (P16) | Pass | No new lookup; `appConfigProvider` is read-only configuration, behind a defaulted parameter like the existing `relay` one; `processNodeRelayAccess` throws when unset | — |
| Authoritative Boundary Rule | Pass | No caller holds both `ProviderRelayAccess` and its C1 parser | — |
| File placement | Pass | No new files | — |
| Flat-vs-over-split | Pass | — | — |
| Interface clarity | Pass | `readCodexLogin()` one subject; `resolveCodexAppServerLaunch(relay?, appDataDir?)` | — |
| Naming / vocabulary (P15) | Pass | `codexLogin` beside `grokLogin`; "login token" keeps its glossary meaning; refusal texts name the runtime | — |
| No unjustified duplication | Pass | Grok texts were inlined (the `runtime` variable is gone) rather than templated for two runtimes; Codex texts differ in wording per design step 2, so no shared template is owed | — |
| Patch-on-patch complexity | Pass | One branch per owner | — |
| Dead code removed in touched files | Pass | `DEC-115/116/IMP-12` grep over server `src`/tests/docs, web localization, `GLOSSARY.md`: none; the DEC-115 test expectations replaced | — |
| Test scenarios and assertions requirement-aligned | Pass | Reader's three outcomes + no-write (content, mtime); route allow/deny incl. `ps/*`; handler refusals and attach-over-placeholder; account redacted from reply headers; launch args, env, placeholder shape and modes; offer matrix; C1 accept/reject | — |
| Test fixtures / structure coherent | Pass | Extends the existing suites and helpers | — |
| No stale / compatibility-only tests | Pass | DEC-115 expectations removed, not kept beside the new ones | — |
| API/E2E readiness | Pass | Live product relay path proven in process on both Codex versions (IMP-05..07). Still owed by API/E2E: DEC-006 (a) pair — AC-001 container side (no Codex credential in the container), AC-002 in a product run on the relayed node, AC-005 live (Claude login token, Gemini) | API/E2E runs them |

## Source File Size And Structure Audit

| Source File | Effective Lines Before | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `codex-app-server-launch-config.ts` | 72 | 121 | Pass | Pass (+49) | Pass | Pass | Pass | — |
| `relay-login-token-reader.ts` | 47 | 74 | Pass | Pass | Pass | Pass | Pass | — |
| `provider-relays.ts` | 144 | 156 | Pass | Pass | Pass | Pass | Pass | — |
| `provider-relay-peer-handler.ts` | 156 | 163 | Pass | Pass | Pass | Pass | Pass | — |
| `relay-offer.ts` | 46 | 47 | Pass | Pass | Pass | Pass | Pass | — |
| `server-settings-service.ts` | 469 | 469 | Pass | Pass (text only) | Pass | Pass | Pass | — |
| `credential-proxy-host.ts`, `provider-relay-access.ts`, `provider-relay-proxy-routes.ts`, `provider-relay-settings.ts` | 127 / 198 / 215 / 81 | unchanged counts | Pass | Pass | Pass | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | No fallback from `loginToken` to `apiKey`; 581's account-ID setting, built-in provider, `ps/*` rule and `dropFromCaller` not restored |
| No legacy old-behavior retention | Pass | "Codex not supported" statements replaced everywhere |
| Dead code removed | Pass | See Structural checks |
| Persisted-data decision followed | Pass | `Not Affected`: API-key mode keeps the default home; placeholder regenerated per launch; relay node login only read (IMP-02 mtime/content, IMP-05 `relayNodeLoginUnchanged: true`) |
| No version-specific dual reads/writes | Pass | — |
| Transition mechanics match the design | Pass | No migration (none required) |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in this change.
- Why: AC-010; the docs said Codex has no login-token mode.
- Files: `credential_proxy.md` (module list, relay table row, C1 row, launch row, refusals, Login tokens paragraph with the thread-history note and the apps/plugins limit), `codex_integration.md` (one sentence), `GLOSSARY.md` (Login token), setting descriptions in server, en, zh-CN (IMP-04 parity). Text checked against the code: accurate.

## Additional Material Premise Validation

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| P-1 (login without `account_id`) | Confirmed, resolved by N-2 | `readCodexLogin` reads it as `missing` (test: `tokens: { access_token }` → `missing`), so the placeholder account never reaches `chatgpt.com` |

No new premises.

## Review Scorecard (Mandatory)

- Overall score: 9.5 / 10 (simple average; not the decision rule)

| Priority | Category | Score | Why This Score | What Is Weak / Holding It Down | What Should Improve |
| --- | --- | --- | --- | --- | --- |
| 1 | Data-Flow Spine Inventory and Clarity | 9.6 | DS-001..004 implemented exactly along the reviewed spines; no new node | — | — |
| 2 | Ownership Clarity and Boundary Encapsulation | 9.6 | Kind from `ProviderRelayAccess`; credential stays behind the handler; reader injected | — | — |
| 3 | API / Interface / Query / Command Clarity | 9.5 | `readCodexLogin` and the launch signature are singular and explicit | `accountId` nullable for every source (approved shape) | — |
| 4 | Separation of Concerns and File Placement | 9.5 | Every change in its owning file; small private helpers | — | — |
| 5 | Shared-Structure / Data-Model Tightness | 9.3 | One added nullable field; duplicate type member removed | `RelayCredential.accountId` meaningful for one source only (design-accepted) | Revisit only if a second account-bearing source appears |
| 6 | Naming Quality and Local Readability | 9.5 | `codexLogin`, `codex-relay-home`, `PLACEHOLDER_ACCOUNT_ID`; comments state the why with evidence IDs | — | — |
| 7 | API/E2E Readiness | 9.3 | Live relay path proven on both Codex versions; integration tests cover refusals and attach | DEC-006 container pair and AC-005 live still to run | API/E2E runs the pair |
| 8 | Runtime Correctness And Behavioral Fidelity | 9.5 | Header set order, refusal order, read-per-call, no-write, path rules, atomic placeholder write, `features` effect shown by control run (IMP-07) | Remote vs local compaction not distinguished (both complete; AC-002 met) | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 9.7 | Clean replacement of DEC-115 statements; rejected 581 pieces not restored | — | — |
| 10 | Cleanup Completeness | 9.6 | Grep clean; obsolete test expectations replaced | — | — |

## Findings

None.

## Follow-ups

- Follow-ups this review added: None

## Classification

N/A (Pass)

## Recommended Recipient

`/api_e2e_engineer` (primary pass rule); informational notice to `/implementation_engineer`.

## Residual Risks

- R-1: Codex may change custom-provider ChatGPT use or the `capabilities`/`features` keys; checked live on 0.172 (the image's) and 0.173 only. A silently ignored key would show as `ps/*` refusals (as in IMP-07) or local compaction.
- R-2: the relay node's Codex login expires after about ten days without use; refused with the Codex text.
- The node pass sits in the placeholder `auth.json` (0600 in a 0700 folder) readable by agents running as the same user, as in the process arguments in API-key mode; the path rules bound what it reaches.
- For API/E2E: AC-001 container side, AC-002 in a product run on the relayed node, AC-005 live (Claude login token, Gemini) on the DEC-006 (a) pair; IMP-05's driver (`evidence/IMP-05-live-driver.integration.test.ts.txt`) can be reused.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score Summary: 9.5 / 10; every category ≥ 9.3
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes: task_size `Medium`, architectural_risk `High`; CRR-001; IR-001 at `ccc09d2282`.

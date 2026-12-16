# API/E2E execution coverage report — autobyteus-314

API-REV-001, Large / High, IR-001 CRR-001. E1 macOS temporary roots and allowlist.

## Cases

|Case|Outcome|Evidence|
|---|---|---|
| API-00 | Pass scoped | IR-001 IMP-01…15 per implementation-handoff.md Checks run, including IMP-03-server4.log 424, IMP-04-server5.log 81, IMP-05-web3.log 104, IMP-15-mr2.log 22. Unit/preview is not a live verdict. |
| API-01 D-10 | Pass preflight | API-01-live.log: pnpm test-vault status and anonymous counts from read-only availableAgentRuntimes through the real Studio composition. 31 models. One blocked: autobyteus kimi-k3, no balance left. |
| API-01 AC-021 | **Fail F-314-01** | API-01-live.log final lines. A new node reconfirmed the block twice. Sonnet 5.5 active; saved a Grok preference via Talk. Synthetic worker turn returned provider 429 but TURN_FAILED LLM_PROVIDER_ERROR error_kind null. Still zero proposals and zero requests after 45 seconds; persisted trace excerpt. Auto leg not reached. |
| API-02 AC-018 ASM-001 | Pass scoped | API-02-owner.log: two fresh Studio hosts, scripted AGY → Codex, with routing on and off. PID existed before save, gone after, metadata pending on same stored ID. Talk delivered a handover with the actual prior journal containing a unique preference. Settings-only edit retained ID, next turn high. Two changes before restore created fresh IDs and medium effort; no request logged for Talk. No active request here: cancellation follow-through belongs to API-03. |
| API-03 | Next Round | After AC-021 ruling: replace retired file oracles with live requests, states, revisions and outcomes; preserve real handover and app controls. Prove cancellation on change with a live pending request, drop on Continue, agent/Team/Org events vs read, reload, restart, migration and SDK cap. |
| API-04 | Next Round | After ruling: update delegation, AGY and paired-node fixtures and prove live blocks / node ownership, tools and removed task kind. |
| API-05 | Next Round | After ruling: connected Settings and paired client probes, multiple roots, event/no polling, EN/zh-CN, Decisions and See, picker. |
| API-06 | Pass focused; remainder Next Round | API-06-focused.log: catalog 3656 in 65 groups, 0 file diagnostics each. Full gates, demo and fresh macOS package await valid candidate (load 26–60, TESTING.md limit 20 for heavy runs); runner-only signing and non-host platforms Not Tested. |

## F-314-01 — AC-021 failure-origin review required

**Expected.** D-10 explicitly allows any model the live report says is blocked. With the target preference supplied via Talk and a usage-limit failure, classify the turn, call the active router, get one answered request with Grok and update the card; independently switch on auto-approve. The no-blocked-model exemption does not apply to the observed report.

**Actual.** See API-01-live.log: real Studio read at 17:18:47Z and again on the test host at 17:20:36Z and 17:20:48Z: only Kimi kimi-k3, native, “no balance left”. Router active Claude Sonnet 5.5 and usable native Grok grok-4.7. The Kimi 429 returned “insufficient balance, please recharge your account”. The failure trace and stream both have error_kind null; no classified failure, zero SWITCH_PROPOSAL_UPDATED and zero modelRoutingRequests after the 45 s allowance. There is no request to time out. Auto switch is **Not Proven**, not a second claimed failure. No failure attributed to Sonnet or the proposal UI.

**Preliminary classification: Design Impact / possible pre-existing prerequisite**, not a general request to change all HTTP 429s. At autobyteus-server-ts/src/run-events/detectors/usage-limit-detector.ts:18 the trigger requires error_kind usage_limit on the terminal ERROR or a late ERROR_CLASSIFIED. The native backend's autobyteus-stream-event-converter.ts:91 maps the error; this native case lacks a classification. LateUsageLimitClassification is installed by Claude, AGY and ACP, not native. API-06-focused.log records the wiring and unchanged backend + detector code against d3474a7b99. No base inference replay; evidence establishes the missing signal, not that 314 introduced it. Design-spec line 127 explicitly leaves classification alone; FU-001 excludes improving native usage reporting, but this model already has a live block. Request focused failure-origin review by code_reviewer; recommend solution_designer reconcile D-10 with the preserved boundary (prerequisite or explicit scope/evidence decision). Do not alter source, match provider text as policy or drop the assertion without adjudication.

## Acceptance-Criteria Proof — interim

- AC-021 UC-001 **Fail**, above. The live variant is specifically Kimi: a skipped future Kimi precondition alone cannot establish that no other model is blocked. Read all live facts again first.
- AC-018 UC-007,013 **ASM-001 proven** by API-02. Real stored owner hand-over, PID termination, settings-only edit, second pending save and no Talk records, both modes. Open-request cancellation covered at unit level in IMP-03; integrated assertion still planned.
- AC-008/024 UC-009/014: IMP-03 order, discard, retry and preservation; built startup check pending. AC-009–012,019,020,022,025 UC-001–003/008/010–012/015: IMP-03/04/15 scope and matched limits, fallback, inheritance, no task kind and no facts off; final E2E **Not Proven**.
- AC-013–017/023 UC-001–006: IMP-03/05/09 scoped sessions, status and request UI; live page and peer mapping **Not Proven**. AC-026–029 UC-016/017: IMP-03/05/09/10/11 unit, transport contract and renderer preview only; built event and connected surfaces **Not Proven**. Not using preview as proof of integration.

## Confidence and disposition

Broader validation **Required, partial**. Source tests alone cannot establish a provider's failure classification or the real owner process and journal. The live host and controlled CLI nodes resolved both questions; connected clients and release-like build outstanding.

| Category | Repository | Broader | Evidence / remaining |
|---|---:|---:|---|
| Requirements | 50% | 50% | Planned integrated criteria outstanding, live classification now disproved. |
| Changed boundary | 75% | 75% | Real owner and stream; event and paired paths pending. |
| Cross-boundary integration | 75% | 75% | Real provider refusal, no ensuing router request. |
| Environment and identity | 75% | 95% | Vault only, independent roots and CLI PIDs. No real device claim. |
| Recovery | 75% | 75% | Rapid replacement and restart units; integrated cancellation and restart pending. |
| User surfaces | 75% | 75% | IMP-09 previews, not live pairing. |
| Durable regressions | 75% | 75% | New tests capture this defect and ASM-001; retired fixture work remains. |

**Fail 71.4% → 74.3%** (500 → 520 over 7), Large / High, API-REV-001. Tests 9ed50d9f91, autobyteus-server-ts/tests/e2e/model-routing/{blocked-router-live,stored-router-launch}.e2e.test.ts. Retain the early red case for adjudication. Next round recheck F-314-01 first against the reviewed decision, then API-03–06. No passing-test review yet. Both owned test host types stopped, roots removed. No user DB or personal app used, no inherited provider keys, no merge or release.

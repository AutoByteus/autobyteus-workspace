# Implementation Revision Record — autobyteus-22

The current code and `implementation-handoff.md` remain authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, ARCH-REV-002 Pass (assignment); ARCH-REV-003 Pass (SR-003 delta) | N/A | `Initial Baseline` | SR-002, SR-003, ARCH-REV-002, ARCH-REV-003 | A, B, C, D.1, D.2, E implemented in six step commits; ready for code review |
| IR-002 | Architecture reviewer, ARCH-REV-004 Pass (SR-004 delta), after CRR-002 / API-REV-001 | CR-001 (via DEC-010), DEC-011 | `Design Impact` (resolved upstream; implemented here) | SR-004, ARCH-REV-004, CRR-002, API-REV-001 | Launch-check signed-out verdict and glossary names implemented (`e59cd3e6b5`) |

## Revision Entries

### IR-001 — Initial implementation of A, B, C, D.1, D.2 and E

- Triggering role, report path, and round: architecture reviewer, `design-review-report.md` ARCH-REV-002 (Pass) assignment; ARCH-REV-003 (Pass) for the Antigravity part of step 3.
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: implemented; Medium / High confirmed; route Code Review.
- Related solution revision IDs: SR-002, SR-003 (DEC-009, raised by this implementation's Design Impact report on E-B12)
- Related architecture-review revision IDs: ARCH-REV-002, ARCH-REV-003
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline is recorded: first implementation handoff.
- Approved behavior or requirement IDs affected: BEH-A1 (REQ-A1, REQ-A2); BEH-B1..B4 (REQ-B1, B3, B4); BEH-C1, C2 (REQ-C1, C2); BEH-D1, D2 (REQ-D1, D2); BEH-E1 (REQ-E1, E2). Not D.3.
- Implementation delta: commits `bbdfa40194` (A), `642ccda7d8` (B shared error + Codex), `dc47365179` (B Claude, Grok, Antigravity + module doc + Claude e2e expectation), `51463a12ee` (C), `88c2cfd8c3` (D.1, D.2), `9139303080` (E); `a640108fd7` carries the reviewer's ARCH-REV-003 documents as handed over. Design-letter deviations D-1..D-4 (handoff).
- Changed files or areas: server `services/` (secret names, settings service), `credential-proxy/provider-relays/`, `agent-execution/domain/`, `agent-execution/backends/{codex,claude,acp,grok,antigravity}/`, `runtime-management/` (Codex account reading, Codex strategy, Antigravity capability), `docs/modules/agent_execution.md`; web `components/settings/nodes/NodeAccessNotice.vue`, `localization/messages/{en,zh-CN}/privateNetworkNodes.ts`, `utils/phoneAccess/phoneConnectionWays.ts`, `stores/phoneAccessStore.ts`, `electron/server/isolatedBaselineEnv.json`; `docs/isolated-app-instances.md`; tests for each.
- Local validation and result: IMP-02..IMP-11 and IMP-C1a..c in the handoff. Server unit suite and integration suite pass except one pre-existing failure each, neither in this change (IMP-05: fixed on origin/personal `056f117a23`; IMP-06: HDD timing, FU-004). `test:electron` passes except a real-Electron screenshot file that fails identically without this change (IMP-08). Watcher test and Claude race test 20/20 on the HDD and 20/20 on tmpfs; mutation check fails with labels.
- Next recipient or routing: `/code_reviewer` (High).
- Remaining limitations or risks: live checks for AC-B1/B3/B4/B6, AC-D1, AC-D2a and AC-E1 are API/E2E's; runtime wordings may change (unrecognised wording keeps today's errors).

### IR-002 — SR-004: launch-check refusals and glossary runtime names

- Triggering role, report path, and round: API/E2E round 1 (`api-e2e-execution-coverage-report.md`, API-07b Fail) → code reviewer CRR-002 failure-origin review (`code-review-report.md`, CR-001, Design Impact) → Solution Designer SR-004 (`handoff-SR-004.md`, commit `c5aa98f673`) → architecture reviewer ARCH-REV-004 Pass (`design-review-report.md`; AR-008, AR-009 are design-document fixes, no code).
- Triggering finding IDs: CR-001 (DEC-010); DEC-011.
- Classification: `Design Impact` (resolved by SR-004; implemented in this round)
- Prior authoritative result: IR-001, CRR-001 Pass; API/E2E round 1 Fail on API-07b (a delegation to a signed-out Antigravity CLI agent was refused with the capability's text "Not signed in on this node. Run `agy` to sign in.").
- Current authoritative result: implemented; Medium / High confirmed; route Code Review.
- Related solution revision IDs: SR-004
- Related architecture-review revision IDs: ARCH-REV-004
- Related code-review revision IDs: CRR-001, CRR-002
- Related API/E2E revision IDs: API-REV-001
- Related delivery revision IDs: N/A
- Why this implementation revision is recorded: the launch check (before a run exists) did not use the shared not-signed-in wording, and the shared texts used short runtime names against GLOSSARY.md.
- Approved behavior or requirement IDs affected: REQ-B1, AC-B6 (delegated forms), DEC-010, DEC-011; BEH-B1..B4 texts (names only).
- Implementation delta (`e59cd3e6b5`):
  - `runtime-not-signed-in-error.ts`: takes `RuntimeKind`, names with `agentRuntimeName`; adds `runtimeSignedOutDetail(kind)` ("<Name> isn't signed in on the node the agent would run on (sign in to <Name> in Settings → Agent Runtimes for that node)."); the start error drops its unused `runtime` field (CRR-001 nit).
  - `runtime-availability-service.ts`: `RuntimeAvailability.signedOut?: true`; the Antigravity CLI provider sets it for `AGY_SIGN_IN_REQUIRED`, `reason` unchanged.
  - `launch-usability-check.ts`: `unavailableRuntimes` → `Map<RuntimeKind, {reason, signedOut}>`; `runtimeVerdict` checks signed out (availability or facts) first, then unavailable; class comment updated.
  - Callers pass `RuntimeKind.*` (Codex, Claude, Grok, Antigravity backends).
  - `docs/modules/agent_execution.md`: glossary names; the launch-check refusal.
  - Tests: launch check (both sources, runtime-only, unchanged unavailable), new `runtime-availability-antigravity-signed-out.test.ts`, remote-delegation receiver refusal and its full peer text with and without routing state, the Model Routing skip detail, and every test pinning the short names (unit and the e2e files).
- Changed files or areas: the files above; no web file.
- Local validation and result: IMP-12..IMP-15 (typecheck pass; unit and integration suites pass except the known IMP-05 and FU-004 failures).
- Next recipient or routing: `/code_reviewer` (High); API/E2E then reruns API-07b (peer and same node), API-11, API-12.
- Remaining limitations or risks: records of fallbacks written before keep their old detail text (display text, no migration, as the design says); the live Claude e2e (IMP-03) asserts the new name but was not rerun live.


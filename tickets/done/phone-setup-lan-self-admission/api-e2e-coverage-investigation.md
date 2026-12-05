# API/E2E Coverage Investigation

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision go in the execution coverage report.

`…` = `/Users/normy/autobyteus-org/autobyteus-task-worktrees/phone-setup-lan-self-admission-20261205/tickets/in-progress/phone-setup-lan-self-admission`

## Investigation Meta

- Requirements Doc: `…/requirements-doc.md` (SR-001, `Approved`)
- Investigation Notes: `…/investigation-notes.md`
- Solution Revision Record: `…/solution-revision-record.md`
- Design Spec (required on every route): `…/design-spec.md` (SR-001, `Ready`)
- Supplemental Task Artifacts: `/Users/normy/normy-projects/Anna_Lernt_Deutsch/network-investigation/task-result.md` (evidence only); `…/follow-ups.md` (FU-001, remote-node variant, out of scope)
- Design Review Report: `…/design-review-report.md` (round 1, `Pass`, ARCH-REV-001)
- Architecture Review Revision Record: `…/architecture-review-revision-record.md`
- Implementation Handoff: `…/implementation-handoff.md` (IR-001)
- Implementation Revision Record: `…/implementation-revision-record.md`
- Code Review Report: `…/code-review-report.md` (round 1, `Pass`, CRR-001, score 9.6/10)
- Code Review Revision Record: `…/code-review-revision-record.md`
- Delivery Revision Record (delivery re-entry only): `N/A` — first API/E2E round
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record (created after the first completed result): `…/api-e2e-revision-record.md` (to be created on this round's result)
- Current API/E2E Revision ID: `N/A` (will be `API-REV-001`)
- Current Investigation Round: 1
- Trigger: Code review `Pass`, 2026-12-05, from `/code_reviewer` (run `code_reviewer_0e9f3cfbc5154bba87273942f988bf32`); `task_size=Small`, `architectural_risk=High` (unchanged, `High` ⇒ independent review was selected on this route — not the direct low-risk route)
- Prior Investigation Reviewed: `N/A` — first round
- Latest Authoritative Investigation: this document

## Current Requirement And Design Basis

`NetworkAdmission.matches` (`autobyteus-server-ts/src/node-access/services/network-admission.ts` l.86-92) now admits a connection as "this computer" when its client address is loopback **or** equals the connection's own (normalized) local address — the address the connection arrived at — besides loopback. Both gated callers (`node-access-gate.ts` l.49, `mcp-gateway-access.ts` l.29) pass the raw socket addresses unchanged. No frontend, API, or persisted-data change. REQ-001 (this computer's own connection to any of its addresses is admitted regardless of the allowed network) and REQ-002 (every other device keeps today's admission) are the behavior; REQ-003 is a docs requirement (NA-3 wording), already applied and reviewed.

Everything up through code review is `Pass` with no findings (design review, implementation, code review all score ≥9.4/10 on every category). AC-001 (unit), AC-002 (runtime, built node) and AC-004/AC-005 (unit) are already proven by implementation and reused here (same commit for the exercised code, per the Reused-evidence rule below). AC-003 (the rendered Phone Setup panel on a built desktop, closing ASM-001) is the one critical acceptance criterion with no evidence yet — explicitly left to API/E2E by the requirements doc's own Verification Intent, the design spec, the implementation handoff, and the code review's residual risks.

## Supported Scenarios And Real Usage

- Designer scenarios covered (`SCN-*`): SCN-001 (owner's first Wi-Fi setup — AC-003's journey below), SCN-002 (another device refused — proven at unit level, AC-004/AC-005), SCN-003 (Tailscale way stays ready — proven at unit level and by IMP-05's runtime reproduction).
- Real-use scenarios added from investigating the implemented behavior: none beyond SCN-001–003; the change is confined to one admission rule with no new entry surface.
- Designer scenarios recorded as `Technically Possible but Unsupported/Contrived`: none recorded in the requirements doc.

## Changed Behavior Summary

| Behavior ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| BEH-001 (this computer's own Wi-Fi/LAN readiness check is admitted) | Changed | `network-admission.ts` l.86-92; design-spec DS-001; IMP-02 (`NAS-62`), IMP-05 (runtime 200) | Unit coverage exists and is reusable (NAS-62). The one boundary with no direct evidence is the rendered panel (AC-003/ASM-001): this round's required work. |
| BEH-002 (Tailscale way stays ready) | Preserved | `network-admission.ts` l.93-95 (reuses hoisted `local`); NAS-05; IMP-05 | Reusable (IMP-02, IMP-05); no new risk introduced. |
| BEH-003 (another device on a not-allowed network stays refused) | Preserved | `network-admission.ts` l.96-98 unchanged; NAS-06/07/11, new NAS-62 negative case | Reusable (IMP-02). No second physical device available in this environment for a live confirmation; carried as `Not Tested` (low risk, unit-proven), per Code Review's own residual-risk note. |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | `NetworkAdmission.matches` (one rule) | IMP-01/IMP-02 unit; reusable | None material — fully exercised at unit level with a fail-on-base proof | None needed |
| API / transport / contract | Yes (indirectly) | `GET /rest/remote-access/status` through the gate, at this computer's Wi-Fi address | IMP-05 runtime `curl` on a built node | None material | None needed |
| Frontend component / state | No | `phoneAccessStore`/`PhoneWayTab.vue` unchanged in source | N/A | The *rendered result* of the now-admitted check (ASM-001: does the real Chromium network stack's self-connection behave as Node's `fetch` did in probe P-1?) is unexercised by any repository test (the store's own spec mocks `fetch`, so it never crosses admission) | **Isolated desktop instance** (the real renderer, the real embedded server, the real OS network stack) |
| Browser integration / user journey | Yes | Settings → Phones → "Same Wi-Fi or LAN" tab rendering the readiness result | None (mocked in `phoneAccessStore.spec.ts`) | Same as above | Isolated desktop instance |
| Authentication / session / permissions | No | NA-1 (credential requirement) unchanged; not touched by this change | N/A | None | None needed |
| Desktop renderer / web-equivalent UI | Yes | The panel's status text and button label in the real Electron renderer | None directly | Same as above (ASM-001) | Isolated desktop instance |
| Desktop shell / Electron-specific integration | No | Electron main, preload, packaging, lifecycle untouched | N/A | None — the change is below the shell, in the embedded server's own request handling, which the isolated instance's real embedded server exercises as a side effect of proving the renderer | None needed beyond the above |
| Process / lifecycle | No | — | N/A | None | None |
| Persisted-data transition | No | `allowed-local-networks.json` read-only comparison unchanged; design/implementation both record `Not Affected` | N/A | None | None |
| Worker / queue / distributed coordination | No | — | N/A | None | None |
| External integration | No | — | N/A | None | None |

## Project Execution Discovery

- Assigned task worktree / workspace: `/Users/normy/autobyteus-org/autobyteus-task-worktrees/phone-setup-lan-self-admission-20261205`, branch `task/phone-setup-lan-self-admission-20261205`, base `origin/personal` @ `e46b225c78`.
- Project type and runtime stack: pnpm monorepo; Node/TypeScript server (`autobyteus-server-ts`, Fastify), Nuxt/Vue/Electron desktop (`autobyteus-web`).
- Project testing guideline path(s): `TESTING.md` (repository root) — read in full. No closer `TESTING*.md` between the root and the changed files (`autobyteus-server-ts/src/node-access/`).
- Conflicting, missing, or unclear project instructions: None.
- Changed build-input paths (fresh-start build): comparing `git diff --name-only e46b225c78...a66694222c` against TESTING.md's Fresh-Start Build list: only `autobyteus-server-ts/src/node-access/services/network-admission.ts`, its test file, two docs files (`node_access_model.md`, `design-cases.md`), and ticket documents changed. None matches a build-input path (no `package.json`, lockfile, `tsconfig*`, `nuxt.config.ts`, `electron/`, `prisma/**`, workflow file, or contract package). **Fresh-start build proof is not required this round.**
- Required environment variables or secrets available: `N/A` — no gated/live-provider suite is needed for this change.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` "Choosing the path" | Pick smallest layer, then close the remaining gap | Backend logic → server tests; "a full real-product journey a user would perform" → an isolated desktop instance of a worktree build |
| `TESTING.md` "Rerun by impact" | Reuse prior results by commit/impact instead of rerunning | `git diff --name-only <validated commit> <current commit>` decides Still Valid vs Rerun |
| `TESTING.md` "Cheap gates and whole suites" | Mandatory once-per-ticket layers | Server source changed ⇒ API/E2E owns the whole server E2E suite (`pnpm test:e2e` under `env -i`); "anything" ⇒ the web guards |
| `docs/isolated-app-instances.md` | How to build/launch/control/stop an isolated desktop instance | `pnpm --silent isolated-app start --build` (builds `autobyteus-web` electron, then launches with a fresh private data root); `stop <instanceId>` |
| `TESTING.md` "Machine load" | Safety rule for heavy runs on this shared machine | One heavy run at a time; narrow checks first when load is high |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Isolated AutoByteus desktop instance (worktree build) | repo root | `pnpm --silent isolated-app start --build` | Own data root, own backend/control ports; never touches `~/.autobyteus` or the installed app | `start` waits for `/rest/health` and the main window | `pnpm --silent isolated-app stop <instanceId>` (auto-created data root removed) |
| browser-automation (control) | — | `env CHROME_REMOTE_DEBUGGING_PORT=<controlPort> BROWSER_AUTOMATION_ATTACH_ONLY=1 bash <launcher> dom-snapshot/run-script/screenshot` | Attach-only; never launches its own browser | `list-tabs` shows the main window tab | N/A (no process of its own) |
| Server whole E2E suite | repo root | `env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" pnpm test:e2e` | One heavy run; Node 22.23.3 toolchain | Vitest summary | Suite ends itself; no persistent process |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| A Wi-Fi network this computer is on, not yet allowed by the instance | The isolated instance's fresh, auto-created data root has no `allowed-local-networks.json` by construction | Confirmed absent before the check (own, test-owned data root — never `~/.autobyteus`) | Removed with the instance's data root on `stop` |
| `phoneAccessEnabled = true` (so the button reads exactly "Allow and show QR code", matching AC-003's own wording, not the first-run "Turn on, …" variant) | Toggle `data-testid="phone-access-switch"` in the panel, which calls `PUT /remote-access/settings` over the instance's own loopback-connected API client — unrelated to the Wi-Fi admission boundary under test | Test-owned instance only | Discarded with the instance's data root on `stop` |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/unit/node-access/network-admission.test.ts` (`NAS-62`, the extended fail-closed case) | This computer is admitted by client=local even on a not-allowed network (incl. IPv4-mapped forms); another device on the same subnet stays refused; the rule needs no facts snapshot | REQ-001, REQ-002; AC-001, AC-004 | `Still Valid` | IMP-01 (fails on base), IMP-02 (passes on `4fd17ba4e0`); independently confirmed by code review (CR gate, score 9.6) | `Reused` (IMP-01, IMP-02) — see Planned Cases |
| `autobyteus-server-ts/tests/unit/node-access/network-admission.test.ts` (`NAS-05`, `NAS-06/07/11`, `NAS-14`, `NAS-28`, `NA-4`, DS-007, fail-closed) | Every other admission rule unchanged | AC-005 (all pass unchanged), REQ-002 | `Still Valid` | IMP-02 ("46 passed (46)") | `Reused` (IMP-02) |
| `autobyteus-web/stores/__tests__/phoneAccessStore.spec.ts` | Readiness computation from a mocked `fetch`; does not cross real network admission | BEH-001 (partially — the store's own logic, not the admission boundary) | `Out Of Scope` for this round's new risk: the store's source is unchanged by this ticket, and its mock bypasses exactly the boundary this ticket changed (as the design spec itself notes: "the panel's tests mocked `fetch`, so no test passed through admission") | Read the file; no assertion of this ticket's change | No action — not relevant evidence for AC-003; this is exactly why AC-003 needs a real render |
| `autobyteus-server-ts/tests/e2e/` (whole folder) | Real HTTP/GraphQL/WebSocket boundaries, including every path that reaches `NetworkAdmission` through a built or in-process node | Project-wide regression safety net for the node-access gate (TESTING.md: "the node's request gate... → the whole server E2E suite") | `Still Valid` (not yet run on this ticket's commit) | None yet | **Run this round** (API/E2E's once-per-ticket obligation for a server-source change) |

## Planned Cases

| Case ID | Criteria (AC / Requirement IDs) | Boundary / Surface | Kind | Planned Command Or Steps (for `Reused`: the implementation check ID) | Why (`Reused`: why it still holds) |
| --- | --- | --- | --- | --- | --- |
| RE-1 | AC-001 | Domain / backend logic (`matches`, base) | `Reused` | `IMP-01` | `git diff --name-only 4fd17ba4e0 a66694222c` touches no file `IMP-01` exercises (src/test unchanged since; only docs/ticket files changed after) |
| RE-2 | AC-001, AC-004, AC-005 | Domain / backend logic (whole `node-access` unit folder) | `Reused` | `IMP-02` | Same commit-impact check as RE-1; log shows "Test Files 8 passed (8)"; "Tests 46 passed (46)" |
| RE-3 | AC-002, BEH-001, BEH-002 | API / transport (runtime, built node) | `Reused` | `IMP-05` | Same commit-impact check; log shows 200 with the node ID at the Wi-Fi and Tailscale addresses, no allowed-local-networks file present |
| RE-4 | — (type safety; required before any further change) | Server typecheck | `Reused` | `IMP-03` | Same commit-impact check |
| RE-5 | — (type safety) | Web typecheck | `Reused` | `IMP-04` | Same commit-impact check |
| E2E-1 | Regression safety net for the node-access gate and every path that reaches it | Domain/API, whole server E2E folder | `Durable` (existing suite; API/E2E's once-per-ticket run, not new coverage) | `env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" pnpm test:e2e` | N/A — mandated once-per-ticket whole-suite run for a server-source change (TESTING.md) |
| GUARD-1 | — (workspace-wide boundary rules) | Web/localization guard | `Existing Test` | `pnpm -C autobyteus-web guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | Once-per-ticket, "anything" row |
| J-1 | AC-003, BEH-001, ASM-001 | Desktop renderer / web-equivalent UI, real embedded server | `Journey` | Build + launch an isolated desktop instance of this worktree; confirm no `allowed-local-networks.json`; set `phoneAccessEnabled=true`; open Settings → Phones → "Same Wi-Fi or LAN"; wait for the readiness check; assert the ready status text and the "Allow and show QR code" button | The one real-use scenario with no repository evidence — the actual Chromium renderer's self-connection through the real embedded server, closing ASM-001 |

- Test progress log needed: `Yes` (E2E-1 is long-running; J-1 has several steps).

## Durable Coverage To Add

None. AC-003 is a rendered-result confirmation of behavior that is already fully owned and covered at the unit/runtime level (the admission rule itself); the design spec records the frontend as deliberately unchanged ("works once admitted") and out of this change's scope. Adding a new durable browser/E2E test for a store whose source this ticket did not change, purely to re-prove a backend admission rule end-to-end, would duplicate NAS-62/IMP-05 rather than cover new product behavior — the project's existing "Isolated desktop instance" layer is the designed proof for exactly this kind of full-product-journey confirmation (TESTING.md "Choosing the path"), and the task's design posture (`Bug Fix`, `No Refactor Needed`) gives no coverage obligation beyond that.

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan (When Applicable)

- Desktop framework / shell: Electron (packaged `e2e` launch profile), Nuxt/Vue renderer.
- Testing guideline, README, or development instructions used: `TESTING.md` ("Choosing the path", "Desktop-shell behavior" row), `docs/isolated-app-instances.md`.
- Web-equivalent behavior: the Phone Setup panel's rendering of readiness and the "Allow and show QR code" button — a renderer/state concern, provable through the real Chromium renderer in the isolated instance.
- Shell-specific or lifecycle behavior: none changed by this ticket (no Electron main/preload/packaging/lifecycle code touched); not a validation target here.
- Chosen validation approach and why it fits the project: isolated desktop instance of a worktree build (`pnpm isolated-app start --build`) — the project's own "full real-product journey" layer, and the only one that exercises the real embedded server's network stack behind the real renderer, which is exactly what ASM-001 and AC-003 need and no mocked frontend test can show.
- Server/frontend setup when browser validation is used: the instance's own embedded server (own port, own fresh data root); no separate dev server or fixture backend is used, because the behavior under test is specifically the desktop's bundled server answering the renderer's own self-connection.
- How the run avoids disturbing an already-running desktop application: a new isolated instance only (own control/server ports, own temp data root); the installed `/Applications/AutoByteus.app` and the user's own running instance/Tailscale session are never started, stopped, or read (ticket constraint and Rule 2 of TESTING.md).

## Live Environment And Fixture Plan (When Broader Validation Is Likely)

- Startup order and commands: `pnpm --silent isolated-app start --build` (builds `autobyteus-web` Electron output for this worktree first, then launches).
- Environment choices that materially affect the run: fresh auto-created data root (`ownsDataRoot: true`), so `allowed-local-networks.json` is absent by construction — the exact precondition AC-003 names ("network not allowed"). This computer's real Wi-Fi interface (en0, `192.168.2.92/24` per the investigation) is used as-is; no network configuration is changed.
- Health / readiness checks: `start`'s own readiness wait (`/rest/health` + main window listed on the control port).
- Seed data / fixtures: none beyond the one settings toggle (`phoneAccessEnabled=true`) made through the product's own UI/API, not by editing files.
- Test identities, authentication, permissions, or session state: the instance's own launch-owner credential, issued and attached by the app itself; nothing of the user's credentials or sessions is read or used.
- Requirement-linked journeys or scenarios: SCN-001 (owner's first Wi-Fi setup) — open Settings → Phones → "Same Wi-Fi or LAN", observe the readiness check run against this computer's own Wi-Fi address, confirm the panel's rendered result.
- DOM, screenshot, log, API, process, or other evidence to capture: `dom-snapshot`/state read of the status text and button (`data-testid="phone-way-status"`, `data-testid="phone-show-qr"`), a screenshot, and the instance's own server log line for the `/rest/remote-access/status` request at the Wi-Fi address (confirms 200, not 403).
- Owned processes and temporary state to clean up: the isolated instance (`isolated-app stop <instanceId>`) and its auto-created data root.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| BEH-003 live confirmation with a second real device on the same not-yet-allowed network | No second physical device is available in this environment; a second TCP client from the same host cannot produce client≠local without actually being a different device | Low — fully proven at unit level (NAS-06/07/11, NAS-62 negative case) and independently confirmed by code review; the code path for other devices is untouched by this change | No — not a product behavior only the user can observe; it is an environment limitation here | None — carried as an accepted low residual risk, consistent with the design spec's and code review's own treatment |
| RSK-001 (non-macOS self-connection source-address behavior) | This environment is macOS only; no Linux/Windows host is available | Low — where an OS chose a different source address, the new rule simply would not match and behavior stays exactly as today (no regression either way), per the design's own risk analysis | No | None — open, carried risk, unchanged from design/implementation/code review |
| FU-001 (remote-node variant) | Out of this ticket's scope (requirements doc Out Of Scope; DEC-002) | N/A | No | Already recorded in `follow-ups.md`; sent by the Solution Designer when the ticket leaves the team |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: Five checks reused from implementation on an unchanged commit-impact basis (RE-1–RE-5); the whole server E2E suite and web guards run once per ticket as API/E2E's own obligation (E2E-1, GUARD-1); the one genuinely new evidence needed is J-1, the isolated-desktop rendering of AC-003/ASM-001. Given the shared machine's load (recorded in the execution report), E2E-1 and the isolated-instance build (J-1) are sequenced one heavy run at a time, narrower checks first.

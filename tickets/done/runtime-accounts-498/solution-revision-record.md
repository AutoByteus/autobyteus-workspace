# Solution Revision Record — runtime-accounts-498

## Revision Index

| SR | Date | Kind | Status after | Approval |
| --- | --- | --- | --- | --- |
| SR-001 | 2026-11-16 | Investigation + requirements baseline (terms verdict, options R1–R3) | Replaced by SR-002 | Never approved |
| SR-002 | 2026-12-21 | New direction: several Claude accounts with a manual switch; terms re-read | Extended by SR-003 | Pending D-1 to D-4 (user) |
| SR-003 | 2026-12-21 | All four providers in this ticket; data contract designed and proven | Ready for Approval | Scope decided by the user 2026-12-21; the contract is shown to him |
| SR-004 | 2026-12-21 | Architecture review round 1 (AR-001 to AR-010) | Ready for review | Requirements rewording approved by the Solution Designer; user informed |
| SR-005 | 2026-12-21 | Architecture review round 2 (AR-003, AR-010, AR-011, AR-012) | Passed ARCH-REV-003 | No requirement change |
| SR-006 | 2026-12-21 | Implementation finding DI-001: shared conversation stores when Default has none | Passed ARCH-REV-004 | Requirement outcomes added (UC-002, UC-007, AC-004, AC-009, AC-014), approved by the Solution Designer within the user's direction; the user informed |
| SR-007 | 2026-12-21 | Implementation findings DI-002 (the card's reset by account) and DI-003 (API-key notice) | Passed ARCH-REV-005 | AC-007 outcome added, approved by the Solution Designer within the user's direction; the user informed |
| SR-008 | 2026-12-21 | Source review CRR-001: CR-003 (the late usage-limit check's account), CR-004 (the switch note's source) | Passed ARCH-REV-006 | No requirement change |
| SR-009 | 2026-12-21 | Base moved to `origin/personal` @ `201d765e88`; API-key case removed (autobyteus-888) | Ready for review | The user's own decision in autobyteus-888; the base update at his request |
| SR-010 to SR-014 | 2026-12-21 | The approved page; corrections after ARCH-REV-007; Linux; Grok 1.x; applications (CR-016) | Passed up to ARCH-REV-011, implemented | SR-010: the user. The others: a pass counts as his approval |
| SR-015 | 2026-12-21 | Switch stops the running agents; every one continues from its work journal; no shared conversations | ARCH-REV-012: Fail (AR-024, AR-025) | The user's own direction, D-8 |
| SR-016 | 2026-12-21 | Architecture review round 12: a start during Switch, a sign-in as somebody else, a time limit | Passed ARCH-REV-013 | Technical corrections: a pass counts as the user's approval |
| SR-017 | 2026-12-22 | The hand-over message says that the account changed and what "interrupted" means | Replaced by SR-018 | The user's feedback of 2026-12-22 |
| SR-018 | 2026-12-22 | One plain sentence about interrupted steps, the same in every hand-over message | To implementation, with CR-018 | The user, 2026-12-22 |

## Revision Entries

### SR-001 — Terms verdict and allowed options

- Trigger: Project Task `autobyteus-498` from `/project_task_manager`; founder's follow-up in the Solution Designer conversation, 2026-11-16 ("if you provide a custom home … it would work, but I don't know"), answered by E-08.
- Prior status: N/A.
- Evidence: investigation-notes T-A1…T-G1 (terms read 2026-11-16), E-01…E-08 (code @ `1e8b6e5d0a`, probes in empty temp folders).
- Scenarios / IDs: SCN-001…004; BEH-001…004; REQ-001…007; AC-001…007; D-1…D-4; DEC-001.
- Canonical sections: all of requirements-doc (new); report.md (new).
- Approval basis and impact: none yet; decisions D-1…D-4 are the founder's.
- Design / review / routing impact: no design yet; after approval of D-2/D-3 a design spec follows (R1 expected Medium/Low). R3 waits for the provider's written answer.
- Remaining gaps: U-1 (Anthropic's view on manual use of a second own subscription), U-2 (OpenAI ToS read via search index), U-3 (AUP Nov 12, 2026 scope); Grok isolation not shown (E-08).

### SR-002 — Several Claude accounts, manual switch

- Trigger: the user's direction of 2026-12-20/21 through `/project_task_manager` (Task `autobyteus-498`), and his go-ahead in the Solution Designer conversation.
- Prior status: SR-001, Ready for Approval, never approved.
- Evidence: investigation-notes "SR-002 Update" (terms of 2026-12-21, E-09 to E-14, three corrections).
- IDs: every SR-001 ID is retired. The IDs in `requirements-doc.md` (UC-001 to 010, REQ-001 to 011, AC-001 to 013, D-1 to D-4) are new and have no link to the same numbers in SR-001.
- Canonical sections: requirements-doc and report rewritten; investigation-notes update section added, November sections marked as history.
- Approval basis and impact: none yet; D-1 to D-4 are the user's.
- Design / review / routing impact: no design yet. Expected Large, Medium risk.
- Remaining gaps: U-1 (Anthropic on passing a limit by hand), ASM-001 (real second account), U-2 (OpenAI terms read through the search index only).

### SR-003 — All four providers, data contract first

- Trigger: the user's answer to SR-002 in the Solution Designer conversation, 2026-12-21: all providers in the same ticket, one design pattern, each provider investigated, the data contract written.
- Prior status: SR-002, Ready for Approval.
- Evidence: investigation-notes "SR-003 Update", E-15 to E-20.
- IDs: all SR-002 IDs keep their meaning and now cover four runtimes. New: ASM-002, ASM-003, DEC-003. D-1 decided; D-2 and D-3 follow the recommendation; D-4 is still the user's.
- Canonical sections: requirements-doc (scope, use cases, REQ-001 to 011, contracts, assumptions, decisions); design-spec started (Data Contract and its validation); report §2 and the letter.
- Remaining gaps: a real second account per provider (ASM-001, ASM-002), Antigravity on a Linux desktop (ASM-003), U-1 and U-2.
- Addendum, 2026-12-21: the user asked for a proper UI design; `product-design-request.md` written and sent to the Product Team. He offered to help with experiments on real second accounts (ASM-001, ASM-002); a test folder outside the repository is prepared for that. Architecture review waits for the finished UI (his standing rule).
- Addendum, 2026-12-21: D-4 decided by the user: the relay carries API keys only; subscription logins are removed from it as their own Task (FU-003).
- Addendum, 2026-12-21: the Product Team's UI/UX package (VIS-001 to VIS-026) approved by the Solution Designer under the user's standing rule. Its three questions settled: a relayed node keeps today's row (AC-013 and UC-010 reworded); "Default" keeps its fixed name and cannot be renamed (UC-007; Rename refuses `ACCOUNT_IS_DEFAULT`); a status-only remote window offers Use, Rename and Remove but not Add or the sign-in steps. The design's Remove text ("AutoByteus signs it out") showed a gap in the design spec: Remove now runs the runtime's own sign-out command before the folder is deleted, because Claude and Antigravity can keep the sign-in in the system keychain outside the folder.
- Addendum, 2026-12-21: requirements approved by the Solution Designer within the user's direction. Design spec completed (Ready): spines DS-001 to DS-008, ownership, file mapping, removals, design walk; E-21 added to the investigation notes. Classified **Large, High risk**. Routed to architecture review per the user's standing rule (UI finalized and integrated first).

### SR-004: Architecture review round 1 (ARCH-REV-001, Fail, Design Impact)

- Trigger: `design-review-report.md`, AR-001 to AR-010, all Medium and all Design Impact. The architecture's shape was confirmed.
- Evidence: E-22a to E-22e (code @ `37759a4616`), added in `design-spec.md` Architecture Investigation Evidence.
- Requirement changes (approved by the Solution Designer within the user's direction; the user informed):
  - **AC-005's failure outcome** now matches UC-004 (a refused reopen continues in a fresh session with the message). UC-004 had already said so.
  - **AC-010 and UC-008:** the failure text names the account and points to Settings → Agent Runtimes, not to a command. The approved card copy put the account folder's path into the run's history, which REQ-010 forbids. The approved UI's sign-in step on that account's line (VIS-015, VIS-016) still shows the command with Copy.
- Design changes, by finding:
  - **AR-001 and AR-002:** the move no longer reopens processes inside a live backend. Before posting, the run's input owner asks `RuntimeAccountRunMover`. If the run's process account is no longer active and the run is quiet, the owner ends it with the quiet termination the in-place runtime switch already uses. Its activation then restores the run on the active account, and a refused resume goes to the existing renewal, which posts the message. The three input owners are the standalone root, the command path and team/Org members. This replaces the per-backend `recycle()`, `moveThread` and the Antigravity restart. The reviewer's endorsement of "a move per backend at the next new turn" is kept in what matters: the move still happens at the next message and never at Use. The decision now lives at the run owner, where restore and renewal already exist.
  - **AR-003:** the move and Remove use `inspectBackgroundWork`, with unknown counted as working. This covers Codex background terminals.
  - **AR-004:** `AgentRunBackend.processAccountId()` and `AgentRun.processAccountId`, implemented by every backend (null for native, DeepSeek, other ACP runtimes, relay and API-key runs). Remove first ends the idle runs on that account through the mover (this also resolves MP-001).
  - **AR-005:** an added account's environment removes the runtime's own credential variables. The four private lists move into a leaf module, `runtime-credential-env.ts`, shared with the relays. The default store each strategy links from is stated.
  - **AR-006:** `operation.accountId` for sign-in.
  - **AR-007:** the payload owner is `turn-failure-payload.ts`. The full path is listed: the raw trace in autobyteus-ts, the strict presentation contract and its `dist`, team stream contracts, the team event, the mappers and the web parser, types, adapters and handler.
  - **AR-008:** `runtimeNotSignedInText(kind, accountLabel)` is the one owner, for turn failures, start refusals and failed restores; no command or path in the text.
  - **AR-009:** one account input, `RuntimeAccountEnvironment`, for every strategy read, `holdClient`, Codex lease and helper read (Claude `readUsage`/`listModels`, `listAntigravityModels`, `runAcpExtensionRequest`). Callers that mean "active" resolve it themselves.
  - **AR-010:** `account-folders/*` imports only node modules, `runtime-kind-enum`, the credential leaf and its own interface file.
- Residual checks carried into implementation:
  - Remove leaves no folder or keychain entry behind.
  - Codex release unsubscribes on a client that stays open.
  - Serialized writes.
- Classification unchanged: Large, High.

### SR-005: Architecture review round 2 (ARCH-REV-002, Fail 9.3, Design Impact)

- Trigger: `design-review-report.md` round 2. AR-001, AR-002 and AR-004 to AR-009 were resolved. AR-003 and AR-010 were open and changed; AR-011 and AR-012 were new.
- Evidence: E-23a to E-23g (code @ `37759a4616`), in the investigation notes and the design spec. This includes the module-cycle simulation in `evidence/module-cycles-simulation/`.
- Requirement changes: none. UC-004, UC-005 and UC-007 already say what the design now covers.
- Design changes, by finding:
  - **AR-003:** the background rule goes by the run's inspection kind. A new `backgroundWorkOf(run, budgetMs)` in `busy-runs.ts` answers `running`, `none`, `unknown` or `streamed`.
    - Snapshot runs (Codex) that are running or unknown are kept.
    - Event-stream runs (Claude, Antigravity) and unsupported runs (Grok/ACP) are `streamed`: the owner's quiescent termination decides, and it already refuses while an event-stream task runs.
    - `inspectBackgroundWork` stays as it is for the busy-run recorder.
    - The tests now say that idle Claude, Grok and Antigravity runs move.
  - **AR-010:**
    - The credential leaf moves to `runtime-management/runtime-credentials/runtime-credential-env.ts`. It has no imports and exports four named lists.
    - `runtime-accounts` imports only node modules, its own files and the leaf. It keys runtimes by their stored kind strings, with a unit test that they equal `RuntimeKind` values.
    - `runtime-accounts` gets its data folder from `build-studio-server.ts` through `setRuntimeAccounts`. `getRuntimeAccounts()` throws when it is unset.
    - No file in the `runtime-management` root folder imports `runtime-accounts`. `listAntigravityModels` takes a structural environment.
    - The mover imports nothing, and its input owners import it type-only.
    - The simulation shows no new reciprocal pair and no review finding.
  - **AR-011:** a new `AgentRunService.resolveInputReadyAgentRun(runId)` is the one "ready for input" resolution for runs no live root holds. It moves them, then activates with renewal.
    - It replaces `resolveAgentRun` for Application input and notices, the Model Router's `getAgentRun ??` shortcut and restore, and the command coordinator's fallback.
    - Runs a root holds move through their root or member handle.
    - Direct agent messages and background-task, skill and tool-list notices reach only a running run and do not move it. The design states why.
  - **AR-012:** Remove ends each run through its owner.
    - A run a live root holds ends through `LiveAgentRoots` → the root's new `endAgentIfQuiet(agentRunId)`, in its gate. Agent roots use the stop step of their runtime switch; Team roots use the member control, as `TeamMemberRuntimeSwitch` does.
    - Other runs end through `AgentRunService.endIfQuiet`.
    - Org members are covered as members or agents of their units' roots.
    - The walk and tests cover standalone, team member, Org member and Application runs.
- Implementation notes: two concurrent member inputs during a move; the standalone move runs inside the root's gate.
- Classification unchanged: Large, High.
- Addendum, 2026-12-21: ARCH-REV-003 (round 3) Pass, 9.95. AR-013 (Low): DS-005 named a `run.backgroundTaskInspectionKind` that `AgentRun` does not have. The sentence now names the injected `backgroundWorkOf`, which the rest of the design already used; no design change.

### SR-006: Implementation finding DI-001 (IR-001, Design Impact)

- Trigger: `implementation-handoff.md` IR-001. IMP-01 showed that a first Codex conversation on an added account, made before Default has a `sessions/` folder, stays in the account's folder, and that Remove deletes it. The evidence is E-24a and E-24b. It breaks REQ-006 and REQ-008, which stay as they are.
- Root cause: the design (SR-005) and its prototype linked only shared entries that already exist in the default store. That is right for settings and wrong for conversation stores. Claude's `projects/` and Antigravity's conversation entries have the same flaw.
- Requirement changes (approved by the Solution Designer within the user's direction; the user informed). These are new outcomes only; no behaviour changes:
  - UC-002 and AC-004: an account whose conversations cannot be shared is refused at Add, Use or start.
  - UC-007 and AC-009: Remove is refused when the account's conversations are not shared.
  - New AC-014: the first conversation on an added account, before and after Remove, for Claude, Codex and Antigravity.
- Design changes:
  - The Data Contract gains "the shared conversation stores": per runtime, conversation stores (always shared) and settings entries (shared when present).
  - A conversation store is prepared on the Default side: an empty folder, or only the folder that holds the file for Antigravity's SQLite file. It is then linked, and anything that cannot be shared is refused with `ACCOUNT_HISTORY_NOT_SHARED`. Nothing is ever moved, copied or opened.
  - The only writes outside an account folder are those empty folders in the user's default vendor store, which the vendor would create itself.
  - Preparation runs at Add, Use and every start. Remove checks the stores before signing out, and its deletion removes links without following them.
  - New: `RuntimeAccounts.assertHistoryShared`, `RuntimeAccountHistoryNotSharedError` and the refusal code.
  - The off-spine row, file mapping, examples, tradeoffs, risks, walk and tests are updated.
- Antigravity's `conversation_summaries.db` relies on SQLite creating a missing database at the link's target (E-24c: proven with SQLite, and `agy` embeds SQLite). The implementation check with the real `agy` confirms this, or the design returns here.
- Rejected alternatives: moving account conversations into Default at Remove or at a switch; a third shared folder; keeping the account-only store with a warning.
- Classification unchanged: Large, High. The revised package goes back to independent architecture review.
- Addendum, 2026-12-21: ARCH-REV-004 Pass, 10/10. Following the reviewer's suggestion, Remove now checks the conversation stores (`assertHistoryShared`) before it ends idle runs, so a refused Remove leaves every run as it was. MP-004 (`agy` and SQLite following the link) remains an implementation check, with a return to the Solution Designer if it fails.

### SR-007: Implementation findings DI-002 and DI-003 (IR-002, Design Impact)

- Trigger: `implementation-handoff.md` IR-002. DI-001 now passes: IMP-04 confirmed Codex at the folder boundary, and IMP-02 confirmed MP-004 with the real `agy`. The evidence for the two new findings is E-25a to E-25c.
- **DI-002.** The card matched the reset by runtime and model from a cached reading of the active account, so it showed one account's reset on another account's failure (IMP-03). A label cannot fix this: labels can be edited, reused and missing.
  - Requirement: AC-007 gains the outcome "the failed account no longer in use, or removed: named, no reset time, never another account's". Approved within the user's direction; the user informed.
  - Design: DEC-010 is kept, so the reset is still read when the card is shown.
    - The failure gains `account_id` (`"default"` or a UUID, from `processAccountId`), carried with `account_label` along the same path.
    - The node's runtime reading gains `accountId` per entry, taken from the environment it was read with. Model Routing ignores it.
    - The card uses `blocked.until` only when the accounts match. A record without an id counts as Default, and an entry without one matches as today.
    - On a mismatch with a fresh cached reading, the card asks once for a new reading, shared across the screen. Settings forgets the reading after Use.
    - Not used: the page's per-account limits, which carry no model coverage. No second coverage matcher is added in the web.
- **DI-003.** API-key mode: the launch still does not read the accounts file. Settings on the node itself lists the accounts (ids and labels), so UXJ-009's notice shows only when added accounts exist. No vendor command runs for them; the state is "not applicable" and usage is not read. A relayed node is unchanged. The approved UI is kept as it is, so Product needs no change.
- Unchanged: Model Routing's decisions (active account only), the relay, launches, and every item that passed ARCH-REV-001 to ARCH-REV-004.
- Classification unchanged: Large, High. Back to independent architecture review.
- Addendum, 2026-12-21: ARCH-REV-005 Pass, 10/10, no findings. Implementation continues from SR-007.

### SR-008: Source review round 1 (CRR-001, Fail 9.3, Design Impact)

- Trigger: `code-review-report.md`. CR-003 and CR-004 need a design answer. CR-001, CR-002 and CR-005 to CR-009 are implementation fixes, which the code reviewer routes with this revision. The evidence is E-26a and E-26b.
- Requirement changes: none. AC-007 (SR-007) and REQ-006 already say what the design now delivers.
- **CR-003:** the late usage-limit check (Claude, Grok, Antigravity) now reads the account the failed turn's process ran on.
  - The account is stamped on the terminal error when it is created (the same capture as CR-001).
  - `isModelBlocked` gains an `accountId`. An inactive account that still exists is read in its own environment with the same coverage. It is not cached for Model Routing, and the result counts only when the entry's `accountId` matches.
  - An account that is gone is not read: the failure stays unclassified and still names the account.
  - Model Routing is unchanged.
- **CR-004:** Use's result gains `workingOnPreviousAccount`, counted right after the switch through a `countWorkingRunsOn` port.
  - It uses one working rule, `RuntimeAccountRunMover.workingRunsOn`, shared with Remove's `ACCOUNT_HAS_WORKING_AGENTS`. Idle runs are not counted.
  - A count that fails returns null, and the sentence is left out, as the UI spec allows. The sentence is kept, not dropped.
- Classification unchanged: Large, High. The revised design goes to independent architecture review, then implementation fixes all nine findings, then source review.
- Addendum, 2026-12-21: ARCH-REV-006 Pass, 10/10. The reviewer's non-blocking question (Model Routing treats a usage limit on an account no longer in use as blocking the model) is recorded as follow-up FU-004, not urgent: it is a routing policy outside this ticket, and it causes a needless switch, not lost work.
- Addendum, 2026-12-21: evidence decision **DEC-004** for API-10, asked by the API/E2E engineer. Neither the requirements nor the design change.
  - **Environment for every line:**
    - the installed real CLIs, with their exact versions recorded;
    - a temporary server data folder and a disposable fake Default home, set through the server's own variables (`CLAUDE_CONFIG_DIR`, `CODEX_HOME`, `HOME` for the test process);
    - a loopback model responder;
    - no real sign-in, no credential of the user's, no vault key on the account path. An added account is created through the product's Add and Use, so the launch runs the real account environment, credential variables removed.
  - **Codex:** the real app-server. The disposable Default `config.toml` names a custom model provider with the responder's `base_url`, and the account's link carries it, as IMP-01 and IMP-04 did. The check passes when all of these hold:
    - on the added account: instructions reach the responder, an AutoByteus tool runs, and a reply arrives;
    - after Use Default: the same conversation continues with its earlier messages (AC-005);
    - a personal instruction, skill and setting from Default are seen on the account (AC-012).
  - **Claude:** the real CLI through the SDK, with `CLAUDE_CONFIG_DIR` set to the account folder. `ANTHROPIC_BASE_URL` points to the responder; it is not a credential variable, so the account environment keeps it. A placeholder credential comes from the disposable Default `settings.json` (`apiKeyHelper`), which the account links. The checks are the same as for Codex.
  - **Grok:** its existing local-model gate, run with an added account (`GROK_AUTH_PATH`). The checks are the same.
  - **If a CLI refuses the local route:** record the exact refusal, mark that line Not Tested under this decision, and continue. It joins the deferred set below; it is never a pass.
  - **Antigravity:** no local endpoint is supported (IMP-02: it exits before any request).
    - Its instructions, tool and reply check on an added account is accepted untested scope for this round, recorded as Not Tested.
    - Its folder and launch wiring evidence stands: IMP-02 and API-03.
    - The check moves into the user's pre-release check ASM-001, which already covers each provider on real accounts.
  - **Release** waits for the user's ASM-001 and ASM-002 checks, including Antigravity's tool and reply. Delivery reports them as open and must not claim them.
  - The residual risk, that a real CLI does not honour the account selection or session persistence on a real signed-in account, is the subject of ASM-001 and ASM-002.

### SR-009: Base update, and the API-key case removed

- Trigger: the user asked for the branch to be based on the latest `origin/personal`. autobyteus-888, merged there, carries his decision to remove the "Sign-in / API key" choice.
- Evidence: E-27.
- Requirement changes: UC-010 and AC-013 keep only the relayed node; the UI placement no longer names the choice. No other behaviour changes.
- Design changes:
  - New section "Base Update (SR-009)": how the accounts fit the new code (one mode, `key`, check scopes, Codex's refusal text, `onKeyRefused` gone).
  - DI-003's answer (SR-007) is withdrawn: there is no API-key mode to describe.
  - `runtime-read-account.ts` answers one question from the relay setting alone.
- Unchanged: the accounts file, folders, sharing, the move, Remove, the reset, the late check and the switch note.
- Classification unchanged: Large, High.

## SR-010: the approved page (2026-12-21)

- Trigger: the user worked through the Agent Runtimes page with the Solution Designer. He rejected the first redesign's layout, then approved the page: "right now the UI is perfect". He then asked for a check of the logic, corrections until it is right, and to read the result **before** the architecture review.
- What he decided: accounts by email (D-6); sign-in from inside the app in a visible terminal running the vendor's own command (D-5); no usage, plan or "In use" label (D-7); Switch as a link, Remove as an icon; the table of today stays.
- Requirements changed: UC-001 to 003, 006 to 009; new UC-011 (Sign in), UC-012 (a sign-in outlives the page); REQ-001 to 004, 007 to 010; AC-001 to 011, 014; new AC-015, AC-016; DEC-005 to 007. Removed: labels, Rename, the copied command, usage per account.
- Logic corrections sent to the designer (L-1 to L-17), by theme:
  - One model: a line shows what its program reports; a sign-in is never moved between lines (L-1 to L-4).
  - Signed out, unreadable and being checked are three different looks (L-5 to L-7).
  - A sign-in and an update exclude each other; a sign-in outlives the page; an unconfirmed one adds nothing; refusals have texts (L-8 to L-14).
  - A card never names a wrong account, and says so when another account is in use by now (L-15 to L-17).
- Design changed: each account in `accounts.json` with its reported email, organization and an opaque identity id (one file since the user's question of 2026-12-21, "why do you design two files"; an earlier draft had a second file); `account_identity_id` instead of `account_label` and `account_id` on a failed turn; the card's look-up; `RuntimeSignInTerminal` with its WebSocket route; one-command mode of the shared terminal sessions; Add as a sign-in into an unlisted folder; the not-signed-in text back to `personal`'s.
- Unchanged: the move at the next message, the shared conversation stores, the environments, Remove's order, the late usage-limit check, the switch count.
- Second round with the designer (prototype @ `7bda7163`, answers A1 to A8), 2026-12-21:
  - Not confirmed on a line: "Couldn't check" with Check again, not "try again" (A3).
  - The signed-out card points to the account in use only when that is another account and not known to be signed out (A5).
  - A reset time only while the failed account is the one in use (A6, AC-007 unchanged).
  - Sharing is checked before a sign-in on a line, never after (A7).
  - Remove and a change of version exclude each other (A8).
  - "Same account" needs the same email and the same organization; no fallback to the plan.
  - Third round (@ `6a1d2c37`, logic confirmed): at 390 px a state text goes under an email that doesn't fit; a card text for an account in use without a known email; Codex can report an organization (E-34).
- The data contract was checked against DESIGN rules 1, 5, 7, 8, 10 and 13 at the user's request (2026-12-21). Corrected: Codex reports a workspace name (the text said only Claude has an organization); one runtime's damaged entry no longer stops the others.
- Data model, second revision at the user's direction (DEC-008): each account has `identity` in its provider's own fields (Codex: `workspace`), apart from our ids. Run as a prototype (E-35), which found that an account without a readable email could give an old card a wrong name: closed.
- DEC-009 (the user, 2026-12-21): the check on real second accounts is done by him together with the API/E2E engineer, step by step, before release.
- The data folder is `agent-runtime-accounts`, not `runtime-accounts`, after the user's remark that "runtime" alone says little.
- Base read again at `4f85e08da4` (E-36): a Team member's move ends it without announcing `offline` (autobyteus-729).
- Evidence: E-28 to E-36. Classification: Large, High.
- Status: approved by the user on 2026-12-21, after he read the package and discussed the data model, the folders and the flows ("that's it. You can send for additional review"). Sent to the architecture review together with SR-009, whose review was paused.

## SR-011: technical corrections after ARCH-REV-007 (2026-12-21)

- Trigger: architecture review round 7 of SR-009 and SR-010: Fail, 9.2, Design Impact. Four Medium findings, one Low. All accepted.
- Requirements: unchanged (SR-010). Nothing the user decided or sees on the approved page changes, so his standing rule applies: a pass of the architecture review counts as his approval.

| Finding | Resolution | Where in design-spec.md |
| --- | --- | --- |
| AR-014 a new sign-in doesn't reach running processes | A sign-in revision per account, in memory. `isCurrent(kind, processAccount)` replaces `isActive`; the Codex slot key holds the revision; late readings record nothing; the late usage-limit check needs the same identity. One rule for the four runtimes, whatever their programs do | "In memory: the process account"; DS-005, DS-008; "The late usage-limit check" |
| AR-015 an id before any identity | Only `recordIdentity` and `finishAdd` make an id, together with the identity. Both special rules are gone. Added: after a sign-in without a reported email the old identity goes | "Stored: accounts.json"; Invariants |
| AR-016 three rows the API can't express | `accountsMode`: `SEVERAL`, `OWN_ONLY`, `STATE_ONLY`, `UNREADABLE`, instead of `supportsAccounts`; actions and refusals per mode; Add refused before the terminal opens when the list can't be saved; new code `ACCOUNTS_UNREADABLE` | "Exchanged: the page's API" |
| AR-017 the terminal's end | `whenEnded()` after all output; `programPid`; `RuntimeSignInTerminal` owns the end of the program's process group, by force when needed; fixed order: gone, reading, sign-out, deletion | DS-009; "How a sign-in ends" |
| AR-018 the import check | Disposition recorded: accepted | Dependency Rules |

- The reviewer's suggestions, adopted: `leftoverAdds()` never touches a listed account; late readings; the new route logs no message or parser text.
- Evidence: E-37 to E-39. New risk: a browser that a login command starts as its own child on Linux.
- Classification unchanged: Large, High.

## SR-012: Windows is Linux, and the terminal on Linux (2026-12-21)

- Trigger: the user: "no worry about Linux and Windows because Windows is basically a Ubuntu Linux." Checked and right (E-40); the design's native Windows case was wrong.
- Design changes: the native Windows path, its risks and triggers are removed. On Linux the session holds the terminal open until the exit (otherwise output is lost). Ended but uncollected processes count as gone. The browser question is answered; one rare case on a Linux desktop is accepted.
- AR-019 and AR-020 (ARCH-REV-008) are written into the design; the accounts prototype saves before it raises the revision.
- Requirements: no behaviour changes. ASM-003 now names Docker and the Windows app; the architecture-input line about Windows is corrected.
- Evidence: E-40. Classification unchanged: Large, High.
- ARCH-REV-009: Pass (9.95). AR-021 is written into the design (file list: `utils/process-tree.ts`; the E-29/E-31 row).
- Clarified in DEC-009's section after the user's question (2026-12-21): the check runs in a separate test instance that he operates himself. No behaviour changes.

## SR-013: Grok 1.x has no `whoami` (2026-12-21)

- Trigger: API/E2E's evidence question on API-10g. Checking it on both release lines showed a design error: E-28 had read the identity command on 2.0.25 only, and the design prescribed `grok whoami` for every Grok.
- Effect in the ticket branch (`grok-agent-runtime-strategy.ts`, `readSignIn`): on a signed-in Grok 1.x each reading sends "whoami" to the model, uses the plan and leaves a session. Never released.
- Design change: 2.x keeps `whoami`; every other version is asked over ACP, `_x.ai/auth/info`, through the existing `runAcpExtensionRequest`. No other behaviour, file or contract changes.
- Requirements: unchanged (REQ-002 already says that reading uses no tokens). Evidence: E-41. Classification unchanged: Large, High.
- ARCH-REV-010: Pass (9.95). AR-022 (time limit, raw version text) is written into the design.

### DEC-010: evidence for API-10g, Grok on an added account

Asked by API/E2E, decided by the Solution Designer, 2026-12-21, under the user's constraints (no real account, no credential). It replaces the Grok line of DEC-004, whose gate can't be used on an added account: the product removes `XAI_API_KEY` and `GROK_XAI_API_BASE_URL` on purpose.

| Line | Environment | Must pass |
| --- | --- | --- |
| Grok 1.x | **No adapter.** The real program through the product's own Add, terminal, `login --oauth` and Switch, against the local login server (`GROK_OIDC_ISSUER`, `GROK_OIDC_CLIENT_ID`) and a loopback model server (`GROK_CLI_CHAT_PROXY_BASE_URL`), set in the server's environment. Start from `evidence/grok-identity/` | Two accounts with their own emails; on the added one: instructions, an AutoByteus tool and a reply; back on his own: the same conversation goes on with its earlier messages; Remove signs out the added one only; no request holds a prompt the test did not send |
| Grok 2.x | **The proposed adapter, approved.** Login, logout and status are stand-ins; the agent command runs the real 2.x with the loopback address and an invented key, set only at that last step | First the adapter checks what the product gave it: `GROK_AUTH_PATH` of the added account (none on his own), and the four credential variables absent on the added account although the server had invented ones. It records names, never values. Then instructions, tool, reply, and the conversation after switching back |

Conditions for both:
- The real program runs behind a network fence that allows loopback only (a container with `--network none`, or the sandbox profile of `evidence/architecture-review-007/no-network.sb`), and the run first proves that an outside address is refused. Programs are installed before the fence.
- Disposable home and data folder; test code only, behind the existing opt-in gate; versions recorded.
- What it does not prove, stated in the report: that xAI accepts a second account, and on 2.x that the real program uses the sign-in at `GROK_AUTH_PATH` for a turn (the invented key stands in for it). Both stay with ASM-001 and the user's check.
- If a line refuses this route: the exact refusal, Not Tested, never a pass.
- Answered by API/E2E, 2026-12-21, at `9a8ea4c67a` (evidence commit `f762d9aa61`): both lines passed behind the fence (`evidence/API-10g1-reviewed.txt`, `API-10g2-reviewed.txt`). The two limits above stay open.

## SR-014: an application keeps its agent across an account move (2026-12-21)

- Trigger: CR-016 (High, `code-review-report.md`), found by API-05a. After Switch the application's message ran on the new account, but its binding ended and its stream closed; the next message failed. The design had never said who else holds a run's `AgentRun`, and its walk marked these cases as fixed.
- Requirements: unchanged. UC-004, UC-006, UC-007, AC-005 and REQ-006 already promise it.

| Outcome asked for | Answer | Where in design-spec.md |
| --- | --- | --- |
| 1. The binding stays, the open stream gets the turn that moved the run and later ones | Both follow the run id: `AgentRunManager.followRun`, told before the first input | DS-005, "Who holds the run follows its id" |
| 2. What an application sees at Remove | Nothing. Its idle run is restored at once on the account in use, and its next message works | DS-007 |
| 3. Both holders | The lifecycle report and the stream source | DS-005; File list |
| 4. A real end; a failed restore | The end is reported once the run's lane is free and it is still not live. A failed restore is such an end: `BINDING_ENDED`, then `reopen` works | DS-005 |

- Found beyond the finding: during a move there is no live run for some seconds. A subscription opened then was refused, and a Stop during Remove's restore left a run alive with no owner. Both now wait for the move.
- Tried before writing: E-42. The trial change is evidence, not the implementation.
- Import check: `agent-run-lifecycle-observer.ts` joins the existing group of `agent-run-service.ts`, whose code it takes over; no new reciprocal pair. Accepted.
- Classification unchanged: Large, High.
- DEC-010's Grok 1.x check does not depend on this and may run now.
- ARCH-REV-011: Pass (9.9), handed to implementation. AR-022 resolved. AR-023 (Low, text only) is written into the design: the Remove sentence in the Accounts section, and a Dependency Rules row.

## SR-015: stop at Switch, then hand over from the work journal (2026-12-21)

- Trigger: the user asked whether continuing one provider conversation on another account really works. For Codex it is not safe (E-43). He decided: "Let's do handover for all the solutions", and for running agents: "Just stop it, do proper handover. As long as the agent is idle, it's running, whatever, stop it."
- Approval: his own words (D-8). They replace D-3's "work in progress finishes first" and SR-006's shared conversations.

| Topic | Before | Now | Where in design-spec.md |
| --- | --- | --- | --- |
| Running agents at Switch | Idle ones moved at their next message, working ones finished first | All stopped at once, through their owners; one that is just starting, when it goes live | DS-003, DS-005 |
| The provider's conversation | Shared through links and reopened on the new account | Never reopened on another account; a fresh one from the work journal, by the existing renewal | DS-004; "the account of a run's conversation" |
| How a conversation's account is known | Not at all; the vendor's refusal decided | `conversation_account.json` in the run's folder, asked before any program starts | Data Contract |
| Sharing refusals | `ACCOUNT_HISTORY_NOT_SHARED` in four places | Gone | "What SR-015 changes in the built code" |
| Remove | Refused while an agent works | Nothing is left to refuse, unless a run could not be stopped | DS-007 |
| Page | "Agents working now finish on … first." | "Agents working on … were stopped. Send a message to continue." Same places | Data Contract, switch note |

- Requirements changed: UC-002 to UC-007, UC-011, REQ-006, REQ-008, AC-004 to AC-006, AC-008, AC-009, AC-014, the text at a switch, ASM-001, ASM-002 (closed), steps 4 and 5 of the check on real accounts, D-3, D-8.
- Tried before writing: E-44, 13 cases and one counter-check, in a throwaway copy.
- Found on the way, all in the design: an agent that is starting during Switch; a live run's own reopen; Codex's new thread id at a reopen; Antigravity's own files, which AutoByteus read in the user's home only.
- The code reviewer's question (CRR-009), should the restore of an application's run start a fresh session without a message, when is the journal given, what does it cost: yes, at Switch and no longer at Remove, because an `ATTACHED` binding needs a live run. The journal text goes with the application's next message. Before that nothing is sent to a model and no tokens are used; the cost is one start of the vendor program.
- API/E2E was stopped at the user's word. What stays usable of its results: everything on sign-in and its terminal, the accounts list and identities, the card's texts and reset, leak checks, the four row modes, Grok's identity. To run again: every check that switches, removes or continues a conversation (API-05, and the parts of API-10 for AC-004, AC-005 and AC-012 that reopen one).
- Classification unchanged: Large, High.

## SR-016: a start that Switch overtakes, and a sign-in as somebody else (2026-12-21)

- Trigger: ARCH-REV-012 (Fail, 9.45, Design Impact): AR-024 and AR-025, both Medium. Both accepted.
- Requirements: no change of behaviour. AC-006 now says exactly what happens to the agent that is just starting.

| Finding or suggestion | Answer | Where in design-spec.md |
| --- | --- | --- |
| AR-024: the message that starts an agent during Switch is lost | The owner of the start asks when the start is finished, and starts once more on the account in use before it posts. The same lane turn or readiness attempt | DS-005, "A run that is just starting"; example; walk row UC-005; tests |
| Is `runPublished` still needed? | No. The stopper is no run-lifecycle observer any more | DS-005; ownership; interfaces |
| AR-025: a run restored between a sign-in and its reading stays on the first person's conversation | The first reading after a sign-in that finds another account makes those runs outdated as well. A change without a sign-in in AutoByteus still stops nobody | "Which run is outdated", with a table of the four events |
| Who asks for the stop at a later Check again? | `RuntimeAccounts` tells its one listener, which is the stopper. So it doesn't matter who made the reading | The same; interfaces |
| Suggestion: no hand-over text for a single agent nobody spoke with | Taken | DS-004, "Nothing was said yet" |
| Suggestion: Switch need not wait for an application's new start | Taken | DS-005, "An Application's run"; Key Tradeoffs |

- Found while trying it, and in the design:
  - A program that never answers an interrupt held Switch for ever. The stop now has a time limit: about 10 seconds, about 20 for Codex, whose run then counts as not stopped.
  - A message that meets the stop itself now waits for it: both owners stop inside the lane or fence their inputs wait for.
  - The two counts come from the owners' answers, because a replacement can be live before they are counted.
  - A backend must know its account before it starts the program, or a Switch in that moment misses the run.
- Correction to SR-015: `ConfiguredAgentExecutionHandle` and `process-run-supervisor.ts` don't go back to `personal` completely; each gets a small addition.
- Tried before writing: E-45, 26 cases and a counter-check, in a throwaway copy.
- Classification unchanged: Large, High.
- ARCH-REV-013: Pass (9.9), handed to implementation. AR-024 and AR-025 resolved. AR-026 and AR-027 (Low, text only) are written into the design: what a run that couldn't be stopped can still do (DS-005, Risks, tests), and the file row of `build-studio-server.ts`. The behaviour and the page's text don't change.

## SR-017: the hand-over message says that the account changed (2026-12-22)

- Trigger: the user's feedback on CR-018, sent by the code reviewer: "it's thought that the user interrupted, but actually it's not interrupted by the user, right? So the message just has to be a little bit clearer."
- Decision: part of this ticket. The check on real accounts showed the harm (4 of 6 Claude agents asked instead of continuing), and the hand-over after an account change is new here. The direction is the user's; the wording is the Solution Designer's.
- The journal alone can't say it: a Stop by the person and a stop by a switch are recorded alike. So the hand-over message gives the reason. Text, source of the fact and tests: DS-004 in design-spec.md.
- Changed: AC-005; DS-004, two file rows, one test line.
- CR-018's fix stays as it is and is reviewed together with this.
- Route: straight to implementation, then source review. It is one sentence and one flag on an existing path; no owner, spine or dependency changes. Classification of the ticket unchanged: Large, High.

## SR-018: a simpler sentence, without the account (2026-12-22)

- Trigger: the user on SR-017, sent by the code reviewer: "do we really need to mention its account switch? … It's not rejected by the user. You don't need to add this detail, like its account switches."
- Decision: "An interrupted step in the journal was cut off before it finished; the user did not refuse it." In every hand-over message, because without a cause it is true in all of them. "Automatic" is left out: the user can also change the model or runtime himself.
- SR-017's flag, key and conditional text go (commit `ef1ae92db1`). Less code than before.
- Changed: AC-005; DS-004, two file rows, one test line; FU-012, which no longer asks for the account switch to be named to the agent.
- Route as SR-017: implementation, then source review with CR-018. Classification unchanged.
- Addendum, 2026-12-22: the user's release decision, a beta (DEC-011, QR-003). It was not written down before. No design change. Sent to the delivery engineer.

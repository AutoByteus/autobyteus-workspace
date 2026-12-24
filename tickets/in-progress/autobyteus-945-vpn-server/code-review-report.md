# Code Review Report — autobyteus-945, AutoByteus VPN (the complete implementation)

**Result: Fail (round 3, CRR-003). One bug to fix, small and local; one sentence in a document.** The rest of the ticket passes: the program, the phone apps, the launcher, the node, the extension package, the web app and the other documents.

| Finding | Severity | What | Owner |
| --- | --- | --- | --- |
| CR-945-05 | High | Phone Setup's VPN tab says "Looking for ways to connect…" for ever when the VPN program is not running. It never shows the reason and never asks again | `/implementation_engineer`, Local Fix |
| CR-945-06 | Low | `private_network.md` says the public address is looked up only at home; it is also looked up elsewhere | `/implementation_engineer`, Local Fix |

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (Approved, SR-007; name by SR-010)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: `data-contract.md`; the approved screens `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/autobyteus-vpn-945/ui-ux-spec.md`; `product-design-review.md`
- Relevant Solution Revision IDs: SR-006, SR-007, SR-009, SR-010, SR-011
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-003, ARCH-REV-004
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-004 (IR-001 to IR-003 were reviewed in rounds 1 and 2)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-003`
- Current Review Round: 3
- Review Scope: `Full Re-Audit`
- Review Scope Evidence (round >1): rounds 1 and 2 covered finished parts only. This round covers the whole ticket in its three ranges. The parts passed in CRR-002 were checked for changes since then and not read again
- Trigger: request from `/implementation_engineer`, IR-004
- Prior Review Round Reviewed: 2 (CRR-002, Pass for the finished parts)
- Latest Authoritative Round: 3
- Failure-origin and delivery fields: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: None

## Review Scope

- Changed implementation and behavior reviewed (834's code is in no range):

| Repository | Range | New in this round |
| --- | --- | --- |
| `autobyteus-workspace` | `480382a1bb..f090b08e44` | server `src`, web app, documents, their tests |
| `autobyteus-extensions` | `b3ec7c6..feddd17` | the package `private-network-autobyteus`, `needsSetup` in the two others, the package rule, README |
| `autobyteus-tailscale` (the program) | `c0ab487..0c66797` | one README line since `db78824` |

- Since CRR-002: the launcher and the phone apps changed only in the product's name, in help texts, comments and READMEs, and in the launcher's revision hash
- Files / areas reviewed: all new and changed source; the tests that carry the new behavior
- Explicit exclusions: generated GraphQL types; small updates of existing specs were read only as a diff

**Checks this round ran.** The implementation's own checks (IMP-16 to IMP-24) were reused, not repeated.

| Check | Question | Result |
| --- | --- | --- |
| R1, `evidence/CRR-003-probes.txt` | What does the VPN tab show while the node cannot list the phones? | "Looking for ways to connect…" for ever, asked once: CR-945-05 |
| R2, same file | What does the package say when its program cannot start? | The reason, in `status()`; the role action fails, so the node answers 502 |
| Package tests: autobyteus, own-vpn, tailscale | Do they pass on `feddd17`? | 45 pass, 0 fail |
| R3, same file: picked tests that no recorded run covers (134 web files; server migrations, projects, standalone host) | Do they pass? | Yes. Some need the application SDK built, which this worktree does not have; they pass in a copy that has it |
| Texts against the approved spec | Are the words the approved ones, en and zh-CN? | 106 page texts and 31 web texts equal; 0 differences |
| `node scripts/module-cycles/check.mjs --ticket` | New cycles? | `new reciprocal folder pairs: 0`; two review entries, see Dependency graph |
| `git merge-tree` with `origin/personal` (two commits ahead) | Does it still merge? | No conflict; the test IDs NAS-102 and NAS-103 are free |

## Use Cases And Behavior Basis

- Approved requirements basis understood: Yes
- Design spec's use cases and production paths verified against the implementation: Yes
- Design review report and round confirmed: round 3, Pass (ARCH-REV-004 on SR-009)
- Behavior-basis status: `Confirmed`. The approved behavior is clear; CR-945-05 is a place where the code does not reach it.
- Changed or newly discovered behavior, if any: None
- Remaining material ambiguity, if any: None

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | launcher `vpn` → `local-control-socket.ts` `vpn-start` → `headless-vpn-start.ts` `advance` → install, turn on, server part `start` → codes | — |
| UC-002 | Confirmed | `extensionsStore` opens the settings when `needsSetup` → page → server part `start` (reports the network first) → program | — |
| UC-003 | Confirmed | page → `setAddress` → program `address` | — |
| UC-004 | Confirmed | page `join` → program `member`; `private-network-role.ts` reads range and server; `VpnFoundCard`, `PrivateNetworkCard` | — |
| UC-005 | Confirmed | `VpnPhoneSetup.vue` → `POST /private-network/phones` → `PrivateNetworkPhones.add` → server part; the app → `added-phone` routes → pairing → `deviceOf`, `paired` | The tab's state while the program does not run is wrong: CR-945-05 |
| UC-006 | Confirmed | page → `makeFile` → bridge `saveFile` → `saveTextFile.ts` | — |
| UC-007 | Confirmed | page → server part `remove` → `host().deviceRemoved` → `revokePrivateNetworkDevice` → program | — |
| UC-008, UC-011 | Confirmed | `keepReporting` every 60 s, and `report` before `start` and `setAddress`; an unreadable gateway is sent as unknown | — |
| UC-009 | Confirmed | `turnOffWarning`, `removeWarning`; `ProviderSwitch` with `cause`; `ProviderSwitchDialog.vue` | — |
| UC-010 | Confirmed | contract additions are optional; "Your VPN" and Tailscale gain `needsSetup` only | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-5 | UC-005 | User | Owner whose VPN program could not start or has stopped | Adds a phone | Settings, Phone Setup, VPN tab | Explicit Edge | `GET /private-network/phones` → `PrivateNetworkPhones.list` → role `status` → the action fails → 502 | The tab says why and offers "Open AutoByteus VPN" | ui-ux-spec line 26: "Every problem names one next step"; the component's own `notReady` | Supported Explicit Edge Scenario | Use |
| SC-6 | UC-008; D-9 | Contract | A reader of the module's document | Learns when the node asks an outside service for its address | `docs/modules/private_network.md` | — | — | The document says what the program does | design-spec D-9 | Supported Normal Scenario | Use |
| SC-7 | Design security rules 4 and 5 | Contract | A phone or a stranger that calls the added-phone routes | — | `GET`, `POST /rest/remote-access/added-phone` | Normal | caller line → `isJustAdded` | Only the phone just added is answered; everyone else gets 404 | `added-phone-routes.e2e.test.ts` | Supported Normal Scenario | Use |

SC-1 to SC-4 are in CRR-001 and CRR-002; nothing about them changed.

### Candidate Finding And Mechanism Gate

CAND-1 to CAND-11 were decided in rounds 1 and 2.

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CAND-12 | The VPN tab never leaves "Looking for ways to connect…" | SC-5 | An owner whose VPN program did not start opens Phone Setup to add a phone. One failure, no coincidence | He waits for something that never comes, and is not told what is wrong | R1, R2 | Promote | This ticket | CR-945-05 |
| CAND-13 | A program that cannot start on a node never set up shows the grey "Not set up" | UC-002; C5 `needsSetup` | As CAND-12, before the first Start | The card also shows the reason, in grey; the page says that it failed | R2; `ExtensionCard.vue:77,242` | Reject | — | `needsSetup` means "not set up", which is true, and the reason is shown. See Suggestion |
| CAND-14 | The document says the public address is looked up only at home | SC-6 | N/A, a document | A reader believes no outside service is asked while away | `private_network.md:148-149`; `internal/vpn/address/keeper.go:46-51` | Promote | This ticket | CR-945-06 |
| CAND-15 | The added-phone 404 has `no-store`, another route's 404 has not, so a stranger on the VPN can tell the two apart | SC-7 | A device the owner added himself | It learns that the node is an AutoByteus node, which its health route says anyway | code | Reject | — | Nobody is harmed |
| CAND-16 | Two `vpn-start` calls at once | UC-001 | Two terminals run the same command at the same moment | The second is told to wait and repeats | `headless-vpn-start.ts` | Reject | — | Handled |
| CAND-17 | A pairing link stays valid for 5 minutes after the phone is removed | UC-007 | Needs a link kept unused and a removal within 5 minutes | The device is off the VPN, so it cannot reach the node with it | code | Reject | — | Not reachable |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Fail | All paths in the table above traced. One state is wrong | CR-945-05 |
| Approved behavior-defining supplements | 1 | Pass | Texts equal the spec; the differences listed in the handoff are recorded and change no decision | — |
| Data contract followed | 2 | Pass | C1, C5, C6, C7, C8: every field is read as written; the program's answers pass through the server part unchanged | — |
| Approved persisted-data transition decision | 2 | Pass | `privateNetworkDevice` is optional in the paired record; the VPN's visibility is its own key; no migration | — |
| Reusable owned structures | 2 | Pass | `ipv4.ts` replaces the store's and the dialog's own range arithmetic | — |
| Shared-structure tightness | 2 | Pass | The new item fields are the contract's, each with a reader | — |
| Data-flow spine preserved | 3 | Pass | DS-1 to DS-9 run through the owners in the design's order | — |
| Off-spine concern clarity | 3 | Pass | Reporting, last-known file and headless start stay beside the main line | — |
| Task design health assessment | 4 | Pass | The two planned refactors are done: the relay's ranges, the web's `isPrivateNetworkAddress(address, range)` | — |
| Ownership boundary preservation | 4 | Pass | `PrivateNetworkPhones` alone decides who is a phone just added; the paired record's writer is the pairing exchange alone | — |
| Existing capability reuse | 4 | Pass | Pairing session, revocation, `PhoneCodeBlock`, control socket | — |
| Repeated coordination ownership | 4 | Pass | Provider switch stays in `ProviderSwitch` | — |
| No unjustified duplication | 4 | Pass — deviation recorded, reason holds | Each network package is self-contained by the extensions repository's rule, so the program supervision looks like Tailscale's | — |
| Empty indirection | 4 | Pass | None added | — |
| Authoritative Boundary Rule | 4 | Pass | Routes call `PrivateNetworkPhones`, never the role beside it for the same thing | — |
| Dependency graph | 5 | Pass | `new reciprocal folder pairs: 0`, `removed pairs: 0`. `remote-access` and `node-access` do not import `private-network`; the compositions connect them. Both review entries are one new edge inside an existing group, `utils/phoneAccess/ownNetworkAddress.ts:2 -> utils/apolloClient.ts`; accepted, as in IMP-21: it closes no new loop | — |
| Visible dependencies | 5 | Pass | Constructors and arguments; the optional ones are for test callers and are always set in the compositions | — |
| Interface clarity | 6 | Pass | One subject per route and action; refusals are codes | — |
| Separation of concerns | 7 | Pass | See size audit | — |
| File placement | 7 | Pass | As the design's file list | — |
| Flat-vs-over-split layout | 7 | Pass | — | — |
| Naming quality | 8 | Pass | Terms match `GLOSSARY.md` | — |
| Patch-on-patch complexity | 9 | Pass | — | — |
| Test scenarios clear and requirement-aligned | 11 | Pass | The refusals for the added-phone routes are driven through a real node. The two "not ready" cases of the VPN tab answer the list normally, which is true for those states; the missing case belongs to CR-945-05 | — |
| Test fixtures reusable | 11 | Pass | — | — |
| No stale or compatibility-only tests | 11 | Pass | — | — |
| Tests outside the picked groups | 11 | Pass | None. Every changed test file is in a picked group. IMP-20 ran five web folders, not all picked web specs; this round ran the rest (R3) | — |
| Added tests' folder and name | 11 | Pass | — | — |
| Catalog entries | 11 | Pass | None needed; the check is OK (IMP-21, IMP-24) | — |
| API/E2E readiness | 11 | Pass | The handoff gives scenarios and limits. API/E2E starts after CR-945-05 is fixed | — |

## Source File Size And Structure Audit

Non-empty lines at the base and at the reviewed commit, for every changed source file above 220 lines. All other files are below 220. No file is above 500. The rows of the program, launcher and phone apps are those of CRR-002, unchanged.

| Source File | Before | After | `>500` Check | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/…/server-settings-service.ts` | 494 | 498 | Pass | Pass | One setting added | Pass | None | None now; the next change must take something out |
| `autobyteus-web/stores/phoneAccessStore.ts` | 491 | 495 | Pass | Pass | Small | Pass | None | As above |
| `autobyteus-server-ts/…/build-studio-server.ts` | 487 | 487 | Pass | Pass | Wiring | Pass | None | None |
| `autobyteus-server-ts/…/extension-manager.ts` | 499 | 484 | Pass | Pass | Smaller than before | Pass | None | None |
| extensions `private-network-autobyteus/server/index.mjs` | new | 478 | Pass | Pass | One provider's server part, as the other packages | Pass | None | None |
| `autobyteus-web/…/nodes/PrivateNetworkCard.vue` | 439 | 457 | Pass | Pass | One card | Pass | None | None |
| extensions `private-network-autobyteus/ui/page.js` | new | 407 | Pass | Pass | One page | Pass | None | None |
| `autobyteus-web/stores/privateNetworkNodesStore.ts` | 353 | 367 | Pass | Pass | One owner | Pass | None | None |
| extensions `private-network-tailscale/server/index.mjs` | 363 | 364 | Pass | Pass | One field | Pass | None | None |
| `autobyteus-server-ts/…/private-network-role.ts` | 251 | 312 | Pass | Pass | One owner | Pass | None | None |
| `autobyteus-server-ts/…/server-part-host.ts` | 254 | 280 | Pass | Pass | One owner | Pass | None | None |
| `autobyteus-web/…/extensions/ExtensionCard.vue` | 242 | 241 | Pass | Pass | — | Pass | None | None |
| `autobyteus-web/utils/phoneAccess/phoneConnectionWays.ts` | 225 | 228 | Pass | Pass | — | Pass | None | None |
| `autobyteus-tailscale` `internal/relay/relay.go` | 253 | 260 | Pass | Pass | One owner | Pass | None | None |
| `autobyteus-tailscale` `internal/vpn/member/member.go` | new | 256 | Pass | Pass | One owner | Pass | None | None |
| `autobyteus-tailscale` `internal/vpn/server/server.go` | new | 246 | Pass | Pass | One owner | Pass | None | None |
| `autobyteus-tailscale` `internal/vpn/server/devices.go` | new | 229 | Pass | Pass | One owner | Pass | None | None |
| `autobyteus-android/…/MainActivity.kt` | 420 | 449 | Pass | Pass | Wiring | Pass | None | None |
| `scripts/…/bash/docker-runtime.sh` | 429 | 435 | Pass | Pass | Calls into `vpn.sh` | Pass | None | None |
| `scripts/…/powershell/DockerRuntime.ps1` | 423 | 432 | Pass | Pass | Calls into `Vpn.ps1` | Pass | None | None |
| `scripts/…/bash/commands.sh` | 377 | 390 | Pass | Pass | Option parsing | Pass | None | None |
| `scripts/…/powershell/Commands.ps1` | 317 | 329 | Pass | Pass | Option parsing | Pass | None | None |
| `autobyteus-ios/…/StartViewController.swift` | 224 | 323 | Pass | Pass | One screen | Pass | None | None |
| `autobyteus-ios/…/AppShellCoordinator.swift` | 223 | 263 | Pass | Pass | Wiring | Pass | None | None |
| `scripts/public/docker/autobyteus-docker.sh` | 245 | 245 | Pass | Pass | Revision and module list | Pass | None | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | A package without the new fields reads as "no", which the contract says |
| No legacy old-behavior retention in changed scope | Pass | The one-argument `isPrivateNetworkAddress` and the dialog's own range check are gone |
| Dead code removed in the touched files and modules | Pass | All new text keys and exports have a caller |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: a new feature. `docs/private_vpn.md`, `GLOSSARY.md`, the server and web module documents and the READMEs are updated and match the code, except for CR-945-06.
- Files or areas likely affected: `autobyteus-server-ts/docs/modules/private_network.md`

## Additional Material Premise Validation

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-004, MP-005, MP-007 | Confirmed | Unchanged since CRR-002; the node's reports they rely on are now built as designed |

New or reclassified premises: None beyond the gate above.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 7 | CR-945-05 |
| 2 | `Data Contract And Data-Model Tightness` | 10 | — |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | — |
| 5 | `Dependency Graph And Direction` | 10 | — |
| 6 | `API / Interface / Query / Command Clarity` | 10 | — |
| 7 | `Separation Of Concerns And File Placement` | 10 | — |
| 8 | `Naming Quality And Local Readability` | 10 | — |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | — |
| 10 | `Cleanup Completeness` | 9.5 | CR-945-06 |
| 11 | `Tests And API/E2E Readiness` | 10 | — |

Overall: 9.7 / 10. All categories were scored for the whole ticket.

## Findings

### CR-945-05 — Phone Setup's VPN tab waits for ever when the VPN program does not run

- Severity and category: `High`, category 1. It breaks approved behavior on a supported path. The harm is limited: nothing is lost, and the Extensions card shows the reason. The rule gives a bug this severity whatever its size.
- Protects: UC-005; ui-ux-spec line 26. Gate record: CAND-12, SC-5
- Problem: when the program cannot start or has stopped, the node answers `GET /private-network/phones` with 502 (`autobyteus-server-ts/src/api/rest/private-network.ts:92`).
  - `vpnPhonesStore.ts:21-27` then leaves `list` at `null`.
  - `VpnPhoneSetup.vue:6` checks `!vpn.list` first, so it shows "Looking for ways to connect…". The branch that says what is wrong (line 8, `notReady`) is never reached.
  - `VpnPhoneSetup.vue:158` returns while no code is shown, so the list is not asked again. When the VPN runs again, the tab stays as it was until the owner leaves it and comes back.
- Required action:
  1. Show the "not ready" state also when there is no list, as soon as the first question has failed.
  2. Ask again while there is no list, so that the tab recovers by itself.
  3. If the extension says it is ready and only this question fails, still show a sentence, not endless looking.
  4. Add the missing case to `VpnPhoneSetup.spec.ts`: 502, then an answer.
- Why proportionate: it uses the state and texts that exist; no new owner or text key is needed.
- Classification and owner: `Local Fix`, `/implementation_engineer`

### CR-945-06 — The document gives the wrong rule for the address lookup

- Severity and category: `Low`, category 10
- Protects: design-spec D-9. Gate record: CAND-14, SC-6
- Problem: `autobyteus-server-ts/docs/modules/private_network.md:148-149` says the public address is looked up "only while the computer is on the local network where the address was set". `Due` in the program (`internal/vpn/address/keeper.go:46-51`) also looks it up while the computer is on another network, as D-9 says. Only updating the domain name is limited to home (`UpdateDue`, lines 97-102).
- Required action: correct the sentence, for example: the address is looked up while the program keeps it or a domain name current, and while the computer is on another network than its home; it is taken over, and a domain name updated, only at home.
- Classification and owner: `Local Fix`, `/implementation_engineer`

## Suggestion (not a finding)

When the program cannot start on a node that was never set up, the card says "Not set up" in grey beside the reason (CAND-13). Tailscale's package leaves `needsSetup` out in that case, so its card is amber. The same here would make the failure easier to notice (`private-network-autobyteus/server/index.mjs`, `status()`, the `startFailure` line).

## Follow-ups

- Follow-ups this review added: None

One correction for the handoff: the program's repository is now named `AutoByteus/autobyteus-tailscale`; `autobyteus-network` is its former name and only redirects. The handoff has it the other way round. The code, the documents and FU-001 use the right name. Delivery needs the right one for the release.

## Classification

`Local Fix`, both findings.

## Recommended Recipient

- `/implementation_engineer`. The fix comes back to code review, then goes to API/E2E.

## Residual Risks

- The joined run (IMP-18) used stand-ins: no real WireGuard app, router, domain provider, cloud firewall or address change.
- The iPhone app's read of the VPN address (D-11) was not run on a real iPhone.
- No node ran on macOS or Windows outside a container; Docker Desktop and Windows PowerShell 5.1 were not tried.
- `portProven` says that a device connected on the port, not that the router forwards it.
- The program's checksums in the package are placeholders until its release exists; until then the package refuses to install from a release.
- `server-settings-service.ts` (498) and `phoneAccessStore.ts` (495) are at the line limit.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.7 / 10; category 1 = 7 (CR-945-05), category 10 = 9.5 (CR-945-06)
- Failure Origin: N/A
- Recommended Recipient: `/implementation_engineer`
- Notes: the next round can be a targeted review of the two fixes.

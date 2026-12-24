# Code Review Report — autobyteus-945, AutoByteus VPN (the complete implementation)

**Result: Fail (round 6, CRR-006): failure-origin review of API/E2E round 1 (API-REV-001).** The three failures are real, and each comes from the product, not from a test. The case without a verdict is a missing requirement.

| Case | What the user meets | Finding | Origin | Owner |
| --- | --- | --- | --- | --- |
| API-29 | The `vpn` command ends with "AutoByteus VPN is turned off on this node." whenever it has to start the node | CR-945-07, High | Implementation, `Local Fix` | `/implementation_engineer` |
| API-31 | Coming back to Phone Setup after "New code" makes another code by itself and cuts the repaired phone off | CR-945-08, High | Implementation, `Local Fix` | `/implementation_engineer` |
| API-24 | A Mac with its firewall on asks to allow the VPN program; until then nobody can join, and the page does not say why | CR-945-09, Medium | `Design Impact` | `/solution_designer` |
| API-32 | One wrong server name cuts connected computers off, and correcting it does not bring them back | RG-1 | `Requirement Gap` | `/solution_designer` |

**My earlier review missed the two implementation faults.** Both could be seen in the source in round 3 (CRR-003). The findings say where.

The two code fixes depend on neither decision of the Solution Designer, so they can start at once.

This round examined these four cases only. All other sections are carried from CRR-003 to CRR-005; what changed in them is marked "round 6".

## Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (Approved, SR-012: Windows, REQ-017, AC-014, DEC-012)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: `data-contract.md`; the approved screens `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/autobyteus-vpn-945/ui-ux-spec.md`; `product-design-review.md`
- Relevant Solution Revision IDs: SR-006, SR-007, SR-009, SR-010, SR-011; round 5: SR-012, SR-013
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-003, ARCH-REV-004; round 5: ARCH-REV-005, ARCH-REV-006
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-006 (round 5); IR-005 (round 4); IR-004 (round 3); IR-001 to IR-003 (rounds 1 and 2)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-006`
- Current Review Round: 6
- Review Scope: the four cases API-24, API-29, API-31 and API-32; no source audit and no scorecard, as this entry point asks
- Trigger: request from `/api_e2e_engineer`, API-REV-001, Fail
- Prior Review Round Reviewed: 5 (CRR-005, Pass)
- Latest Authoritative Round: 6
- Coverage Investigation Reviewed: `api-e2e-coverage-investigation.md`
- Execution Coverage Report Reviewed: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed: `api-e2e-revision-record.md`
- Relevant API/E2E Revision IDs: API-REV-001 (evidence commit `219e37a8fb`)
- Failing Case IDs (with their acceptance criteria): API-29 (AC-012, AC-011), API-31 (AC-011; REQ-013), API-24 (AC-001 holds; design-spec Risks, first row). API-32 has no criterion
- Exact Failing Commands / Execution Mode:
  - API-29: `docker stop autobyteus-server-0`, then `autobyteus-docker.sh vpn --name autobyteus-server-0`, in a throwaway Ubuntu VM; the first time after a port change on the page
  - API-31: the desktop app: Phone Setup with "New code", scan, "is back on your VPN", then "Manage Nodes" and "Phone Setup" again; the way tabs do it too
  - API-24: the desktop app as the server in a throwaway macOS VM with its firewall on; a second computer joins
  - API-32: the server's address saved as a name the joined Mac cannot resolve, then corrected
- Failure Evidence Paths: `evidence/API-21-vpn-command-start-race.txt`, `evidence/API-31-renew-code-repeats.txt`, `evidence/API-24-macos-firewall.txt` with its three pictures, `evidence/API-32-unresolvable-name.txt`; my probes: `evidence/CRR-006-probes.txt`
- Reality check of each case (what the owner does, and what the test itself held or scripted):
  - **API-29: real.** An owner changes the port, and the page tells him to run `vpn` again. Or his node is stopped and he runs the command. Both are the designed use, and no coincidence is needed. The test held nothing; `docker stop` is an ordinary state. It failed in 8 of 9 starts.
  - **API-31: real.** An owner gives his phone a new code, looks at another tab and comes back. No coincidence is needed. The first time used real buttons only, with a file import in place of the camera; the repeat opened the renew view by its address, which is where the button leads.
  - **API-24: real.** An owner keeps his Mac's firewall on, which is a lasting setting. Leaving the dialog open for a minute is ordinary too: it appears on the server while he sits at the other computer.
  - **API-32: real, with one coincidence:** a mistyped name, or a name whose record does not exist yet, saved with "Keeps the name up to date" unticked. The lab's name stood for it. The effect on the Mac is the same.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `API/E2E Failure-Origin Review`
- Independent source review required by the classification: `Failure-origin exception` for this round; the fixes come back for source review
- Classification evidence or correction required: None

## Review Scope

- Changed implementation and behavior reviewed (834's code is in no range):

| Repository | Whole ticket (round 3) | Round 4 | Round 5 |
| --- | --- | --- | --- |
| `autobyteus-workspace` | `480382a1bb..f090b08e44` | `3af8e0cc66..286e4de772`: `VpnPhoneSetup.vue`, `vpnPhonesStore.ts`, their spec, `private_network.md` | `cc20fff3ef..1db6cbf876`, without `tickets/`: 11 files |
| `autobyteus-extensions` | `b3ec7c6..feddd17` | `feddd17..b878fef`: the package's server part and its test | `b878fef..9e0ff5c`: 4 files |
| `autobyteus-tailscale` (the program) | `c0ab487..0c66797` | none | `0c66797..69d9606`: 5 files |

- Since CRR-002: the launcher and the phone apps changed only in the product's name, in help texts, comments and READMEs, and in the launcher's revision hash
- Files / areas reviewed: all new and changed source; the tests that carry the new behavior
- Explicit exclusions: generated GraphQL types; small updates of existing specs were read only as a diff

**Checks of round 6.** API/E2E's live evidence was read and not repeated.

| Check | Question | Result |
| --- | --- | --- |
| R4, `evidence/CRR-006-probes.txt` | Does opening Phone Setup's VPN panel again make a code without a press? | Yes: 2 requests in place of 1, after "New code" and also after "Add a phone", which API/E2E had only read in the code. Opened from the sidebar it makes none |
| R5, same file | What does the node say about an extension that is on and not started yet? | `starting: false`; the `vpn` command's step then answers `FAILED`, "turned off" |

**Checks of round 5.** IMP-28 to IMP-32 were read and reused.

| Check | Question | Result |
| --- | --- | --- |
| `vitest run components/settings/phone` | Do the phone specs pass, the 7 Windows cases among them? | 33 pass, 0 fail |
| Search for every place that sets or reads the WSL mode | Is it set only in the Windows app? | Yes: only `docker/wsl/layer/autobyteus-wsl-start` sets it, and the node reports none in a container |
| `git merge-tree` with `origin/personal` (four commits ahead) | Does it still merge? | No conflict |

**Checks of round 4.** IMP-25 to IMP-27 were read and reused.

| Check | Question | Result |
| --- | --- | --- |
| The package's test file on `b878fef` | Does it pass, with the new case? | 18 pass, 0 fail |
| `git merge-tree` with `origin/personal` (four commits ahead) | Does it still merge? | No conflict |

**Checks of round 3.** The implementation's own checks (IMP-16 to IMP-24) were reused, not repeated.

| Check | Question | Result |
| --- | --- | --- |
| R1, `evidence/CRR-003-probes.txt` | What does the VPN tab show while the node cannot list the phones? | "Looking for ways to connect…" for ever, asked once: CR-945-05, now fixed |
| R2, same file | What does the package say when its program cannot start? | The reason, in `status()`; the role action fails, so the node answers 502 |
| Package tests: autobyteus, own-vpn, tailscale | Do they pass on `feddd17`? | 45 pass, 0 fail |
| R3, same file: picked tests that no recorded run covers (134 web files; server migrations, projects, standalone host) | Do they pass? | Yes. Some need the application SDK built, which this worktree does not have; they pass in a copy that has it |
| Texts against the approved spec | Are the words the approved ones, en and zh-CN? | 106 page texts and 31 web texts equal; 0 differences |
| `node scripts/module-cycles/check.mjs --ticket` | New cycles? | `new reciprocal folder pairs: 0`; two review entries, see Dependency graph |
| `git merge-tree` with `origin/personal` (two commits ahead) | Does it still merge? | No conflict; the test IDs NAS-102 and NAS-103 are free |

## Use Cases And Behavior Basis

- Approved requirements basis understood: Yes
- Design spec's use cases and production paths verified against the implementation: Yes
- Design review report and round confirmed: round 6, Pass (ARCH-REV-006 on SR-013)
- Behavior-basis status (round 6): confirmed for the use cases; the code does not reach the approved behavior in UC-001 (CR-945-07) and UC-005 (CR-945-08)
- Changed or newly discovered behavior, if any: None
- Remaining material ambiguity, if any: what should happen to connected computers after a wrong server name (RG-1)

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | launcher `vpn` → `local-control-socket.ts` `vpn-start` → `headless-vpn-start.ts` `advance` → install, turn on, server part `start` → codes | Round 6: on a node that has just started, `advance` asks for the page before `startEnabled()` ran, and the command ends (API-29) |
| UC-002 | Confirmed | `extensionsStore` opens the settings when `needsSetup` → page → server part `start` (reports the network first) → program | — |
| UC-002, UC-004, UC-005 in the Windows app (AC-014) | Confirmed | `private-network-composition.ts` `inWindowsApp` → server part's report → program `Host.CanStart` → `page.canStart`, and `start` refused with `CANNOT_START` → `page.js` `notSetUp`. Phone Setup in `nat`: `PhonesPanel.vue` `open` selects `vpn` after every load → block above the WSL card → the usual code for the VPN address | — |
| UC-003 | Confirmed | page → `setAddress` → program `address` | — |
| UC-004 | Confirmed | page `join` → program `member`; `private-network-role.ts` reads range and server; `VpnFoundCard`, `PrivateNetworkCard` | — |
| UC-005 | Confirmed | `VpnPhoneSetup.vue` → `POST /private-network/phones` → `PrivateNetworkPhones.add` → server part; the app → `added-phone` routes → pairing → `deviceOf`, `paired`. While the list cannot be read: `vpn.failure` → "not ready" with the reason → `recover` every 2 s → the three steps | Round 6: every mount with `way=vpn` in the address posts again, with no press (API-31) |
| UC-006 | Confirmed | page → `makeFile` → bridge `saveFile` → `saveTextFile.ts` | — |
| UC-007 | Confirmed | page → server part `remove` → `host().deviceRemoved` → `revokePrivateNetworkDevice` → program | — |
| UC-008, UC-011 | Confirmed; a wrong name is not described (API-32) | `keepReporting` every 60 s, and `report` before `start` and `setAddress`; an unreadable gateway is sent as unknown | — |
| UC-009 | Confirmed | `turnOffWarning`, `removeWarning`; `ProviderSwitch` with `cause`; `ProviderSwitchDialog.vue` | — |
| UC-010 | Confirmed | contract additions are optional; "Your VPN" and Tailscale gain `needsSetup` only | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-5 | UC-005 | User | Owner whose VPN program could not start or has stopped | Adds a phone | Settings, Phone Setup, VPN tab | Explicit Edge | `GET /private-network/phones` → `PrivateNetworkPhones.list` → role `status` → the action fails → 502 | The tab says why and offers "Open AutoByteus VPN" | ui-ux-spec line 26: "Every problem names one next step"; the component's own `notReady` | Supported Explicit Edge Scenario | Use |
| SC-6 | UC-008; D-9 | Contract | A reader of the module's document | Learns when the node asks an outside service for its address | `docs/modules/private_network.md` | — | — | The document says what the program does | design-spec D-9 | Supported Normal Scenario | Use |
| SC-7 | Design security rules 4 and 5 | Contract | A phone or a stranger that calls the added-phone routes | — | `GET`, `POST /rest/remote-access/added-phone` | Normal | caller line → `isJustAdded` | Only the phone just added is answered; everyone else gets 404 | `added-phone-routes.e2e.test.ts` | Supported Normal Scenario | Use |
| SC-8 | UC-002, UC-005; AC-014 | User | Owner of a Windows computer | Puts it on his VPN and connects a phone | The package's page; Phone Setup | Normal | See the Windows row above | No Start; a code a phone on the VPN can use | REQ-017, DEC-012, D-13 | Supported Normal Scenario | Use |

| SC-9 | UC-001, UC-011; AC-012; C7 | User | Owner of a cloud server whose node is stopped, or has to be recreated for a new port | Gets the VPN running and a code | launcher `vpn` | Normal | launcher starts the container → control socket → `vpn-start` → `headless-vpn-start.ts` | The command waits until the VPN runs, then prints the codes | design-spec DS-6 and C7: the launcher repeats the question every second | Supported Normal Scenario | Use |
| SC-10 | UC-005, UC-011; REQ-013 | User | Owner who gave a phone a new code | Looks at another tab and comes back | Phone Setup | Normal | `VpnPhoneSetup.vue` `onMounted` → `POST /private-network/phones` | Nothing changes for the phone | ui-ux-spec 119, 156, 157: a code is made when the owner asks | Supported Normal Scenario | Use |
| SC-11 | UC-002, UC-004; design-spec Risks, first row | User | Owner who runs the VPN on a Mac with its firewall on | Lets a second computer join | The package's page | Normal | program listens → first packet from outside → macOS asks | The page's help names the question | The Risks row itself | Supported Normal Scenario | Use |
| SC-12 | UC-011; REQ-015 | User | Owner who saves a wrong server name | Corrects it | Page, Address | Explicit Edge | `member.go` `take` → `candidates` | Not described | REQ-015 speaks only of a changed address | Supported Explicit Edge Scenario | Use |

SC-1 to SC-4 are in CRR-001 and CRR-002; nothing about them changed.

### Candidate Finding And Mechanism Gate

CAND-1 to CAND-11 were decided in rounds 1 and 2.

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CAND-12 | The VPN tab never leaves "Looking for ways to connect…" | SC-5 | An owner whose VPN program did not start opens Phone Setup to add a phone. One failure, no coincidence | He waits for something that never comes, and is not told what is wrong | R1, R2 | Promote | This ticket | CR-945-05, resolved in round 4 |
| CAND-13 | A program that cannot start on a node never set up shows the grey "Not set up" | UC-002; C5 `needsSetup` | As CAND-12, before the first Start | The card also shows the reason, in grey; the page says that it failed | R2; `ExtensionCard.vue:77,242` | Reject | — | `needsSetup` means "not set up", which is true, and the reason is shown. Made clearer all the same in round 4: the card is amber now |
| CAND-14 | The document says the public address is looked up only at home | SC-6 | N/A, a document | A reader believes no outside service is asked while away | `private_network.md:148-149`; `internal/vpn/address/keeper.go:46-51` | Promote | This ticket | CR-945-06, resolved in round 4 |
| CAND-15 | The added-phone 404 has `no-store`, another route's 404 has not, so a stranger on the VPN can tell the two apart | SC-7 | A device the owner added himself | It learns that the node is an AutoByteus node, which its health route says anyway | code | Reject | — | Nobody is harmed |
| CAND-16 | Two `vpn-start` calls at once | UC-001 | Two terminals run the same command at the same moment | The second is told to wait and repeats | `headless-vpn-start.ts` | Reject | — | Handled |
| CAND-17 | A pairing link stays valid for 5 minutes after the phone is removed | UC-007 | Needs a link kept unused and a removal within 5 minutes | The device is off the VPN, so it cannot reach the node with it | code | Reject | — | Not reachable |
| CAND-18 | After one failed read on a node that is not on the VPN, the tab asks every 2 s for as long as it is open | SC-5 | An owner leaves the tab open | A small local request | `VpnPhoneSetup.vue` `recover` | Reject | — | Recorded in the handoff; it stops with the tab |
| CAND-19 | One failed read while a code is on screen starts `recover` | UC-005 | One short network fault | The code stays, readiness changes only when the new check has ended, and the phone is noticed 2 s later | `follow`, `recover`; `phoneAccessStore.ts` `checkAgain` | Reject | — | No harm |
| CAND-20 | Every question while the program cannot start launches it once more | SC-5 | As CAND-12 | A program that ends at once, every 2 s; only one retry waits | `server/index.mjs` `launch`; the new test | Reject | — | It is how the tab recovers fast |
| CAND-21 | A page opened in the first moment after the program starts can show Start, before the first report | SC-8 | An owner looks right after Install | It corrects itself within 2 s; a press is refused with the right sentence | `actions.go` `page`; `page.js` `refresh`; the server part reports before `start` | Reject | — | Seen by the architecture review; no harm |
| CAND-22 | While WSL restarts, the block's own check can read the new mode first; the WSL card then disappears before it asks for the reload | SC-8 | The check must fall between the node's return and the card's reload | The same check has read all ways anew, and `vpn` stays selected: the panel is right without the reload | `phoneAccessStore.ts` `checkAgain`; `WslNetworkSetupCard.vue` `restart` | Reject | — | Same result either way |
| CAND-23 | The block asks every 2 s also where the questions work | SC-8 | An owner leaves the panel open on a node that is not on the VPN | A few local requests, until the panel closes | `VpnPhoneSetup.vue` `follow` | Reject | — | Needed for MP-008 |

Round 6:

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CAND-24 | `vpn` fails on a node it has to start | SC-9 | See Review Round Meta, API-29 | The owner reads that his VPN is off, though it starts 0.1 s later. A second run works | API-29, R5 | Promote | This ticket | CR-945-07 |
| CAND-25 | Phone Setup makes a code at every mount | SC-10 | As above, API-31 | The phone he has just repaired is cut off, and he does not know why | API-31, R4 | Promote | This ticket | CR-945-08 |
| CAND-26 | macOS asks at the first join and the page does not say so | SC-11 | As above, API-24 | The join fails, and the help sends the owner to his router | API-24 | Promote | This ticket | CR-945-09 |
| CAND-27 | A wrong name replaces the address that worked | SC-12 | As above, API-32 | Each computer that cannot resolve the name needs a new code | API-32; `member.go` 107–115, 183–201 | Promote | Requirement Gap | RG-1; the code does what the contract says |

## Structural / Design Checks

Carried from CRR-005. Round 6 changes two rows: Runtime correctness no longer holds (CR-945-07, CR-945-08), and no test covers the two situations.

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | **Fail (round 6)** | API-29, API-31 | CR-945-07, CR-945-08 |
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
| Dependency graph | 5 | Pass | `new reciprocal folder pairs: 0`, `removed pairs: 0`. `remote-access` and `node-access` do not import `private-network`; the compositions connect them. The fix adds no edge (IMP-25). Both review entries are one new edge inside an existing group, `utils/phoneAccess/ownNetworkAddress.ts:2 -> utils/apolloClient.ts`; accepted, as in IMP-21: it closes no new loop | — |
| Visible dependencies | 5 | Pass | Constructors and arguments; the optional ones are for test callers and are always set in the compositions | — |
| Interface clarity | 6 | Pass | One subject per route and action; refusals are codes | — |
| Separation of concerns | 7 | Pass | See size audit | — |
| File placement | 7 | Pass | As the design's file list | — |
| Flat-vs-over-split layout | 7 | Pass | — | — |
| Naming quality | 8 | Pass | Terms match `GLOSSARY.md` | — |
| Patch-on-patch complexity | 9 | Pass | — | — |
| Test scenarios clear and requirement-aligned | 11 | Pass | The refusals for the added-phone routes are driven through a real node. The two "not ready" cases of the VPN tab answer the list normally, which is true for those states; two new cases let the list fail | — |
| Test fixtures reusable | 11 | Pass | — | — |
| No stale or compatibility-only tests | 11 | Pass | — | — |
| Tests outside the picked groups | 11 | Pass | None. Every changed test file is in a picked group. IMP-20 ran five web folders, not all picked web specs; round 3 ran the rest (R3) | — |
| Added tests' folder and name | 11 | Pass | — | — |
| Catalog entries | 11 | Pass | None needed; the check is OK (IMP-21, IMP-24) | — |
| API/E2E readiness | 11 | **Fail (round 6)** | API/E2E ran and failed; the specs mount the panel once, and no test asks a node that has not started its extensions | Tests with both fixes |

## Source File Size And Structure Audit

Non-empty lines at the base and at the reviewed commit, for every changed source file above 220 lines. All other files are below 220. No file is above 500. The rows of the program, launcher and phone apps are those of CRR-002, unchanged.

| Source File | Before | After | `>500` Check | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/…/server-settings-service.ts` | 494 | 498 | Pass | Pass | One setting added | Pass | None | None now; the next change must take something out |
| `autobyteus-web/stores/phoneAccessStore.ts` | 491 | 495 | Pass | Pass | Small | Pass | None | As above |
| `autobyteus-server-ts/…/build-studio-server.ts` | 487 | 487 | Pass | Pass | Wiring | Pass | None | None |
| `autobyteus-server-ts/…/extension-manager.ts` | 499 | 484 | Pass | Pass | Smaller than before | Pass | None | None |
| extensions `private-network-autobyteus/server/index.mjs` | new | 481 | Pass | Pass | One provider's server part, as the other packages | Pass | None | None |
| `autobyteus-web/…/nodes/PrivateNetworkCard.vue` | 439 | 457 | Pass | Pass | One card | Pass | None | None |
| extensions `private-network-autobyteus/ui/page.js` | new | 409 | Pass | Pass | One page | Pass | None | None |
| `autobyteus-web/stores/privateNetworkNodesStore.ts` | 353 | 367 | Pass | Pass | One owner | Pass | None | None |
| extensions `private-network-tailscale/server/index.mjs` | 363 | 364 | Pass | Pass | One field | Pass | None | None |
| `autobyteus-server-ts/…/private-network-role.ts` | 251 | 312 | Pass | Pass | One owner | Pass | None | None |
| `autobyteus-server-ts/…/server-part-host.ts` | 254 | 282 | Pass | Pass | One owner | Pass | None | None |
| `autobyteus-web/…/extensions/ExtensionCard.vue` | 242 | 241 | Pass | Pass | — | Pass | None | None |
| `autobyteus-web/utils/phoneAccess/phoneConnectionWays.ts` | 225 | 228 | Pass | Pass | — | Pass | None | None |
| `autobyteus-web/…/phone/VpnPhoneSetup.vue` | new | 230 | Pass | Pass | One tab and its states | Pass | None | None |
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
- Why: a new feature. `docs/private_vpn.md`, `GLOSSARY.md`, the server and web module documents and the READMEs are updated and match the code.
- Files or areas likely affected: none left

## Additional Material Premise Validation

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-008 | Confirmed | A VPN that comes up after the panel opened: the panel has selected `vpn`, the block asks again, and the code carries the VPN's address. Four cases in `VpnPhoneSetup.spec.ts`; IMP-30 |
| MP-004, MP-005, MP-007 | Confirmed | Unchanged since CRR-002; the node's reports they rely on are now built as designed |

New or reclassified premises: None beyond the gate above.

## Review Scorecard (Mandatory)

The scores below are those of CRR-005. This entry point gives no new ones. **The 10 for category 1 and for category 11 no longer stands**; both are scored again when the fixes come to source review.

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | — |
| 2 | `Data Contract And Data-Model Tightness` | 10 | — |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | — |
| 5 | `Dependency Graph And Direction` | 10 | — |
| 6 | `API / Interface / Query / Command Clarity` | 10 | — |
| 7 | `Separation Of Concerns And File Placement` | 10 | — |
| 8 | `Naming Quality And Local Readability` | 10 | — |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | — |
| 10 | `Cleanup Completeness` | 10 | — |
| 11 | `Tests And API/E2E Readiness` | 10 | — |

Overall at CRR-005: 10 / 10.

## Findings

### CR-945-07 — `vpn` ends with "turned off" when it has to start the node (High, `Local Fix`)

- Case: API-29. Basis: UC-001, UC-011, AC-012; DS-6 and contract C7
- Where: `autobyteus-server-ts/src/private-network/headless-vpn-start.ts` `next()`; `extension-manager.ts` `itemOf` (`starting`) and `startEnabled`; `server-runtime.ts:278`
- Cause: the control socket answers while the node is still being built. The extensions start only after the node listens. In between, the VPN is on and `starting` is false, so the step asks the extension for its page. The extension has not been started and answers "turned off". The launcher rightly ends at an error.
- Wanted: until the node has made its first attempt to start an extension that is on, the step answers "starting", and the launcher asks again.
- Where the fix belongs: in the node. `starting` in the extension manager is the natural owner of this fact, because it is the only part that knows whether it has tried yet. The launcher should not learn to ignore an error text: C7 is right, and both launchers follow it. A start that failed must still end the command with its reason.
- Tests to add: R5 gives two failing ones.
- **Earlier review gap: yes, mine.** CRR-003 confirmed UC-001 without looking at the order of socket, listening and `startEnabled`. The three calls are in `node-access-composition.ts:193`, `server-runtime.ts:256` and `server-runtime.ts:278`.

### CR-945-08 — Phone Setup makes a new code whenever it is opened again (High, `Local Fix`)

- Case: API-31. Basis: UC-005, UC-011, REQ-013; ui-ux-spec 119, 156, 157
- Where: `autobyteus-web/components/settings/phone/VpnPhoneSetup.vue` `onMounted`; `PhonesPanel.vue` 119–124 and 83; `NodeManager.vue`, which keeps the address across tabs
- Cause: a press on "New code" or "Add a phone" lives on as `way=vpn` and `renew=<phone>` in the page's address. Every mount reads it as a new press. The panel mounts again after another tab and also after a reload of the page.
- Consequence: after "New code" the server replaces the phone's key, so the phone loses its VPN at once. After "Add a phone" a second phone starts to wait. By ui-ux-spec 156 that code replaces an earlier one still unused, so a phone that has scanned it but not connected yet would lose it; this last step was not run.
- Wanted: one press makes one code. Opening the panel again makes none. A later real press works, for the same phone too.
- Where the fix belongs: where the request enters the panel. It must be used up once, not remembered in the component, because the component is new each time.
- Tests to add: R4 gives two failing ones and a control. A second "New code" for the same phone needs a case too.
- **Earlier review gap: yes, mine.** The route-driven `showAtOnce` and the `v-if` mount were both in the source of round 3. The specs mount the panel once, and I did not ask what a second mount does.

### CR-945-09 — A Mac's firewall question is not named anywhere (Medium, `Design Impact`)

- Case: API-24. Basis: design-spec, Risks, first row: the page's "doesn't connect?" help names it if it happens
- Fact: it happens. macOS asks at the first join, not at Start. Until "Allow", the other computer reads "did not answer. Check that it is on and that UDP port 51820 is open there". After "Allow", with no password, the same code joins. It is not asked again when the app is opened again.
- Why it is a design question: the approved help has three checks and approved words in two languages, none about this. The code follows them (`private-network-autobyteus/ui/texts.js:35-37`).
- To decide:
  1. The words, and where they stand: in the help only, or also at Start, where the owner still sits at the server.
  2. Whether the released program gets signed. macOS allows signed software by default, so signing may remove the question. The program's `release.yml` signs nothing today. Not tried.
- Not known: a signed program, the question after an update of the program, and "Deny".
- **Earlier review gap: in part.** Whether macOS asks cannot be seen in source. But the design set this as the first check of step 1, and the handoff said it was not done. I carried it as a remaining risk; I should have asked for it.

### RG-1 — What should happen after a wrong server name? (`Requirement Gap`)

- Case: API-32. Not a defect of the code: `member.go` `take` saves the address it is told, as REQ-015 and C1 ask.
- Fact: a computer that cannot resolve the new name keeps only that name and the local address. The address that worked is gone. Correcting the server does not reach this computer, also not after a restart. It needs a new code.
- To decide: accept it (a new code is the way back, and it exists), or let a computer keep the last address that worked until the new one answers. The second would also cover a name whose record is not there yet.
- Earlier review gap: none. The code matches the requirement; the requirement is silent.

The findings CR-945-01 to CR-945-06 are resolved; see `code-review-revision-record.md`, CRR-001 to CRR-004.

## Suggestion (not a finding)

The WSL card says "For now, Windows lets only this PC reach it" directly under a block that gives a phone a working code. A reader may wonder which is true. The design keeps the card's words, so the code is right. The Solution Designer may want to look at the sentence when real Windows computers are tried.

## Follow-ups

- Follow-ups this review added: None. API/E2E added FU-011 to FU-013; none is urgent. FU-009 (a Windows PC as the VPN's server) and FU-010 (the older WSL card at 390 px) are rightly outside this ticket.

## Classification

- CR-945-07, CR-945-08: `Local Fix`, implementation
- CR-945-09: `Design Impact`
- RG-1: `Requirement Gap`

## Recommended Recipient

- `/solution_designer`. One result goes to one recipient, and two of the four cases need its decision.
- **Request to the Solution Designer:** pass CR-945-07 and CR-945-08 on to `/implementation_engineer` at once. They need no design change.
- After the fixes: source review, then API/E2E again.

## Residual Risks

- The joined run (IMP-18) used stand-ins: no real WireGuard app, router, domain provider, cloud firewall or address change.
- The iPhone app's read of the VPN address (D-11) was not run on a real iPhone.
- The macOS firewall was tried with an unsigned program only (CR-945-09).
- **No real Windows computer, WSL or phone has run the Windows addition.** SR-012 accepts this until the beta. The WSL card's own restart was covered by specs only.
- A node in Docker on a Windows computer still offers Start. This is decided (DEC-012), and the guide advises against it.
- In this review's evidence, no node ran on macOS or Windows outside a container; Docker Desktop and Windows PowerShell 5.1 were not tried.
- `portProven` says that a device connected on the port, not that the router forwards it.
- The program's checksums in the package are placeholders until its release exists; until then the package refuses to install from a release.
- `server-settings-service.ts` (498) and `phoneAccessStore.ts` (495) are at the line limit.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass` (SC-9 to SC-12)
- Material-Premise Gate: `Pass`
- Score: none in this round
- Failure Origin: API-29 and API-31 implementation, missed by CRR-003; API-24 design; API-32 requirements. None comes from a test, the environment or a problem older than this ticket
- Recommended Recipient: `/solution_designer`
- Notes: AC-012 is not proven until CR-945-07 is fixed. The workspace branch at this commit and the extensions branch are not pushed.

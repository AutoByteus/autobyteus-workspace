# Solution Revision Record: autobyteus-779 part 2

Part 1's record (SR-001 to SR-009) is in `tickets/done/autobyteus-779-vault-extension-analysis/`.

## SR-001 (2026-12-19): first requirements baseline

- Trigger: the founder's scope of 2026-12-18 and 2026-12-19 in the Solution Designer's chat.
- Prior status: N/A. Current status: requirements `Ready for Approval`; no design.
- Content: UC-001 to UC-018, REQ-001 to REQ-018, AC-001 to AC-018.
- Changes to earlier advice: part 1's "no extension, no service" is replaced. The advice "keys stay on the vault server" of 2026-12-18 becomes "the server gives the key to the node, in memory only" (DEC-001). Login tokens, which the founder asked for and the Solution Designer had agreed to, are recommended out because of Anthropic's terms (DEC-002).
- Approval: waiting for the founder on DEC-001, DEC-002, DEC-003.
- Design, review and routing impact: none yet.

## SR-002 (2026-12-19): vault server inside the app, no external vaults

- Trigger: the founder doubted external vaults and asked for the best form; the Solution Designer recommended the app itself; the founder agreed the same day.
- Prior status: `Ready for Approval` (SR-001). Current status: `Ready for Approval`.
- Changed: UC-005, UC-007, REQ-001, 004, 005, 006, 014, AC-005, DEC-003, DEC-004, DEC-007. Removed: UC-012, REQ-011, AC-010, ASM-001, DEC-008. Added: DEC-009.
- Approval: DEC-003 and DEC-004 decided by the founder. DEC-001 and DEC-002 wait for his explicit answer.
- Design, review and routing impact: one repository instead of three; no design exists yet.

## SR-003 (2026-12-19): labels and switching

- Trigger: the founder described his use case: own labels such as "work", "personal" or an email address, switching between the company's key and his own.
- Changed: UC-003, REQ-002, REQ-003, REQ-009, AC-002, AC-007. Added: DEC-010 (a switch applies from the next message).
- Approval: unchanged; DEC-001 and DEC-002 still wait for the founder.

## SR-004 (2026-12-19): when a key is read; built-in extension reopened

- Trigger: the founder asked when an agent reads its key, said a running agent keeps its key, and preferred a built-in extension "just like VS Code".
- Evidence: F-13, F-14 (code read). New gap: on a normal node Codex and Grok never use a vault key, and Claude only by a hidden setting.
- Changed: UC-003, UC-014, REQ-003, REQ-009, REQ-015, AC-002, AC-007, AC-015, DEC-010 (now the founder's). Added: DEC-011. Reopened: DEC-004.
- Approval: the founder decides DEC-001, DEC-002, DEC-004, DEC-011.

## SR-005 (2026-12-19): requirements approved

- Trigger: the founder's answer to DEC-001, DEC-002, DEC-004 and DEC-011: "we can put the vault in the application itself … I agree with your solution design."
- Status: requirements `Approved` with the content of SR-004. Architecture design starts.

## SR-006 (2026-12-19): data contract validated; test vault replaced

- Trigger: the founder asked for the data contract first and a validation of it. He added: "testing can also use vault address … Then we don't need this test vault anymore."
- Prior status: requirements `Approved` (SR-005), no design. Current status: requirements `Approved` with the SR-006 change; data contract `Validated`; design in progress.
- Evidence: F-17 to F-22. Prototype V-1 to V-6 passed (34 of 34 checks plus real Docker and desktop nodes). A mutation run failed 6 checks.
- Contract: `data-contract.md` C1 to C9. Keyring index as one encrypted entry; connection as one encrypted entry; access keys hashed in a file; `/rest/vault/shared` messages; use log; additive migration. No database schema change.
- Requirements changed (founder's words): UC-013, REQ-013, AC-013, preserved boundary; added DEC-012. ASM-003 partly validated.
- Validation changes: one refusal text for "wrong access key" and "node without the feature" (F-20); the 60 s limit after sharing off stated.
- Design, review and routing impact: the design builds on C1 to C9. No review yet.

## SR-007 (2026-12-19): UI requested from the Product Team; two gaps closed

- Trigger: the founder: "since you created the data contract … send a dedicated task … create a task for the product team so that the product team can work on the UI."
- Evidence: F-23 (today's key surfaces, read while preparing the request).
- Added: DEC-013 (a node is either connected or sharing), DEC-014 (a Qwen key carries its address); contract field `baseUrl` in C1 and C4, not validated yet. The contract's 401 text no longer names a version number.
- Status: requirements stay `Approved`; DEC-013 and DEC-014 are solution details within the direction, decided by the Solution Designer, founder informed in the chat. Data contract `Validated` except `baseUrl`. No design spec yet.
- Routing: `Product Design Requested` (`product-design-request.md`), delegated to `/product_team`. Architecture review waits for the approved UI.
- Delegation: Product Team run `product_team_e073ae557a244cc49d939e2d44d447c9`, coordinator `product_ui_ux_designer_e86c108c1a21456f86e7eec3ea1b0d29`. No task_id was returned, so there is no Task to close.
- Next: answer the Product Team's questions, check and approve its result, integrate it, validate `baseUrl`, write `design-spec.md`, then architecture review.

## SR-008 (2026-12-19): answers to the Product Team's ten questions

- Trigger: questions Q1 to Q10 of `product_ui_ux_designer_e86c108c1a21456f86e7eec3ea1b0d29`, before any design exists.
- Evidence: F-24, F-25, F-26.
- Contract: added `node.name` and `range` to the list answer, `nodeName` to the connection, `lastReachedAt` (memory), `servingConfig` for Vertex AI Search keys, C10 (addresses to show), C11 (a run's key problem). None validated yet.
- Requirements: DEC-014 extended to Vertex AI Search; DEC-015, DEC-016, DEC-017 added, all solution details within the direction. Requirements stay `Approved`.
- Open for the design: which runtimes can report `KEY_REJECTED_BY_PROVIDER`; validation of the additions.

## SR-009 (2026-12-19): review of the UI design, revision 1

- Trigger: the Product Team's revision 1 (`/Users/normy/autobyteus_org/autobyteus-web-design-worktrees/vault-settings-779`, commit f44171d7) and the founder's order: the Solution Designer reviews logic and cleanliness first and requests changes; after that review passes, the founder gets the URL and reviews the UI himself.
- Review: all 77 captures, specification, copy and decisions read; connect, its refusals, the fresh connected state and going back tried in the browser. Result: revision requested (`product-design-review-1.md`).
- Contract: `NETWORK_REFUSED` in C11 (a gap of mine); rules for connecting and going back in C2; first-key and Qwen-test rules in C1; unique access key names in C3; C12 for other secrets. None validated yet.
- Requirements: DEC-018, DEC-019, DEC-020, solution details within the direction. Requirements stay `Approved`.
- Next: review revision 2; on pass, the URL goes to the founder. No final captures and no integration before his answer.

## UI design, revision 2: Solution Designer's review passed (2026-12-19, no new solution revision)

- Reviewed: commit 25b375fd. All nine points of `product-design-review-1.md` are in.
- Tried in the browser: going back with Cancel and yes; connecting with several usable modes (asks) and with exactly one (taken by itself); both Qwen refusals, a refused `ftp://` address, a save with `http://`; the dots and their screen-reader texts. Read: the code changes, the new captures, the relayed page against `agent-runtime-sign-in-reader.ts`.
- For the design: the Agent Runtimes answer must say whether the node is relayed, so that the page hides the choice there.
- Waiting for: the founder's own review at `http://127.0.0.1:3779/settings`. Integration and final captures only after it.

## SR-010 (2026-12-19): the page is called Key Vault

- Trigger: the founder, looking at the running design with the Product Team: "And let's call it key vault" (design revision 3, commit 18572132).
- Requirements: DEC-021; the name in UC-001, 005, 007, REQ-001, 018 and the required screens. No behavior changes. Contract unchanged except the note on the name.
- Also in this ticket, text only: the other pages that name the vault in English (`applications.ts`, `githubConnection.ts`, `integrations.ts`, `tools.generated.ts`). The stored marker `{"stored": "vault"}` stays. `GLOSSARY.md` gets the name during the build.
- The full list of texts is in the design's `ui-copy.md`, section "One name everywhere (DEC-021)" (commit e3ae20df). Decided with it: Chinese says 密钥库 everywhere (today also 保险库, 密钥保险库, 平台密钥库); server messages to the user say "key vault" (`github-repository-client.ts`, `application-configuration-service.ts`, `application-configuration-secrets.ts`, `integration-connection-service.ts`, `api/graphql/types/mcp-server.ts`), log lines stay.
- `ApplicationConfigurationSection.description` is used by no component in this worktree (searched): the build removes it in both languages instead of renaming it.
- The design is not accepted yet; the founder's review continues.
- Founder in the Solution Designer's chat, same day: "the key vault itself contains the API keys and also contains other things … in the future, way more, not just API keys … You can just have another tab." Design change requested: first tab "API keys", order API keys · Other secrets · Sharing. Open question to him: should secrets of other kinds be added by hand or carry several labels (for example the GitHub token)? The keyring format (C1) already allows more kinds without a change of format.

## SR-011 (2026-12-19): rename by clicking the name; no "Replace key"

- Trigger: the founder, reviewing the design (words in DEC-022 and DEC-023).
- Evidence: `NodeRow.vue` already renames by clicking the name (Enter or leaving saves, Esc cancels).
- Requirements: DEC-022, DEC-023, UC-004, the required screens. Contract: `PATCH` only renames; `changedAt` also follows the file import. The prototype's replace check (V-3) no longer stands for a feature.
- Design change requested from the Product Team.
- Addition to SR-011: `changedAt` becomes `addedAt` (C1, C4, C6), proposed by the Product Team. The vault stored no date until now, so a key from before has `null` and shows none. REQ-001 says "when it was added".
- Design revision 4 (32d33843) checked live: click to rename, taken label, Esc, Enter, focus, Remove with its question. Passed.

## SR-012 (2026-12-19): simpler Sharing tab, no page title

- Trigger: the founder, reviewing the design (words in DEC-024 and DEC-025).
- Requirements: DEC-024, DEC-025; names in UC-005, UC-007 and the required screens. No behavior and no contract change.
- Design change requested from the Product Team, with a wording pass over the whole page.
- Design revision 5 (685ff0e0) checked: all 90 changed, 27 deleted and 8 new texts read; connect, refusal, disconnect, sharing on and off tried live. Passed, with two small touches requested. DEC-026 added (replaces the answer to Q10).

## SR-013 (2026-12-19): updating a key comes back, as "Edit"

- Trigger: the founder: "i want to update that key, its not possible now? earlier we could also update that key, just by put in the field, and then click save right?"
- Cause: SR-011 read his question about the words "Replace key" as a wish to drop the function. Today's page has it, so DEC-023 was a regression; it now says "Edit".
- Requirements: DEC-020, DEC-023, UC-004, the required screens. Contract: `PATCH` carries a new value again; `addedAt` is the date of the present value. V-3's replace check stands again.
- Design change requested from the Product Team, together with "Add key" as a real button.
- Design revision 6 checked: Edit with a new key tried live (label, place and "In use" stay; the date changes; the saved key is not shown). Passed. The contract now says who runs the Qwen test and names its two refusals.

## SR-014 (2026-12-19): name and value in one row

- Trigger: the founder, looking at design revision 6 (words in DEC-023).
- Requirements: DEC-023, the required screens. Contract unchanged: the same `PATCH`.
- Design change requested: the value is a field with dots in each row, Save appears when something is typed, no Edit button.
- Design revision 7 checked: the dots, an empty focus and leaving it, Save after typing, another row kept apart, a save, Add key as a row; wide and narrow. Passed, with the team's details 1 to 6. Waiting for the founder.
- Design revision 8 (164e51eb), from the founder's words to the Product Team: Add key in the provider's header line; "In use", Use and Save share one place beside Remove. Layout only, no conflict with requirements or contract. Captures checked. The founder's review continues.

## SR-015 (2026-12-20): Other secrets as grouped rows

- Trigger: the founder, on his phone: the "Open MCP Servers" links are "not so nice".
- Design change requested: one heading per kind, the whole row opens the place where the secret is set, no repeated links; the same layout in every width. No change of requirements or contract (C12 already gives kind, owner name and field name).
- Design revision 9 (ff950f90) checked: grouped Other secrets, wide and narrow; a row opens its page. Passed. One fix requested: after Save the field must show the dots without relying on a blur event (it does not come in a window without the focus).
- The fix is in (a175b587) and checked with the same steps. No open design point; waiting for the founder's acceptance.

## SR-016 (2026-12-20): local network address, `https` for every sharing connection

- Trigger: the founder: "when I'm working in my office, why would I turn on the tail scale? … in this ticket, you should already support it", then
  "if we are able to use the HTTPS, why don't we use HTTPS … even locally".
- Requirements: REQ-008, AC-009, ASM-003, DEC-027, DEC-028, the required screens. Contract: access key form (C3), transport rule (C6), addresses (C10), test address (C8).
- Evidence: probe H-1, 5 of 5. The real node is not tried yet.
- Boundary: `https` for all other connections to a node is not in this ticket (FU-002).
- Design change requested from the Product Team: the local network address in Sharing, `https` in the addresses, shorter refusal texts.
- Design revision 10 (4377ad34) checked live: Allow in the row, then Copy; connect over the local address; refusals for `http`, another node, an incomplete key and no answer. Passed,
  including the simpler Allow without a second question. Three small changes requested (changed address: one "can't reach" state, saved access key kept; "up to date" moves to the no-answer text). Contract C4 and C6 adjusted.
- Design revision 11 (d5e4225e) checked live: changing only the address keeps the saved access key; another node and no answer change nothing; "Can't reach" names a changed address.
  Passed. No open design point; waiting for the founder's acceptance.

## SR-017 (2026-12-20): no "Allow" for the local network

- Trigger: the founder: "Why do I have to click allow? Why don't we just automatically show the three? … Is there some kind of security or what?"
- Cause: SR-016 took the permission over from Phone Setup, where it protects plain `http`. Sharing uses `https`, so the reason does not apply.
- Requirements: DEC-029, DEC-027, AC-009. Contract: C4 and C11 lose `NETWORK_REFUSED`, C6 gets the rule, C10 loses `localNetwork`.
- For the design: the node's gate (`node-access-gate.ts`) checks the network before it knows the route; the order changes for the sharing routes only. Rule NA-3 and its check change.
- Design change requested from the Product Team.
- Design revision 12 (e2819e59) checked live: turning sharing on shows all three addresses at once; no Allow and no network refusal left in the code or texts. Passed. Waiting for the founder's acceptance.
- Design revision 13 (ce870994): the second tab is called "Others" (DEC-030, the founder's words to the Product Team). Name only; read in the change, no new trial needed.

## SR-018 (2026-12-20): Others shows every secret with its name and a value field

- Trigger: the founder: "it was really like a hard to understand … you always have like a name and then you have a value … a application itself might have multiple
  configurations for keys" (his example: Proofline).
- Evidence: F-27. Today's list had one row per secret, with the owner's name repeated and no sign of a value.
- Requirements: UC-019, REQ-019, AC-019, DEC-031, the required screens. Contract: C12 rewritten. New function: changing a custom provider's key.
- Design change requested from the Product Team.
- Design revision 14 (7f2505ca) checked live, wide and at 390 px: one box per owner, named rows, dots, "Not set"; saved for an application and GitHub; refusal and no answer shown in the row.
  Passed. For the design: a link to one server on the MCP Servers page (`#mcp-server-<id>`). An application's own page keeps its text "Saved. Type to change it."
  Waiting for the founder's acceptance.

## SR-019 (2026-12-20): one click creates an access key; only the sharing node changes keys

- Trigger: the founder: "Why creating the access key is so complicated? … You just click once, then it is a key or copy, and then that's it", and
  "the node which is sharing the vault is the only one who can edit it … then it will be chaotic".
- Cause: name, rights and ranges were the Solution Designer's addition (from NA-10 and NA-11), without a word from the founder.
- Requirements: UC-006, REQ-007, REQ-012, AC-007, DEC-032; UC-011 and AC-012 removed. Contract: C3 without right and range, with `lastUse`; C4 with list and read only; C5; C11 without `NOT_IN_RANGE`.
- V-4 stays valid for list, read, off and revoke; its range and manage checks no longer apply.
- Design change requested from the Product Team.
- Also for the next design revision (founder: "there are so many borders … how can we make it cleaner"): Others gets the layout of API keys (menu of owners, the chosen owner's secrets at the right, no box per owner).
  Layout only; requirements and contract unchanged. My check of revision 14 had missed the boxes inside boxes.
- Also requested (founder: "Nobody is going to think that that is clickable … It's on the right … possibly a button"): the owner's name in Others is plain text, and a button with words
  ("Open application", "Open MCP server", …) stands at the right of its line, where API keys has "Add key". Layout only.

## SR-020 (2026-12-20): a custom provider's key is in API keys only

- Trigger: my check of design revision 15 (e2640af3): a custom provider stood in both tabs; in API keys it showed no key, and "Open provider" led from one tab to the other.
- Requirements: REQ-019, the required screens. Contract: C12 without custom providers, with `required`; C2 `keyChoices`.
- Revision 15 otherwise passed: one-click access key, connected node without any change function, Others with the menu of API keys, the Open buttons, fewer frames; looked at wide.
- Also requested: the text of the Claude login token (it is for calls this node passes on for relayed nodes, not for its own sign-in), and the rename pencil on touch screens.
- Not taken: one text that holds the addresses and the access key. Two copies are what the founder asked for, and a Docker node cannot know its outside address.
- Design revision 16 (94a82a35) checked live, wide only: no custom provider in Others; its key is a row "API key" on its own page in API keys (saved; refused key and no answer shown in the row),
  with "Not shared with other nodes." on a sharing and on a connected node; new text of the login token; every owner's link leads to its own place.
  At the founder's direct request to the Product Team, one arrow symbol in a light gray square replaces the "Open …" word buttons; its words stay as tooltip and for screen readers.
  Read in the code, not tried: the pencil on touch screens, the menu scrolling to a linked entry. Passed. Waiting for the founder's acceptance.

## SR-021 (2026-12-20): usable on a phone; "Use another node's key vault"

- Trigger: the founder opened design revision 16 on his phone: "it was terrible. I cannot even navigate"; and "connect to another node makes people feel like a little bit confusing".
- Measured (F-28): two menus of 288 px with their own scrolling, one above the other. The content of all 13 settings pages fits 390 px (Token Statistics scrolls its table sideways), so only the menus are the problem.
- My checks at 390 px (design revisions 11 to 14) looked for cut-off content and missed that the page could not be used.
- Requirements: UC-020, REQ-020, AC-020, DEC-033, DEC-034. Contract: unchanged.
- Scope: the bar serves all settings pages. It settles the open point "F: the narrow Settings layout" of autobyteus-685 (see FU-003).
- Design change requested from the Product Team.
- Design revision 17 (1e7f8780) checked with touch at 360 × 640 (Chromium) and 390 × 664 (WebKit, English and Chinese), and wide: the bar, the menu with all 16 entries, list then page, Back, changing a key,
  nothing wider than the screen, typed text kept when a phone is turned. One fault, correction requested: Back with the menu open leaves Settings when it was opened by a link (rule 42).
  The founder confirmed the words of DEC-034 ("that's much better").
- Correction (d3c10b65) checked in Chromium and WebKit with touch, starting from the review page: Back, close and choosing a page from the menu, also on an opened entry, each followed by Back; and the whole walk again. Passed.
  For the tests: the menu's step reaches the history about 35 ms after the menu is on the screen; a test that presses Back at once must wait for it. Not tried on a real phone or with a real phone keyboard.
  Waiting for the founder's acceptance.

## Release hold (for delivery; 2026-12-20, from `/project_task_manager`, run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)

- No beta or stable may be cut from `personal` until the Grok 2.x startup fix of autobyteus-882 is merged and its checks pass, confirmed by the coordinator of 882. Reason given: `346594bde1` offers a switch to an incompatible Grok.
- This ticket has no release in preparation. The hold goes into the handoff to delivery, unless it has been lifted by then.

## SR-022 (2026-12-20): Agent Runtimes and Agent Packages get Key Vault's layout

- Trigger: the founder on the desktop: "I feel like a lot of those menu pages are broken … Check each one".
- Checked all 16 settings pages by clicking through at 1512 × 859, in the design d3c10b65 and in its base 4c96f7a9: besides Key Vault itself, 13 of 15 pages are identical in every pixel; Agent Runtimes (Account column) and MCP Servers (two sample servers) differ as intended.
  Also English at 1024 and 1920 px and Chinese at 1512 px: no page error, no text key on the screen, nothing cut off.
- Wrong only in the design reference, not in the app: icons of an old style that draw nothing (12 files under Local Tools, MCP Servers, Server Settings); Local Tools, Agent Packages and the first MCP server are empty when the page is opened by a click instead of its address.
- Wrong in the app too: Agent Packages' text at the menu's line; Agent Runtimes' frame at the menu's line, since 2026-10-20. Pages differ in frame, width, start and background.
- Requirements: DEC-035. Contract: unchanged. Corrections requested from the Product Team.
- Design revision 18 (9b2456e1) checked by clicking through all 16 pages at 1512 × 859, and both changed pages at 390 px: Agent Runtimes flat, Agent Packages with space to the menu, no dead icon, no empty page, no page error. Passed.
  Server Settings → Migrations had the same empty list after a click; I had missed it, the Product Team found and corrected it.
  The reference shows older content on the MCP pages than the app (gateway token, "needs secret", secrets in the forms); implementation keeps the app's. Waiting for the founder: one layout for all settings pages, and his acceptance.

## SR-023 (2026-12-20): one layout for all settings pages; second full review of the design

- Trigger: the founder: "analyze … once again, check whether it's logical and whether it's consistent … After you find any problem, you continue to give feedback after you think of no problem, you ask me … to review." Read as yes to one layout for all pages (DEC-036, REQ-021, AC-021).
- Reviewed design 9b2456e1: 20 states of Key Vault and Agent Runtimes at 1280 × 760, 8 at 390 px, all settings pages. Found: New Provider (frames, colours, long words, title twice); "change it in Sharing" shown on Sharing;
  a linked entry low in the list not scrolled into view (Web search); three different right edges in the three tabs; buttons of other colours. Everything else is logical. Corrections requested from the Product Team.
- Contract: unchanged.

## SR-024 (2026-12-20): the data contract checked against `DESIGN.md`

- Trigger: the founder: "do you think the data … follows our design principle or the data type is clean".
- Kept: one writer per record, values only in `secret_entries`, no database change, a reader for each stored field, no second copy of a value. `entryId` stays stored: an existing key keeps its entry name, which is a value (rule 10).
  `baseUrl` and `servingConfig` stay two optional fields, each for one keyring; a third one is the moment for a common form.
- Changed: the file with the switch and the access keys is `sharing.json`; index and value are written in one transaction, which today's store cannot do for save and remove together.
- Removed: the use log (C5, REQ-014, AC-014; DEC-037). Nothing in the app reads it, which rule 13 excludes; its reason was a later cost center. `lastUse` stays.
- The founder accepted the data model: "if you think that the relationship is clean, then that's fine."

## SR-025 (2026-12-20): the other settings pages keep their look

- Trigger: the founder, on design revision 19 (fc952e74): "I was just asking you to fix one page. Why did you ask your designer [to] change all the other pages' styles? For example, the mcp and local tools … are completely correct"; "You shouldn't ask it to change that. Basically, you unified all the page styles, and sometimes some of those may look worse."
- Cause: SR-023 read "check whether it's consistent" as a yes to one layout for all pages. That was the Solution Designer's decision, outside what was asked.
- Changed: REQ-021 and AC-021 now protect the other pages instead of changing them; DEC-036 reversed; DEC-035 covers Agent Runtimes only. Contract: unchanged.
- Asked of the Product Team: take part A of SR-023 back (all pages except Key Vault and Agent Runtimes), keep B1 to B4 and the narrow bar.
- Revision 19 was checked only in part (all 16 pages opened in English and Chinese, no page error); the check was stopped. The next revision is checked in full, and the other pages are compared with the base 4c96f7a9.

## SR-026 (2026-12-20): only Local Tools, MCP Servers and Server Settings go back; replaces SR-025

- Trigger: the founder: "For local tools and the mcp servers, please return to the previous one. The other ones keep."; then "Please make the server setting also go back to the earlier."; on the others: "you did good suggestions".
- Changed: REQ-021, AC-021, DEC-035, DEC-036. Contract: unchanged. The Product Team has the correction.
- Design revision 20 (915ede80) checked: the files of the three sections are identical to 9b2456e1; all 16 pages at 1440, 1920, 1024 and 390 px in English or Chinese without a page error; 28 states of Key Vault and Agent Runtimes in both languages; B1 to B4 done; phone walk with Back in Chromium and WebKit. Passed.
  Waiting for the founder's acceptance before final captures and integration. The technical design starts now: "After the UI designer finishes it, you can start the design."

## SR-027 (2026-12-20): technical design

- Trigger: the founder: "After the UI designer finishes it, you can start the design." Design revision 20 is finished; his acceptance of it is still open.
- Evidence: F-29 to F-40; probes H-2 (12 of 12, five runs), C-1 (Codex), A-1 (Antigravity; no tool call, Google answered 429).
- New: `design-spec.md`. Size `Large`, risk `High`.
- Contract: C9 changed (a runtime gets the local proxy's address and a pass, never the key) and its answer for Agent Runtimes; C13 added (what the page asks); C6: a valid access key is told "sharing is off" also from a local network; C7: three settings move with their key. The stored records are those the founder accepted.
- Requirements: DEC-038 and DEC-039 added, both within the direction (REQ-003, UC-018); leftovers of removed items cleaned; AC-021 now names UC-020. Intended behavior otherwise unchanged; no renewed approval needed.
- Review: the architecture review has not started. It waits for the founder's acceptance of the UI and the Product Team's integration.
- Open: the validations listed under "Risks" of the design.

### UI accepted (2026-12-20)

- Design revision 20 (915ede80): the founder, 2026-12-20: "wonderful i tested pass. now you can continue your job". The Product Team is asked for the final captures and integration; then the architecture review.
- Integrated as `44d4652f` (2026-12-20); checked: commit on `personal`, design files unchanged since 915ede80, status Approved, 125 captures. `origin/personal` has no commits after this worktree's base `160544bea6`. Handed to the architecture reviewer (`handoff-sr027-design.md`).

## SR-028 (2026-12-20): design revised after the architecture review

- Trigger: `ARCH-REV-001`, Fail 8.9/10, nine findings, all `Design Impact`. Intended behavior unchanged; DEC-040 states what the accepted card already says; no renewed approval needed.
- Evidence: F-41 (how twelve provider addresses refuse a key), F-42 (how a run is restored); cycle check on a throwaway clone with the new placement: 0 new folder pairs.

| Finding | Resolution | Where |
| --- | --- | --- |
| AR-001 | `RunKeys` keeps no refused key and no failed lookup; one `provider-client.ts` for the five native clients; a Codex conversation ends its runtime after a refused key and "Continue" restores it. A vault client asks once more before it says "no key" | design: DS-007, Ownership Map, walks; contract C6; DEC-040 |
| AR-002 | one rule `refused-api-key.ts` for the proxy and native; Codex asks about the sign-in only without a key; a refused start carries the full text | C11; design: DS-007, file mapping |
| AR-003 | every hop named with a decision; the application stream stays as it is; the wrong package name is gone | design: "Where `key_problem` Travels" |
| AR-004 | the page's owners move to `key-vault/`, imported only by routes and compositions | design: Dependency Rules, folders |
| AR-005 | `choice`, `showTestKeys`, "Check again", all refusal codes, the owner of "the first one is active". A removed choice uses the page's unnamed text, because nothing should store a second copy of a label | C13 |
| AR-006 | the read answer also holds `baseUrl` and `servingConfig`; `addedAt` changes with them; the proxy route's Qwen change is dropped; the relay's default address stays (FU-004) | C1, C4, C6 |
| AR-007 | 5 s for connect and answer; held key meanwhile, next question after 30 s | C6, BL-1 |
| AR-008 | real app data ignores the setting; two paths denied to file tools; four actions refused with one code | C8 |
| AR-009 | the test vault opener builds the index in step 1 | design: sequence |

- Suggestions taken: the Claude setting moves first; release note for `auto`; the import finds a renamed "Default"; a key added by an older build is recorded in C7.
- Review impact: a second review round is needed before implementation.

## SR-029 (2026-12-20): Codex continued in a running app-server; place of the shared-vault files

- Trigger: `ARCH-REV-002`, Fail 9.5, AR-010 to AR-012, all `Design Impact`. AR-001 to AR-009 are resolved. Intended behavior unchanged; no renewed approval needed.
- Evidence: F-43, probe C-2 (three runs); cycle check with the planned imports of the server and of `autobyteus-ts`: exit 0, no new pair.

| Finding | Resolution | Where |
| --- | --- | --- |
| AR-010 | `CodexThreadManager` sends `thread/unsubscribe` before every resume; both refusals count as a session that cannot be continued. **Found in addition:** from a key back to the sign-in Codex refuses nothing, so the answer's provider is checked too. `reopenThread` keeps the provider | design: Concrete Examples, file mapping, walks, tests |
| AR-011 | the five files go directly into `ts/secrets/` (`access-key.ts` becomes `vault-access-key.ts`) | design: dependency and folder tables, file mapping |
| AR-012 | writers and reader corrected | C1, C2, C4 |

- Review impact: a third round before implementation.

### Architecture review passed (2026-12-20)

- `ARCH-REV-003`, Pass, 10/10, for SR-029; no open finding. The reviewer handed the package to `/implementation_engineer`. `origin/personal` was then at `b2d014b1be`, 12 commits after this worktree's base.

## SR-030 (2026-12-20): this ticket ends with a beta release

- Trigger: the founder: "This ticket needs a beta release please write in the requirement".
- Requirements: REQ-022, AC-022, DEC-041. His words are the approval. It replaces "no release without the founder's word" for one beta; a stable still needs his word.
- Contract and design: unchanged, except the risk line on the release hold. The Grok 2.x fix of autobyteus-882 is merged (`7d95038b99`); whether the hold is lifted is checked by delivery before the tag.
- Review impact: none; nothing in the software changes. `/implementation_engineer` is informed, so that the handoffs and `release-notes.md` carry it.

### Release hold lifted (2026-12-20)

- The Project Task Manager: the hold of autobyteus-882 on `personal` is lifted, Grok checks passed, `v1.5.20-beta.4` shipped; this authorizes no new release. The beta of this ticket rests on the founder's own word (REQ-022, DEC-041), after the whole ticket is merged.

## SR-031 (2026-12-20): real keys for live tests are a separate step, not the implementer's

- Trigger: `/implementation_engineer`: the design asked the implementer to fill a sharing node from the real test vault; the review's handoff forbids using that vault for implementation checks.
- Design: the sequence of step 2 corrected. The build uses made-up keys only; step 1 becomes a commit of its own; filling a sharing node with real keys runs from that commit, only after the founder's word. Intended behavior, contract and owners unchanged; no new review round.
- Requirements: DEC-042, `Needs user`, asked in the Solution Designer's chat.

### DEC-042 decided (2026-12-20)

- The founder, asked whether the test keys may be copied once into a separate test instance on this Mac: "Of course, you can copy the test keys into the testing instance. No worries." (A dictated Chinese answer just before it was garbled.) Nothing has been copied yet; it is done when API/E2E needs it.

### DEC-042 carried out (2026-12-20)

- Asked by `/api_e2e_engineer` (AC-013, AC-015, AC-016). Done by the Solution Designer; nothing was printed, logged or sent that holds a value.
- Test sharing node: built from `ff5de9e28c` (code review CRR-002) in its own worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-779-test-sharing-node`; data `~/.autobyteus-test/sharing-node/` (0700), listening on `127.0.0.1:29780` only; start again with `~/.autobyteus-test/start-sharing-node.sh`. No owner credential is kept.
- Copied with the reader of step 1's commit `deafd36340`, through the node's own Key Vault API (label "Default"): the 11 entries the test vault has (OpenAI, Anthropic, DeepSeek, Grok, Kimi, GLM, Gemini AI Studio, Gemini Vertex Express, SerpApi, `test.github.token`, `test.tavily.api-key`). The test vault is unchanged. Not in it, so not there: Mistral, Qwen, MiniMax, LM Studio, Serper, Vertex AI Search.
- Sharing on; one access key "Tests on this Mac" in `~/.autobyteus-test/vault-access-key` (0600).
- Checked: every key read back through the real HTTPS sharing connection with the test client equals the test vault's (11 of 11); a Docker node reaches `https://host.docker.internal:29780`; no key pattern in the node's logs. Scripts: `probes/dec042-*.mjs`.
- Until the founder's own node shares (after the beta): the worktree and the data stay; FU-005 removes them.

## SR-032 (2026-12-20): the texts of a failed turn with a key problem

- Trigger: `CRR-003` (code review, failure origin of API-REV-001 API-F01, CR-005), `Design Impact`: for a key the provider refused, `message` was the provider's raw error; making it the C11 text would hand an application the label and the sharing node's name and address, which the design forbids. Already so for a missing key (C-07).
- Decided by the Solution Designer within REQ-017 and the design's rule 13; intended behavior for the owner unchanged:
  1. with `key_problem`, `message` is always `keyProblemText`; the provider's text goes to the node's log;
  2. an application's `ERROR` for a key problem is `keyProblemTextForApplication`: "The {provider} key can't be used. The owner of this AutoByteus can fix it in Settings → Key Vault."; no label, node name or address; same for all six problems;
  3. owner of both texts: `autobyteus-ts/src/secrets/key-problem.ts`. `application-agent-streaming` is no longer "left as it is".
- Changed: C11; design "Where `key_problem` Travels", Off-Spine Concerns, test line.
- Review: to `/architecture_reviewer` for this delta; `/code_reviewer` gets the answer to its question.

## SR-033 (2026-12-20): every place an application reads a run's error

- Trigger: `ARCH-REV-004`, Fail 9.8, AR-013 (Medium, Design Impact): SR-032 named the live stream only; the conversation read back and `RUN_FAILED`/`lastErrorMessage` also give an application the label and the node; the `ERROR` path has no `key_problem`.
- Decided: the `ERROR` that fails a turn carries `key_problem` and the same `message` (set by `AgentTurnFailures`); one function `applicationErrorText` in `key-problem.ts`, used at the live projector, the conversation mapper, the run and team failure listeners, and the launch of an application's run. Intended behavior unchanged.
- Changed: C11; design "Where `key_problem` Travels" and its test line.

## SR-034 (2026-12-20): every ERROR of a run with a key problem carries it

- Trigger: `ARCH-REV-005`, Fail 9.8, AR-013 narrowed: a native team member reports a missing key as a diagnostic `ERROR`, which the team listener turns into `RUN_FAILED`; the team's `ERROR` form had no `key_problem`.
- Decided (the reviewer's option 1): the lifecycle-status transformer gives every `ERROR` of a run with a key problem `key_problem` and `keyProblemText`; the team hops (`TeamAgentErrorDetails`, the presentation adapter, the presentation contract's `errorCommon`) pass it on. The team listener is not narrowed, so `RUN_FAILED` keeps its present reach. Intended behavior unchanged.

### Architecture review passed for SR-032 to SR-034 (2026-12-20)

- `ARCH-REV-006`, Pass, 10/10; AR-013 resolved. The reviewer handed the delta to `/implementation_engineer`. Residual note accepted: while a run has a key problem, an `ERROR` with another cause also gets the key text; during a key problem the run can make no model call.

## SR-035 (2026-12-20): refused starts, inputs and restores carry the key problem

- Trigger: `/implementation_engineer`, IR-003, Design Impact (IMP-24, `43210188d3`): a team member starts on its first input and refuses by returning a result, not by throwing; its `readiness_failure` card becomes an `ERROR` without `key_problem`; the host service sends the refusal text as a rejected input; a reopen copies the restore error into `RUN_NOT_RESTORED`. All gave an application the owner's text.
- Cause in the design: SR-032 to SR-034 traced sources one by one. Now one rule sits at the application boundary, and the key problem travels in three forms: on events (SR-034), on errors (`keyProblem` on the error or in its `cause` chain, `keyProblemOfError`), on refusal results (optional `keyProblem`, `AgentOperationResult` included).
- Owners: `key-problem.ts` for all texts and `keyProblemOfError`; the member start (`configured-agent-execution-*`) adds the problem to its result and card; every application-facing place in `application-orchestration/services/` applies `applicationErrorText`. Intended behavior unchanged; owners keep the full text.
- Review (SR-035): ARCH-REV-007 Pass, 9.95. AR-014 (Low): the application's REJECTED disposition is made in `application-platform/execution/application-execution-scope.ts` (`mapInputDisposition`). Implementation carries `keyProblem` through it and lists it; no design change. Note: the error carrier needs `cause` kept; `ApplicationAgentTargetError` and `describeActivationFailure` are named in the rows and the test. The reviewer handed off to `/implementation_engineer`.

## Evidence decision DEC-043 (2026-12-20)

- Trigger: `/api_e2e_engineer`, API-08f (cf2bda28d2): AC-015 Claude tool turn stopped by the Anthropic account's spending limit.
- Decision: accept the gap for the beta; rerun after the reset (FU-006). Requirements and design unchanged. Decided by the Solution Designer within the direction; the founder informed. Route: Evidence Decision to `/api_e2e_engineer`.

## Prerequisite PRE-001 (2026-12-20)

- Trigger: `/code_reviewer` CRR-005 for API-F02: Grok 2.0.x MCP readiness. Reproduced by the probe without this branch's code. Recorded in the requirements' Prerequisites; Task requested from `/project_task_manager`. AC-015 for Grok waits for it; the rest of the ticket's checks continue.
- PRE-001 resolved, 2026-12-20: `/project_task_manager` showed it is autobyteus-882, already on `personal`. The branch lacks `7d95038b99`. Action: the implementation engineer merges current `personal` into the branch, then API/E2E rechecks AC-015 for Grok and reruns where the merge meets this ticket (credential proxy, Grok launch profile). No requirement or design change.

## Evidence decision DEC-045 (2026-12-21)

- Trigger: `/api_e2e_engineer`, API-08o: GitHub refuses the test token (401). Decision: accept the gap, rerun with a new token (FU-007). DEC-044's later follow-up renumbered FU-008. Requirements and design unchanged. Grok AC-015 passed on the merge (Mac 2.0.25, Linux 1.0.106), so PRE-001 is closed.

## SR-036 (2026-12-21): when an owner uses a new value

- Trigger: `/code_reviewer` CRR-007 (CR-007, Design Impact) for API-F03 (API-03f/03g): after a save in Others, the MCP gateway keeps the old value of a STDIO server until the node restarts. Its instance is cached per scope and the gateway's scope never ends (predates the ticket; the MCP page's save does the same).
- Decision (design; AC-019 unchanged): next use of an MCP server is the next start of its instance. Running runs keep theirs; new runs get the new value; after every committed save of a server, `McpConfigService` closes the gateway's instance (`McpServerInstanceManager.closeServerInstance`), and the gateway's next call starts it again. Applications read at every use and need nothing. Answers to CRR-007's questions: 1 yes; 2 no; 3 yes for runs; 4 yes, same save; 5 nothing to do.
- Changed: data-contract C12, design-spec DS-008. Large/High unchanged; to `/architecture_reviewer`.
- Review (SR-036): ARCH-REV-008 Pass, 9.9, two Lows. AR-015 fixed in C12 (gateway runs take the new value at their next call). The reviewer handed off to `/implementation_engineer`.

## Evidence decision DEC-044 (2026-12-21)

- Trigger: `/api_e2e_engineer`, API-08i: Google 429 on the Gemini test key. The founder accepted the gap for the beta: "I accept your recommendations". Check before a stable release: FU-008. Requirements and design unchanged. Route: Evidence Decision to `/api_e2e_engineer`.
- DEC-045, 2026-12-21: the founder will test the GitHub connection himself ("For a github test, I will test it by myself, no worry."). FU-007 updated; his result is not in yet, so AC-018's real GitHub part stays Not Tested.

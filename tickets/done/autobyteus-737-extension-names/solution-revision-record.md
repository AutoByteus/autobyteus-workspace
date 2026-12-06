# Solution Revision Record — autobyteus-737

## Revision Index

| SR | Date | Kind | Status after |
| --- | --- | --- | --- |
| SR-001 | 2026-12-05 | Requirements baseline + design | Requirements Approved; design approved by the founder |
| SR-002 | 2026-12-05 | Evidence decision (DEC-737-08, AC-010) | Unchanged |
| SR-003 | 2026-12-06 | Requirements change by the founder + data contract + design | Requirements Approved; design Ready; Large / High |
| SR-004 | 2026-12-06 | Design Impact (ARCH-REV-001 AR-001, AR-002) | Requirements unchanged; design Ready |

## Revision Entries

### SR-001 — Baseline: name the extension Tailscale; find the network extension by role

- **Trigger:** Task autobyteus-737 from `/project_task_manager`, 2026-12-05. The founder's words: "the extension module currently is very confusing. its actually for tailscale right?"; "first we should refactor obviously".
- **Prior status:** N/A.
- **Evidence:**
  - the published catalog and the 1.0.0 package name the extension "Private Network";
  - the web finds it by id in 3 places and hard-codes "Tailscale" as the label;
  - the server finds it by role;
  - DESIGN.md rules 9 and 10 settle compatibility and the id.
- **IDs:** BEH-001…008, UC-001…005, REQ-001…009, AC-001…010, SCN-001…006, DEC-737-01…07, FU-737-01.
- **Canonical sections written:** all of `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`; `follow-ups.md`.
- **Approval:**
  - Requirements: Solution Designer within the direction, with the founder informed.
  - The design, its wording and the RELEASE.md wording (DEC-737-06) were approved by the founder on 2026-12-05 ("yesss", his answer to the message asking both).
- **Classification:** Medium / Low.
- **Routing:** Medium / Low, so `/implementation_engineer`, per the handoff rules (2026-12-05).
- **Remaining gaps:** none for design. The release steps wait for the founder's word.

### SR-002 — Evidence decision for AC-010

- **Trigger:** API/E2E (run api_e2e_engineer_f7b61f80dbc148d6b34de53ff9f2eb7e), 2026-12-05.
  - `check-catalog.mjs` fails on the prepared entry's placeholder `sha256`.
  - With the real hash of the packed 1.0.1 it fails with HTTP 404, because the package is not released.
  - Logs: `/tmp/737-api/logs/ext-check-catalog*.log`, `ext-pack.log`, to be copied into `evidence/api-e2e/`.
- **Decision:** DEC-737-08, arrange a safe environment. `checkCatalog` runs with an injected fetch that serves the locally packed 1.0.1 at its release URL. The release URL's existence is left to the catalog release's own check.
- **Approval impact:** none. AC-010 is unchanged, and the risk is low and bounded.
- **Design impact:** none. Note: the design's step 2.2 (no `sha256` before release) is why the check cannot run unchanged. That is expected and not a defect.
- **Routing:** Evidence Decision to `/api_e2e_engineer`.

### SR-003 — One private network, one extension per provider, names right everywhere

- **Trigger:** the founder, 2026-12-06:
  - "please do renaming in this ticket as well. We make it correct once for all";
  - several providers (Tailscale free, WireGuard free, our own later and paid);
  - "if you think this kind of architecture is much better and much cleaner, then I agree with you";
  - the ids `private-network-tailscale`, `private-network-wireguard` ("You decide");
  - the UI: providers are chosen in the Private network area only after installing;
  - "validate whether the data contract is consistent … then you can continue to do the ticket".
- **Prior status:** SR-001 Approved and built; in API/E2E (on hold since 2026-12-06).
- **Evidence:**
  - the data-contract proof `probes/poc-737-contract.mjs` → `evidence/solution-design/poc-737-contract-result.txt`;
  - the consistency check in design-spec SR-003;
  - GitHub's rename redirect documentation.
- **Changed:**
  - requirements: SR-003 section with BEH-009…015, REQ-010…016, AC-011…017, DEC-737-01 superseded, DEC-737-09…12;
  - design spec: SR-003 Data Contract, Contract Consistency, Design, Classification;
  - investigation notes (2026-12-06);
  - follow-ups FU-737-01 taken in.
- **Approval:** the founder (direction, ids, UI) plus his delegated condition, which the Solution Designer checked (consistent and reasonable). DEC-737-12 (the RELEASE.md wording) needs his yes.
- **Classification:** Large / High, so architecture review.
- **Remaining gaps:** a real-tailnet update is proven only on the founder's nodes on his word. Switching providers moves to 736 (DEC-737-11).

### SR-004 — Release order across versions; superseded SR-001 sections marked

- **Trigger:** ARCH-REV-001 (Fail, Design Impact), from `/architecture_reviewer`:
  - **AR-001 (Medium):** the two windows of the catalog switch versus app versions;
  - **AR-002 (Low):** SR-001 sections still said "keep the id".
- **The reviewer's rulings (kept):** the migration checklist, the classification of earlier migrations, the per-row exclusion, DEC-737-11.
- **Changed:**
  - design-spec "SR-004 Release Order Across Versions" (windows A and B traced on `extension-manager.ts:148,254-310,384-388`; DEC-737-13: app first, catalog immediately after, the release-note line, prompt updates of the founder's nodes; two alternatives rejected with reasons);
  - Change sequence step 4;
  - "superseded" notes on SR-001's Legacy Removal Policy, Data Contract and Backward-Compatibility Rejection Log;
  - requirements DEC-737-13.
- **Approval impact:** none (intended behavior unchanged).
- **Routing:** back to `/architecture_reviewer` for round 2 (AR-001, AR-002).

- **Architecture review (2026-12-06):** ARCH-REV-001 Fail (AR-001, AR-002), resolved in SR-004; ARCH-REV-002 Pass (10/10). The reviewer routed the package to `/implementation_engineer`.

# Handoff — autobyteus-737 (Architecture Design Complete, SR-001)

- **Request:** Task autobyteus-737 from `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`): "Name extensions by their network: the 'Private Network' extension is the Tailscale extension". Prerequisite of autobyteus-736.
- **Founder's words (2026-12-05):** "the extension module currently is very confusing. its actually for tailscale right?"; "first we should refactor obviously"; "we could build more and more extensions". Approval of this design and its wording, and of the RELEASE.md wording: "yesss".
- **Goals:**
  - the extension is named Tailscale;
  - "private network" names only the slot and the Nodes card;
  - the app finds the network extension by its role (`provides: private-network`), never by id, and labels the network with that extension's own name.
- **Constraints:**
  - keep the id `private-network`; no stored-data change, no migration;
  - nothing installed breaks; no change to the founder's running nodes;
  - no tag, no package release, no catalog workflow run, no app release (all wait for the founder's word);
  - RELEASE.md: exactly the approved wording (design-spec "Text Changes"), in its own commit;
  - DESIGN.md and TESTING.md apply.
- **Workspaces:**
  - **This repository:** `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-737-extension-names`, branch `codex/autobyteus-737-extension-names`, base `origin/personal` @ `b441ecbb5c`. Target `origin/personal`. The ticket documents are uncommitted; commit them with the first commit.
  - **Extensions repository:** `AutoByteus/autobyteus-extensions`. Create a ticket worktree from `origin/main` (branch `codex/autobyteus-737-extension-names`). Target `origin/main`. Never write in `/Users/normy/autobyteus_org/autobyteus-extensions` (the founder's checkout).
- **Ticket folder:** `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-737-extension-names/tickets/in-progress/autobyteus-737-extension-names/`
- **Documents:** `requirements-doc.md` (Approved), `investigation-notes.md`, `design-spec.md` (approved by the founder), `solution-revision-record.md` (SR-001), `follow-ups.md` (FU-737-01).
- **Classification:** `task_size` Medium, `architectural_risk` Low. One additive field in the node's own API; mostly wording; no persistence, security or contract change.
- **Route:** direct implementation (handoff rules), `/implementation_engineer`, 2026-12-05.
- **Open risks:** zh-CN wording quality (R-1). The real-tailnet update is proven only when the founder updates his nodes on his word (R-2); the extension's test proves that the same-program update keeps `state/`.
- **Follow-ups:** FU-737-01 (the program's generic name), to be sent when the ticket leaves the team.
- **Next:** implementation per design-spec "Target Subsystem / Folder / File Mapping" and "Change / Refactor Sequence".
- **Handoff sent:** `/implementation_engineer` (run implementation_engineer_2345e40843de480c87c0435b7f0c667c), 2026-12-05, with the five documents and follow-ups.md attached.
- **Evidence decision DEC-737-08 (AC-010), 2026-12-05:** arrange a safe environment (injected `fetchUrl` in `checkCatalog`). Sent to `/api_e2e_engineer`.

## SR-003 (2026-12-06): Architecture Design Complete, Large / High

- **Founder's direction:**
  - one private network built into the app; each provider its own extension `private-network-<provider>`;
  - the Tailscale extension becomes `private-network-tailscale`;
  - its program "AutoByteus Tailscale" (`autobyteus-tailscale`);
  - peer rows name their provider;
  - the Private network card lists installed providers only;
  - names right everywhere.
- **Validated data contract:** design-spec "SR-003 Data Contract" and "Contract Consistency"; proof in `probes/poc-737-contract.mjs` → `evidence/solution-design/poc-737-contract-result.txt`.
- **Repositories:**
  - **This repository:** worktree above, branch `codex/autobyteus-737-extension-names`; round 1 is committed (`78b92a7e09`, `abc9c6d195`, `8ccff13255`, `7ae69a2495`).
  - **`AutoByteus/autobyteus-extensions`:** a ticket worktree from `origin/main`.
  - **`AutoByteus/autobyteus-network`:** a ticket worktree from `origin/main` (never the founder's checkouts in `/Users/normy/autobyteus_org/`).
- **Constraints:**
  - no repository rename, no tag or release, no catalog run, no app release (all on the founder's word, in the order in the design);
  - the migrations are tested on synthesized released-shape fixtures only;
  - nothing touches the founder's nodes.
- **Open:** DEC-737-12, the RELEASE.md wording (the founder's yes).
- **Route:** `/architecture_reviewer` (architectural_risk High), 2026-12-06. API/E2E remains on hold until the revised package reaches it through the normal route.

- **SR-004 (2026-12-06):** ARCH-REV-001 AR-001 and AR-002 resolved in design-spec (SR-004 section; superseded notes). Back to `/architecture_reviewer` for round 2.
- **Architecture review:** Pass, ARCH-REV-002 on SR-003 + SR-004 (10/10), `design-review-report.md`, 2026-12-06. The reviewer sent the package on to `/implementation_engineer`.
- **REQ-017 / AC-018 (2026-12-06):** rename completeness across 3 repositories (the founder: "the renaming should be complete … very important"). Sent to `/implementation_engineer`.

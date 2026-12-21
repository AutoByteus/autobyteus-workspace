# Product Design Request — autobyteus-888: the "Sign-in / API key" choice on Settings → Agent Runtimes

- Purpose: New Request (urgent). Requested by the founder (Ryan), 2026-12-21, through the Software Engineering Team's Solution Designer.
- Screenshot of today's page: `founder-agent-runtimes-page.png` (this folder).
- Code: `autobyteus-web/components/settings/agent-runtimes/AgentRuntimeRow.vue` (the control, around line 264 saves at once); data contract: autobyteus-779's C9 (`tickets/done/autobyteus-779-vault-server/data-contract.md`, "C9").

## What happened

Each external runtime (Codex, Claude Agent SDK, Antigravity, Grok Build) has a two-part control "Sign-in | API key" in the column Account. One click saves the setting at once, with no question. The founder took it for tabs or a question and clicked through them; Codex, Claude and Antigravity moved to the API key. That would bill new runs to his Key Vault keys, and an existing Codex conversation then failed at every message.

The founder's words: "it should first allow at least give an overlay, a confirmation. The second thing is that it shouldn't be just a tab. … when I look at those tabs what are they what are they trying? Yeah, I didn't fully understand. So the UI should be improved. Maybe think about how to improve it."

## What the design must answer

1. A control that reads as a setting of how this runtime is paid/authorized, not as tabs: what it is, what each choice means (its own sign-in / subscription vs. the Key Vault key in use for that provider, billed per use, with the key's label), and which one is active.
2. A confirmation before the choice changes (both directions), saying what changes: new runs of that runtime use the other account; billing goes to that key or that sign-in; runs that already exist keep what they started with (engineering makes this true in this ticket).
3. States: no key in the Key Vault for that provider (API key not possible, where to add one); key with a problem; sign-in missing ("Not signed in", as today); saving and save failure; a relayed node (no choice; today's text).
4. Narrow window / phone (Settings is used on the phone, 779 REQ-020) and English/Chinese.

## Constraints

- Keep the rest of the page as it is (columns Runtime, Installed, Updates). Change only the Account choice and what it needs.
- No new server data unless the design really needs it; say so if it does (the row already gets the provider name, the key's label and a key problem from `authOf`).
- Simple; the founder dislikes overdoing.

## Expected output

An approved-ready UI/UX spec and a runnable reference of the Account choice and its confirmation, returned to the Solution Designer (`solution_designer_d2fc1b76505e43e0b75ed6187d108c97`), who checks it against the logic and approves it for the founder.

## Product design

Approved by the Solution Designer for the founder, 2026-12-21, no corrections. Merged in the design repository at f367a71c. Spec: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/runtime-account-choice-888/ui-ux-spec.md`. Take only what that spec describes; the reference also holds unshipped parts of 498.

Wording correction by the founder, 2026-12-21 ("This is nice, much better now … remove the instead"): the action reads **Use API key** / **Use sign-in**. Sent to the Product Team; this wording wins over f367a71c.
Merged at afb8ba22 (design repository, `personal`).

Second correction by the founder, 2026-12-21: on a key, the status line reads "OpenAI API key: Work" with "Billed to API" to its right on the same row; the second row "Usage is billed to this key." goes; "API key" also in "No OpenAI API key in use" and in the confirmation. Sent to the Product Team (`product_ui_ux_designer_eef18e91709d427096b706a9404c5701`). This wins over afb8ba22 until the corrected design is merged.

DC-02 approved by the Solution Designer for the founder and merged at `5c963ffdfcc9a8a12e4cadff53c448a7946ec466`. DC-03 (the simpler question with the billing warning) approved at `23b622e822c31f43378c6b120066fd88bc9ced21`, merged at `150d759c1ed7f609947eb73ac738a7a1c94a0bbc`: the final design basis. The Chinese warning reads "每次使用的费用都会计入你的 API 密钥。"

Third correction by the founder, 2026-12-21 ("simpler"; then "now agents use your subscription, not your API keys … some kind of warning. Be straightforward"): the confirmation reads "Agents will use your OpenAI API key “Work”, not your subscription." / a warning "Every use will be billed to your API key." / "Conversations you already started don't change."; back: "Agents will use your subscription, not your OpenAI API key." / "Conversations you already started don't change." Sent to the Product Team; checked by the Solution Designer before the merge.

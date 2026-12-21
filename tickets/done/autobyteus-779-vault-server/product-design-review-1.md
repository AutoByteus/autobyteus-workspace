# Review of the Vault UI design, revision 1 (autobyteus-779 part 2)

- Reviewed: `vault-settings-779`, revision 1, commit f44171d7, running at `http://127.0.0.1:3779/settings`.
- By: Solution Designer, 2026-12-19. Solution revision `SR-009`.
- **Result: revision requested.** The structure stays: three tabs, one list per provider, Use, Sharing on one page.
  The pages are simple and the logic follows the contract. Below are nine changes and the answers to your four questions.
- How I checked: all 77 captures, the specification, the copy and the decisions; in the browser the Connect form with each
  untried refusal, a fresh connection, a "Use and manage" connection, and going back.

**Order of approval, set by the founder:** I review until I pass it, then he reviews the running design himself at the URL.
So please make no final captures and do not integrate before I tell you that he has accepted it. Keep the reference running at
the same URL.

## Changes: logic

1. **Going back to the own vault must ask first (DEC-019).**
   Today one click on "Use this node's vault" forgets the address and the access key, and the access key is shown only once.
   Ask in place, as Revoke does. It says that this node stops using Maple Mac's keys for new runs, and that connecting again needs
   the access key. The access key on the sharing node stays valid until it is revoked there.

2. **A newly connected node with no Gemini mode or web search service (DEC-018).**
   Seen in the browser after Connect with a "Use" access key: Gemini has an AI Studio key "In use", its dot is gray ("no key"), and the
   text says "No mode is active yet. The first one you save is used." This node can save nothing, and Gemini does not work until a
   mode is chosen. Web search is the same. Please change:
   - When connecting, a node without a mode (or service) takes it by itself if exactly one has a key in use.
   - If several have one, the owner chooses: amber dot, and a text that says what to do, for example "Choose the mode this node
     uses. Until then Gemini does not work here."
   - The "first one you save" text stays only where the owner can save and no key exists yet.
   - In general, Gemini or Web search with keys, but with no active mode or an active mode without a key in use, gets an amber dot,
     never gray "no key".

3. **Qwen keeps its test before saving (DEC-020).**
   Today's form tests address and key first and keeps the old ones on failure; the design drops this. Adding a key and "Replace key
   and base URL" need a "Testing and saving…" state and two refusals in the form: the address does not answer, and Qwen did not
   accept the key. Nothing is changed on failure. Other providers save without a test, as today.

4. **Qwen's base URL accepts `http://` too**, as today. "Enter a full URL that starts with https://." is wrong;
   say "starts with http:// or https://".

5. **A failed run when the sharing node refuses the network.** This was missing in my contract; C11 now has the problem
   `NETWORK_REFUSED`. Please add its card text in both languages. Open Vault goes to Sharing.

6. **Agent Runtimes in another node's window.** The note says "Status only. Update these runtimes on that node's computer.",
   but the Sign-in / API key choice works there. Keep only what is still true, that updates are done on that computer.
   On a node whose sign-ins come from the relay, the relay decides, as today, so the choice does not show there.

## Changes: cleanliness

7. **The numbers in the provider list.** They count models. On a page about keys, "OpenAI 5" reads as five keys, and "GLM 1" beside a
   gray "no key" dot looks like a mistake. Remove them from this list. The models stay below, where they are.

8. **Ollama's dot.** Ollama needs no key, but has the same gray dot (screen reader: "no key") as a provider where a key is
   missing. Show no dot there and keep the name aligned.

9. **Please check VIS-034.** The content under the tabs sits about 11 px higher than on the other Sharing captures. If it is
   only the capture's scroll position, nothing to do.

## Answers to your questions

1. **Other secrets: yes.** The server answers with kind, owner name and field name, never a value (contract C12). An entry that no
   configuration names is not listed.
2. **Stored Claude login token: yes, as you propose.** Kind "Claude sign-in", read only, no field and no Open link (it has no page),
   and only when one exists. Please show it in one reference state.
3. **"Changed" is right.** The contract's date covers label and key value.
4. **Yes.** A key added while others exist is never put in use by itself, also when none is in use. Only a provider's first key is.

## Only for your information, nothing to change in the pages

- Access key names are unique on a sharing node. Your text for a name that exists already fits; the contract now says it too.
- When the owner changes the address or the access key, this node's own choices stay as long as the same keys exist there.

Updated documents: `data-contract.md` (C1, C2, C3, C11, C12) and `requirements-doc.md` (DEC-018 to DEC-020).
Please send revision 2 with a short list of what changed and where to see each one.

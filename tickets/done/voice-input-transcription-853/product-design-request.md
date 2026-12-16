# Product Design Request: Voice Input's settings page with transcription providers (autobyteus-853)

- **From:** the Software Engineering Team's Solution Designer, for the founder.
- **The founder's words (2026-12-16):** "After you finish the design, you stop there and then you send your dedicated task to the product team to work on the UI."
- **Status of the engineering side:** the requirements (SR-003) are approved, the data contract is validated (29 of 29), and the architecture design is written. Nothing is implemented or released. Architecture review and the founder's review of the design come after your result.
- **What we need back:** an approved UI/UX specification with a runnable reference for:
  - Voice Input's own settings page;
  - the AutoByteus texts that name Voice Input.

  Include each page state and its copy in English and Simplified Chinese.

## The product change, in one paragraph

Today, Voice Input (dictation) works only on the desktop app's own node, because it bundles a speech model that runs on that computer. So a phone connected to the founder's Docker node never shows a microphone. With this change, Voice Input is a small extension offered on **every node**, and each node's owner chooses **where recordings are transcribed**:
- **This computer.** Voice Input downloads and runs the AutoByteus Transcription Server here: about 1.8 GB once on a Mac with Apple silicon (the program's Python environment of about 1.3 GB plus the speech model of 459 MB). It is offered only on computers with a build: macOS (Apple silicon or Intel), Linux x86-64 and Windows x64.
- **A transcription server you choose.** This is an address speaking the standard transcription API (OpenAI-compatible), with a key and a model when it needs them. Examples:
  - another computer's AutoByteus Transcription Server, such as the Docker node using the Mac;
  - the owner's own server (Speaches, LocalAI, whisper.cpp);
  - a service (OpenAI, Groq).

On a computer that runs its own server, the owner can **allow other computers** to use it. It is off by default; when on, the server needs a key, and the page shows this computer's addresses and the key to copy into the other node. Phones and desktops dictate exactly as today; nothing changes in the phone app.

## What to design

1. **Voice Input's page** (`voice-input/ui/index.html` in `AutoByteus/autobyteus-extensions`; today's version is attached). AutoByteus shows it inside Voice Input's card in Settings → Extensions, for the node of that window, to the node's owner only. It must cover:
   - **Where recordings are transcribed:**
     - the choice between "this computer" and "a transcription server" (your words);
     - "this computer" unavailable, with the reason, on a computer without a build (for example a Linux ARM64 container);
     - choosing "this computer" starts a one-time download of about 1.8 GB.
   - **A transcription server:**
     - its address;
     - its key, optional and write-only: never shown unless the owner asks, through Show;
     - its model name, optional. A service usually needs one (OpenAI answers "you must provide a model parameter" without it); our own server needs none.
     - Saving refuses a plain `http://` address that is not this computer or a private network, with the reason (use `https://`).
   - **Status, always visible:**
     - Ready, saying where recordings go (for example "Recordings go to 100.88.12.7:50817.");
     - Getting ready, with progress while downloading and preparing, then "the speech model is loading";
     - Not ready, with the reason: "cannot be reached", "refused the key", the provider's own message, a start failure such as "port in use", or "Choose where recordings are transcribed."
     - The phone's microphone appears only when the node is Ready.
   - **This computer:**
     - what is downloaded and kept: the runtime version and the model;
     - when the owner switches to a transcription server, the downloaded files are kept until Remove; say so.
   - **Allow other computers** (only when "this computer" is chosen):
     - off by default;
     - when on: this computer's addresses (`http://<ip>:<port>`, one per network address, including the Tailscale address when there is one), and the key with Show and Copy;
     - **New key**, with its consequence: every other computer must enter the new key;
     - turning it off and on again gives a new address port and a new key.
   - **Language:** Auto (English or Chinese), English, Chinese, as today.
2. **AutoByteus texts** (in `autobyteus-web`, both languages):
   - Voice Input's **card description** (today: "Dictate instead of typing. Speech becomes text on this computer. Uses the microphone; downloads about 2 GB on install."), now true for every node;
   - the **Remove text** (`extensions.remove.text.voice-input`, today: "This deletes Voice Input from {{node}}: its voice runtime and speech model and its language choice. … (about 2 GB). Your microphone choice stays."), now true for both choices: it deletes the settings and key, and the downloaded server and model when there are any.
3. **The microphone panel.** This is AutoByteus's own panel, the microphone choice and Test, drawn under Voice Input's card (`VoiceMicrophonePanel.vue`).
   - The design decided where it shows: only on the card of the node this computer dictates with, the desktop's own node (REQ-019). On another node's Voice Input card it does not show.
   - You may say how the desktop's own card presents it next to the new page.

## The data the page has (fixed: `data-contract.md` C-5)

The page talks only to Voice Input's actions, by `postMessage` through AutoByteus (it cannot reach the network):

| Action | Input | Output |
| --- | --- | --- |
| `getSettings` | none | `View` (below) |
| `setLanguage` | `{language}` | `View` |
| `setProvider` | `{kind:"this-computer"}` or `{kind:"endpoint", url, apiKey?, model}` | `View`, or an error with the reason |
| `setSharing` | `{on}` | `View` |
| `newApiKey` | none | `View` |
| `revealApiKey` | none | `{apiKey}` |

```ts
type View = {
  language: "auto" | "en" | "zh";
  provider: null
    | { kind: "this-computer"; sharing: { port: number; addresses: string[] } | null }
    | { kind: "endpoint"; url: string; hasApiKey: boolean; model: string | null };
  thisComputer: { available: boolean; prepared: { runtimeVersion: string; modelId: string } | null };
  status: { ready: boolean; message: string };
};
```

How the actions behave:
- `setProvider` saves, then preparing, starting or checking happens in the background, so the page polls `getSettings` to show progress.
- To keep a saved key when editing an endpoint, the page leaves `apiKey` out; `apiKey: null` clears it.

If your design needs data that is not here, tell us. That is a contract change, and we revise it before review.

## Constraints

- **No phone app change.** The phone never sees this page.
- **The key** is never shown without the owner asking.
- **The page's frame** (AutoByteus contract §5):
  - sandboxed, with inline or bundled scripts and styles only;
  - it tells AutoByteus its height;
  - it receives the app's language once (`en` or `zh-CN`);
  - links open only through `openUrl` (https).
  - Today's page shows the visual language to follow.
- **Texts** are in English and Simplified Chinese.
- **Data for screenshots and references:** synthesized only. Never the founder's real nodes, addresses, keys or recordings, and no screenshots of his apps.
- **Your result is a behavior-defining supplement.** Engineering integrates it into the requirements and design before architecture review.

## Requirement IDs this covers

- **Use cases:** UC-001, UC-003, UC-004, UC-005, UC-009, UC-012, UC-013, UC-014.
- **Requirements:** REQ-002, REQ-004, REQ-005 (status), REQ-011, REQ-012, REQ-018, REQ-019.
- **Acceptance criteria:** AC-002, AC-005, AC-006, AC-007, AC-010, AC-011, AC-018.

## Files

- **Requirements:** `requirements-doc.md` (SR-003).
- **The contract:** `data-contract.md`, C-1 and C-5 for the page.
- **The design:** `design-spec.md`, section "UI For The Product Team".
- **Today's page:** `voice-input/ui/index.html`.
- **Today's AutoByteus pieces:** `ExtensionsManager.vue`, `VoiceMicrophonePanel.vue`, the English Extensions texts.
- **The extension contract:** `autobyteus-server-ts/docs/modules/extensions.md`.

Return your result to the Solution Designer, the run that delegated this, with the paths to your specification and reference.

# Data Contract: Voice Input providers and the AutoByteus Transcription Server (autobyteus-853)

- **Status:** Validated, 29 of 29 scenarios (2026-12-16). The results and findings are in [§8](#8-validation).
  - SR-005 (2026-12-16, ARCH-REV-001 and the UI review) adds C-4's `server-stopped` and `enter-server` rows, the recovery note and the in-flight note. Voice Input logic only; implementation tests verify them.
  - SR-004 (2026-12-16, the Product Team's consistency review) adds `status.state` and `status.reason` to the page's View, fixes the messages' wording ("transcription server"), and adds three `setProvider` rules (choosing the provider in use again, a saved key and another origin). These are Voice Input's own logic, with no new crossing; implementation tests verify them.
- **Basis:** requirements SR-004, approved (SR-005 changes no requirement).
- **Owners:**
  - **Voice Input**, the extension `voice-input` 2.0.0 in `AutoByteus/autobyteus-extensions`. It owns:
    - its settings (C-1) and its server record (C-1b);
    - its page data (C-5);
    - the request it sends (C-3, client side);
    - the carry-over of a 1.0.0 install (C-7).
  - **The AutoByteus Transcription Server**, the `serve-http` command of `AutoByteus/autobyteus-voice-runtime` 0.4.0 (a `release/0.4` line from `release/0.3`). It owns:
    - the start contract (C-2);
    - the HTTP contract it serves (C-3, server side).
  - **AutoByteus**, the node, owns nothing new. It reads the catalog entry (C-6) and Voice Input's `status()` and `transcribe` exactly as today.

## 0. The parties and what crosses between them

```
phone / desktop ──848 N-1/N-2 (unchanged)──► node ──server-part contract (unchanged: status, actions)──► Voice Input
Voice Input ──C-2 start, stdin, SIGTERM──► AutoByteus Transcription Server (this computer)
Voice Input ──C-3 HTTP──► the provider's endpoint: this computer's server, another computer's server, or a third-party endpoint
owner's page ──C-5 actions (owner only)──► Voice Input ──writes──► C-1 settings.json, C-1b installation.json
```

Nothing new crosses the 848 boundary. The node's routes, error codes and permissions are unchanged (F-5).

## C-1. Voice Input settings: `<ctx.dir>/settings.json`

- **Written by:** Voice Input only: its actions (C-5), and its `install` when it carries a 1.0.0 install over (C-7).
- **Read by:** Voice Input's `start`, `status`, `transcribe` and `getSettings`.
- **File mode:** 0600 (REQ-011). It is written whole, to a new file renamed over the old one.

```ts
type VoiceInputSettings = {
  language: "auto" | "en" | "zh";   // REQ-008. Sent with each recording by transcribe; shown by getSettings
  provider: Provider | null;        // null: not chosen yet (a fresh install). status → Not ready "Choose where recordings are transcribed."
};

type Provider =
  | {
      kind: "this-computer";        // the AutoByteus Transcription Server, prepared and started by Voice Input (REQ-003)
      sharing: Sharing | null;      // REQ-004. null: only this computer (127.0.0.1, a free port at each start, no key)
    }
  | {
      kind: "endpoint";             // any server speaking C-3: another computer's AutoByteus server, the user's own, a service
      url: string;                  // the base URL as saved (no trailing "/" or "/v1"). http only to loopback and private ranges (REQ-011)
      apiKey: string | null;        // sent as Authorization: Bearer; null when the endpoint needs none
      model: string | null;         // sent as the `model` form field when set; our server needs none, most services need one (F-3)
    };

type Sharing = {                    // other computers may use this computer's server
  port: number;                     // kept while sharing is on, because other computers saved this address. Read by start (C-2) and getSettings
  apiKey: string;                   // 32 random bytes, base64url. Read by start (C-2 environment) and by this computer's own requests (C-3)
};
```

**Invariants:**
- `this-computer` is accepted only on a platform with a server build: `darwin-arm64`, `darwin-x64`, `linux-x64`, `win32-x64`.
- With `sharing`, the server listens on every address and requires the key, from loopback too (S6f). Without it, the server listens on 127.0.0.1 only and has no key.
- The port and the key exist exactly while sharing is on: one record, so neither can be set without the other.
- Turning sharing off forgets both. Turning it on again creates a new port and key, so the old address stops working.
- "New key" replaces `sharing.apiKey` and restarts the server.
- A key leaves this file only to:
  - the server process's environment (C-2);
  - the `Authorization` header (C-3);
  - the owner's `revealApiKey` answer (C-5).
- A key is never in a log, a status message or a phone's answer.
- A later provider kind (REQ-015) is a new `kind` with its own fields. The existing kinds and their readers are unchanged.

**Lifecycle:**
- A fresh install writes no file.
- The first `setLanguage` or `setProvider` writes the whole object.
- Remove deletes it with `ctx.dir` (the existing extension Remove).

**Examples:**

```json
{ "language": "auto", "provider": null }
{ "language": "zh", "provider": { "kind": "this-computer", "sharing": null } }
{ "language": "auto", "provider": { "kind": "this-computer", "sharing": { "port": 50817, "apiKey": "q3J…w8" } } }
{ "language": "en", "provider": { "kind": "endpoint", "url": "http://100.88.12.7:50817", "apiKey": "q3J…w8", "model": null } }
{ "language": "auto", "provider": { "kind": "endpoint", "url": "https://api.openai.com", "apiKey": "sk-…", "model": "gpt-4o-mini-transcribe" } }
{ "language": "auto", "provider": { "kind": "endpoint", "url": "http://192.168.1.20:8000", "apiKey": null, "model": "Systran/faster-whisper-small" } }
```

## C-1b. This computer's server: `<ctx.dir>/installation.json`, `runtime/`, `models/`

The 1.0.0 layout is kept: same folders, same record, with only the record's values updated.

```ts
type Installation = {
  runtimeVersion: string;           // "0.4.0": the voice runtime release whose files are in runtime/
  backendKind: "mlx" | "faster-whisper";
  entrypoint: string;               // "bin/voice-input-worker" (".cmd" on Windows), relative to runtime/
  modelId: string;                  // "whisper-small-mlx" or "faster-whisper-small": the folder in models/
};
```

- **Written by:** Voice Input's server preparation, after the runtime files are unpacked and the model is prepared. Written last.
- **Read by:** `start` (C-2), `status`, and `getSettings` (the runtime version and model shown to the owner).
- **The prepared environment** is `runtime/.venv`, made by the runtime's launcher on its first run and reused while `.venv/.bootstrap-complete` exists. Preparation unpacks new runtime files over `runtime/` and never deletes `.venv`.
- **Sizes on darwin-arm64:** the runtime files ~4.5 KB, `.venv` ~1.3 GB, the model 459 MB (investigation notes).
- **Lifecycle:**
  - created when the owner first chooses `this-computer`;
  - kept when the owner chooses an endpoint (choosing this computer again needs no download);
  - deleted by Remove.

## C-2. Starting this computer's server

Voice Input starts the server when the provider is `this-computer` and Voice Input is on. It stops the server on:
- Off;
- Update;
- Remove;
- a change of provider, sharing or key;
- the node stopping.

```
<ctx.dir>/runtime/<entrypoint> serve-http \
    --backend mlx|faster-whisper --model-path <ctx.dir>/models/<modelId> \
    --host 127.0.0.1|0.0.0.0 --port <sharing.port, or 0>
environment: AUTOBYTEUS_TRANSCRIPTION_API_KEY=<sharing.apiKey>   (only with sharing; never on the command line, which other users can read)
stdin: a pipe Voice Input keeps open
```

- **stdout:** exactly one line, written after the model has loaded and one warm-up transcription has run: `{"type":"listening","port":<port>}`. Voice Input reads the port from it. With `--port 0` it is a free port, and when sharing has just been turned on, that port is saved to `sharing.port`.
- **A start that fails** writes no `listening` line, writes its reason as one stderr line, and exits with code 1, as `serve` does. Example: `Voice Input worker could not start the transcription server: port 50817 is in use by another program.`
- **stderr:**
  - one metadata line per request from another address: `{"type":"request","at","from","seconds","outcome"}`. It never carries audio or text (REQ-009). `outcome` is one of `ok`, `refused-key`, `too-large`, `unsupported-audio`, `busy` or `failed`;
  - diagnostics.
- **Stop:**
  - SIGTERM: the server closes its listener and exits;
  - when stdin closes (the node ended, even when killed), the server exits too, so no orphan keeps the port and the key (S15).
- **Memory:** after 30 minutes without a request, the server releases the model's memory and keeps listening. The next request loads the model first, which takes seconds. This keeps 1.0.0's idle rule, which stopped the worker after 30 minutes, while other computers can still reach the server.
- **The runtime's add-only protocol rule:** `serve` and `prepare` keep their 0.3 behavior unchanged; `serve-http` is added beside them.

### C-2b. The preparation (`prepare`, runtime 0.4.0, add-only; SR-005, AR-004)

- Voice Input runs `runtime/<entrypoint> prepare --backend <kind> --model-path <ctx.dir>/models/<id> --lock-file <ctx.dir>/prepare.lock` with stdin a pipe.
- The launcher runs it under `prepare_guard.py`, which holds an exclusive OS file lock on the lock file for the whole run. A guard that finds the lock held writes one stderr line `{"type":"waiting-for-lock"}` and waits.
- When stdin closes, the guard ends its children and exits. Exit 0 means prepared; any other exit writes the reason as the last stderr line.
- 0.3.2's `prepare` (without `--lock-file`) is unchanged for an un-updated 1.0.0.

## C-3. The transcription HTTP contract (the standard API's common subset)

**Request:** `POST <url>/v1/audio/transcriptions`, `multipart/form-data`:

| Field | Required | Meaning | Who reads it |
| --- | --- | --- | --- |
| `file` | yes | One WAV recording, **16 kHz mono PCM16**, as Voice Input always sends it. The desktop's 48 kHz recording is resampled first: 10 minutes is about 19.2 MB, within 25 MB (REQ-006). | the server |
| `model` | only when C-1 `model` is set | the endpoint's model id | third-party servers; ours ignores it |
| `language` | only for `en` and `zh` (`auto` sends none) | ISO-639-1 | the server |
| `response_format` | always `json` | | the server |

Header `Authorization: Bearer <key>` when C-1 has a key: `endpoint.apiKey`, or this computer's `sharing.apiKey`.

**Voice Input's own limit (F-2):**
- Voice Input never sends a WAV over 25 MB (25 × 1024 × 1024 bytes), the limit the standard API's services use.
- Over it, Voice Input fails with the `too-large` cause without sending.
- Why it checks first: a server that refuses an oversized upload before reading it closes the connection, and the client would otherwise see "cannot be reached".

**Answer `200`:** `{"text": string, "language"?: string}`.
- `language` is optional. Ours sends the detected code; OpenAI's `json` answer has none.
- Voice Input maps the answer to the 848 result: `{text: text.trim(), noSpeech: text.trim() === "", detectedLanguage: language ?? null}`.
- Our server answers `text: ""` when its worker finds no speech.

**Errors:** `{"error": {"message": string, "type"?: string, "code"?: string}}`.
- Voice Input fails `transcribe` with an `Error` whose message names the cause.
- AutoByteus answers every error a server part throws with `ACTION_FAILED` and that message (`extension-manager.ts:218-223`, unchanged; F-5).
- The desktop shows the message (`voiceInputStore.ts:259-260`). The phone app 1.5.18 shows its own "Voice transcription failed" (`voiceInputStore.ts:55-61`; REQ-007, REQ-014).

| Endpoint answer | Cause (inside Voice Input) | Message | Also |
| --- | --- | --- | --- |
| no connection, timeout | `unreachable` | "The transcription server at <host> cannot be reached." | status turns Not ready with this message |
| 401, 403 | `key-refused` | "The transcription server refused the key." | status turns Not ready with this message |
| 413, or the WAV is over 25 MB before sending | `too-large` | "The recording is too long for the transcription server." | |
| 429, 503 | `busy` | "The transcription server is busy: try again." | |
| 400, 404, 5xx, any other | `failed` | the endpoint's `error.message`, or "The transcription server failed (HTTP <n>)." | |

**The readiness check:** `GET <url>/v1/models` with the same header, bounded at 3 s (QR-003).

| Answer | Result |
| --- | --- |
| `200` | ready: "Recordings go to <host>." |
| `404` | ready: the endpoint has no model list, but it answered |
| `401`, `403` | Not ready: "The transcription server refused the key." |
| no answer | Not ready: "The transcription server at <host> cannot be reached." |
| anything else | Not ready: "The transcription server answered HTTP <n>." |

Ours answers `{"object":"list","data":[{"id":"<modelId>","object":"model"}]}`.

**Our server's own limits:**
- The body is at most 25 MB. Over it, the server answers 413 from the announced `Content-Length`, without reading the body.
- The `file` must be a 16 kHz mono PCM16 WAV, else 400. The server decodes it itself and needs no `ffmpeg` (F-1).
- One transcription at a time; the others wait in order. A request that would make more than 4 wait gets 503.
- With a key, a request without the right key gets 401.
- A `language` other than `en` or `zh` is treated as auto.
- A recording is kept only in a temporary file deleted when its request ends. Audio and text are never logged.

## C-4. Voice Input → the node (the shapes are unchanged)

- `status(ctx)` → `{ready, message}`. It answers from what Voice Input already knows, within the node's 5 s bound.

  The answer and the page's `status` (C-5) come from one table. The node receives `{ready, message}`; the page also receives `state` and `reason`.

  | Provider and moment | `state` | `ready` | `reason` | `message` |
  | --- | --- | --- | --- | --- |
  | none chosen | `notReady` | false | `{code:"none-chosen"}` | "Choose where recordings are transcribed." |
  | none chosen, and this computer has no build (SR-005, F3) | `notReady` | false | `{code:"enter-server"}` | "Enter the address of a transcription server." |
  | this computer, downloading or preparing | `gettingReady` | false | `{code:"preparing"}` | "Downloading the transcription server and speech model, about 1.8 GB. This happens once and takes a few minutes." |
  | this computer, preparation failed | `notReady` | false | `{code:"prepare-failed"}` | "The download did not finish: <the reason>." |
  | this computer, starting (also after a sharing change or a new key) | `gettingReady` | true | `{code:"loading"}` | "Getting ready: the speech model is loading." (1.0.0's rule: the first dictation waits for `listening`) |
  | this computer, listening | `ready` | true | `{code:"ready-here"}` | "Recordings are transcribed on this node." |
  | this computer, the sharing port is taken | `notReady` | false | `{code:"port-in-use", port}` | "The transcription server could not start: port <n> is in use by another program." |
  | this computer, any other start failure | `notReady` | false | `{code:"start-failed"}` | "The transcription server could not start: <its stderr line>." |
  | this computer, the server ended after `listening` and was restarted automatically less than 10 minutes ago (SR-005) | `notReady` | false | `{code:"server-stopped"}` | "The transcription server stopped: <its last stderr line>." |
  | endpoint, no check finished since it was saved | `gettingReady` | false | `{code:"checking", host}` | "Checking <host>…" |
  | endpoint, the last check passed | `ready` | true | `{code:"ready-server", host}` | "Recordings go to <host>." |
  | endpoint, unreachable | `notReady` | false | `{code:"unreachable", host}` | "The transcription server at <host> cannot be reached." |
  | endpoint, key refused | `notReady` | false | `{code:"key-refused"}` | "The transcription server refused the key." |
  | endpoint, any other answer | `notReady` | false | `{code:"server-answered", httpStatus}` | "The transcription server answered HTTP <n>." |

  - `<host>` is the URL's host and port as the owner typed them.
  - No message says "this computer": the node cannot know which window reads it. The page words `ready-here` itself (this computer, or the node's name) and drops the "Getting ready: " of `loading`, which its status word already says (UI spec revision 2).
  - Recovery for `prepare-failed`, `start-failed`, `port-in-use` and `server-stopped`: the page's Try again (`setProvider` this-computer while in use), or turning Voice Input off and on. An unexpected end is first restarted once automatically (status `loading`); only a second end within 10 minutes shows `server-stopped`. A `transcribe` while the server is stopped fails with the status message and does not start it.
  - Work in flight (a preparation, a start, a readiness check) belongs to the choice and the part life that started it; a stale result never changes status (design spec, Provider's in-flight rule, SR-005).
  - The page translates by `reason.code` with its fields; a code it does not know is shown as `message`. Codes are add-only.
  - A model the endpoint does not know is not detected here: `GET /v1/models` passes, and the first dictation fails with the endpoint's own message (S11d; REQ UC-001 at SR-004). A model list is not a reliable test: servers that load models on demand do not list them.

  The endpoint's check runs:
  - at `start`;
  - at a `status` when the last check is older than 30 s (one check at a time; the others wait for it);
  - after a transcription that failed as `unreachable` or `key-refused`.

  A successful transcription counts as a passed check.
- `isVoiceInputAvailable` (`voice-input-availability.ts:10-13`) is unchanged: installed, on and ready. So N-1 follows REQ-005 without a node change.
- `transcribe(ctx, {bytes})` → `{text, noSpeech, detectedLanguage}`, or a thrown `Error` (C-3). The shape is unchanged.

## C-5. The owner's page data (Voice Input actions, owner only, through `/rest/extensions/voice-input/actions/*`)

| Action | Input | Output | Notes |
| --- | --- | --- | --- |
| `getSettings` | none | `View` | |
| `setLanguage` | `{language}` | `View` | as today, with the new output |
| `setProvider` | `{kind:"this-computer"}` or `{kind:"endpoint", url, apiKey, model}` | `View` | See the steps below this table. |
| `setSharing` | `{on: boolean}` | `View` | only for `this-computer`. On: creates `sharing` (a new key, then the port from the restarted server's `listening` line). Off: deletes it. Restarts the server |
| `newApiKey` | none | `View` | only while sharing; restarts the server |
| `revealApiKey` | none | `{apiKey}` | the key of the provider in use: the sharing key, or the endpoint's saved key. The owner asks to see or copy it; the only output that carries a key |
| `transcribe` | WAV bytes | C-4 | unchanged |

**`setProvider` steps:**
- It checks C-1's invariants and the URL rule. A refusal is an `Error` with the reason: "Plain http is only for private network addresses: use https.", or "This node has no build of the transcription server." (loopback counts as private here)
- It trims the URL and removes a trailing `/` and `/v1`.
- It saves first, then returns. The preparation, the server start or the readiness check follows in the background, and the page polls `getSettings` (REQ-018: a saved choice is never switched by Voice Input).
- Choosing `this-computer` while it is already the provider keeps `sharing` (port and key). It is the page's Try again: it resumes a failed preparation, restarts a server that failed to start or stopped (`server-stopped`), and changes nothing while this computer is preparing, starting or listening (design spec, Provider's in-flight rule).
- Saving an endpoint always starts a readiness check at once, also when nothing changed. It is the page's Check again (the page sends the saved values with `apiKey` absent).
- With `apiKey` absent, the saved key is kept only when the new URL has the saved URL's origin (scheme, host, port). For another origin the key is cleared, so a key is never sent to an address it was not saved for (REQ-011). The page also sends `apiKey: null` in that case.

```ts
type View = {
  language: "auto" | "en" | "zh";
  provider: ProviderView | null;
  thisComputer: {
    available: boolean;             // this platform has a server build
    prepared: { runtimeVersion: string; modelId: string } | null;   // C-1b, present once the server was prepared
  };
  status: {                                                         // C-4's table; ready and message are the node's status(ctx)
    ready: boolean;
    state: "ready" | "gettingReady" | "notReady";
    reason: { code: string; host?: string; port?: number; httpStatus?: number };
    message: string;
  };
};
type ProviderView =
  | { kind: "this-computer"; sharing: { port: number; addresses: string[] } | null }   // addresses: http://<ip>:<port> per non-loopback IPv4 address
  | { kind: "endpoint"; url: string; hasApiKey: boolean; model: string | null };
```

**The page bridge's load message (SR-005, UI F1):** AutoByteus sends `{ locale, nodeName? }` once when the page loads (extension contract §5, which today sends `{ locale }`). `nodeName` is optional and present only in a window that does not show the desktop's own node: that node's name in Nodes, or the app's "this node" text when it has none. An optional field for every extension page; the contract version is unchanged. Voice Input's page says it wherever it would say "this computer".

The page never receives a key except from `revealApiKey`. Saving an endpoint with `apiKey: null` clears the key; to keep the saved key, the page sends `apiKey` absent (`undefined`).

## C-6. The catalog entry and package description: `voice-input` 2.0.0

```json
{
  "id": "voice-input",
  "name": "Voice Input",
  "version": "2.0.0",
  "contractVersion": 1,
  "offeredOn": "every-node",
  "platforms": ["darwin-arm64", "darwin-x64", "linux-x64", "linux-arm64", "win32-x64"],
  "description": "Dictate instead of typing. Speech becomes text on the node itself, or on a transcription server you choose. Transcribing on the node downloads about 1.8 GB once."
}
```

- Contract version 1 is enough: nothing new is asked of AutoByteus.
- An earlier AutoByteus (beta.3) reads 2.0.0 as an Update of Voice Input, offered on every node (`extension-manager.ts:106-108`; REQ-016).
- The description and its translations are the Product Team's copy; the line above is a placeholder.

## C-7. Existing data: a 1.0.0 install

- **Decision (Principle 4): `Migration Required`, small.**
  - Owner: Voice Input 2.0.0's `install(ctx)`, which runs at the owner's Update.
  - The node's own update changes nothing, and 1.0.0 keeps dictating until the owner updates Voice Input.
- **Why:**
  - 1.0.0's `settings.json` is `{language}` with no `provider`. A missing provider means "not chosen" (C-1), so reading it as "this computer" would be behavior decided by absence.
  - 1.0.0's runtime 0.3.2 has no `serve-http`.
- **What 1.0.0 left:** `installation.json` (runtime 0.3.x), `runtime/` with `.venv`, `models/<modelId>/`, `settings.json {language}`, and possibly `temp/` and `downloads/`.
- **Recognized by:** `installation.json` present, and `settings.json` absent or without a `provider` key. A 2.0.0 install always writes `provider` before it prepares a server, so this shape comes only from 1.0.0.
- **Steps in `install(ctx)`:**
  1. Download the runtime 0.4.0 bundle for this platform (a few KB), check its SHA-256, and unpack it over `runtime/`. Files are replaced; `.venv` and its stamp stay, so nothing is pip-installed again. The 0.4.0 requirements files must equal 0.3.2's, a constraint on the runtime change.
  2. Write `installation.json` with `runtimeVersion: "0.4.0"` (whole-file write and rename).
  3. Delete `temp/` and `downloads/`, which 2.0.0 does not use.
  4. Write `settings.json` as `{language: <kept, or "auto">, provider: {kind: "this-computer", sharing: null}}`, last, as a whole-file write and rename.
- **Interruption:**
  - The node's Update stops 1.0.0 before `install` and keeps the 1.0.0 package when `install` fails (`extension-manager.ts:444-464`).
  - After step 1 or 2, 1.0.0 still dictates. Its `readInstallation` needs only the entrypoint and the model, and the 0.4.0 worker's `serve` is unchanged.
  - Until step 4, the shape is still recognized, so the next Update repeats the steps; each is idempotent.
  - On/off (`state.json`) belongs to the node and is kept by Update.
- **The model is never downloaded again;** `models/` is not touched.

## 8. Validation

**Result: 29 of 29 scenarios pass** (2026-12-16). The first runs found two contract fixes (F-1, F-2). Reading the node then found a third (F-5), and the run was repeated after it.

**What ran:**
- **The server side:** `contract-validation/serve_http.py`, a prototype of `serve-http`. It is built on the real voice runtime 0.3.2 for darwin-arm64: the archive's SHA-256 checked, `prepare` run, with the real `voice_input_worker` module and the whisper-small-mlx model.
- **The client side:** `contract-validation/voice-input-provider-client.mjs`, a prototype of Voice Input's provider code: the URL rule, the resampling to 16 kHz, the readiness check, the request and the C-3 mapping.
- **A third-party endpoint:** OpenAI's real `/v1/audio/transcriptions` with `gpt-4o-mini-transcribe`, with the key from the test vault.
- **The audio:** synthesized speech (macOS `say`, English and Mandarin), silence and long recordings. No real recording was used.
- **The run:** under `env -i` with a minimal PATH (no Homebrew, so no `ffmpeg`) and a scratch HOME. The server ran on this Mac's loopback and LAN address.
- **The command:** `node run-scenarios.mjs <probe dir> <lan ip> <autobyteus-ts dist>`. The raw results are in `contract-validation/results.json`.

| ID | Contract part | Scenario | Result |
| --- | --- | --- | --- |
| S0 | C-2 | start writes one `listening` line after the model loaded and warmed up | pass, 1.3 to 3.2 s with the model on disk |
| S1a, S1b | C-3 | readiness on 127.0.0.1 without a key; English at 16 kHz, auto | pass; "Please schedule the design review for Thursday afternoon.", `en` |
| S2 | C-3 | the desktop's 48 kHz WAV, resampled by Voice Input | pass; 280 KB sent as 92 KB, same text |
| S3, S4 | C-3 | Mandarin with `language=zh`, and with auto | pass; "请帮我安排星期四下午的设计评审", `zh` both times |
| S5 | C-3, C-4 | silence | pass; `text:""` → `noSpeech:true` |
| S9a | C-3 (F-2) | 14 minutes at 16 kHz (26.9 MB) | pass; `too-large` without sending |
| S9b | C-3, server limits | an announced body over 25 MB | pass; 413 before the body is read |
| S14 | C-3, server limits | a 48 kHz WAV sent directly | pass; 400 "The recording must be a 16 kHz mono PCM16 WAV." |
| S10 | C-3, REQ-006 | a 7.5-minute desktop recording at 48 kHz | pass; 41 MB sent as 13.7 MB, transcribed in 26 to 31 s |
| S8 | C-3, server limits | six recordings at once | pass; five answered in order, one 503 → `busy` |
| S6a–S6e | C-1, C-2, C-3 | sharing on: the network address with the key, without a key, with a wrong key | pass; ready and text with the key; "refused the key" otherwise |
| S6f | C-1 invariant | with sharing, loopback needs the key too | pass; this computer's own Voice Input sends the key |
| S6g | C-2, REQ-009 | the request lines for another address | pass; `{type, at, from, seconds, outcome}` only, never text |
| S7a, S7b | C-3, QR-003 | the server gone | pass; "cannot be reached" within 2 ms; `unreachable` |
| S12 | C-1, REQ-011 | the URL rule | pass; http to loopback, the LAN, 100.64/10 and `localhost`; https anywhere; http to a public host refused |
| S15 | C-2 | Voice Input's stdin closes | pass; the server exits in 0.65 s |
| S13 | REQ-009 | the server's temporary folder after every scenario | pass; empty |
| S11a, S11b | C-3, readiness | OpenAI `/v1/models` with the key, and with a wrong key | pass; ready; "refused the key" |
| S11c | C-3 | OpenAI transcribes our 16 kHz WAV | pass; same text; no `language` in `json` → `detectedLanguage: null` |
| S11d | C-3 | OpenAI without a model | pass; `failed` with the endpoint's own message, "you must provide a model parameter" |
| S11e | C-3 | OpenAI, Mandarin with `language=zh` | pass; "请帮我安排星期四下午的设计评审。" |

**Findings, now in the contract:**
- **F-1. The server decodes the WAV itself.**
  - `mlx_whisper` decodes a file path by running the `ffmpeg` command (`mlx_whisper/audio.py:41-46`), and the voice runtime does not ship `ffmpeg`. The first run failed at start, during warm-up, with `FileNotFoundError: 'ffmpeg'`.
  - The runtime's own ticket autobyteus-655 already recorded this as its follow-up FU-001, never sent. Voice Input 1.0.0 dictates on Apple silicon only because the desktop passes the login shell's PATH, where Homebrew's `ffmpeg` usually is. This ticket's FU-001 carries it.
  - The fix: C-3 fixes the one format Voice Input sends. The server reads it with Python's `wave` module and answers 400 for anything else (S14).
- **F-2. Voice Input checks the 25 MB limit before sending.** A server that refuses an oversized upload before reading it closes the connection, and the client saw "cannot be reached" instead of the 413 (the first S9 failed that way).
- **F-3. Most services need `model`** (S11d). The endpoint's own message reaches the owner, so the contract is unchanged. The page should say that a service usually needs a model name (a Product Team note).
- **F-4. The common subset holds.** OpenAI accepts the same request our server does, and the mapping needs no provider-specific branch.
- **F-5. A server part cannot choose the error code clients see.**
  - The draft mapped causes to 848 codes (`NODE_UNREACHABLE`, `EXTENSION_BUSY`, `RECORDING_TOO_LONG`). But AutoByteus answers every error a server part throws with `ACTION_FAILED` and its message (`extension-manager.ts:218-223`).
  - `NODE_UNREACHABLE` is also the phone's own code for "the node cannot be reached" (`extensionActionClient.ts:20-26`), so it would have told the phone user to check the wrong connection.
  - The contract now names causes inside Voice Input and sends messages. The desktop shows them; the phone shows "Voice transcription failed"; and the settings show the reason. No node change is needed.
- **F-6. The server ends with its caller.** An HTTP server outlives a killed node unless something ends it. Like 1.0.0's worker, it now exits when Voice Input's stdin closes (S15).

**Not validated here, and why:**
- **The faster-whisper backends** (darwin-x64, linux-x64, win32-x64). This Mac has no such build. The server is the same Python with the existing faster-whisper backend, which decodes WAV through PyAV and needs no `ffmpeg` command. API/E2E runs the real linux-x64 build in a container.
- **A Docker node reaching this Mac's server** (ASM-001). Not run, so as not to touch the founder's Docker VM. S6 covers the same request from this Mac's LAN address, and API/E2E runs it with its own container.
- **Local third-party servers** (Speaches, LocalAI, whisper.cpp). They implement the same endpoint, and OpenAI's own service stands in for them here. API/E2E runs one of them in a container (AC-015).
- **Idle memory release and the carry-over (C-7)** are runtime and extension behavior with no new contract shape. They are covered by AC-012 and the design's tests.

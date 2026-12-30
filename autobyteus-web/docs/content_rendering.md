# File Content Rendering

This document describes how file content is rendered in the AutoByteus frontend, including the architecture of the content viewer and details on specific renderers like Markdown and Mermaid.

## Overview

The **FileContentViewer** component is responsible for displaying the content of files selected in the File Explorer. It provides a multi-tab interface, supports various file types, and allows for editing (for text/code files) or previewing (for rich media).

## Architecture

The rendering system follows a strategy pattern where the file extension determines the specific viewer component to use.

```mermaid
flowchart TD
    FileContentViewer[FileContentViewer.vue]

    subgraph "Viewers"
        MonacoEditor[MonacoEditor.vue]
        ImageViewer[ImageViewer.vue]
        VideoPlayer[VideoPlayer.vue]
        AudioPlayer[AudioPlayer.vue]
        PdfViewer[PdfViewer.vue]
        ExcelViewer[ExcelViewer.vue]
        MarkdownPreviewer[MarkdownPreviewer.vue]
        HtmlPreviewer[HtmlPreviewer.vue]
    end

    subgraph "Markdown Rendering"
        MarkdownRenderer[MarkdownRenderer.vue]
        MermaidDiagram[MermaidDiagram.vue]
        MermaidDiagramViewer[MermaidDiagramViewer.vue]
    end

    FileContentViewer -->|Code/Text| MonacoEditor
    FileContentViewer -->|Images| ImageViewer
    FileContentViewer -->|Video| VideoPlayer
    FileContentViewer -->|Audio| AudioPlayer
    FileContentViewer -->|PDF| PdfViewer
    FileContentViewer -->|Excel| ExcelViewer
    FileContentViewer -->|Markdown| MarkdownPreviewer
    FileContentViewer -->|HTML| HtmlPreviewer

    MarkdownPreviewer --> MarkdownRenderer
    MarkdownRenderer --> MermaidDiagram
    MermaidDiagram --> MermaidDiagramViewer
```

## Supported File Types

| Type      | Extensions                      | Viewer Component  |
| --------- | ------------------------------- | ----------------- |
| Text/Code | `.js`, `.py`, `.ts`, etc.       | MonacoEditor      |
| Image     | `.jpg`, `.jpeg`, `.png`, `.gif`, `.bmp`, `.webp`, `.svg` | ImageViewer       |
| Video     | `.mp4`, `.mov`, `.webm`         | VideoPlayer       |
| Audio     | `.mp3`, `.wav`, `.m4a`          | AudioPlayer       |
| PDF       | `.pdf`                          | PdfViewer         |
| Markdown  | `.md`, `.markdown`              | MarkdownPreviewer |
| HTML      | `.html`, `.htm`                 | HtmlPreviewer     |
| Excel     | `.xlsx`, `.xls`, `.xlsm`, `.csv` | ExcelViewer       |

`ExcelViewer` parses spreadsheets with SheetJS CE (the `xlsx` package, installed
from the integrity-pinned cdn.sheetjs.com tarball) and sanitises the generated
sheet HTML with DOMPurify down to table structure (`table`, rows, cells, `br`,
`colspan`/`rowspan`) before rendering. Hyperlinked cells show their text without
a link.

## Shared Read-Only Viewer Surfaces

`FileViewer.vue` is also reused outside the desktop file-explorer tabs for
read-only surfaces:

- `components/mobile/views/MobileFileViewer.vue` opens workspace files from the
  `/mobile` Files screen (⋮ → Files) full screen, with a 48 px bar (← and the
  name) and no Attach. It passes the `fileExplorerStore.openFilePreview(...)`
  state to `FileViewer` with `read-only=true`; text/Markdown/code, image, audio,
  video, PDF, CSV, and Excel families use the same protected workspace content
  routes as desktop. Mobile workspace HTML is shown as raw/read-only text rather
  than rich iframe preview.
- `components/workspace/collaboration/CollaborationMessageReferenceViewer.vue`
  opens a message's `referenceFiles` (Team, AgentOrg and standalone Messages)
  through the message-owned reference content route, with Raw/Preview for
  Markdown and HTML and an inline/maximized view. The phone's wrapper `components/mobile/views/MobileTeamReferenceViewer.vue`
  wraps `CollaborationMessageReferenceViewer` in a full-screen phone shell and
  disables rich HTML preview while preserving raw/Markdown and protected
  binary/object-URL preview paths.
- There is no task-delegation reference preview; the former
  `TeamTaskReferenceViewer.vue` and its task reference route are removed.

For Phone Access, protected REST resources must be loaded through the authorized
transport/object-URL helpers so the paired mobile bearer credential is attached.
Do not introduce unauthenticated static/iframe preview paths for protected
workspace or team-reference content without a separate security design.

### Event Monitor Absolute-Path Previews

The central Event Monitor can opt into a scoped filesystem-path action capability
through `MarkdownRenderer.vue`. This capability is intentionally not enabled for
generic conversation, file-preview, task, team-reference, or other Markdown
consumers. The Event Monitor feed passes typed action events through the segment
chain to `useEventMonitorFilePreview`; rendering a message never opens a panel or
checks filesystem state, and of the files a message names it reads only its
pictures ([Pictures In A Conversation](#pictures-in-a-conversation)).

The action policy recognizes POSIX and Windows drive-absolute paths in prose,
raw Markdown link destinations, inline code, and fenced code. Sentence
punctuation is excluded from prose candidates. Inline and fenced code remain
literal and copyable; any action affordance is adjacent to the code text. Raw
link destinations are retained before sanitization and resolved by a render-
scoped action ID, so browser-resolved `href` values are never treated as file
authorization. HTTP(S), relative paths, and ordinary non-Event-Monitor Markdown
behavior retain their existing handling.

The same Event Monitor-only capability recognizes valid `file:` URI tokens from
raw Markdown destinations without trusting the browser-resolved anchor URL.
Valid local URIs preserve their raw destination transiently for the activation
contract, while the rendered DOM contains only the render-scoped action ID and
display label. Empty-authority absolute URIs such as `file:///tmp/report.md`
can become actions; authorities, query strings, fragments, malformed escapes,
relative/empty paths, and unsupported file types remain inert. A valid URI may
still be unavailable: a path of a run on another node shows "This file is on
<node>, where this run runs." before Files, mobile, workspace, or filesystem
access.

Path recognition rejects incomplete or placeholder components such as `.`, `..`,
`...`, and the Unicode ellipsis `…` before action/type classification. Complete
dotted filenames such as `release...notes.md` remain eligible. This keeps
truncated examples source-faithful and inert without rejecting legitimate
filenames.

Supported Event Monitor actions render as compact inline native links rather
than bordered buttons. Generated links show the file's display label/basename;
authored Markdown link labels remain authored. The render-scoped action ID,
delegated click/Enter/Space activation, localized accessibility metadata, focus
visibility, and fenced-code copy/source boundaries remain unchanged. Fenced-code
actions are rendered beside, not inside, the copied code text.

On explicit click, Enter, or Space, the Event Monitor launcher requests the
existing `FileViewer` path with an
explicit `source: 'event-monitor'` and `readOnly: true` intent. Existing file
tabs are reused by the File Explorer store, and no artifact/reference row or
persisted record is created. `AgentEventMonitor` captures the local workspace
shell's reveal capability and, on the phone, the phone navigation
(`useMobileNavigation()`, as the `mobileNavigation` option; `null` elsewhere)
during setup and passes both into the lazy launcher. The launcher calls no
`inject`-based composable itself: it runs after setup, from an asynchronous
action handler, where `inject` returns nothing.
Once content or an ordinary file error settles, the shell selects Files
explicitly before mounting its tab host and reveals the fitting dock or its
responsive drawer from that same activation. No second Files-strip click is
required, and repeated activation does not close an open drawer. Desktop
previews preserve the center feed and selected member, wait for the shell's
render flush, then focus the active file tab only while the originating monitor,
selected context/source root, and node binding remain current. Existing drawer
focus/Escape/return handling is retained. On the phone, the file opens in the
open agent's folder (`activeWorkspaceTarget.workspaceRootPath`) on the Files
screen, full screen and without Attach controls. It is a history entry
(`useMobileNavigation`), so ← or Back closes it first. A path outside that
folder shows the localized unavailable state.

Native preview uses the selected execution's existing workspace ID even when
its metadata projection is missing. If its ID is also missing, metadata recovery
uses only that execution's exact source root; an unrelated launch/global
workspace is never substituted. Scope-recovery failure is ordinary preview
failure, not proof that the client is remote. The identity and shell ownership
contract is detailed in [Event Monitor Preview Requests](./file_explorer.md#event-monitor-preview-requests).

Runtime access remains environment-specific: an embedded node binding plus
trusted Electron local-file bridge may use the native boundary, while
browser/remote/mobile clients open a path inside the selected workspace as a
workspace-relative locator and any other absolute path as a **node file**, read
only, from the run's node (`GET /rest/node-files/content?path=`, autobyteus-436
and autobyteus-471). A remote-node Electron window must not use client-local
reads even if a bridge exists. A path of a run on another node shows "This file
is on <node>, where this run runs." and opens nothing.
`AgentEventMonitor` shows that status line (`filePreviewStatus`, a polite live
region) in its own block, so a read-only conversation (a finished run, the
phone's read-only run screen) shows the same text with no composer. The line clears when the shown run changes (`AgentEventMonitor` watches `effectiveRunId`, autobyteus-647 D-6): the monitor is reused across runs, and a message about one run's file does not stay on another.

For embedded Electron binary previews, the action path uses the shared
`local-file://local/<encoded-absolute-path>` codec and trusted default-session
protocol gate described in the Electron packaging documentation. The original
`file:` URI is never used as an authorization URL, persisted locator, DOM
attribute, artifact/reference record, or API request.

Action eligibility and File Explorer type routing share the pure
`utils/fileExplorer/fileTypePolicy.ts` policy. Supported text/code/Markdown/HTML
families (including `.lua`) and the established image, audio, video, PDF, CSV,
and Excel families may produce an Event Monitor action. The image family
includes `.svg` (case-insensitively); after classification, workspace, trusted
local, and Artifacts-tab content continues through its existing authorized
content boundary into `FileViewer` and the URL-based `ImageViewer` rather than
an SVG source or inline-DOM renderer. ZIP/DMG/PKG/application
bundles, archives, generic binaries, and unknown extensions remain literal
source-faithful content with no Files affordance, filesystem read, media URL,
workspace fetch, or panel switch. A supported-looking path that is missing,
unreadable, a directory, or otherwise invalid follows the normal localized
viewer failure state instead; type ineligibility and runtime failure are
separate outcomes.

The compact left navigation strip keeps the capability-gated Nodes entry and
`/nodes` route. In strip mode it renders the existing visible nodes-network SVG
shape directly, matching the expanded navigation icon instead of relying on an
unregistered icon name.

## Text And Code Wrapping

Text and code files open in `MonacoEditor.vue` with word wrap on (autobyteus-618), on the phone and on the desktop, so a long line never runs past the editor's edge. A wrapped row keeps the indentation of its line. The editor shows no line numbers, folding column or glyph margin: only a 6 px margin before the text, so the content takes the width (autobyteus-647 D-1; `lineNumbers: 'off'`, `folding: false`, `glyphMargin: false`, `lineDecorationsWidth: 6`). A caller's `options` override these defaults. For wrap, a caller's value still wins too: `wordWrap` as a prop or in `options`. With none, the editor's context-menu action "Toggle Word Wrap" turns wrap off and on again for that editor; the choice is not remembered between files. Editing, saving and highlighting do not depend on it. The one user of `MonacoEditor.vue` is `FileViewer`, so the Files tab, the phone Files screen and the reference and artifact viewers share the default.

## Highlighted File Types

The file viewer's language comes from one table, `utils/highlighting/languageDetector.ts` (`HIGHLIGHTED_FILE_TYPES`, autobyteus-642): a file matches by its whole name (`Dockerfile`) first, then by its extension, and a type that is not in the table opens as plain text. It highlights Python, TypeScript, JavaScript, Vue and HTML, PHP, Ruby, CSS, JSON and Markdown, and YAML (`yaml`, `yml`), TOML, shell (`sh`, `bash`, `zsh`), Go, Rust, Java, XML, INI and Dockerfile. The table names Monaco's languages, which has no TOML (its `ini` grammar is the closest) and no Vue (`html`). A message's code blocks use a different engine and vocabulary: PrismJS, by the fence's own language name (`services/highlightService.ts` registers the grammars; it adds `rs` for `rust` and `zsh` for `bash`, and Prism's own `yml`, `sh`, `shell` and `dockerfile`), so a new language needs its Monaco name in the table for the file viewer and its Prism grammar in the service for chat. No component outside these two readers maps a file type to a language: `FileDisplay.vue`, which once did, was mounted nowhere and was removed.

## PDF Worker

`PdfViewer.vue` loads every PDF through one shared pdf.js worker (autobyteus-647 D-5, DEC-002): `utils/pdf/sharedPdfWorker.ts` makes one inline module worker (a Vite `?worker&inline` import of `pdfjs-dist`'s worker script, its blob created once, so it also works in the packaged `file://` window) and one pdf.js `PDFWorker` wrapper on it, and each document is loaded as `{ url, worker }`. A loading task given a worker does not own it, so closing one PDF cannot destroy the worker the next one needs, and opening PDFs repeatedly creates no new worker blob (one `text/javascript` blob per session; before, one per document). The viewer imports `vue-pdf-embed/dist/index.essential.mjs`, whose own bundled pdf.js (4.10.38) is the one whose classes `getDocument` accepts, so `pdfjs-dist` is a direct dependency of the web at that same version (`autobyteus-web/package.json`; a different version would add a second pdf.js copy), and the wrapper is built from the essential build's `PDFWorker` on `globalThis.pdfjsLib`, not from `pdfjs-dist`'s. `GlobalWorkerOptions` stays unset, so a document loaded without the shared worker fails loudly instead of taking one over. A library upgrade that stops putting `PDFWorker` on `globalThis.pdfjsLib` fails with `PdfJsWorkerUnavailableError`.

## App-Wide Readability / Display Settings

File explorer and artifact viewers intentionally follow the shared **Settings -> Display -> App font size** preference instead of maintaining a separate viewer-only font control.

- Markdown/text preview surfaces inherit the root app font scaling.
- Markdown code blocks are kept on root-scale-compatible sizing so prose and code grow together.
- `MonacoEditor.vue` consumes the shared resolved editor metrics from `appFontSizeStore` because Monaco does not inherit CSS font sizing automatically.
- This keeps file explorer viewing and artifact viewing aligned with the same app-wide accessibility setting.
- On the phone page (`/mobile`) the same owner, `appFontSizeStore`, takes the phone's **Text size** step (Standard, Large or Largest, chosen under **Text size** in the run list's menu) as its source instead of the Display preset: the root size and the Monaco size (14 px × step/17, rounded) follow the step, and the phone never reads **Settings -> Display**. The desktop never reads the phone step. See [Phone Access](./remote_access.md).

## Markdown Rendering

Markdown files are rendered using `MarkdownRenderer.vue`, which uses `markdown-it` for parsing. The parsing logic is encapsulated in `useMarkdownSegments.ts`. The markdown typographer is off (autobyteus-654 L8): text an agent or a person wrote reads exactly as written, so `(c)` stays `(c)`, `--` stays `--` and straight quotes stay straight, in messages, code-like text and file previews.

The rendered HTML is sanitized with DOMPurify (`sanitize(html, opts)` in
`useMarkdownSegments.ts`, its only call). `autobyteus-web/package.json` pins
`dompurify` exactly at `3.4.7`. Versions 3.4.8 and later read tag names through
the `Node.prototype.nodeName` getter, which happy-dom (the `test:nuxt` DOM)
returns as `""`, so headings disappear in the web tests. The app itself
(Chromium/Electron) works with newer versions. Lift the pin only together with a
test DOM that returns `nodeName`, and rerun `test:nuxt`.

### Conversation Progressive Rich Rendering

Conversation text and reasoning use one rich presentation path for active,
completed, historical, and hydrated content. The server WebSocket egress shapes
`SEGMENT_CONTENT` cadence, and the frontend applies each shaped revision
immediately without adding another scheduler or presentation timer:

- `AIMessage.vue` dispatches each typed segment without deriving a separate
  presentation-completion state.
- `TextSegment.vue` delegates the current accumulated text directly to the
  reactive `MarkdownRenderer.vue` on every shaped revision.
- `ThinkSegment.vue` remains collapsed by default. While its disclosure is
  expanded, current accumulated reasoning is rendered and revised through the
  same `MarkdownRenderer.vue` path.
- Completed and historical/hydrated content continues through that same rich
  owner, so there is no completion-selected renderer switch or temporary plain
  presentation format.

Stream-segment completion metadata remains authoritative for lifecycle,
terminalization, and Event Monitor behavior. `SEGMENT_END` and supported
message-terminal paths still finalize open segments, but that state no longer
selects text or reasoning presentation.

The **Thinking** disclosure exists only when the backend/provider emits an
identified reasoning segment for that turn. A model or individual response that
emits text without reasoning intentionally has no disclosure; absence alone
does not show that the frontend dropped reasoning. When reasoning is emitted,
standalone and team-member streams route it through the same progressive-rich
`ThinkSegment.vue` presentation boundary.

For native AutoByteus runs, a non-empty completed reasoning value is persisted
as its own replay-authoritative `reasoning` raw trace before the ordinary
assistant trace, with the same turn/source identity. Standalone and team
GraphQL history projection can therefore recreate the completed Thinking
segment after run reopen, hard reload, or member reselection. Raw traces written
before this persistence contract was introduced are not backfilled or
heuristically reconstructed, so an older affected turn can remain without a
historical Thinking disclosure.

Each visible shaped revision runs the existing Markdown parsing, sanitization,
syntax-highlighting, math, Mermaid, managed-image, link, and enabled file-action
pipeline. Server-owned cadence bounds normal update frequency, but a very large
or feature-heavy accumulated revision can still be expensive. Background and
unfocused streams now avoid unrelated renderer work through exact repeated-
status suppression, explicit Event Monitor/navigation mutation effects, and a
cached run-history projection; the selected stream still renders each shaped
revision progressively through this same rich path. This does not introduce a
Markdown parsing worker or transcript virtualization, so higher-scale parsing
remains a separate optimization. See
[Agent Execution Architecture](./agent_execution_architecture.md) for the
transport and completion ownership boundaries.

### Features

- **Standard Markdown**: CommonMark compliant.
- **Syntax Highlighting**: Uses PrismJS for code blocks.
- **Math Support**: Uses KaTeX for explicit LaTeX equations (`$...$`, `$$...$$`, `\(...\)`, `\[...\]`, and `math` fences). The renderer does not infer inline math from ordinary prose or file paths.
- **Mermaid Diagrams**: Native support for Mermaid diagrams.
- **Heading links**: a Contents list's `[Section](#section)` scrolls to that heading (below).
- **Wrapping**: long lines in fenced code, and long paths, URLs and words in inline text, wrap to the width; wide tables and display equations scroll inside their own box (below).

### Long Lines And Wide Content

Rendered Markdown never needs a sideways scroll of the whole message or document (autobyteus-23). The rules live
in `MarkdownRenderer.vue`'s stylesheet, so every surface that shows rendered Markdown (conversation segments, the
Messages panel, every Markdown file preview on desktop and phone) behaves the same; a surface does not style
`.markdown-body pre` itself.

- **Inline text (autobyteus-24):** `.markdown-body` sets `overflow-wrap: break-word`, inherited by inline code,
  links (file-action links and linkified URLs included), prose, headings and list items. A path, URL or word longer
  than the line breaks inside it; text with spaces or hyphens still breaks there. Table cells inherit the same rule,
  which does not shrink a table, so a wide table keeps scrolling in its box. Inline code's hidden backticks
  (typography `code::before`/`code::after` in `tailwind.config.js`) are `content: none`, not an empty string: an
  empty generated box let the code's end padding hang a few pixels past the line. Copying wrapped text gives the
  original text.
- **Fenced code, with or without a language:** `pre` and `pre > code` use `white-space: pre-wrap` and
  `overflow-wrap: anywhere`. Long lines wrap to the block's width; a run with no break opportunity (a long URL or
  token) breaks where needed. Every original line still starts on a new line with its own leading spaces and tabs;
  a wrapped continuation starts at the block's left edge (no hanging indent). Highlighting is unchanged.
- **Copying:** a soft wrap adds no character, so selecting and copying a block gives exactly its original text.
  The Files tab's Edit view (Monaco) still shows a Markdown file's raw, unwrapped source.
- **Tables:** `utils/markdownItScrollableTables.ts` (a markdown-it plugin on the HTML renderer in
  `useMarkdownSegments.ts`) puts each table in `<div class="markdown-table-scroll">`. A table that fits looks as
  before; one that is still wider than the box after its cells wrap scrolls sideways inside that box.
- **Display math:** `.katex-display` (`$$…$$`, `\[…\]`, `math` fences) scrolls sideways inside its own box, as
  KaTeX cannot wrap an equation. It clips vertically, with `0.5em` of vertical padding so tall glyphs (big
  delimiters, matrices, limits) stay inside the clip.

### Heading Links

A `#section` link scrolls within its own rendered document, as on GitHub (autobyteus-480). This holds in conversations, the Files panel, the Skills page preview and the phone viewer.

- **Heading ids (`useMarkdownSegments`, `utils/markdownHeadingAnchors.ts`):**
  - After parsing, each heading gets `id="user-content-<slug>"`.
  - The slug follows GitHub's rule (`githubHeadingSlug`): lowercase, characters other than letters, marks, numbers, connector punctuation, spaces and hyphens removed, then each space a hyphen.
  - A repeated heading is numbered `-1`, `-2`, … by a per-document slugger.
  - The `user-content-` prefix keeps the ids clear of the app's own element ids and of DOM-property names, and DOMPurify keeps them.
  - The slug is a small own function, not a library, so no dependency or lockfile change was needed.
- **Clicks (`MarkdownRenderer.handleLinkClick`, also on Enter):**
  - A `#anchor` is decoded and looked up only inside this renderer's root element, so two messages with the same headings never scroll to each other. The heading is brought to the top of its scroll container.
  - The URL does not change: the app's hash router would read `#section` as a route.
  - A missing anchor does nothing.
  - A link with no scheme (`other.md`, `other.md#x`, `/x.md`, `./x.md`) never opens a 404. The renderer emits `relative-link` with the raw href and opens nothing itself; a parent that knows the document's place may open it. The Markdown preview of a workspace file does (see [Workspace-Relative Links](#workspace-relative-links)); every other Markdown surface (chat messages, node files) does nothing.
  - These rules run before the external-link rule. External `http(s)` links still open once in a new tab, `mailto:` is left to the browser, and file actions keep their own handling.

### Workspace-Relative Links

In the Files panel's Markdown preview of a workspace file (the Skills page, workspaces and the read-only semantic memory
view), clicking a relative link opens the file it names as a preview tab of the same workspace
(`MarkdownPreviewer.openRelativeLink` calls the file explorer store's `openFilePreview`; autobyteus-576). A read-only
workspace stays read-only: the tab is a preview. `resolveWorkspaceRelativeReference`
(`utils/fileExplorer/workspaceResourceUrl.ts`) is the one rule for a relative reference, shared with images: the
`#fragment` and `?query` are not part of the file, each segment is URL-decoded, and the result is resolved against the
document's folder with POSIX rules.

- A root-absolute link (`/x.md`), a link that leaves the workspace root, a malformed path, and any link in a preview
  that is not a workspace file (a node file) open nothing.
- A link to a missing file opens its tab, which shows the viewer's message for a file it cannot read.
- `#heading`, external and `mailto:` links behave as above.

### Workspace-Relative Images

Markdown opened from the workspace file explorer carries an explicit workspace
identity and document path into `MarkdownPreviewer.vue`. That adapter resolves
relative image sources against the Markdown document's containing directory, so
forms such as `image.png`, `./assets/image.png`, and an in-workspace
`../images/image.png` use the selected workspace content route. Paths with
spaces or percent-encoded segments are decoded once and encoded once when the
route is built.

Resolution is intentionally opt-in:

- `MarkdownRenderer.vue` remains generic and never guesses the active
  workspace. Task, team-reference, and other Markdown surfaces without an
  explicit file resource context retain browser/sanitizer-owned behavior. A
  conversation has its own rule
  ([Pictures In A Conversation](#pictures-in-a-conversation)).
- HTTP(S), protocol-relative, root-relative, `data:`, `blob:`, `file:`, and
  other scheme-bearing image sources are not rewritten as workspace files.
- Malformed relative paths, encoded path separators, and relative paths that
  escape above the workspace root are left without a fetchable image source.
  The surrounding document and image alt text remain renderable.

Workspace image tokens are rendered without an initial `src`, sanitized, and
then bound to their managed resource URL. Desktop previews can use the protected
workspace content URL directly. With an active Phone Access credential, the
authorized-resource helper (`useAuthorizedObjectUrlMap`) fetches the images with
the captured bearer credential, one after another in document order, and
publishes each as an object URL as soon as it is there. A change to the Markdown
content, document path, workspace, or bound node reads only the resource URLs it
adds: an image whose resource URL is unchanged stays shown and is not read
again. A changed credential reads them all again. Stale requests cannot rebind
an image, and obsolete object URLs are revoked. An image is loaded off the page
first (`useLoadedImages`) and put in when it is complete, so it has its full
height in the step that puts it in.

The server remains authoritative for containment. Workspace content paths are
resolved lexically below the selected workspace root, and absolute or sibling
prefix traversal candidates are rejected even if a client bypasses frontend
normalization. Existing symlink semantics are unchanged.

### Pictures In A Conversation

A message in a run's conversation can name a picture by its file path, as an
absolute path or a `file:` address (autobyteus-1002). That file is on the node
that runs the run, so `AgentEventMonitor` provides the rule for every message it
shows (`imageResourceResolver` of `RUN_VIEW_FILES_KEY`,
`resolveConversationImage`), on the desktop, in a browser and on the phone:

- **This window's node runs the run:** the picture is read through
  `GET /rest/node-files/content?path=`, the route file links use. On the phone the
  key goes in the request header, never in the address.
- **Another node runs the run:** nothing is read, because this node may hold a
  different file at that path. The message shows the browser's icon for a missing
  picture and the picture's name.
- **Every other address** (web, `data:`, `//host/…`, relative) stays as written.

On the phone the pictures of one message are read one after another in the
message's order, and each shows when it is complete. While an answer is still
being written, a picture that is already shown stays and is not read again. A
file that is missing or cannot be read shows the icon and the name, and the
pictures after it still load.

What a person sees does not move when a picture arrives. The feed gives its
messages `useKeepPlace`, which measures, puts the picture in and corrects the
feed's place in one step: at its latest message the feed stays there, and a
picture above the reader leaves their line where it is on the screen. A picture
on the screen or below it opens in place. iOS drops a correction made under a
finger and ends a glide at one, so a picture above the reader waits, showing its
name, until the page has been still for 150 ms, and one that arrives at the
latest message until the finger is up.

### HTML Preview Source Selection

`FileViewer.vue` forwards the file's optional `relativeResourceContext` to
`HtmlPreviewer.vue`. The HTML adapter chooses its iframe source from that
explicit resource identity; it must not infer workspace authority from a
global active-workspace store or from the file path alone.

- Workspace-relative HTML with `{ kind: "workspace", workspaceId }` uses the
  bound REST static route, with each path segment encoded:
  `/rest/workspaces/<workspaceId>/static/<relative-path>`.
- Local absolute HTML and HTML without workspace resource context use the
  already-loaded content in a managed `Blob` URL. The adapter does not send
  the host absolute path to a workspace route. Blob URLs are revoked when the
  source changes or the viewer unmounts.
- The iframe is sandboxed with `allow-scripts` only, for both source
  strategies, so the previewed page has an opaque origin: it cannot reach the
  app window, the preload API or app storage, and nodes refuse its requests.
  The workspace static route also sends
  `Content-Security-Policy: sandbox allow-scripts` on the files it serves.
  Mobile workspace HTML continues to use the raw, read-only mobile
  presentation described above rather than this rich iframe path.
- Previewed pages run inline and classic scripts and load stylesheets, images
  and CDN resources; relative module scripts, `fetch` of workspace files,
  workspace web fonts, Web Workers and browser storage are unavailable. The
  full contract is in
  [File Explorer: HTML Preview Resource Contract](./file_explorer.md#html-preview-resource-contract).

The backend static route remains the containment authority. An absolute path
or traversal candidate must not be converted into a workspace static URL or
used to bypass the workspace boundary; the server rejects such candidates
without returning the outside file payload. The Blob holds the content only
and has no base URL, so relative resources of local HTML do not resolve;
changing that behavior requires a separate trusted-resource design.

### Mermaid Support

AutoByteus supports rendering Mermaid diagrams directly within markdown files. This is handled by a custom client-side renderer that replaces the need for backend generation (like PlantUML).

**Usage:**

````markdown
```mermaid
graph TD;
    A-->B;
    A-->C;
    B-->D;
    C-->D;
```
````

**Implementation Details:**

1.  **Parsing**: `useMarkdownSegments.ts` detects code fences with the language `mermaid` or `mmd`.
2.  **Rendering**: The shared `MermaidDiagram.vue` component receives the diagram text. Its successful inline preview uses the available Markdown width without stretching beyond Mermaid's intrinsic maximum.
3.  **Service**: `mermaidService.ts` wraps the `mermaid` library to initialize settings (theme, security) and generate the SVG.
4.  **Inspection**: Every successful render provides one localized expand action as an absolute top-right overlay that reserves no diagram layout space. On hover-capable fine-pointer input it stays visually quiet at rest and appears when the preview is hovered or the control receives keyboard focus. On no-hover/coarse input, including a fine-primary device with any coarse secondary pointer, it stays visible with a touch-safe target. The action, or a primary click/tap on non-interactive diagram space, opens `MermaidDiagramViewer.vue` as a teleported modal. Loading and error states cannot open the viewer.

Mermaid failures are contained at the renderer boundary. `mermaidService.initialize()`
sets `suppressErrorRendering: true`, so a rejected parse/render returns to
`MermaidDiagram.vue` without Mermaid inserting its fallback error SVG into the
document body. The component renders the localized, app-owned error card inside
the Markdown segment; its `min-w-0`/`max-w-full`/horizontal containment and
wrapping rules keep long parser messages from widening the feed or workspace.
Error state cannot open the viewer, navigate, call backend/persistence paths, or
be fixed by hiding global body overflow. Repeated renders and unmounts continue
to use the existing generation invalidation, so stale failures and vendor nodes
cannot accumulate outside the component.

The viewer mounts the current live SVG only once, initially fits the complete
diagram to its canvas, and supports toolbar, keyboard, wheel/trackpad, pointer,
touch, and native-scroll interaction. Its persistent toolbar contains exactly
four uniform icon-only actions: zoom out, fit-to-view, zoom in, and close. The
fit action uses the inward-corners counterpart to the inline outward-corners
expand icon; localized names remain in `aria-label` and `title`, not visible
button text. Fine-pointer desktop uses compact square controls, while no-hover,
coarse/any-coarse, and narrow layouts retain uniform 44-pixel touch targets.
Zoom is clamped from the fitted overview through 4x; fit-to-view returns to the
overview and scroll origin. The modal traps focus, locks background scrolling,
closes through its close action, backdrop, or `Escape`, and returns focus to the
inline expand control. Controls remain reachable at narrow widths and increased
app/browser text sizes.

The viewer is also the top dialog when it is opened from Markdown inside an
already-maximized host such as an artifact or Files preview. Supported maximized
Markdown hosts use overlay tier `120`, while `MermaidDiagramViewer.vue` owns tier
`130`; changes to either side must preserve that ordering so the transferred SVG
and viewer controls remain visible and receive pointer input. Dismissal is
layer-scoped: close, backdrop, or the first `Escape` closes only the diagram,
restores its single live SVG and focus, and leaves the host's path, content,
Preview selection, and maximize state intact. The viewer consumes its handled
`Escape` before it can reach host-level listeners; a later, distinct `Escape`
may then dismiss the still-maximized host.

Mermaid links remain interactive rather than becoming expand or pan gestures.
HTTP(S) anchors, including SVG `xlink:href` forms, use the shared
`MarkdownRenderer.vue` external-link authority in both inline and expanded
views. Other link schemes retain their native/sanitized behavior. A source
change invalidates any open viewer and renders a fresh SVG, so stale diagram
content and viewport state are not retained.

The inline overlay remains in the successful-state tab order even when hidden
at fine-pointer rest. Focus reveals it immediately, reduced-motion preferences
remove decorative transition timing, and the capability fallback favors visible
usable chrome whenever a coarse pointer is available.

`MarkdownRenderer.vue` is reused by conversation, team/task, file-preview, and
other rich-text surfaces. Mermaid inspection therefore belongs at this shared
renderer boundary; consumers should not add diagram-specific modal state or
reuse the image/gallery modal, whose raster URL, copy, download, and gallery
contract is different.

This architecture ensures that diagram rendering is:

- **Fast**: Client-side only, no network requests to generate images.
- **Secure**: Uses `securityLevel: 'loose'` but runs in the browser sandbox (note: 'loose' allows HTML in labels).
- **Theme-aware**: Can adapt to the application's light/dark mode.

Focused unit/component coverage is colocated under
`components/conversation/segments/renderer/__tests__/`. The durable real-browser
probe starts its own temporary Nuxt route and Chrome session, then removes both:

```bash
pnpm test:e2e:diagram-zoom-viewer -- --output-dir test-results/diagram-zoom-viewer-$(date +%Y%m%dT%H%M%S)
```

The output directory must be new or empty: the probe refuses a non-empty one and exits without writing.

## Related Documentation

- **[File Explorer](./file_explorer.md)**: Files selected in the explorer are rendered using the logic described here.
- **[Agent Execution Architecture](./agent_execution_architecture.md)**: Agent responses (streamed text) are parsed and rendered using these components.

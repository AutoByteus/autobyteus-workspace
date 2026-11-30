## Many small fixes and polish

### What's fixed

- **Agents reading big files.** `read_file` now checks a text file's size first. A file larger than 2 MiB is not loaded whole: the agent is told to read it in parts with `start_line` and `end_line`, and one call returns at most 2 MiB and says where to continue. Windows line endings (`\r\n`) are kept exactly.
- **Long Team turns.** A Team still working no longer shows "Live updates could not recover automatically." while its stream is being recovered; the recovery waits for the turn to end. An in-app link to a Team member clicked while the Team recovers now focuses that member, and an invalid Team snapshot from the server makes the stream recover instead of being ignored.
- **A runtime switch to AutoByteus** shows one "Agent runtime changed" row in the reloaded conversation, as on the other runtimes, and no second row for the hand-over text the agent receives.
- **Files that change.** A file replaced by another of the same size within the same second now shows its new content in an open viewer, instead of the old copy.
- **A stopped Organization opens on the phone** (and in the desktop's history). Before, opening it failed with "AgentOrg status identity mismatch."
- **Stopped tool calls.** A tool call you stopped shows "Tool execution interrupted." as a neutral note, not as an error, on the phone and the desktop. Failed and denied tool cards use the same icons as the Activity panel.
- **Background tasks end with their run.** When a run goes Offline, its running background tasks end, whether or not the Activity panel is open.
- **Text reads as written.** The markdown typographer is off: `(c)` stays `(c)`, `--` stays `--` and straight quotes stay straight, in messages, code-like text and file previews.
- **Icons.** Icons that rendered blank (the upload spinner and the Clear icon in the context file area, among others) now show.
- **Language.** The Memory page's paging and raw-trace labels, and the descriptions of Server Settings, are translated to Chinese (the server's own text remains the fallback for a setting the app does not name).
- **A full disk** is named when a Project Task tool cannot save a file because the disk is full.
- **The phone.** A relative link in a markdown file opens the file in the phone's viewer; the message reference viewer shows its loading state from the first render instead of flashing an empty one.
- **Text size.** Small text on the desktop now scales with the Display size (Large and Extra large) instead of staying fixed in pixels; the default size looks the same.

### What's changed

- **The Nodes page** shows each node as a compact row: the collaboration switch and the delete icon sit together at the right end, lined up with the switches above, and the rows are shorter. Nothing else about nodes changes.

### Known problems, not fixed here

- An Organization started by a message from its own open view shows nothing live until you reopen it.
- At the smallest window with the largest text in Chinese, the add-node form on the Nodes page squeezes its address and name fields.

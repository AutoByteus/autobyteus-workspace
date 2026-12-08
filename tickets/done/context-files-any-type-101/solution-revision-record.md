# Solution Revision Record

| Revision ID | Trigger | Result | Artifacts |
| --- | --- | --- | --- |
| SR-001 | Task autobyteus-101, the PM's GO, the founder's words (2026-12-08) | The type list is removed from all three context-file paths. The stored name keeps its own extension; the type comes from the extension, else the declared type, else octet-stream. Serving protections are pinned by specs. Every runtime is checked for path delivery (native and Antigravity included). The web falls back to icon plus name. Medium / Low, direct | all |
| SR-002 | Implementation's question on REQ-005, design step 7 (2026-12-08) | Step 7's "open, reveal or download" left the desktop action open | Showable types open in the in-app viewer on desktop and browser (fixes the dead desktop click for PDF and text). Other types download, as the Task list does. The phone's Download extends to any type. No new IPC | design-spec (SR-002) |
| SR-003 | Implementation's question on SR-002 point 2 (2026-12-08) | The phone's Download for any type assumed a web-only change | Phone browser: Download for any type. Phone apps: no Download for types the native `saveFile` refuses (never a dead button). FU-001 to widen the apps' bridges (a native release) | design-spec (SR-003), follow-ups |

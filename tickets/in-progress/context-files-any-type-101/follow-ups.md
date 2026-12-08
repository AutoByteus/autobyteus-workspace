# Follow-ups

| ID | Found by | What is wrong, where | Evidence | Why outside this ticket | Urgent | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Implementation engineer / Solution Designer (SR-003), 2026-12-08 | The Android and iOS apps save only PDF and images: `autobyteus-android/.../web/ShellBridge.kt` `SAVE_FILE_EXTENSIONS`, `autobyteus-ios/AutoByteusMobile/Shell/ShellFileSaver.swift` `allowed`. Their viewer therefore can't offer Download for a `.zip` or a `.log` | The code lines named | Native changes in two packages plus an app release; this ticket ships web and server only | No | Widen both apps' `saveFile` to any plain file name (`application/octet-stream` for unknown types), with their bridge tests; then the web's phone viewer offers Download for any type in the apps as in a phone browser | |

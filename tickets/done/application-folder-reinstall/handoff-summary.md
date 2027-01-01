# autobyteus-162 · Installing an application folder again, and Reload of a folder that is gone

**What changed.**
- Installing a folder that is already installed asks "Replace …?". Replace takes the folder's current content and keeps settings, keys and data. Before, the application was removed.
- Reload of a package folder that is gone or unreadable is refused by name and changes nothing. Before, it could remove the application and delete its keys.
- Remove deletes the keys also when the node was started without the folder.
- A container test that failed inside a container passes there.

41 files outside the ticket folder, +508 −145 (16 source, 17 test, 7 documents, 1 generated).

**Route.** Small / Low, direct route after API/E2E. By the user's standing rule: architecture review and an independent code review (CRR-003, Pass on the merged tree).

**Proof.** API-REV-002 Pass, 95%, on the merged tree `2c1b144566`. All ten acceptance criteria proven; delivery verified them from the evidence. No user check needed, no accepted risk.

**Base.** The first delivery round stopped on a conflict and a compile break with autobyteus-1028's terminal install; implementation resolved both (IR-003). `personal` then moved by 20 commits (the phone composer fold and `1.5.24-beta.6`), which share no file with this change. Delivery merged them and ran the cheap gates, both typechecks included.

**Not tested on the merged code.** Real Claude and Codex, computers on Docker, the released-build upgrade suites, Windows, macOS, the packaged desktop app. The fresh-start Linux ARM64 build is from the first round; its clean-image smoke step needs Docker and was not run.

**Still open, older than this ticket.** While one linked application folder cannot be read, reloading or replacing another one fails (FU-004). The same application installed from another folder, a file or the list is still a second install (autobyteus-165).

**Release.** None: no tag, version, publication or deployment (task limit). [release-notes.md](release-notes.md) is ready for the next release.

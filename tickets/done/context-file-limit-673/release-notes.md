## Attach files of any size, from the desktop and the phone

(For the release that includes this change. User-facing. No user action is needed, so there is no "What you need to do" section.)

- **A context file has no size limit.** Documents, images, audio and video of any size attach to a message or a Project Task from the desktop app and from the phone, and an agent's `context_files` copy of a local file has no size limit either. The 25 MiB limit for documents and images and the 2 GiB limit for audio and video are gone, and so is the "file is too large" message. The node streams the file to its disk, so a very large file does not use much memory.
- **The limit settings are gone.** `AUTOBYTEUS_CONTEXT_FILE_OTHER_MAX_MB` and `AUTOBYTEUS_CONTEXT_FILE_AUDIO_VIDEO_MAX_MB` no longer exist: the node ignores them, whether they are set in the environment or saved in Settings. A saved value stays in Settings → Server Settings as an ordinary custom setting that you can remove.
- **A full disk says so.** When the node's disk has no room for a file, the composer and the Project Task editor show "The node has no free disk space for this file" (also in Chinese), and nothing is left behind. The node's disk is now the only bound on a file's size, and uploads share it with the node's own data (database, memory, runs).

### Good to know

- The limit on files an agent sends to another node (`AUTOBYTEUS_RECEIVED_FILE_MAX_MB`) and the 25 MiB limit on avatars and other media uploads are unchanged.
- A very large image, audio or video file is still not sent inside the model request: the agent gets its path and opens the file itself, as before.
- When an agent's tool copies a local file into a Task and the disk is full, the answer says the file "could not be copied" without naming the disk; the partial copy is removed.

# Follow-ups

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent (`Yes`/`No`) | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Solution Designer, investigation-notes.md | The native `read_file` tool (`autobyteus-ts/src/tools/file/read-file.ts:102-117`) reads a whole file into memory before deciding. A large binary (a big `.pptx`) is refused only after it is read, and a text file over about 512 MiB throws when converted to a string (a tool error, not a clear refusal) | Code read | The tool's existing behavior for any workspace file. The upload limit never bounded workspace files, and an agent gets an attachment's path either way | No | Make `read_file` stat first: refuse a file above a stated size with a clear message (and how to read part of it), and read line ranges of large text files without loading the whole file | |

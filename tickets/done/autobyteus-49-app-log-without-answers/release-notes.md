## Fixes

- AutoByteus no longer copies what an application shows you into that application's log file. Before, every answer an application gave, such as the text of a document you opened, was also written to the log and stayed there after you deleted it in the application. Logs written before this update keep what they hold; you can delete an application's old log file.
- A long answer with characters such as ü, é or 日 now arrives undamaged, and an answer is no longer lost when the application had just printed text without ending the line.

## Known gaps

- This change was not run on macOS or in the packaged desktop app. Every application backend now depends on an extra pipe to send its answers to AutoByteus.

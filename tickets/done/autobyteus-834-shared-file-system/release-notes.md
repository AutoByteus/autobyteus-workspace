## What you need to do
- If you have several computers or nodes paired, update all of them. Until both sides are updated, a message or task with attached files does not go between an updated one and one that is not.

## What's New
- Added **Shared File System**: share one folder of a Mac or Linux computer with your other computers. It appears there at the same path, `/Volumes/autobyteus-files/<name>`, so agents on all of them work in the same files, which stay on the computer that shares them. Install it under Settings → Extensions. Each computer asks for its administrator password once. Only your own computers can use a share.
- The chat's folder menu lists your shared folders and says why when one cannot be used. An agent that cannot start in a shared folder now tells you so in the chat.
- Good to know: writing many small files on a connected Mac is slower (500 small files take about 15 to 20 seconds). When two computers save the same file at the same moment, the last save wins. On a connected Mac, an edit begun less than a twentieth of a second after another computer's save can remove that save and leave a stray character in the file. If the sharing computer loses power, or its disk is pulled out without ejecting it, what was saved in the last second can be lost. Letter case follows the shared disk, so on a Mac `Readme.txt` and `README.txt` are one file.
- A folder on a network drive cannot be shared; share a folder on a disk of the computer itself.
- If you answer "Don't Allow" when macOS asks about network volumes, a connected folder shows "Not allowed by macOS". Allow it under System Settings → Privacy & Security → Files & Folders → AutoByteus and it goes on by itself. You can still disconnect, turn the extension off or remove it; on such a Mac that can take about 5 seconds, sometimes about 15.
- After you turn the extension off or remove it, an empty, locked folder of a connection can stay under `/Volumes/autobyteus-files`. Your files stay on the computer that shares them.

## Improvements
- A file in a shared folder that an agent sends to an agent on another of your computers arrives as that same file, not as a copy.
- The NFS Guide under Nodes is gone; Shared File System replaces the earlier NFS tool. That tool's published downloads stay available.

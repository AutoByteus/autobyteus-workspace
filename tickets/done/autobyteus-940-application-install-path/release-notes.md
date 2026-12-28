## What you need to do

- Update AutoByteus on your computer and on every node together. An older AutoByteus app connected to an updated node still shows the old file button, and installing with it fails.
- To install an application file that is on your computer on a node that runs on another machine or in a container, first copy the file there, then enter its path.
- On Windows, the app's own node runs in its own Linux: put the file in the `AutoByteus-Shared` folder in your user folder and enter `/home/vncuser/AutoByteus-Shared/<file name>`.

## What's New

- "Install from file or folder" on the Applications page takes one absolute path on the node: an application folder or a `.tar.gz` file.

## Improvements

- A path that cannot be installed now says why and stays in the field, so you can correct it.
- The window no longer has the file button or Browse….

# Release Notes: Computers on Linux

## New

- The Computer Engine extension now also runs on 64-bit Intel and AMD (x86_64) Linux computers with KVM. Install it in Settings → Extensions, and you and your agents can create computers on a Linux node, with or without AutoByteus, as on a Mac.
- Linux needs QEMU and access to KVM. Before downloading anything, Install says what is missing and how to add it. The download is about 0.90 GiB.
- On Linux, shared folders, kept computers and engine updates work as they do on a Mac.
- Linux on ARM is not supported yet.

## Improved

- Creating a computer with AutoByteus now tries again when the new computer cannot reach this node at first.
- When two of your nodes cannot pair because one cannot reach the other, the message now says why for each address it tried.

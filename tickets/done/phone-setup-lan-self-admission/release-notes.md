## Fixes

- Phone Setup's **Same Wi-Fi or LAN** way no longer says "This computer isn't on a Wi-Fi or LAN network" on a computer that is on Wi-Fi, when you have not yet allowed that network. The desktop's own node now accepts this computer's own check of its Wi-Fi address, so the way shows as ready and offers **Allow and show QR code**, and you can connect a phone over your home Wi-Fi for the first time. Other devices on a network you have not allowed are still refused until you allow it.

Checked on a build of this change on a Mac with Wi-Fi: the Phone Setup panel showed the way as ready with the network not allowed, and the node answered the check at the Wi-Fi and Tailscale addresses. A second device on the same Wi-Fi was not tried live; its refusal is covered by tests. Only macOS was measured.

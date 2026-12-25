## What's New
- Added **AutoByteus VPN**: run your own VPN between your computers and phones, with no other server software, no account and no administrator password. Install it under Settings → Extensions on a Mac or Linux computer that stays on, press Start, and open one UDP port on your router or cloud firewall. A domain name is optional. Uses WireGuard inside AutoByteus.
- Other computers join with a code and then find, control and pair with your nodes as usual. A computer without AutoByteus can use a WireGuard file.
- Add a phone with one scan: scan the QR code with the free WireGuard app, open AutoByteus on the phone and connect with one tap.
- A server without a window: on a Linux server with Docker, the launcher's `vpn` command starts the VPN and prints the codes you need.
- Good to know: all traffic between your devices goes through the computer that runs the VPN, so it must be on, and its upload speed is the limit. On a Mac whose firewall is on, macOS may ask once whether "autobyteus-vpn" may accept incoming connections; click Allow. AutoByteus on Windows can join this VPN but cannot run one yet.

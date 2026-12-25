# Review of the design (Product Team, commit 8662630c)

Reviewed 2026-12-24 by the Solution Designer. Looked at: all states in English at 1440 and 390, and the Chinese sheets a and d at 1440. In the running design: only Install and the page opening by itself; the extension's page itself could not be operated by script. Not looked at: Chinese sheets b and c, and Chinese at 390.

**Result: the main path is approved** (Install, Start, Add a computer, Join, Add a phone with one scan; D1 to D7, D9, D10). Seven points to change, then the final pictures.

## Points to change
1. **The port can be changed.** Under Address → Change, add "UDP port", filled with 51820. Reason: a home router can already send 51820 to another computer, and the app can't see that. In the "Open UDP port" note add one short line: already used on your router? Change the port. "Another program uses UDP port 51820" offers changing the port as well as trying again.
2. **Start is offered on a Docker node too** (replaces D8). Cloud servers commonly run our Docker node. The note there also says that the container must publish the UDP port. That the server works in Docker is still to be proven; if it does not, D8 comes back.
3. **A cloud server has no window.** Under Start, a link "On a cloud server?" shows one command to copy. Run there, it installs the extension, starts the VPN and prints a join code and an access code. The person pastes the join code under Join at home, then uses Control with the access code. The exact command comes from the architecture; use a placeholder.
4. **Address changed: nobody removes devices.** Each device row offers "New code" and keeps its name. A computer pastes the code under Join; a phone scans it. A row returns to normal when its device is back.
5. **Saving a new address, domain name or port with devices present.** Connected computers learn it by themselves. Phones, WireGuard files and computers that were not connected need a new code: name them after Save, with the same "New code" action.
6. **Right after Install nothing is wrong,** but amber "Not ready / Not set up yet" looks like a fault. Use a neutral look if the shared badge allows it, the same for every provider.
7. **At 390:** the "Open AutoByteus WireGuard VPN" button on the Nodes card overflows; "Connects throug…" is cut off in Connected phones.

## Answers to the 14 questions
1. Cloud start: point 3.
2. Refusing the switch of a remote node over the old network: yes, keep it.
3. Router that doesn't let home devices connect by the public address: the computer's join code also carries the local address, so joining at home works. A phone's code can hold one address only, so the mobile data hint stays.
4. New address or port: points 4 and 5.
5. Domain providers: those that use the common DynDNS update protocol: a short named list, plus "Other" with the provider's update address. Fields: user name and update password. The architecture fixes the list; use placeholders.
6. Phone app: yes, please design its first screen: finding the node on the VPN, connected, and falling back to today's scan. Recognition lasts 30 minutes from making the code, once. Aim: it connects by itself. Please also draw a variant with one tap, "Connect to Home Mac": the architecture may need it, so that the app can't connect to a stranger's computer that uses the same address. Other nodes still need their own code. Phone access switched off behaves as for the other ways in Phone Setup.
7. Used or expired: the code carries its expiry, so the joining computer can say "expired" by itself. "Used" is answered by the server until the code expires. A removed device gets silence, so D6 stays.
8. One code for join and control: no. Joining a network must not give control of a computer. The cloud command prints both codes.
9. Remove on the VPN page also revokes that phone on this node, and the question says so. Revoke in Phone Setup stays as today: it ends access to this node only.
10. Visible by default: yes. Being visible gives no access.
11. Docker: point 2.
12. Public address: the program asks an outside service for it. Say so in one line under Address → Change.
13. No public IPv4: keep the help text. Nothing more in this version.
14. WireGuard file: keep it, behind its link.

## Notes
- The four additions to the extension contract (open an app page, save a file, needs setup, warning text on Remove) are taken into the architecture; they are not yet accepted there.
- "No administrator password" is measured on macOS only, and "about 5 MB" is a placeholder. Both are checked before release.

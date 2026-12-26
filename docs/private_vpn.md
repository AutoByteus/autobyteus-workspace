# Your own VPN: AutoByteus VPN

AutoByteus VPN puts your computers and phones on one private network, so you can reach your nodes from anywhere. One of
your computers runs it; the others join it. It uses WireGuard inside AutoByteus: there is no other server software, no
account and no administrator password.

Use one private network per node: AutoByteus VPN, Tailscale or Your VPN. Turning one on turns the other off.

## Start the VPN

Choose a computer that stays on: a Mac, a Linux computer or a cloud server ([not Windows](#windows)). While it is off
or asleep, no device can connect.

1. Open **Settings → Extensions** on that node and install **AutoByteus VPN** (about 5 MB). Its settings open.
2. Press **Start**.
3. Open the UDP port the page names (51820 unless you change it):
   - **At home:** in your router, forward it to that computer. The page shows the computer's address on your network.
   - **On a cloud server:** allow it in your provider's firewall.
   - **A node in Docker:** publish it from the container, as `51820:51820/udp`.

If another computer behind the same router already uses the port, choose **Change the port**.

The first device that connects shows that the port is open. AutoByteus asks an outside service for your internet
address. Without a public IPv4 address from your internet provider, run the VPN on a cloud server.

On a Mac whose firewall is on, macOS may ask, when that first device connects, whether “autobyteus-vpn” may accept
incoming connections. Click **Allow**. macOS may ask again after an update of the extension.

### A server without a window

On a Linux server with Docker, one command does it:

```bash
autobyteus-docker vpn
```

It prints a join code for your own computer, the node's access code and the UDP port to allow. Your devices show the
server under that computer's name. `--port` chooses another port, and `--address` gives the public address or domain
name when the node cannot find it. See the launcher's commands in `autobyteus-server-ts/docker/README.md`.

## Windows

AutoByteus on Windows joins a VPN like any other computer, and phones on the VPN reach it. It does not offer to run one:
its node runs in WSL, where other devices usually cannot reach it. Start the VPN on a Mac, a Linux computer or a cloud
server, then join it from Windows.

A node in Docker on a Windows computer cannot tell where it runs, so it still offers **Start**. Do not run the VPN
there either: other devices may not reach it.

## Add a computer

1. On the computer that runs the VPN, open the extension's settings and choose **Add a computer**. Copy the code. It
   works once, for 30 minutes.
2. On the other computer, install AutoByteus VPN and paste the code under **Join a VPN you already started**.

A join code only adds a computer to the VPN. It does not let anyone control a node. To open a node from another computer,
use its access code. The **Nodes** page lists the computers of your VPN under **Found on your VPN**, with **Control** and
**Pair**.

**A computer without AutoByteus:** choose **No AutoByteus on that computer?**, name it and save the file. Import it in the
WireGuard app there, then delete the file: whoever has it can use your VPN.

## Add a phone

You need the free WireGuard app on the phone. Phones are added on the computer that runs the VPN; a computer that joined
shows only the AutoByteus code.

1. On the computer that runs the VPN, choose **Add a phone** in the extension's settings, or in **Nodes → Phone Setup**
   on the **AutoByteus VPN** tab.
2. In the WireGuard app, add a tunnel from the QR code on that page and switch it on. Another VPN on the phone turns off.
3. The page says when the phone is on your VPN. Now connect AutoByteus on the phone, one of these ways:
   - Choose **Next: connect AutoByteus** and scan the second code with AutoByteus. The button under it turns Phone Access
     on if it is off.
   - If Phone Access is on already, AutoByteus on the phone may show your computer by name. Tap **Connect**, only if it
     is your computer.

The WireGuard code works for one phone, within 30 minutes. A phone that never used its code does not stay in the list.
Without the app, scan AutoByteus's code with the phone's camera to connect in the browser. If you scan the WireGuard code
with AutoByteus, the app says that it is for the WireGuard app: scan it there.

## Remove a device

**Remove** in the list of devices cuts it off at once. A removed phone also loses its access to the node. To come back, a
device must be added again. **Leave this VPN** on a joined computer does the same for that computer.

## When your address changes

A home internet address can change. A domain name keeps up with it: under **Address**, choose **Change** and enter the
domain name. If your router does not update the name, tick **This computer keeps the domain name up to date** and give
your domain provider's user name and update password (STRATO, No-IP, Dynu, or another one with its update address).

A joined computer keeps the last address that worked until the new one answers, so a domain name typed wrong does not
cut it off: correct the name and it follows.

After a change of address or port, computers that are connected follow by themselves. The page names the others as **Old
address**: give each a **New code** (a computer or a phone) or a **New file** (a computer without AutoByteus). A new code
keeps the device's name and access. On a phone, delete the old tunnel in the WireGuard app first.

## When a device does not connect

- Check that the rule in your router or firewall says **UDP**, not TCP. Until a first device has connected, the page
  warns that the port may be closed.
- Try a phone on mobile data: some routers do not let devices at home connect through the public address.
- On the phone, check that the tunnel's switch is on in the WireGuard app. A phone runs one VPN at a time: turning on
  Tailscale or another VPN turns this one off.
- When AutoByteus on the phone can't reach the computer, its screen says what to turn on or check. A connection you saved
  over another network, such as Tailscale or your home Wi-Fi, does not use this VPN: add the computer again with the
  AutoByteus code from **Nodes → Phone Setup**.
- On a Mac that runs the VPN, look in **System Settings → Network → Firewall → Options**: “autobyteus-vpn” must be
  allowed. macOS may ask again after an update of the extension.
- The page says when the computer is on another network, when another program uses the port, and when your domain
  provider refused the password.

## Turn it off

Turning the extension off stops the VPN for every device; turn it on to use it again. **Remove** on the Extensions page
ends the VPN and deletes it from the node; the question names the devices it ends for.

WireGuard is a registered trademark of Jason A. Donenfeld.

"""The Android one-tap flow (autobyteus-945) on your own emulator, against fake-node.py through the test VPN.

    python3 flow.py <emulator serial> <fake node port> <folder for screenshots>

Before it: install vpnmaker.apk and the app's debug APK, allow the VPN (see README.md), and run
`python3 fake-node.py <port> http://10.94.0.1:8000`. It clears the app's data on that emulator. Each line is one case:
PASS or FAIL, what was expected and what the screen or the node's log showed.
"""
import os
import re
import subprocess
import sys
import time
import urllib.request
import xml.etree.ElementTree as ET

serial, port, shots = sys.argv[1], int(sys.argv[2]), sys.argv[3]
ADB = [os.path.expanduser("~/Library/Android/sdk/platform-tools/adb"), "-s", serial]
APP = "org.autobyteus.mobile"
failures = 0


def adb(*args):
    return subprocess.run(ADB + list(args), capture_output=True, check=True).stdout


def screen():
    for _ in range(5):
        adb("shell", "rm", "-f", "/sdcard/ui.xml")
        adb("shell", "uiautomator", "dump", "/sdcard/ui.xml")
        try:
            return list(ET.fromstring(adb("exec-out", "cat", "/sdcard/ui.xml").decode()).iter("node"))
        except ET.ParseError:
            time.sleep(0.5)
    raise SystemExit("no window dump")


def labels():
    return [n.get("content-desc") or n.get("text") for n in screen() if n.get("content-desc") or n.get("text")]


def tap(label):
    for node in screen():
        if (node.get("content-desc") or node.get("text")) == label:
            x1, y1, x2, y2 = map(int, re.findall(r"\d+", node.get("bounds")))
            adb("shell", "input", "tap", str((x1 + x2) // 2), str((y1 + y2) // 2))
            return
    raise SystemExit(f"not on screen: {label} (screen: {labels()})")


def shot(name):
    with open(os.path.join(shots, name + ".png"), "wb") as out:
        out.write(adb("exec-out", "screencap", "-p"))


def control(query):
    urllib.request.urlopen(f"http://127.0.0.1:{port}/__control?{query}").read()


node_log = os.environ.get("NODE_LOG")


def requests():
    return [line.strip() for line in open(node_log)] if node_log else []


def leave_app():
    """Home, and long enough for Android to stop the app, as a visit to another app does."""
    adb("shell", "input", "keyevent", "KEYCODE_HOME")
    time.sleep(2)


def vpn(on):
    if on:
        adb("shell", "am", "start", "-W", "-n", "org.example.vpnmaker/.StartActivity",
            "--es", "addresses", "10.94.0.5,10.94.0.1", "--es", "forward", f"10.0.2.2:{port}")
    else:
        adb("shell", "am", "start", "-W", "-n", "org.example.vpnmaker/.StartActivity", "--ez", "stop", "true")
    time.sleep(2)


def open_app(fresh=True):
    if fresh:
        adb("shell", "pm", "clear", APP)
    adb("shell", "am", "start", "-W", "-n", f"{APP}/.MainActivity")


def check(case, ok, seen):
    global failures
    failures += 0 if ok else 1
    print(f"{'PASS' if ok else 'FAIL'}  {case} | {seen}", flush=True)


TODAY = "Scan the QR code on your computer"
FOUND = "Home Mac is on your VPN"

vpn(False)
control("found=1&delay=0&name=Home%20Mac")
before = len(requests())
open_app()
time.sleep(1)
seen = labels()
check("no VPN: today's screen at once and no request", TODAY in seen and len(requests()) == before, seen[:2])

vpn(True)
control("delay=2.5")
before = len(requests())
open_app()
shot("IMP-10-looking")
time.sleep(3)
shot("IMP-10-found")
seen = labels()
check("on the VPN: the computer is offered by name", FOUND in seen and "Connect to Home Mac" in seen
      and "Scan a code instead" in seen, seen[1:3])
asked = [r for r in requests()[before:] if r.startswith("GET /rest/remote-access/added-phone")]
check("opening the app asks once", len(asked) == 1, asked)

control("delay=2")
before = len(requests())
tap("Connect to Home Mac")
time.sleep(0.6)
shot("IMP-10-connecting")
time.sleep(6)
shot("IMP-10-paired-page")
made = requests()[before:]
check("one tap: JSON POST, the status check, then the pairing link's page",
      any(r.startswith("POST /rest/remote-access/added-phone") and "application/json {}" in r for r in made)
      and any(r.startswith("GET /rest/remote-access/status") for r in made)
      and any(r.startswith("GET /mobile pairing-link") for r in made), made)

control("delay=0&name=Office%20PC")
adb("shell", "am", "force-stop", APP)
open_app(fresh=False)
time.sleep(3)
adb("shell", "input", "keyevent", "KEYCODE_BACK")
time.sleep(2)
shot("IMP-10-with-saved-node")
seen = labels()
check("saved node: a Found on your VPN row above Your nodes",
      seen.index("FOUND ON YOUR VPN") < seen.index("YOUR NODES") and "Connect to Office PC, found on your VPN" in seen
      and "Home Mac" in seen, seen[1:6])

control("delay=7&name=Home%20Mac")
open_app()
time.sleep(4)
late_first = labels()
time.sleep(4)
late_second = labels()
check("an answer after 3 seconds counts as not found", TODAY in late_first and TODAY in late_second and FOUND not in late_second,
      late_second[1:2])

control("delay=0&found=0")
open_app()
time.sleep(2)
seen = labels()
check("a computer that did not add this phone is not offered", TODAY in seen, seen[1:2])

leave_app()
control("found=1")
open_app(fresh=False)
time.sleep(2)
seen = labels()
check("back to the front: looks again and offers it", FOUND in seen, seen[1:2])

control("delay=4")
before = len(requests())
tap("Connect to Home Mac")
tap("Cancel")
time.sleep(7)
made = requests()[before:]
seen = labels()
check("Cancel while the link is asked for: no page is opened later",
      TODAY in seen and not any("/mobile" in r or "/status" in r for r in made), made)

control("delay=0&found=1")
open_app()
time.sleep(2)
control("found=0")
before = len(requests())
tap("Connect to Home Mac")
time.sleep(2)
made = requests()[before:]
seen = labels()
check("no longer offered at the tap: back to the first screen", TODAY in seen and not any("/mobile" in r for r in made), made)

leave_app()
vpn(False)
control("found=1")
before = len(requests())
open_app(fresh=False)
time.sleep(1)
seen = labels()
check("VPN switched off while away: today's screen, no request", TODAY in seen and len(requests()) == before, seen[1:2])

print(f"\n{'All cases passed.' if not failures else f'{failures} case(s) failed.'}")
sys.exit(1 if failures else 0)

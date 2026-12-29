# ui.py list | tap <text or description> | wait <text> [seconds]   — the emulator's screen through uiautomator
import os, re, subprocess, sys, time, xml.etree.ElementTree as ET
ADB = os.path.expanduser("~/Library/Android/sdk/platform-tools/adb")
SERIAL = os.environ.get("ANDROID_SERIAL", "emulator-5580")
def nodes():
    out = subprocess.run([ADB, "-s", SERIAL, "exec-out", "uiautomator", "dump", "/dev/tty"], capture_output=True, text=True).stdout
    xml = out[out.find("<?xml"):out.rfind("</hierarchy>") + len("</hierarchy>")]
    if not xml.startswith("<?xml"): return []
    found = []
    for n in ET.fromstring(xml).iter("node"):
        label = n.get("text") or n.get("content-desc") or ""
        m = re.match(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", n.get("bounds", ""))
        if m and (label or n.get("checkable") == "true" or n.get("clickable") == "true"):
            x1, y1, x2, y2 = map(int, m.groups())
            found.append((label, (x1 + x2) // 2, (y1 + y2) // 2, n.get("class", "").split(".")[-1], n.get("resource-id", "").split("/")[-1], n.get("checked")))
    return found
def find(text):
    all_ = nodes()
    for node in all_:
        if node[0] == text or node[4] == text: return node
    for node in all_:
        if text in node[0]: return node
    return None
cmd = sys.argv[1]
if cmd == "list":
    for label, x, y, cls, rid, checked in nodes():
        if label or rid: print(f"{x:4d},{y:4d} {cls:12s} {rid:28s} {'checked=' + checked if checked == 'true' else ''} {label[:120]!r}")
else:
    deadline = time.time() + float(sys.argv[3] if len(sys.argv) > 3 else 20)
    node = find(sys.argv[2])
    while not node and time.time() < deadline:
        time.sleep(1); node = find(sys.argv[2])
    if not node: sys.exit(f"not on screen: {sys.argv[2]}")
    if cmd == "tap": subprocess.run([ADB, "-s", SERIAL, "shell", "input", "tap", str(node[1]), str(node[2])], check=True)
    print("ok", node[0][:80])

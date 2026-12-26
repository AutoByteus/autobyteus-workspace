# devices.py <network.json>: the VPN's entries without any key.
import json, sys
for d in json.load(open(sys.argv[1])).get("devices", []):
    print("  ", d.get("kind"), d.get("name"), d.get("ip"), "unused" if d.get("codeUntil") else "used/none", "seen" if d.get("lastSeenAt") else "never-seen")

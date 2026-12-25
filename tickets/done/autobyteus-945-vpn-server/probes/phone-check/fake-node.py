"""A stand-in node for the phone apps' one-tap flow (autobyteus-945), on this computer's loopback only.

    python3 fake-node.py <port> <address the phone uses for the node>

It serves the added-phone route (C6), the public status, and a /mobile page that reports itself paired and ready as the
real page does. /__control?found=0|1&delay=<seconds>&name=<name> changes what the added-phone route answers.
"""
import base64
import json
import sys
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit

port, origin = int(sys.argv[1]), sys.argv[2]
state = {"found": True, "delay": 0.0, "name": "Home Mac"}

PAGE = """<!doctype html><meta name=viewport content="width=device-width"><body style="font:16px sans-serif">
<h3>Fake node page</h3><p id=how></p>
<button onclick="say({type:'showNodeList'})" style="font:16px sans-serif;padding:12px">Switch node</button>
<script>
function say(message) { if (window.AutoByteusShell) window.AutoByteusShell.postMessage(JSON.stringify(message)); }
document.getElementById('how').textContent = location.search ? 'Opened with a pairing link' : 'Opened';
if (location.search) say({ type: 'paired', nodeName: NAME });
say({ type: 'pageReady' });
</script>"""


class Node(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        pass

    def send(self, status, body=b"", kind="application/json"):
        self.send_response(status)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def handle_any(self):
        url = urlsplit(self.path)
        length = int(self.headers.get("Content-Length") or 0)
        sent = self.rfile.read(length) if length else b""
        if url.path == "/__control":
            for key, values in parse_qs(url.query).items():
                state[key] = {"found": values[0] == "1", "delay": float(values[0]) if key == "delay" else 0, "name": values[0]}[key]
            return self.send(200, json.dumps(state).encode())
        print(self.command, url.path, "pairing-link" if "pairing=" in url.query else "",
              self.headers.get("Content-Type") or "", sent.decode(errors="replace"), flush=True)
        if url.path == "/rest/remote-access/added-phone":
            time.sleep(state["delay"])
            if not state["found"]:
                return self.send(404, b'{"detail":"Not found"}')
            if self.command == "GET":
                return self.send(200, json.dumps({"name": state["name"]}).encode())
            payload = {"serverBaseUrl": origin, "pairingCode": "test-code", "serverName": state["name"]}
            pairing = base64.urlsafe_b64encode(json.dumps(payload).encode()).decode().rstrip("=")
            return self.send(200, json.dumps({"mobileUrl": f"{origin}/mobile?pairing={pairing}"}).encode())
        if url.path == "/rest/remote-access/status":
            return self.send(200, b'{"phoneAccessEnabled":true,"pairingAvailable":true}')
        if url.path == "/mobile":
            return self.send(200, PAGE.replace("NAME", json.dumps(state["name"])).encode(), "text/html; charset=utf-8")
        return self.send(404)

    do_GET = do_POST = handle_any


ThreadingHTTPServer(("127.0.0.1", port), Node).serve_forever()

# autobyteus-951 probe: a stand-in for the computer on the VPN, and two pages that share a text through Safari.
# Usage: python3 -I stand-in.py <port>. The first path segment picks how /rest/remote-access/added-phone answers.
import json, sys, time
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler

CONFIG = "[Interface]\nPrivateKey = placeholder\nAddress = 10.94.0.3/32\n\n[Peer]\nEndpoint = 203.0.113.7:51820\n"
ADDRESS = "my-computer.local"
asked = {}

def page(text, label):
    return ("<!doctype html><meta name='viewport' content='width=device-width,initial-scale=1'>"
            "<button style='font-size:28px;padding:24px;margin:40px' onclick='navigator.share({text:%s})'>%s</button>"
            % (json.dumps(text), label)).encode()

class Handler(BaseHTTPRequestHandler):
    def reply(self, status, body=b"", content_type="application/json"):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        try:
            self.wfile.write(body)
        except BrokenPipeError:
            pass  # the app gave up on a slow answer

    def do_GET(self):
        path = self.path.split("?")[0]
        if path == "/share-code.html":
            return self.reply(200, page(CONFIG, "Share the code"), "text/html; charset=utf-8")
        if path == "/share-address.html":
            return self.reply(200, page(ADDRESS, "Share the address"), "text/html; charset=utf-8")
        mode, _, route = path.lstrip("/").partition("/")
        if route != "rest/remote-access/added-phone":
            return self.reply(404)
        asked[mode] = asked.get(mode, 0) + 1
        print("%.3f asked %s #%d" % (time.time(), mode, asked[mode]), flush=True)
        if mode == "slow":
            time.sleep(8)
            return self.reply(404)
        if mode == "named" or (mode.startswith("later") and asked[mode] > 2):
            return self.reply(200, json.dumps({"name": "Home Mac"}).encode())
        return self.reply(404)

    def log_message(self, *args):
        pass

ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1])), Handler).serve_forever()

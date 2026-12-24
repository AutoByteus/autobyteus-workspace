"""Probe (autobyteus-687): what Codex app-server `account/read` says about billing. Private CODEX_HOME with a copy of
the user's auth.json, deleted afterwards. Prints only the account type and plan type (no email)."""
import json, os, shutil, subprocess, sys, tempfile
from pathlib import Path
binary = sys.argv[1]
private = Path(tempfile.mkdtemp(prefix="codex-billing-probe-"))
try:
    home = private / ".codex"; home.mkdir()
    src = Path.home() / ".codex" / "auth.json"
    if src.exists(): shutil.copy(src, home / "auth.json")
    env = {"PATH": os.environ["PATH"], "HOME": str(private), "CODEX_HOME": str(home)}
    p = subprocess.Popen([binary, "app-server"], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, env=env, text=True)
    def send(obj): p.stdin.write(json.dumps(obj) + "\n"); p.stdin.flush()
    def wait(id_):
        while True:
            line = p.stdout.readline()
            if not line: return None
            msg = json.loads(line)
            if msg.get("id") == id_: return msg
    send({"id": 1, "method": "initialize", "params": {"clientInfo": {"name": "probe", "version": "0"}}}); wait(1)
    send({"method": "initialized"})
    send({"id": 2, "method": "account/read", "params": {"refreshToken": False}})
    r = wait(2) or {}
    acct = (r.get("result") or {}).get("account") or {}
    print(json.dumps({"keys": sorted((r.get("result") or {}).keys()), "account_keys": sorted(acct.keys()) if isinstance(acct, dict) else None,
                      "type": acct.get("type") if isinstance(acct, dict) else None, "planType": acct.get("planType") if isinstance(acct, dict) else None,
                      "requiresOpenaiAuth": (r.get("result") or {}).get("requiresOpenaiAuth"), "error": r.get("error")}))
    p.terminate()
finally:
    shutil.rmtree(private, ignore_errors=True)

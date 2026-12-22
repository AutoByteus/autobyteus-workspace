# IMP-02 | python3 IMP-02-agy-history.py | fd3d09f28c | macOS arm64 | 2026-12-21
"""MP-004: observe only file kinds and locations. No real homes or accounts."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json, os, pathlib, shutil, subprocess, tempfile, threading, time

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_): pass

    def do_GET(self):
        self.send_response(200)
        self.send_header("Content-Type","application/json")
        self.end_headers()
        self.wfile.write(b'{"models":[{"name":"models/gemini-2.5-flash"}]}')

    def do_POST(self):
        self.rfile.read(int(self.headers.get('Content-Length', 0)))
        self.server.requests += 1
        stream = 'streamGenerateContent' in self.path
        body = json.dumps({"candidates":[{"content":{"role":"model","parts":[{"text":"OK"}]},
                            "finishReason":"STOP"}]})
        self.send_response(200)
        self.send_header("Content-Type","text/event-stream" if stream else "application/json")
        self.end_headers()
        self.wfile.write((f'data: {body}\n\n' if stream else body).encode())

def probe(binary, server, linked, existing=False):
    with tempfile.TemporaryDirectory() as tmp:
        root = pathlib.Path(tmp).resolve()
        work = root/'work'
        cwd = root/'workspace'
        cwd.mkdir()
        default = root/'default'/'.gemini'/'antigravity-cli'
        account = work/'.gemini'/'antigravity-cli'
        for base in (default,account):
            base.mkdir(parents=True,mode=0o700)
        db = 'conversation_summaries.db'
        if existing:
            import sqlite3
            sqlite3.connect(default/db).close()
        if linked:
            for name in ['conversations','brain','implicit']:
                (default/name).mkdir(mode=0o700)
                (account/name).symlink_to(default/name)
            (account/db).symlink_to(default/db)
        env = dict(PATH=os.environ['PATH'], HOME=str(work), TMPDIR=str(root),
            GOOGLE_GEMINI_BASE_URL=f'http://127.0.0.1:{server.server_port}', GEMINI_API_KEY='local-only')
        args = [binary,'--no-server','--settings','{"modelProvider":"gemini"}',
                '--new-project','--model','gemini-2.5-flash','-p','Reply OK. Do not use any tools.',
                '--output-format','stream-json','--print-timeout','15s']
        old = server.requests
        proc = subprocess.Popen(args, cwd=cwd, env=env, stdin=subprocess.DEVNULL,
            stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        seen = {'Default':set(), 'Work':set()}
        start = time.monotonic()
        while True:
            for side, base in [('Default', default),('Work', account)]:
                for name in [db,db+'-wal',db+'-shm',db+'-journal']:
                    entry = base/name
                    if not entry.is_symlink() and entry.is_file():
                        seen[side].add(name)
            if proc.poll() is not None: break
            if time.monotonic()-start > 25: proc.kill()
            time.sleep(.005)
        out, err = proc.communicate()
        print(json.dumps(dict(linked=linked,existing=existing,exit=proc.returncode,requests=server.requests-old,
            init=b'"init"' in out, result=b'"result"' in out, linkIntact=(account/db).is_symlink(),
            targetCreated=(default/db).is_file(),observed={k:sorted(v) for k,v in seen.items()})))
        return seen

binary = shutil.which('agy')
with ThreadingHTTPServer(('127.0.0.1',0), Handler) as server:
    server.requests = 0
    threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        for linked,existing in [(False,False),(True,False),(True,True)]:
            seen = probe(binary,server,linked,existing)
            assert all("conversation_summaries.db"+ext in seen["Default" if linked else "Work"]
                       for ext in ["","-wal","-shm"])
            if linked: assert not seen["Work"]
    finally:
        server.shutdown()

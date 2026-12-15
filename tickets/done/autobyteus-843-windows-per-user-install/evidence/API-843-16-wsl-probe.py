# API-843-16 2026-12-15 683b513103. In an empty WSL scratch dir with server-package/ from verified wsl-x64:
# env -i PATH=/usr/bin:/bin python3 API-843-16-wsl-probe.py
import json, pathlib, secrets, socket, subprocess, tempfile, time, urllib.request, urllib.error

root = pathlib.Path.cwd().resolve()
assert str(root).startswith(('/tmp/ab843-node.', '/dev/shm/ab843-node.'))
pkg = root / 'server-package'
mode = subprocess.check_output(['wslinfo','--networking-mode'], text=True).strip()
assert mode == 'mirrored'
print('mode:', mode, 'server package:', json.loads((pkg/'server-package.json').read_text())['version'])
# The phone access service uses node:os. For the negative control only, hide the current
# Tailscale adapter from this child process; do not touch any adapter, DNS setting or route.
mask = root / 'no-tailnet.cjs'
mask.write_text("""
const os = require('node:os');
const networkInterfaces = os.networkInterfaces;
os.networkInterfaces = () => Object.fromEntries(Object.entries(networkInterfaces()).filter(
  ([, entries]) => !entries.some(x => x.address.toLowerCase().startsWith('fd7a:115c:a1e0:'))));
""")
real = json.loads(subprocess.check_output(['node','-p','JSON.stringify(require("node:os").networkInterfaces())']))
tail = [entries for entries in real.values() if any(e['address'].lower().startswith('fd7a:115c:a1e0:') for e in entries)]
assert len(tail) == 1
expected = next(e['address'] for e in tail[0] if e['family']=='IPv4' and e['cidr'].endswith('/32'))
reports = []
for masked in (True,False):
    print('adapter:', 'filtered in process only' if masked else 'system (unmodified)')
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        port = sock.getsockname()[1]
    url = f'http://127.0.0.1:{port}'
    home = pathlib.Path(tempfile.mkdtemp(dir=root))
    data = home / 'data'
    data.mkdir()
    (data/'.env').write_text(f'APP_ENV=test\nAUTOBYTEUS_SERVER_HOST={url}\n')
    key = 'own_' + secrets.token_urlsafe(32)
    def get(path):
        req = urllib.request.Request(url+path,headers={'Authorization':'Bearer '+key})
        with urllib.request.urlopen(req,timeout=4) as resp:
            print(port, path, resp.status)
            assert resp.status == 200
            return resp.read()
    args = ['node'] + (['--require',str(mask)] if masked else []) + ['dist/app.js','--host','127.0.0.1','--port',str(port),'--data-dir',str(data)]
    env = dict(PATH='/usr/bin:/bin',HOME=str(home),TMPDIR=str(home),APP_ENV='test',
               AUTOBYTEUS_WSL_NETWORKING=mode,AUTOBYTEUS_SERVER_HOST=url,
               AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL=key)
    with (home/'output.log').open('wb') as log:
        proc = subprocess.Popen(args,cwd=pkg,env=env,stdout=log,stderr=subprocess.STDOUT)
        try:
            for _ in range(120):
                if proc.poll() is not None: raise RuntimeError('node exited before readiness')
                try:
                    get('/rest/health')
                    break
                except (urllib.error.URLError, TimeoutError): time.sleep(.5)
            else: raise TimeoutError('no health response')
            n = json.loads(get('/rest/remote-access/network'))['network']
            print('mode:',n['wslNetworking'],'container:',n['runsInContainer'],'tailscale:',bool(n['tailscale']),
                  'local address count:',len(n['localNetwork']['addresses']),'allowed:',n['localNetwork']['allowed'])
            assert n['wslNetworking']=='mirrored' and not n['runsInContainer']
            assert n['localNetwork']['addresses'] and not n['localNetwork']['allowed']
            if masked: assert n['tailscale'] is None
            else:
                assert n['tailscale']['address']==expected
                print('matched actual /32 interface; .ts.net:',(n['tailscale']['dnsName'] or '').endswith('.ts.net'))
            reports.append(n)
        finally:
            if proc.poll() is None: proc.terminate()
            try: proc.wait(timeout=20)
            except subprocess.TimeoutExpired:
                proc.kill()
                proc.wait()
                raise
            print('node exit',proc.returncode)
        assert proc.returncode==0
assert reports[0]['localNetwork']==reports[1]['localNetwork']
print('PASS: unchanged local network, Tailscale only with actual adapter')

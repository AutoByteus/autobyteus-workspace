"""IMP container check of autobyteus-vpn: Linux in a container without rights, over a published UDP port.
Run with `python3 -I check.py <share folder> <engine log>`; the engine log is the output of test-engine-host.mjs.
It creates containers, two networks and a volume named vpn945-*, and removes them."""
import json, os, queue, re, shlex, subprocess, sys, threading, time

share, log = sys.argv[1], sys.argv[2]
settings = dict(re.findall(r'(COMPUTER_LIVE_E2E_DOCKER_(?:HOST|COMMAND|CONFIG))=(\S+)', open(log).read()))
docker = [settings['COMPUTER_LIVE_E2E_DOCKER_COMMAND'].strip('\'"')]
env = {'PATH': '/usr/bin:/bin', 'HOME': os.environ['HOME'], 'DOCKER_HOST': settings['COMPUTER_LIVE_E2E_DOCKER_HOST'].strip('\'"'),
       'DOCKER_CONFIG': settings['COMPUTER_LIVE_E2E_DOCKER_CONFIG'].strip('\'"')}
IMAGE = 'python:3.12-alpine'
PORT = 51820


def run(*args, check=True, timeout=600):
    done = subprocess.run(docker + list(args), env=env, capture_output=True, text=True, timeout=timeout)
    if check and done.returncode != 0:
        raise SystemExit(f'docker {shlex.join(args)}: {done.stderr.strip()}')
    return done.stdout.strip()


class Program:
    def __init__(self, args):
        self.process = subprocess.Popen(docker + args, env=env, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        self.lines, self.stderr, self.next = queue.Queue(), [], 0
        threading.Thread(target=lambda: [self.lines.put(line) for line in self.process.stdout], daemon=True).start()
        threading.Thread(target=lambda: [self.stderr.append(line.rstrip()) for line in self.process.stderr], daemon=True).start()
        self.until(lambda line: line.get('event') == 'ready')

    def until(self, matches, wait=60):
        deadline = time.time() + wait
        while time.time() < deadline:
            try:
                line = json.loads(self.lines.get(timeout=1))
            except queue.Empty:
                if self.process.poll() is not None:
                    raise SystemExit('the program ended: ' + '\n'.join(self.stderr[-20:]))
                continue
            if matches(line):
                return line
        raise SystemExit('no answer: ' + '\n'.join(self.stderr[-20:]))

    def call(self, action, data=None):
        self.next += 1
        ident = str(self.next)
        self.process.stdin.write(json.dumps({'id': ident, 'action': action, 'input': data}) + '\n')
        self.process.stdin.flush()
        answer = self.until(lambda line: line.get('id') == ident)
        if not answer['ok']:
            raise SystemExit(f'{action}: {answer["error"]}')
        return answer['result']


GET = ('import sys,urllib.request\n'
       'p=urllib.request.ProxyHandler({"http":"http://autobyteus:"+sys.argv[2]+"@127.0.0.1:"+sys.argv[1]})\n'
       'print(urllib.request.build_opener(p).open("http://"+sys.argv[3]+":8000/",timeout=3).read().decode())')


def relayed(container, program, to, wait=30):
    relay = program.call('relay')
    started = time.time()
    while True:
        done = subprocess.run(docker + ['exec', container, 'python3', '-c', GET, str(relay['port']), relay['credential'], to],
                              env=env, capture_output=True, text=True, timeout=60)
        if done.returncode == 0:
            return done.stdout.strip(), time.time() - started
        if time.time() - started > wait:
            raise SystemExit(f'{container} -> {to}: {done.stderr.strip().splitlines()[-1]}')
        time.sleep(0.5)


def cleanup():
    run('rm', '-f', '-v', 'vpn945-server', 'vpn945-member', 'vpn945-second', check=False)
    run('volume', 'rm', '-f', 'vpn945-state', check=False)
    run('network', 'rm', 'vpn945-a', 'vpn945-b', check=False)


print('engine:', run('version', '--format', 'server {{.Server.Version}} {{.Server.Os}}/{{.Server.Arch}}'))
run('pull', '-q', IMAGE)
cleanup()
run('network', 'create', 'vpn945-a')
run('network', 'create', 'vpn945-b')
gateway = run('network', 'inspect', 'vpn945-b', '--format', '{{(index .IPAM.Config 0).Gateway}}')
run('volume', 'create', 'vpn945-state')
run('run', '--rm', '-v', 'vpn945-state:/state', IMAGE, 'chown', '10001:10001', '/state')

# No rights: no capability, no new privileges, not root, a read-only file system, no /dev/net/tun. The address
# services are pointed at nothing, so that the check asks no outside service.
restricted = ['--cap-drop', 'ALL', '--security-opt', 'no-new-privileges', '--user', '10001:10001', '--read-only',
              '--tmpfs', '/tmp', '--add-host', 'checkip.amazonaws.com:127.0.0.1', '--add-host', 'api.ipify.org:127.0.0.1',
              # The engine's virtual machine sees the folder it was given at /host/w<path>.
              '-v', f'/host/w{os.path.realpath(share)}:/probe:ro']
try:
    server_args = ['run', '-i', '--name', 'vpn945-server', '--network', 'vpn945-a', '-p', f'{PORT}:{PORT}/udp',
                   '-v', 'vpn945-state:/state'] + restricted + [IMAGE, 'python3', '/probe/node.py', 'server', '/state']
    server = Program(server_args)
    member = Program(['run', '-i', '--name', 'vpn945-member', '--network', 'vpn945-b'] + restricted
                     + [IMAGE, 'python3', '/probe/node.py', 'member', '/tmp/state'])
    print('server container:', run('exec', 'vpn945-server', 'sh', '-c', 'id -u; grep -E "^Cap(Eff|Prm|Bnd)" /proc/1/status; ls /dev/net 2>/dev/null || echo "no /dev/net"'))
    server.call('localHost', {'name': 'Server'})
    member.call('localHost', {'name': 'Member'})
    page = server.call('start', {'port': PORT, 'address': gateway})
    print('server page: state', page['state'], 'problem', page['problem'], 'port', page['port'])
    code = server.call('addComputer')['code']
    joined = member.call('join', {'code': code})
    print('member page after join:', json.dumps(joined), f'(it reaches the server only at {gateway}:{PORT}, the published port)')
    print('member -> server:', relayed('vpn945-member', member, '10.94.0.1')[0])
    print('server -> member:', relayed('vpn945-server', server, '10.94.0.2')[0])
    devices = server.call('page')['devices']
    print('server page devices:', [(d['name'], d['state']) for d in devices])

    second = Program(['run', '-i', '--name', 'vpn945-second', '--network', 'vpn945-b'] + restricted
                     + [IMAGE, 'python3', '/probe/node.py', 'second', '/tmp/state'])
    second.call('localHost', {'name': 'Second'})
    second.call('join', {'code': server.call('addComputer')['code']})
    first = [d['id'] for d in devices if d['name'] == 'Member'][0]
    renewal = server.call('addComputer', {'device': first})['code']
    print("Member's new code pasted on Second:", json.dumps(second.call('join', {'code': renewal})))
    print("the same code pasted on Member:", member.call('join', {'code': renewal})['state'])
    print('server page devices:', [(d['name'], d['state']) for d in server.call('page')['devices']])
    second.process.stdin.close()
    second.process.wait(timeout=30)

    listeners = run('exec', 'vpn945-server', 'sh', '-c', 'for f in tcp tcp6 udp udp6; do echo "== $f"; tail -n +2 /proc/net/$f; done')
    kind, shown = None, []
    for line in listeners.splitlines():
        if line.startswith('== '):
            kind = line[3:]
            continue
        local, state = line.split()[1], line.split()[3]
        if kind.startswith('udp') or state == '0A':
            host, port = local.split(':')
            shown.append(f'{kind} {host}:{int(port, 16)}')
    print('server container listens on:', shown)

    time.sleep(2)  # the server has written where the member is
    run('kill', 'vpn945-server')
    server.process.wait(timeout=30)
    time.sleep(3)
    started = time.time()
    server = Program(['start', '-a', '-i', 'vpn945-server'])
    body, _ = relayed('vpn945-member', member, '10.94.0.1', wait=40)
    print(f'after the server container was killed and started again, the member reached it after {time.time() - started:.1f} s: {body}')
    member.process.stdin.close()
    server.process.stdin.close()
    member.process.wait(timeout=30)
    server.process.wait(timeout=30)
    print('both programs ended with', member.process.returncode, server.process.returncode, 'after stdin closed')
finally:
    cleanup()

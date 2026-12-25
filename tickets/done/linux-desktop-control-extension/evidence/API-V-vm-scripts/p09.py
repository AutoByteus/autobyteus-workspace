"""API-P09, on the test machine: the installed extension's session program, driven as its server part drives it, over
several sessions, mixing looks with a Shift press (an action takes a frame too). Counts the calls that found no picture.
Arguments: sessions per phase, calls per session. Its own permission is asked once and deleted at the end."""
import glob
import json
import os
import random
import subprocess
import sys
import time

program = glob.glob(os.path.expanduser('~/.autobyteus/server-data/extensions/desktop-control/**/desktop_session.py'), recursive=True)[0]
sessions, calls = int(sys.argv[1]), int(sys.argv[2])
picture = '/tmp/ab60-p09.png'
random.seed(60)


def start(token):
    child = subprocess.Popen(['/usr/bin/python3', '-I', '-B', program], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, bufsize=1)
    say(child, {'do': 'session', 'appId': 'com.autobyteus.DesktopControl', 'restoreToken': token, 'promptSeconds': 120})
    return child


def say(child, value):
    child.stdin.write(json.dumps(value) + '\n')
    child.stdin.flush()


def hear(child):
    line = child.stdout.readline()
    return json.loads(line) if line else {'event': 'ended', 'reason': 'no answer'}


def note(text):
    print(f"{time.strftime('%H:%M:%S')} {text}", flush=True)


token, total, seconds, bad = None, 0, [], []
for phase in ('idle', 'loaded'):
    hogs = [subprocess.Popen(['sh', '-c', 'while :; do :; done']) for _ in range(os.cpu_count() * 2)] if phase == 'loaded' else []
    for number in range(sessions):
        child = start(token)
        first = hear(child)
        if first.get('event') != 'started':
            note(f'{phase} session {number}: not started: {first}')
            bad.append(first)
            continue
        token = first['restoreToken']
        note(f'{phase} session {number} started, load {os.getloadavg()[0]:.1f}')
        for call in range(calls):
            time.sleep(random.choice([0, 0.1, 0.3, 1.5]))
            command = {'do': 'view', 'path': picture} if call % 2 == 0 else {'do': 'act', 'action': {'type': 'keys', 'keysyms': [65505]}}
            began = time.monotonic()
            say(child, {'id': call, **command})
            answer = hear(child)
            took = time.monotonic() - began
            total += 1
            seconds.append(took)
            if not answer.get('ok'):
                bad.append(answer)
                note(f'{phase} session {number} call {call} {command["do"]}: {answer} after {took:.2f} s')
                if answer.get('event') == 'ended':
                    break
        say(child, {'id': 'end', 'do': 'end'})
        child.wait(timeout=20)
    for hog in hogs:
        hog.kill()
    note(f'{phase} done: {total} calls so far, {len(bad)} without success, {sum(s > 1 for s in seconds)} slower than 1 s, slowest {max(seconds):.2f} s')

forget = subprocess.run(['/usr/bin/python3', '-I', '-B', program], input=json.dumps({'do': 'forget', 'restoreToken': token}) + '\n',
                        capture_output=True, text=True, timeout=30)
note(f'own permission deleted: {forget.stdout.strip()}')
note(f'SUMMARY calls {total}, without success {len(bad)}, median {sorted(seconds)[len(seconds) // 2]:.2f} s, slower than 1 s {sum(s > 1 for s in seconds)}')

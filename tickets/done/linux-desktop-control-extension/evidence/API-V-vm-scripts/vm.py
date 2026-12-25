#!/usr/bin/env python3
"""The test machine's screen, keyboard and mouse, through QEMU's monitor socket. It reaches only the virtual machine.

  vm.py shot NAME                 picture of the machine's screen -> shots/NAME.png
  vm.py click X Y [left|right|double]
  vm.py move X Y
  vm.py scroll X Y STEPS          positive steps scroll down
  vm.py key COMBO [COMBO ...]     qemu key names joined by '+', e.g. meta_l+l, ret, alt+f4
  vm.py type TEXT                 US keyboard only
"""
import json
import socket
import struct
import sys
import time

ROOT = '/var/tmp/ab60-vm-round2'


class Monitor:
    def __init__(self):
        self.socket = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
        self.socket.connect(f'{ROOT}/qmp.sock')
        self.reader = self.socket.makefile('r')
        self.reader.readline()
        self.run('qmp_capabilities')

    def run(self, execute, **arguments):
        self.socket.sendall((json.dumps({'execute': execute, 'arguments': arguments}) + '\n').encode())
        while True:
            answer = json.loads(self.reader.readline())
            if 'error' in answer:
                raise RuntimeError(f"{execute}: {answer['error']}")
            if 'return' in answer:
                return answer['return']

    def shot(self, name):
        path = f'{ROOT}/shots/{name}.png'
        self.run('screendump', filename=path, format='png')
        with open(path, 'rb') as file:
            head = file.read(24)
        return path, struct.unpack('>II', head[16:24])

    def events(self, *events):
        self.run('input-send-event', events=list(events))

    def move(self, x, y):
        _, (width, height) = self.shot('.size')
        self.events({'type': 'abs', 'data': {'axis': 'x', 'value': int((x + 0.5) * 32768 / width)}},
                    {'type': 'abs', 'data': {'axis': 'y', 'value': int((y + 0.5) * 32768 / height)}})
        time.sleep(0.15)

    def click(self, x, y, button='left'):
        self.move(x, y)
        code = 'right' if button == 'right' else 'left'
        for _ in range(2 if button == 'double' else 1):
            self.events({'type': 'btn', 'data': {'down': True, 'button': code}})
            time.sleep(0.06)
            self.events({'type': 'btn', 'data': {'down': False, 'button': code}})
            time.sleep(0.08)

    def scroll(self, x, y, steps):
        self.move(x, y)
        wheel = 'wheel-down' if steps > 0 else 'wheel-up'
        for _ in range(abs(steps)):
            self.events({'type': 'btn', 'data': {'down': True, 'button': wheel}})
            self.events({'type': 'btn', 'data': {'down': False, 'button': wheel}})
            time.sleep(0.05)

    def key(self, combo):
        names = combo.split('+')
        for down, ordered in ((True, names), (False, list(reversed(names)))):
            for name in ordered:
                self.events({'type': 'key', 'data': {'down': down, 'key': {'type': 'qcode', 'data': name}}})
                time.sleep(0.03)
        time.sleep(0.1)

    def type(self, text):
        plain = {' ': 'spc', '-': 'minus', '=': 'equal', '.': 'dot', ',': 'comma', '/': 'slash', ';': 'semicolon',
                 "'": 'apostrophe', '[': 'bracket_left', ']': 'bracket_right', '\\': 'backslash', '`': 'grave_accent'}
        shifted = {'_': 'minus', '+': 'equal', ':': 'semicolon', '"': 'apostrophe', '?': 'slash', '!': '1', '@': '2',
                   '#': '3', '$': '4', '%': '5', '^': '6', '&': '7', '*': '8', '(': '9', ')': '0', '<': 'comma',
                   '>': 'dot', '|': 'backslash', '~': 'grave_accent', '{': 'bracket_left', '}': 'bracket_right'}
        for char in text:
            if char.islower() or char.isdigit():
                self.key(char)
            elif char.isupper():
                self.key(f'shift+{char.lower()}')
            elif char in plain:
                self.key(plain[char])
            elif char in shifted:
                self.key(f'shift+{shifted[char]}')
            elif char == '\n':
                self.key('ret')
            else:
                raise ValueError(f'cannot type {char!r} on a US keyboard')


def main():
    monitor = Monitor()
    command, *rest = sys.argv[1:]
    if command == 'shot':
        path, size = monitor.shot(rest[0])
        print(path, f'{size[0]}x{size[1]}')
    elif command == 'click':
        monitor.click(int(rest[0]), int(rest[1]), rest[2] if len(rest) > 2 else 'left')
    elif command == 'move':
        monitor.move(int(rest[0]), int(rest[1]))
    elif command == 'scroll':
        monitor.scroll(int(rest[0]), int(rest[1]), int(rest[2]))
    elif command == 'key':
        for combo in rest:
            monitor.key(combo)
    elif command == 'type':
        monitor.type(rest[0])
    else:
        raise SystemExit(__doc__)


if __name__ == '__main__':
    main()

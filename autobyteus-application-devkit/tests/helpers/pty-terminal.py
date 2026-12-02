# Test harness: a terminal window that can be closed.
#
#   python3 pty-terminal.py '<shell command line>' <marker>
#
# Runs the command line as a job of an interactive bash inside a pseudo-terminal, waits until the
# job has printed <marker>, prints `ready` on its own stdout, waits for a line on its stdin, then
# closes the terminal's master side. That is what closing a terminal window does: the kernel
# hangs up the session, the shell forwards SIGHUP to its job, and every write the job makes to
# the terminal from then on fails with EIO. It waits for the shell to end and prints `closed`.
import os
import pty
import select
import sys
import time

command_line, marker = sys.argv[1], sys.argv[2].encode()

pid, master = pty.fork()
if pid == 0:
    os.execvp('bash', ['bash', '--norc', '-i'])

time.sleep(0.5)
os.write(master, command_line.encode() + b'\n')
seen = b''
deadline = time.time() + 90
while marker not in seen:
    if time.time() > deadline:
        sys.exit(3)
    readable, _, _ = select.select([master], [], [], 0.5)
    if readable:
        try:
            seen += os.read(master, 4096)
        except OSError:
            sys.exit(4)

print('ready', flush=True)
sys.stdin.readline()  # the test says: close the window
os.close(master)

deadline = time.time() + 40
while time.time() < deadline:
    finished, _ = os.waitpid(pid, os.WNOHANG)
    if finished:
        break
    time.sleep(0.2)
print('closed', flush=True)

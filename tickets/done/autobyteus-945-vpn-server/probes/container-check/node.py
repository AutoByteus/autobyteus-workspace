"""Runs in a container: a stand-in node (caller socket) and the VPN program, spoken to on this process's stdin/stdout.
Arguments: the node's name, the state folder."""
import socket, subprocess, sys, threading

name, state = sys.argv[1], sys.argv[2]
path = '/tmp/node.sock'
listener = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
listener.bind(path)
listener.listen(8)


def serve(connection):
    with connection, connection.makefile('rb') as lines:
        preamble = lines.readline().decode()
        while lines.readline() not in (b'\r\n', b''):
            pass
        body = f'{name} sees {preamble.removeprefix("AUTOBYTEUS-CALLER ").strip()}'.encode()
        connection.sendall(b'HTTP/1.1 200 OK\r\nContent-Length: %d\r\nConnection: close\r\n\r\n%s' % (len(body), body))


def accept():
    while True:
        connection, _ = listener.accept()
        threading.Thread(target=serve, args=(connection,), daemon=True).start()


threading.Thread(target=accept, daemon=True).start()
sys.exit(subprocess.call(['/probe/autobyteus-vpn', '--state-dir', state, '--caller-socket', path]))

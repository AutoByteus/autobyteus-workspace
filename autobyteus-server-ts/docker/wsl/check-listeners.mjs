// Check a single ss -ltnHp snapshot. A process name alone (even "node") is
// insufficient: identify the starter's packaged server, then follow parent PIDs.
import assert from 'node:assert/strict'

function socket(line) {
  const [state, , , local] = line.split(/\s+/)
  assert.equal(state, 'LISTEN', line)
  const address = local.match(/^127\.0\.0\.1:(\d+)$/)
  assert.ok(address, 'Not IPv4 loopback: ' + line)
  const port = Number(address[1])
  assert.ok(![5900, 6080, 9222, 9223].includes(port), 'Forbidden desktop listener: ' + line)
  const owners = Array.from(line.matchAll(/\("([^"]+)",pid=(\d+),fd=\d+\)/g),
    ([, name, pid]) => ({ name, pid: Number(pid) }))
  assert.ok(owners.length && owners.length === line.split('pid=').length - 1, 'Unknown listener owner: ' + line)
  return { local, port, owners }
}

export function verifyListeners(snapshot, port, starter, processInfo) {
  const sockets = snapshot.trim().split(/\n/).map(line => line.trim()).filter(Boolean).map(socket)
  const main = sockets.filter(item => item.port === port).flatMap(item => item.owners)
  assert.equal(main.length, 1, 'Expected one server port owner')
  const server = main[0]
  const { parent, argv } = processInfo(server.pid)
  assert.equal(parent, starter, 'Not the starter’s child')
  assert.equal(server.name, 'node')
  assert.deepEqual(argv.slice(0, 2), ['/usr/bin/node', '/opt/autobyteus/server-package/dist/app.js'])

  const report = []
  for (const { local, owners } of sockets) {
    for (const { pid, name } of owners) {
      let ancestor = pid
      const seen = new Set()
      while (ancestor !== server.pid) {
        assert.ok(ancestor > 1 && !seen.has(ancestor), 'Non-server listener: ' + local + ' ' + name + ' pid=' + pid)
        seen.add(ancestor)
        ancestor = processInfo(ancestor).parent
      }
      const role = pid === server.pid ? 'server' : 'server descendant'
      report.push(local + ' ' + name + ' pid=' + pid + ' (' + role + ')')
    }
  }
  return report
}

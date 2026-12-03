// autobyteus-623 AC-006 proof helper: evaluates an expression in an Electron main process through its inspector on
// 127.0.0.1:<port> (opened by SIGUSR1 on the test app only). Usage: node main-eval.mjs <port> <expression>
const [port, expression] = process.argv.slice(2)
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
const socket = new WebSocket(targets[0].webSocketDebuggerUrl)
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject })
socket.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true, includeCommandLineAPI: true } }))
const reply = await new Promise((resolve) => { socket.onmessage = (event) => { const m = JSON.parse(event.data); if (m.id === 1) resolve(m) } })
console.log(JSON.stringify(reply.result?.result?.value ?? reply.result ?? reply))
socket.close()

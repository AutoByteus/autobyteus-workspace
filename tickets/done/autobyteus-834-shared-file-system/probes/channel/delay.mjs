// How long the event loop of a node is held up: preload with --import; prints every 5 s while busy.
import { monitorEventLoopDelay } from 'node:perf_hooks'
const h = monitorEventLoopDelay({ resolution: 1 }); h.enable(); let c = process.cpuUsage()
setInterval(() => { const n = process.cpuUsage(c); c = process.cpuUsage(); const cpu = (n.user + n.system) / 5e4; if (cpu > 5) console.log(`loop delay ms p50 ${(h.percentile(50) / 1e6).toFixed(1)} p99 ${(h.percentile(99) / 1e6).toFixed(1)} max ${(h.max / 1e6).toFixed(1)}  cpu ${cpu.toFixed(0)}%`); h.reset() }, 5000).unref()

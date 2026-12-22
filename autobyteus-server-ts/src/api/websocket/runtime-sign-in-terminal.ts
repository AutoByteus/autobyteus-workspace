import type { FastifyInstance } from "fastify";
import { getAgentRuntimeStatusService } from "../../runtime-management/agent-runtimes/agent-runtime-status-service.js";
import { encodeOutput, parseMessage } from "../../services/terminal-streaming/terminal-messages.js";
import { registerGatedWebSocketRoute } from "./gated-websocket-route.js";

/** A window attaches to the node's login. Neither opening nor closing it controls that login. */
export function registerRuntimeSignInTerminal(app: FastifyInstance) {
  registerGatedWebSocketRoute(app, "/ws/agent-runtimes/:runtimeKind/sign-in", (socket, req) => {
    const { runtimeKind } = req.params as { runtimeKind: string };
    const terminal = getAgentRuntimeStatusService().terminal(runtimeKind);
    const ended = () => { socket.send(JSON.stringify({ type: "ended" })); socket.close(); };
    if (!terminal) return ended();
    const detach = terminal.attach({ output: data => socket.send(encodeOutput(data)), ended });
    socket.on("close", detach);
    socket.on("error", detach);
    socket.on("message", async raw => {
      try {
        const data = parseMessage(raw.toString());
        if (data.type === "input" && typeof data.data === "string") {
          await terminal.write(Buffer.from(data.data, "base64"));
        } else if (data.type === "resize") {
          const { rows = 24, cols = 80 } = data;
          if ([rows, cols].every(n => Number.isInteger(n) && n > 0 && n <= 4096)) terminal.resize(rows, cols);
        }
      } catch { /* No frame contents or errors from the PTY are logged. */ }
    });
  });
}

// Drives one isolated AutoByteus desktop instance through its window (Chrome DevTools protocol), as a person's window
// does: the app attaches its own credential to the requests, and this code never reads it.
export const openWindow = async (controlPort) => {
  const targets = await (await fetch(`http://127.0.0.1:${controlPort}/json/list`)).json();
  const page = targets.find((target) => target.type === "page" && !target.url.startsWith("devtools://"));
  if (!page) throw new Error("no window");
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = () => reject(new Error("no DevTools connection")); });
  const waiting = new Map();
  let next = 0;
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    waiting.get(message.id)?.(message);
    waiting.delete(message.id);
  };
  const call = (method, params) => new Promise((resolve) => { const id = ++next; waiting.set(id, resolve); socket.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expression) => {
    const { result, error } = await call("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (error || result.exceptionDetails) throw new Error(JSON.stringify(error ?? result.exceptionDetails.exception?.description ?? result.exceptionDetails).slice(0, 600));
    return result.result.value;
  };
  return { evaluate, call, close: () => socket.close(), url: page.url };
};

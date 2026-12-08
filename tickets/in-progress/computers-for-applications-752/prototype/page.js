// The application page side of the prototype: derive the page bases from a bootstrap transport (as the SDK would),
// list the application's computers, show the first one's screen with noVNC, then type one key in Control mode.
import RFB from "@novnc/novnc";

const report = (result) => window.parent.postMessage({ prototype: result }, "*");
const parentOf = (url, lastSegment) => {
  const parsed = new URL(url);
  const segments = parsed.pathname.split("/");
  if (segments.at(-1) !== lastSegment) throw new Error(`transport URL does not end with /${lastSegment}`);
  parsed.pathname = segments.slice(0, -1).join("/");
  return parsed.toString();
};

const run = async () => {
  const result = { origin: self.origin, localStorageThrows: false };
  try { window.localStorage.getItem("x"); } catch { result.localStorageThrows = true; }
  const transport = JSON.parse(decodeURIComponent(location.hash.slice(1)));
  const httpBase = parentOf(transport.backendBaseUrl, "backend");
  const wsBase = parentOf(transport.agentCommunicationWebSocketBaseUrl, "agent-communication");
  const list = await (await fetch(`${httpBase}/computers`)).json();
  result.list = list;
  const computerId = list.computers[0].computerId;
  const box = document.getElementById("screen");
  const rfb = new RFB(box, `${wsBase}/computers/${encodeURIComponent(computerId)}/screen?mode=control`, { shared: true });
  rfb.scaleViewport = true;
  rfb.addEventListener("connect", () => {
    result.connected = true;
    setTimeout(() => {
      const canvas = box.querySelector("canvas");
      const ctx = canvas.getContext("2d");
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let nonBlack = 0;
      for (let i = 0; i < data.length; i += 4) if (data[i] + data[i + 1] + data[i + 2] > 30) nonBlack += 1;
      result.canvas = { width: canvas.width, height: canvas.height, nonBlackPixels: nonBlack };
      rfb.sendKey(0x61, "KeyA"); // "a"
      setTimeout(() => { rfb.disconnect(); report(result); }, 500);
    }, 3000);
  });
  rfb.addEventListener("disconnect", (e) => { if (!result.connected) { result.disconnect = e.detail; report(result); } });
};
run().catch((error) => report({ error: String(error) }));

import { ref, computed } from "vue";
import { getActiveRemoteAccessCredential } from "~/utils/remoteAccess/authorizedTransport";
import { buildAuthenticatedWebSocketUrl } from "~/utils/remoteAccess/websocketAuth";
import {
  createTerminalOutputDecoder,
  decodeTerminalOutputChunk,
  encodeTerminalInput,
  flushTerminalOutputDecoder,
  type TerminalOutputDecoder,
} from "~/utils/terminalTransportCodec";

export type ConnectionStatus = "disconnected" | "connecting" | "connected";

/** Shared byte protocol. URLs, frames and parser exceptions can contain private text. */
export function useTerminalTransport(endpoint: () => string | null, onEnded?: () => void) {
  const connectionStatus = ref<ConnectionStatus>("disconnected");
  const errorMessage = ref("");

  let ws: WebSocket | null = null;
  let outputCallback: ((data: string) => void) | null = null;
  let outputDecoder: TerminalOutputDecoder = createTerminalOutputDecoder();

  const isConnected = computed(() => connectionStatus.value === "connected");
  const isConnecting = computed(() => connectionStatus.value === "connecting");

  const resetOutputDecoder = () => {
    outputDecoder = createTerminalOutputDecoder();
  };

  const flushAndResetOutputDecoder = () => {
    try {
      const remainingOutput = flushTerminalOutputDecoder(outputDecoder);
      if (remainingOutput && outputCallback) {
        outputCallback(remainingOutput);
      }
    } finally {
      resetOutputDecoder();
    }
  };

  const connect = () => {
    if (connectionStatus.value !== "disconnected") {
      return;
    }

    const baseWsUrl = endpoint();
    if (!baseWsUrl) {
      errorMessage.value = "No terminal root path provided";
      return;
    }

    const credential = getActiveRemoteAccessCredential();
    const wsUrl = credential
      ? buildAuthenticatedWebSocketUrl(baseWsUrl, credential)
      : baseWsUrl;

    resetOutputDecoder();
    connectionStatus.value = "connecting";
    errorMessage.value = "";

    try {
      const socket = new WebSocket(wsUrl);
      ws = socket;

      socket.onopen = () => {
        if (ws !== socket) return;
        connectionStatus.value = "connected";
        errorMessage.value = "";
      };

      socket.onmessage = (event) => {
        if (ws !== socket) return;
        try {
          const message = JSON.parse(event.data);

          if (message.type === "output" && message.data) {
            const decoded = decodeTerminalOutputChunk(
              outputDecoder,
              message.data,
            );
            if (decoded && outputCallback) {
              outputCallback(decoded);
            }
          } else if (message.type === "error") {
            errorMessage.value = message.message;
          } else if (message.type === "ended") {
            disconnect();
            onEnded?.();
          } else if (message.type === "closed") {
            disconnect();
          }
        } catch { /* A malformed frame is never logged. */ }
      };

      socket.onclose = (event) => {
        if (ws !== socket) return;
        flushAndResetOutputDecoder();
        connectionStatus.value = "disconnected";
        if (!event.wasClean && !errorMessage.value) {
          errorMessage.value = event.reason || "Connection lost";
        }
        ws = null;
      };

      socket.onerror = (event) => {
        if (ws !== socket) return;
        if (!errorMessage.value) {
          errorMessage.value = "WebSocket connection error";
        }
      };
    } catch (err) {
      connectionStatus.value = "disconnected";
      errorMessage.value = "Connection failed";
    }
  };

  const disconnect = () => {
    if (ws) {
      ws.close();
      ws = null;
    }
    flushAndResetOutputDecoder();
    connectionStatus.value = "disconnected";
  };

  const sendInput = (data: string) => {
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      return;
    }

    ws.send(
      JSON.stringify({
        type: "input",
        data: encodeTerminalInput(data),
      }),
    );
  };

  const sendResize = (rows: number, cols: number) => {
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      return;
    }

    ws.send(
      JSON.stringify({
        type: "resize",
        rows,
        cols,
      }),
    );
  };

  const onOutput = (callback: (data: string) => void) => {
    outputCallback = callback;
  };

  return {
    connectionStatus,
    errorMessage,
    isConnected,
    isConnecting,
    connect,
    disconnect,
    sendInput,
    sendResize,
    onOutput,
  };
}

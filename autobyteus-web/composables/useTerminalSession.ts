import { ref, unref, type MaybeRef } from "vue";
import { v4 as uuidv4 } from "uuid";
import { useWindowNodeContextStore } from "~/stores/windowNodeContextStore";
import type { TerminalTarget } from "~/types/terminal/TerminalTarget";
import { useTerminalTransport } from "./useTerminalTransport";
export type ConnectionStatus = TerminalSession["connectionStatus"]["value"];

export type TerminalDefaultCwd = "server-home";

export interface TerminalSessionOptions {
  target: MaybeRef<TerminalTarget | null | undefined>;
  defaultCwd?: TerminalDefaultCwd;
  sessionId?: string;
}

export type TerminalSession = ReturnType<typeof useTerminalSession>;

export function useTerminalSession(options: TerminalSessionOptions) {
  const sessionId = ref(options.sessionId || uuidv4());
  type TerminalConnectionTarget =
    | {
        mode: "explicit";
        target: TerminalTarget;
      }
    | {
        mode: "server-home";
      };

  const getConnectionTarget = (): TerminalConnectionTarget | null => {
    const target = unref(options.target);
    if (target) {
      return {
        mode: "explicit",
        target,
      };
    }
    if (options.defaultCwd === "server-home") {
      return {
        mode: "server-home",
      };
    }
    return null;
  };

  const buildTerminalWebSocketUrl = (
    connectionTarget: TerminalConnectionTarget,
  ): string => {
    const windowNodeContextStore = useWindowNodeContextStore();
    const wsBaseUrl = windowNodeContextStore.getBoundEndpoints().terminalWs;
    const endpoint = new URL(
      `${wsBaseUrl.replace(/\/+$/, "")}/${encodeURIComponent(sessionId.value)}`,
      typeof window !== "undefined" ? window.location.href : "http://localhost",
    );
    if (connectionTarget.mode === "explicit") {
      endpoint.searchParams.set("cwd", connectionTarget.target.rootPath);
    }
    return endpoint.toString();
  };

  const transport = useTerminalTransport(() => {
    const target = getConnectionTarget();
    return target && buildTerminalWebSocketUrl(target);
  });
  return { ...transport, sessionId };
}

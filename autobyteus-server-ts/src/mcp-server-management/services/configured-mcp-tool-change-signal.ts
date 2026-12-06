export type ConfiguredMcpToolChangeListener = () => void;

const logger = { warn: (...args: unknown[]) => console.warn(...args) };

/**
 * Whether the configured MCP tools in the tool registry are settled, and a signal after each change of them
 * (autobyteus-741, DS-004). `McpConfigService` is its only writer: it wraps every operation that replaces a
 * server's tools in `runReplacement`, and calls `notifyChanged` after it unregistered a server's tools.
 *
 * The tools are settled when no declared startup load is pending and no replacement runs. A new signal is
 * settled: a host that runs no startup load never declares one. The signal carries no data; a listener reads
 * what it needs. Listeners are called in order, synchronously after the state update; one that throws is logged
 * and does not stop the others.
 */
export class ConfiguredMcpToolChangeSignal {
  private readonly listeners = new Set<ConfiguredMcpToolChangeListener>();
  private startupLoadPending = false;
  private replacing = 0;

  isSettled(): boolean {
    return !this.startupLoadPending && this.replacing === 0;
  }

  /** This process will run the startup load: not settled until a replacement that completes it ends. */
  declareStartupLoad(): void {
    this.startupLoadPending = true;
  }

  /**
   * Runs an operation that replaces configured MCP tools: not settled while it runs. When it ends, with success or
   * failure, the listeners are told; its result is returned and its error rethrown.
   */
  async runReplacement<T>(
    operation: () => Promise<T>,
    options: Readonly<{ completesStartupLoad?: boolean }> = {},
  ): Promise<T> {
    this.replacing += 1;
    try {
      return await operation();
    } finally {
      this.replacing -= 1;
      if (options.completesStartupLoad) this.startupLoadPending = false;
      this.notifyChanged();
    }
  }

  /** Configured MCP tools were removed from the registry (a server disabled or deleted). */
  notifyChanged(): void {
    for (const listener of [...this.listeners]) {
      try {
        listener();
      } catch (error) {
        logger.warn("CONFIGURED_MCP_TOOL_CHANGE_LISTENER_FAILED", error);
      }
    }
  }

  /** Adds a listener; the returned function removes it. */
  subscribe(listener: ConfiguredMcpToolChangeListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

/** The configured MCP tools of a host that registers none (the standalone application host): always settled. */
export const NO_CONFIGURED_MCP_TOOL_CHANGES: Pick<ConfiguredMcpToolChangeSignal, "isSettled" | "subscribe"> = Object.freeze({
  isSettled: () => true,
  subscribe: () => () => undefined,
});

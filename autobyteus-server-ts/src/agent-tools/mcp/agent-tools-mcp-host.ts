import { AgentToolsMcpToolListReads } from "./agent-tools-mcp-tool-list-reads.js";
import { defaultToolRegistry } from "autobyteus-ts/tools/registry/tool-registry.js";
import type { LoggingConfig } from "../../config/logging-config.js";
import { AgentToolMcpCatalog } from "./agent-tool-mcp-catalog.js";
import { AgentToolMcpSessionRegistry } from "./agent-tool-mcp-session-registry.js";
import { AgentToolMcpToolExecutor } from "./agent-tool-mcp-tool-executor.js";
import { AgentToolsMcpMethodDispatcher } from "./agent-tools-mcp-method-dispatcher.js";
import { AgentToolsMcpResultMapper } from "./agent-tools-mcp-result-mapper.js";
import { AgentToolsMcpSchemaMapper } from "./agent-tools-mcp-schema-mapper.js";
import { AgentToolsMcpLocalAccessGate } from "./agent-tools-mcp-local-access.js";
import { AgentToolsMcpLocalServer } from "./agent-tools-mcp-local-server.js";
import { AgentToolsMcpSessionStreams } from "./agent-tools-mcp-session-streams.js";
import { ConfiguredMcpAgentToolSourceResolver } from "./configured-mcp/configured-mcp-agent-tool-source-resolver.js";
import { buildDefaultAgentToolMcpAdapterProviders } from "./providers/default-agent-tool-mcp-adapter-providers.js";
import type { PeerDiscoveryAccess } from "../../agent-collaboration/execution/remote/peer-discovery-channel.js";
import type { AgentToolMcpSessionAuthorityFactory } from "./agent-tool-mcp-session-authority.js";
import { createAgentToolMcpSessionAuthorityFactory } from "./scoped-agent-tool-mcp-session-authority.js";

export interface AgentToolsMcpHost {
  readonly sessionAuthorities: AgentToolMcpSessionAuthorityFactory;
  readonly staticAdapterToolNames: ReadonlySet<string>;
  listen(): Promise<void>;
  close(): Promise<void>;
}

const createReadonlySetSnapshot = <T>(values: Iterable<T>): ReadonlySet<T> => {
  const source = new Set(values);
  let snapshot: ReadonlySet<T>;
  snapshot = Object.freeze({
    get size(): number { return source.size; },
    has: (value: T): boolean => source.has(value),
    entries: (): SetIterator<[T, T]> => source.entries(),
    keys: (): SetIterator<T> => source.keys(),
    values: (): SetIterator<T> => source.values(),
    [Symbol.iterator]: (): SetIterator<T> => source[Symbol.iterator](),
    forEach: (
      callback: (value: T, value2: T, set: ReadonlySet<T>) => void,
      thisArg?: unknown,
    ): void => source.forEach((value) => callback.call(thisArg, value, value, snapshot)),
  });
  return snapshot;
};

class DefaultAgentToolsMcpHost implements AgentToolsMcpHost {
  readonly sessionAuthorities: AgentToolMcpSessionAuthorityFactory;
  readonly staticAdapterToolNames: ReadonlySet<string>;
  private readonly registry = new AgentToolMcpSessionRegistry();
  private readonly streams = new AgentToolsMcpSessionStreams();
  private readonly localServer: AgentToolsMcpLocalServer;
  private closing = false;
  private closed = false;
  private closePromise: Promise<void> | null = null;

  constructor(loggingConfig: LoggingConfig, peerDiscovery: PeerDiscoveryAccess) {
    const catalog = new AgentToolMcpCatalog({
      providers: buildDefaultAgentToolMcpAdapterProviders({ peerDiscovery }),
      schemaMapper: new AgentToolsMcpSchemaMapper(),
      registry: defaultToolRegistry,
      configuredMcpSourceResolver: new ConfiguredMcpAgentToolSourceResolver({
        registry: defaultToolRegistry,
      }),
    });
    const toolListReads = new AgentToolsMcpToolListReads();
    const dispatcher = new AgentToolsMcpMethodDispatcher({
      toolListReads,
      catalog,
      toolExecutor: new AgentToolMcpToolExecutor({ catalog }),
      resultMapper: new AgentToolsMcpResultMapper(),
    });
    this.staticAdapterToolNames = createReadonlySetSnapshot(
      catalog.listStaticAdapterToolNames(),
    );
    this.localServer = new AgentToolsMcpLocalServer({
      loggingConfig,
      routeDependencies: Object.freeze({
        registry: this.registry,
        dispatcher,
        localAccessGate: new AgentToolsMcpLocalAccessGate(),
        streams: this.streams,
      }),
    });
    this.sessionAuthorities = createAgentToolMcpSessionAuthorityFactory({
      toolListReads,
      registry: this.registry,
      catalog,
      streams: this.streams,
      getLocalBaseUrl: () => this.localServer.requireBaseUrl(),
      assertHostOpen: () => this.assertOpen(),
    });
  }

  listen(): Promise<void> {
    this.assertOpen();
    return this.localServer.listen();
  }

  close(): Promise<void> {
    this.closePromise ??= this.closeInternal();
    return this.closePromise;
  }

  private async closeInternal(): Promise<void> {
    this.closing = true;
    try {
      // Held GET streams would keep the local server from closing.
      this.streams.closeAll();
      await this.localServer.close();
    } finally {
      this.registry.clear();
      this.closed = true;
      this.closing = false;
    }
  }

  private assertOpen(): void {
    if (this.closing || this.closed) {
      throw new Error("Agent Tools MCP host is closed.");
    }
  }
}

export const createAgentToolsMcpHost = (input: Readonly<{
  loggingConfig: LoggingConfig;
  /** The host's discovery for the discovery tools (autobyteus-500 FU-011). */
  peerDiscovery: PeerDiscoveryAccess;
}>): AgentToolsMcpHost => {
  if (!input?.loggingConfig) {
    throw new Error("Agent Tools MCP host logging configuration is required.");
  }
  if (!input.peerDiscovery) throw new Error("Agent Tools MCP host peer discovery is required.");
  return new DefaultAgentToolsMcpHost(input.loggingConfig, input.peerDiscovery);
};

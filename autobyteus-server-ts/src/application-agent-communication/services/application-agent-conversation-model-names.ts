import type { ModelCatalogService } from "../../llm-management/services/model-catalog-service.js";

/** The longest one page read waits for a runtime's model list before it shows the model's identifier. */
const MODEL_NAME_READ_MS = 3_000;

/**
 * A model's display name for the chat's header (autobyteus-844 contract A): the node's model catalog, else the identifier.
 * A name once read is kept for the process: listing an external runtime's models starts its server.
 */
export class ApplicationAgentConversationModelNames {
  private readonly names = new Map<string, string>();

  constructor(private readonly catalog: Pick<ModelCatalogService, "resolveExactCurrentLlmModel">, private readonly readMs = MODEL_NAME_READ_MS) {}

  async of(runtimeKind: string, llmModelIdentifier: string): Promise<string> {
    const key = `${runtimeKind}\n${llmModelIdentifier}`;
    const known = this.names.get(key);
    if (known) return known;
    let timer: NodeJS.Timeout | undefined;
    try {
      const listed = await Promise.race([
        this.catalog.resolveExactCurrentLlmModel(runtimeKind, llmModelIdentifier),
        new Promise<null>((resolve) => { timer = setTimeout(resolve, this.readMs, null); }),
      ]);
      const name = listed?.display_name;
      if (name) this.names.set(key, name);
      return name || llmModelIdentifier;
    } catch (error) {
      console.warn(`[application-conversation] the name of ${llmModelIdentifier} could not be read: ${String(error)}`);
      return llmModelIdentifier;
    } finally {
      clearTimeout(timer);
    }
  }
}

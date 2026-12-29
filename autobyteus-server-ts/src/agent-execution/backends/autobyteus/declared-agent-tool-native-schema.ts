import { McpSchemaMapper } from "autobyteus-ts/tools/mcp/schema-mapper.js";
import type { ParameterSchema } from "autobyteus-ts/utils/parameter-schema.js";
import {
  canonicalizeDeclaredAgentToolSchema,
  type DeclaredAgentToolInputSchema,
} from "../../../declared-agent-tools/declared-agent-tool.js";

/** The native runtime's parameter schema of a declared tool; refused when it would say something else. */
export class DeclaredAgentToolNativeSchemaProjector {
  constructor(private readonly mapper = new McpSchemaMapper()) {}

  project(inputSchema: DeclaredAgentToolInputSchema): ParameterSchema {
    const projected = this.mapper.mapToAutobyteusSchema(
      structuredClone(inputSchema) as Record<string, unknown>,
    );
    const expected = JSON.stringify(canonicalizeDeclaredAgentToolSchema(inputSchema));
    const actual = JSON.stringify(
      canonicalizeDeclaredAgentToolSchema(projected.toJsonSchema()),
    );
    if (actual !== expected) {
      throw new Error(
        "Agent tool input schema cannot be represented faithfully by the AutoByteus runtime.",
      );
    }
    return projected;
  }
}

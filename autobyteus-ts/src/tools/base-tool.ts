import { EventEmitter } from 'events';
import {
  ParameterSchema,
  ParameterDefinition,
  ParameterType,
  parameterTypeOfJsonType
} from '../utils/parameter-schema.js';
import { ToolConfig } from './tool-config.js';
import { ToolArgumentsError } from './tool-arguments-error.js';
import { toolArgumentsRefusal, type ArgumentProblem } from './tool-argument-feedback.js';
import { ToolState } from './tool-state.js';
import type { ToolDefinition } from './registry/tool-definition.js';

export type ToolExecutionOptions = {
  signal?: AbortSignal | null;
  turnId?: string | null;
  invocationId?: string | null;
  mediaOperationTimeoutMs?: number | null;
};

export type ToolResultExecutionMode = 'in_process' | 'external_result';

export type ToolExecutionPreparation<TArgs extends Record<string, unknown> = Record<string, unknown>> = {
  toolName: string;
  args: TArgs;
  resultExecutionMode: ToolResultExecutionMode;
};

export type ToolClass = {
  new (config?: ToolConfig): BaseTool;
  getName(): string;
  getDescription(): string;
  getArgumentSchema(): ParameterSchema | null;
  getConfigSchema(): ParameterSchema | null;
  CATEGORY?: string;
};

export abstract class BaseTool<
  TContext = unknown,
  TArgs extends Record<string, unknown> = Record<string, unknown>,
  TResult = unknown
> extends EventEmitter {
  protected agentId: string | null = null;
  public definition: ToolDefinition | null = null; // Injected by registry
  protected config: ToolConfig | undefined;
  public toolState: ToolState;

  constructor(config?: ToolConfig) {
    super();
    this.config = config;
    this.toolState = new ToolState();
  }

  static getName(): string {
    return this.name;
  }

  static getDescription(): string {
     throw new Error("Subclasses must implement getDescription().");
  }

  static getArgumentSchema(): ParameterSchema | null {
     throw new Error("Subclasses must implement getArgumentSchema().");
  }

  static getConfigSchema(): ParameterSchema | null {
    return null;
  }

  public setAgentId(agentId: string): void {
    if (!agentId || typeof agentId !== 'string') {
      console.error(`Attempted to set invalid agentId: ${agentId}`);
      return;
    }
    this.agentId = agentId;
  }

  protected getArgumentSchema(): ParameterSchema | null {
    return (this.constructor as typeof BaseTool).getArgumentSchema();
  }

  protected getName(): string {
    return (this.constructor as typeof BaseTool).getName();
  }

  protected getToolResultExecutionMode(
    _context: TContext,
    _args: TArgs,
    _options: ToolExecutionOptions
  ): ToolResultExecutionMode | Promise<ToolResultExecutionMode> {
    return 'in_process';
  }

  private coerceArgumentTypes(args: Record<string, unknown>): Record<string, unknown> {
    const argSchema = this.getArgumentSchema();
    if (!argSchema) {
      return args;
    }
    return this.coerceObjectRecursively(args, argSchema);
  }

  private coerceObjectRecursively(data: Record<string, unknown>, schema: ParameterSchema): Record<string, unknown> {
    const coerced: Record<string, unknown> = { ...data };
    for (const [name, value] of Object.entries(data)) {
      const paramDef = schema.getParameter(name);
      if (paramDef) {
        coerced[name] = this.coerceValueRecursively(value, paramDef);
      }
    }
    return coerced;
  }

  private coerceValueRecursively(value: unknown, paramDef: ParameterDefinition): unknown {
    if (value === null || value === undefined) {
      return value;
    }

    if (paramDef.type === ParameterType.ARRAY && value === '') {
      return [];
    }

    // A model may write an array or object argument as JSON text. Text that spells the declared type
    // is that value, as text for an integer or a boolean already is; the parsed value is then coerced
    // like one that arrived parsed. Any other text stays as it is and validation refuses it.
    if (typeof value === 'string' && (paramDef.type === ParameterType.ARRAY || paramDef.type === ParameterType.OBJECT)) {
      const parsed = this.parseJsonTextOfType(value, paramDef.type);
      if (parsed !== undefined) {
        return this.coerceValueRecursively(parsed, paramDef);
      }
    }

    if (paramDef.type === ParameterType.OBJECT && paramDef.objectSchema && this.isPlainObject(value)) {
      return this.coerceObjectRecursively(value, paramDef.objectSchema);
    }

    if (paramDef.type === ParameterType.ARRAY && Array.isArray(value)) {
      const itemSchema = paramDef.arrayItemSchema;
      if (itemSchema instanceof ParameterSchema) {
        return value.map((item) => (this.isPlainObject(item) ? this.coerceObjectRecursively(item, itemSchema) : item));
      }
      if (itemSchema && typeof itemSchema === 'object' && (itemSchema as any).type === 'object') {
        const tempSchema = this.buildSchemaFromJsonSchema(itemSchema as Record<string, unknown>);
        if (tempSchema) {
          return value.map((item) => (this.isPlainObject(item) ? this.coerceObjectRecursively(item, tempSchema) : item));
        }
      }
      return value;
    }

    if (typeof value === 'string') {
      if (paramDef.type === ParameterType.INTEGER) {
        const intVal = parseInt(value, 10);
        if (!Number.isNaN(intVal)) {
          return intVal;
        }
      } else if (paramDef.type === ParameterType.FLOAT) {
        const floatVal = parseFloat(value);
        if (!Number.isNaN(floatVal)) {
          return floatVal;
        }
      } else if (paramDef.type === ParameterType.BOOLEAN) {
        const lowerVal = value.toLowerCase();
        if (['true', '1', 'yes'].includes(lowerVal)) {
          return true;
        }
        if (['false', '0', 'no'].includes(lowerVal)) {
          return false;
        }
      }
    }

    return value;
  }

  /** The array or object that `text` spells in JSON, or `undefined` when it is not JSON of `type`. */
  private parseJsonTextOfType(
    text: string,
    type: ParameterType.ARRAY | ParameterType.OBJECT
  ): unknown[] | Record<string, unknown> | undefined {
    let parsed: unknown;
    try {
      parsed = JSON.parse(text.trim());
    } catch {
      return undefined;
    }
    if (type === ParameterType.ARRAY) {
      return Array.isArray(parsed) ? parsed : undefined;
    }
    return this.isPlainObject(parsed) ? parsed : undefined;
  }

  private buildSchemaFromJsonSchema(schema: Record<string, unknown>): ParameterSchema | null {
    const props = schema.properties ?? {};
    const required: string[] = Array.isArray(schema.required) ? schema.required : [];
    const tempSchema = new ParameterSchema();
    for (const [propName, propDetails] of Object.entries(props)) {
      const details = propDetails as Record<string, unknown>;
      const typeStr = (details.type ?? 'string') as string;
      const paramType = parameterTypeOfJsonType(typeStr);
      let arrayItemSchema: ParameterType | ParameterSchema | Record<string, unknown> | undefined;
      if (details.items !== undefined) {
        if (typeof details.items === 'string' && Object.values(ParameterType).includes(details.items as ParameterType)) {
          arrayItemSchema = details.items as ParameterType;
        } else if (details.items && typeof details.items === 'object') {
          arrayItemSchema = details.items as Record<string, unknown>;
        }
      }
      tempSchema.addParameter(new ParameterDefinition({
        name: propName,
        type: paramType,
        description: String(details.description ?? ''),
        required: required.includes(propName),
        arrayItemSchema
      }));
    }
    return tempSchema;
  }

  /** The required parameters that are missing, then each argument that does not fit its parameter. */
  private findArgumentProblems(schema: ParameterSchema, data: Record<string, unknown>): ArgumentProblem[] {
    const problems: ArgumentProblem[] = schema
      .getMissingRequiredParameters(data)
      .map((parameter) => ({ kind: 'missing', parameter }));
    for (const [key, value] of Object.entries(data)) {
      const parameter = schema.getParameter(key);
      if (!parameter) {
        continue;
      }
      const kind = this.findValueProblem(value, parameter);
      if (kind) {
        problems.push({ kind, parameter, received: value });
      }
    }
    return problems;
  }

  /** Why `value` does not fit `paramDef`; `null` when it does. */
  private findValueProblem(value: unknown, paramDef: ParameterDefinition): 'type' | 'enum' | 'pattern' | null {
    if (value === null || value === undefined) {
      return paramDef.required ? 'type' : null;
    }

    switch (paramDef.type) {
      case ParameterType.STRING: {
        if (typeof value !== 'string') return 'type';
        if (paramDef.pattern) {
          try {
            const regex = new RegExp(paramDef.pattern);
            if (!regex.test(value)) return 'pattern';
          } catch {
            return 'pattern';
          }
        }
        return null;
      }
      case ParameterType.INTEGER:
        return typeof value === 'number' && Number.isInteger(value) ? null : 'type';
      case ParameterType.FLOAT:
        return typeof value === 'number' && !Number.isNaN(value) ? null : 'type';
      case ParameterType.BOOLEAN:
        return typeof value === 'boolean' ? null : 'type';
      case ParameterType.ENUM:
        return typeof value === 'string' && (paramDef.enumValues ?? []).includes(value) ? null : 'enum';
      case ParameterType.OBJECT:
        return this.isPlainObject(value) ? null : 'type';
      case ParameterType.ARRAY:
        return Array.isArray(value) ? null : 'type';
      default:
        return null;
    }
  }

  private isPlainObject(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  public async prepareExecution(
    context: TContext,
    args: TArgs = {} as TArgs,
    options: ToolExecutionOptions = {}
  ): Promise<ToolExecutionPreparation<TArgs>> {
    const toolName = this.getName();
    const coercedArgs = this.prepareArguments(context, args, options, toolName);
    const resultExecutionMode = this.normalizeToolResultExecutionMode(
      await this.getToolResultExecutionMode(context, coercedArgs, options),
      toolName
    );

    return { toolName, args: coercedArgs, resultExecutionMode };
  }

  public async execute(context: TContext, args: TArgs = {} as TArgs, options: ToolExecutionOptions = {}): Promise<TResult> {
     const prepared = await this.prepareExecution(context, args, options);
     if (options.signal?.aborted) {
       throw new Error(`Tool '${prepared.toolName}' execution aborted before start.`);
     }

     return this._execute(context, prepared.args, options);
  }

  protected abstract _execute(context: TContext, args?: TArgs, options?: ToolExecutionOptions): Promise<TResult>;

  private prepareArguments(
    context: TContext,
    args: TArgs,
    options: ToolExecutionOptions,
    toolName: string
  ): TArgs {
     const contextAgentId = (context as { agentId?: string } | null | undefined)?.agentId;
     if (this.agentId === null && typeof contextAgentId === 'string') {
       this.setAgentId(contextAgentId);
     }

     const coercedArgs = this.coerceArgumentTypes(args);
     const argSchema = this.getArgumentSchema();

     if (argSchema) {
       const problems = this.findArgumentProblems(argSchema, coercedArgs);
       if (problems.length > 0) {
         const refusal = toolArgumentsRefusal(toolName, problems);
         console.error(`Invalid arguments for tool '${toolName}': ${refusal}`);
         throw new ToolArgumentsError(refusal);
       }
     } else if (Object.keys(coercedArgs).length > 0) {
       console.warn(
         `Tool '${toolName}' does not define an argument schema but received arguments: ${JSON.stringify(coercedArgs)}.`
       );
     }

     if (options.signal?.aborted) {
       throw new Error(`Tool '${toolName}' execution aborted before start.`);
     }

     return coercedArgs as TArgs;
  }

  private normalizeToolResultExecutionMode(
    mode: ToolResultExecutionMode,
    toolName: string
  ): ToolResultExecutionMode {
    if (mode === 'in_process' || mode === 'external_result') {
      return mode;
    }
    throw new Error(`Invalid tool result execution mode for tool '${toolName}': ${String(mode)}`);
  }

  public async cleanup(): Promise<void> {
    // no-op
  }
}

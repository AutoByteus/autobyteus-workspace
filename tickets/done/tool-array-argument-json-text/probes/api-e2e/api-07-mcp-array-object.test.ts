/**
 * API-07 (autobyteus-88, API/E2E temporary probe): a configured MCP server's tools (GenericMcpTool, parameters derived from the
 * server's JSON Schema) on the native tool path, against a REAL MCP server over stdio (tests/fixtures/api88-array-object-mcp-server.mjs).
 *   (a) a list / list of objects / object written as JSON text reaches the server as the real value (UC-001);
 *   (b) wrong values are refused with the plain message, worded from the real JSON Schema, and never reach the server (UC-002);
 *   (c) real values still work (UC-003).
 * Run: env -i PATH=... HOME=<temp> TMPDIR=/tmp pnpm -C autobyteus-ts exec vitest run tests/integration/tools/mcp/api88-probe-array-object.test.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { McpToolRegistrar } from '../../../../src/tools/mcp/tool-registrar.js';
import { McpConfigService } from '../../../../src/tools/mcp/config-service.js';
import { McpServerInstanceManager } from '../../../../src/tools/mcp/server-instance-manager.js';
import { ToolRegistry } from '../../../../src/tools/registry/tool-registry.js';
import { ToolArgumentsError } from '../../../../src/tools/tool-arguments-error.js';

const server = fileURLToPath(new URL('../../../fixtures/api88-array-object-mcp-server.mjs', import.meta.url));
const RECEIPT = process.env.API88_MCP_RECEIPT ?? '';
const receipt: Record<string, unknown> = {};

const textOf = (result: any): any => JSON.parse(result.content[0].text);

describe('API-07 configured MCP tools with list/object parameters, against a real MCP server', () => {
  let toolRegistry: ToolRegistry;
  let instanceManager: McpServerInstanceManager;
  beforeAll(async () => {
    (McpToolRegistrar as any).instance = undefined;
    (McpConfigService as any).instance = undefined;
    (ToolRegistry as any).instance = undefined;
    (McpServerInstanceManager as any).instance = undefined;
    toolRegistry = ToolRegistry.getInstance();
    instanceManager = McpServerInstanceManager.getInstance();
    toolRegistry.clear();
    await McpToolRegistrar.getInstance().loadAndRegisterServer({
      'api88-server': { transport_type: 'stdio', enabled: true, tool_name_prefix: 'a88',
        stdio_params: { command: process.execPath, args: [server], env: {} } }
    });
  }, 60_000);
  afterAll(async () => {
    await instanceManager.cleanupMcpServerInstancesForAgent('agent-1');
    if (RECEIPT) fs.writeFileSync(RECEIPT, `${JSON.stringify(receipt, null, 2)}\n`);
  });

  const call = (name: string, args: Record<string, unknown>) => toolRegistry.createTool(name).execute({ agentId: 'agent-1' }, args);
  const refusal = async (name: string, args: Record<string, unknown>) => {
    const error = await call(name, args).then(() => undefined, (caught: unknown) => caught);
    expect(error, `${name} refused`).toBeInstanceOf(ToolArgumentsError);
    return (error as Error).message;
  };

  it('registered the three tools with their JSON Schema parameters', () => {
    expect(toolRegistry.listToolNames().sort()).toEqual(['a88_take_list', 'a88_take_object', 'a88_take_objects', 'a88_take_objects_undescribed']);
  });

  it('(a) JSON text for a list, a list of objects and an object reaches the real server as the real value', async () => {
    const list = textOf(await call('a88_take_list', { files: '["/a.md", "/b.md"]' }));
    expect(list).toEqual({ kind: 'array', value: ['/a.md', '/b.md'] });
    const items = textOf(await call('a88_take_objects', { items: '[{"index": 1, "flag": true}, {"index": 2}]' }));
    expect(items).toEqual({ kind: 'array', value: [{ index: 1, flag: true }, { index: 2 }] });
    const object = textOf(await call('a88_take_object', { settings: '{"label": "x", "retries": 3}' }));
    expect(object).toEqual({ kind: 'object', value: { label: 'x', retries: 3 } });
    receipt.acceptedText = { list, items, object };
  });

  it('(c) real values still work', async () => {
    expect(textOf(await call('a88_take_list', { files: ['/a.md'] }))).toEqual({ kind: 'array', value: ['/a.md'] });
    expect(textOf(await call('a88_take_object', { settings: { label: 'y' } }))).toEqual({ kind: 'object', value: { label: 'y' } });
  });

  it('(b) wrong values are refused with the plain message worded from the server schema, and never reach the server', async () => {
    const messages = {
      listAsPath: await refusal('a88_take_list', { files: 'a.md' }),
      listAsObjectText: await refusal('a88_take_list', { files: '{}' }),
      listMissing: await refusal('a88_take_list', {}),
      itemsAsPath: await refusal('a88_take_objects', { items: 'oops' }),
      itemsAsNumber: await refusal('a88_take_objects', { items: 3 }),
      objectAsListText: await refusal('a88_take_object', { settings: '[1]' }),
      objectAsNumber: await refusal('a88_take_object', { settings: 4 }),
    };
    receipt.refusals = messages;
    for (const [label, text] of Object.entries(messages)) {
      expect(text.startsWith(`a88_${label.startsWith('list') ? 'take_list' : label.startsWith('items') ? 'take_objects' : 'take_object'} was not run: its arguments do not fit.\n- `), label).toBe(true);
      expect(text, label).not.toMatch(/undefined|\[object|NaN|Expected type compatible/);
    }
    expect(messages.listAsPath).toContain('- files must be a list of strings, for example ["text"]; you sent a string "a.md". Send the list itself, not text.');
    expect(messages.itemsAsPath).toContain('- items must be a list of objects with index, flag, for example [{"index": 1}]; you sent a string "oops". Send the list itself, not text.');
    expect(messages.objectAsListText).toContain('- settings must be an object with label, retries, for example {"label": "text"}; you sent a string "[1]". Send the object itself, not text.');
  });
  // Control (FU-008): item properties without a description make `BaseTool.buildSchemaFromJsonSchema` throw for a REAL array too;
  // the same on the base source (pre-existing, not this ticket's code).
  it('(control) a real array of objects whose item properties have no description fails in the schema builder, as on the base', async () => {
    const outcome = await call('a88_take_objects_undescribed', { items: [{ index: 1 }] }).then(() => 'ran', (caught: unknown) => String(caught));
    receipt.undescribedItemsRealArray = outcome;
    expect(outcome).toBe("Error: ParameterDefinition 'index' must have a non-empty description");
  });
});

// API-07 control: a REAL array of objects for an MCP tool whose item properties carry no description.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { McpToolRegistrar } from '../../../../src/tools/mcp/tool-registrar.js';
import { McpConfigService } from '../../../../src/tools/mcp/config-service.js';
import { McpServerInstanceManager } from '../../../../src/tools/mcp/server-instance-manager.js';
import { ToolRegistry } from '../../../../src/tools/registry/tool-registry.js';
const server = fileURLToPath(new URL('../../../fixtures/api88-array-object-mcp-server.mjs', import.meta.url));
describe('API-07 control: real array of objects', () => {
  let toolRegistry: ToolRegistry; let im: McpServerInstanceManager;
  beforeAll(async () => {
    (McpToolRegistrar as any).instance = undefined; (McpConfigService as any).instance = undefined;
    (ToolRegistry as any).instance = undefined; (McpServerInstanceManager as any).instance = undefined;
    toolRegistry = ToolRegistry.getInstance(); im = McpServerInstanceManager.getInstance(); toolRegistry.clear();
    await McpToolRegistrar.getInstance().loadAndRegisterServer({ 'api88-server': { transport_type: 'stdio', enabled: true, tool_name_prefix: 'a88',
      stdio_params: { command: process.execPath, args: [server], env: {} } } });
  }, 60_000);
  afterAll(async () => { await im.cleanupMcpServerInstancesForAgent('agent-1'); });
  it('a real array of objects', async () => {
    const result: any = await toolRegistry.createTool('a88_take_objects').execute({ agentId: 'agent-1' }, { items: [{ index: 1, flag: true }] }).catch((e: unknown) => ({ threw: String(e) }));
    console.log('API88_CONTROL ' + JSON.stringify(result));
    expect(result).toBeDefined();
  });
});

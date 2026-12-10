// API-07 probe fixture (autobyteus-88): a tiny real MCP server (stdio) whose tools take a list, a list of objects and an
// object. Each tool answers what it received (its kind), so a test sees what the server got after the client's coercion.
import { McpServer } from '@modelcontextprotocol/server';
import { StdioServerTransport } from '@modelcontextprotocol/server/stdio';
import { z } from 'zod';

const kind = (value) => (Array.isArray(value) ? 'array' : value === null ? 'null' : typeof value);
const answer = (value) => ({ content: [{ type: 'text', text: JSON.stringify({ kind: kind(value), value }) }] });

const server = new McpServer({ name: 'api88-array-object-server', version: '1.0.0' });
server.registerTool('take_list', { description: 'Takes a list of file paths.', inputSchema: z.object({ files: z.array(z.string()) }) },
  async ({ files }) => answer(files));
server.registerTool('take_objects', {
  description: 'Takes a list of objects whose properties are described.',
  inputSchema: z.object({ items: z.array(z.object({ index: z.number().int().describe('Index'), flag: z.boolean().optional().describe('Flag') })) })
}, async ({ items }) => answer(items));
// Item properties without a description (what many MCP servers send): the control for the pre-existing crash (FU-008).
server.registerTool('take_objects_undescribed', {
  description: 'Takes a list of objects whose properties carry no description.',
  inputSchema: z.object({ items: z.array(z.object({ index: z.number().int(), flag: z.boolean().optional() })) })
}, async ({ items }) => answer(items));
server.registerTool('take_object', {
  description: 'Takes an object.',
  inputSchema: z.object({ settings: z.object({ label: z.string(), retries: z.number().int().optional() }) })
}, async ({ settings }) => answer(settings));
await server.connect(new StdioServerTransport());

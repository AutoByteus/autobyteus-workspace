import type backend from '../backend/index.js';
import type { BackendClient } from '../../sdk/frontend-client.js';
declare const client: BackendClient<typeof backend>;
export async function run() {
  const leads = await client.query('listLeads', { limit: 3 });
  const s: string = leads[0]!.createdAt;   // Date -> string
  // @ts-expect-error unknown name
  await client.query('listLeadz', { limit: 3 });
  // @ts-expect-error wrong input
  await client.query('listLeads', { limt: 3 });
  const p: 'pong' = await client.command('ping');
  void s; void p;
}

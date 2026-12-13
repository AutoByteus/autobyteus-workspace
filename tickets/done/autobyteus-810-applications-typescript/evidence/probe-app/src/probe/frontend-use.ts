import type { ApplicationClient } from '@autobyteus/application-frontend-sdk';
import { typed } from './typed-client.js';
import type { backend } from './backend-def.js';
export async function use(client: ApplicationClient) {
  const api = typed<typeof backend>(client);
  const notes = await api.query('listNotes');
  const title: string = notes[0]!.title;
  const created: string = notes[0]!.createdAt; // Date crosses the wire as a string
  // @ts-expect-error misspelled query name is caught
  await api.query('listNotez');
  // @ts-expect-error wrong input field is caught
  await api.command('addNote', { titel: 'x' });
  // @ts-expect-error missing input is caught
  await api.query('getNote');
  return [title, created];
}

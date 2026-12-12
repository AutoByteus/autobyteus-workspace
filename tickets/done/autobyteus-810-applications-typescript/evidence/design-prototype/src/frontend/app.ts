import { startApplication } from '../../sdk/frontend-types.js';
import type backend from '../backend/index.js';
startApplication<typeof backend>({
  rootElement: document.getElementById('app-root'),
  onBootstrapped: async ({ applicationClient: { backend: api }, rootElement }) => {
    const notes = await api.query('listNotes');
    const created: string = notes[0]!.createdAt;          // Date -> string
    const tags: string[] | undefined = notes[0]!.tags;
    const one = await api.query('getNote', { id: '1' });  // Note | null
    const maybe: string | undefined = one?.title;
    await api.query('search');                           // optional input
    await api.query('status');
    const added = await api.command('addNote', { title: 'x' });
    rootElement.textContent = [created, tags, maybe, added.id].join();
    // @ts-expect-error unknown query name
    await api.query('listNotez');
    // @ts-expect-error wrong field
    await api.command('addNote', { titel: 'x' });
    // @ts-expect-error missing input
    await api.query('getNote');
    // @ts-expect-error result is typed
    const n: number = (await api.query('getNote', { id: '1' }))!.title;
    void n;
  },
});

import { defineApplication } from '../../sdk/backend-types.js';
import { loadSeed, type Note } from './notes.js';
const notes: Note[] = [];
export default defineApplication({
  definitionContractVersion: '7',
  queries: {
    status: async (_input, context) => ({ ok: true, root: context.storage.rootPath }),   // undeclared input
    listNotes: async () => notes,
    getNote: async (input: { id: string }) => notes.find((n) => n.id === input.id) ?? null,
    search: async (input?: { text?: string }) => notes.filter((n) => n.title.includes(input?.text ?? '')),
  },
  commands: {
    addNote: async (input: { title: string }, context) => {
      await loadSeed(context.storage.rootPath);
      const n: Note = { id: String(notes.length), title: input.title, createdAt: new Date() };
      notes.push(n);
      return n;
    },
  },
});

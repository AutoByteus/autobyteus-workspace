// The same app definition, written as a developer would like to (input types declared).
// It is built without defineApplication's constraint, because 0.2.0 rejects typed inputs (TS2322).
type Note = { id: string; title: string; createdAt: Date };
const notes: Note[] = [];
export const backend = {
  definitionContractVersion: '7' as const,
  queries: { listNotes: async () => notes, getNote: async (input: { id: string }) => notes.find((n) => n.id === input.id) ?? null },
  commands: { addNote: async (input: { title: string }) => { const n = { id: '1', title: input.title, createdAt: new Date() }; notes.push(n); return n; } },
};

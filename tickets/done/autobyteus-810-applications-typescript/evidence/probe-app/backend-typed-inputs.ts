import { defineApplication } from '@autobyteus/application-backend-sdk';
import type { AddNoteInput, GetNoteInput, Note } from '../shared/notes.js';

const notes: Note[] = [];

export default defineApplication({
  definitionContractVersion: '7',
  queries: {
    listNotes: async (): Promise<Note[]> => notes,
    // P1: a handler that declares its own input type
    getNote: async (input: GetNoteInput) => notes.find((note) => note.id === input.id) ?? null,
  },
  commands: {
    addNote: async (input: AddNoteInput, context) => {
      const note: Note = { id: String(notes.length + 1), title: input.title, body: input.body, createdAt: new Date().toISOString() };
      notes.push(note);
      await context.publishNotification('noteAdded', note);
      return note;
    },
  },
  agentToolHandlers: {
    // P2: agent tool input is Record<string, unknown>
    save_note: async (input, context) => {
      const title = input.title; // unknown
      return { content: [{ type: 'text', text: `saved ${String(title)} for ${context.caller.agentRunId}` }] };
    },
  },
});

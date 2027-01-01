import { DatabaseSync } from 'node:sqlite';

export type Brief = {
  id: number;
  topic: string;
  title: string;
  body: string;
  status: 'writing' | 'draft' | 'approved';
  conversationId: string;
};

const select = 'SELECT id, topic, title, body, status, conversation_id AS conversationId FROM briefs';

export const createBriefStore = (databasePath: string) => {
  const withDatabase = <T>(use: (database: DatabaseSync) => T): T => {
    const database = new DatabaseSync(databasePath);
    try {
      return use(database);
    } finally {
      database.close();
    }
  };

  return {
    list: () => withDatabase((db) => db.prepare(select + ' ORDER BY id DESC').all() as Brief[]),
    start: (topic: string, conversationId: string) => withDatabase((db) =>
      Number(db.prepare('INSERT INTO briefs (topic, conversation_id) VALUES (?, ?)').run(topic, conversationId).lastInsertRowid)),
    read: (conversationId: string) => withDatabase((db) =>
      db.prepare(select + ' WHERE conversation_id = ?').get(conversationId) as Brief | undefined),
    write: (conversationId: string, title: string, body: string) => withDatabase((db) =>
      db.prepare("UPDATE briefs SET title = ?, body = ?, status = 'draft' WHERE conversation_id = ?")
        .run(title, body, conversationId).changes === 1),
    approve: (id: number) => withDatabase((db) => {
      db.prepare("UPDATE briefs SET status = 'approved' WHERE id = ? AND status = 'draft'").run(id);
    }),
    remove: (id: number) => withDatabase((db) => {
      db.prepare('DELETE FROM briefs WHERE id = ?').run(id);
    }),
  };
};

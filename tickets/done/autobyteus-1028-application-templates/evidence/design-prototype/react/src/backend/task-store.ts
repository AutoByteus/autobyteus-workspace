import { DatabaseSync } from 'node:sqlite';

export type Task = { id: number; title: string; done: boolean };

/** The application's task list, in its own database (created by `migrations/`). */
export const createTaskStore = (databasePath: string) => {
  const withDatabase = <T>(use: (database: DatabaseSync) => T): T => {
    const database = new DatabaseSync(databasePath);
    try {
      return use(database);
    } finally {
      database.close();
    }
  };
  return {
    list: (): Task[] => withDatabase((database) => database
      .prepare('SELECT id, title, done FROM tasks ORDER BY id')
      .all()
      .map((row) => ({ id: Number(row.id), title: String(row.title), done: row.done === 1 }))),
    add: (titles: readonly string[]): void => withDatabase((database) => {
      const insert = database.prepare('INSERT INTO tasks (title) VALUES (?)');
      for (const title of titles) insert.run(title);
    }),
    /** `false` when the list has no such task. */
    setDone: (id: number, done: boolean): boolean => withDatabase((database) => (
      database.prepare('UPDATE tasks SET done = ? WHERE id = ?').run(done ? 1 : 0, id).changes === 1
    )),
    remove: (id: number): boolean => withDatabase((database) => (
      database.prepare('DELETE FROM tasks WHERE id = ?').run(id).changes === 1
    )),
    clear: (): void => withDatabase((database) => {
      database.exec('DELETE FROM tasks');
    }),
  };
};

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { createTestHandlerContext } from '@autobyteus/application-backend-sdk/testing';
import backend from './index.js';
import { createTaskStore } from './task-store.js';

let rootPath: string;
let appDatabasePath: string;

// A real, empty application database, created by the same migration AutoByteus runs.
beforeEach(() => {
  rootPath = fs.mkdtempSync(path.join(os.tmpdir(), 'tasks-'));
  appDatabasePath = path.join(rootPath, 'app.sqlite');
  const database = new DatabaseSync(appDatabasePath);
  database.exec(fs.readFileSync(new URL('./migrations/001_create_tasks.sql', import.meta.url), 'utf8'));
  database.close();
});
afterEach(() => fs.rmSync(rootPath, { recursive: true, force: true }));

it('keeps the tasks in order and removes one', () => {
  const tasks = createTaskStore(appDatabasePath);
  tasks.add(['Invite people', 'Buy food', 'Clean up']);

  expect(tasks.remove(2)).toBe(true);
  expect(tasks.remove(2)).toBe(false);
  expect(tasks.list().map((task) => task.title)).toEqual(['Invite people', 'Clean up']);
});

it('ticks a task off and tells the page', async () => {
  const tasks = createTaskStore(appDatabasePath);
  tasks.add(['Invite people']);
  const notified: string[] = [];
  // A test context holds only what the handler uses.
  const context = createTestHandlerContext({
    storage: { rootPath, runtimePath: rootPath, logsPath: rootPath, appDatabasePath, appDatabaseUrl: '', assetsPath: null },
    publishNotification: async (topic) => {
      notified.push(topic);
    },
  });

  await backend.commands.setDone({ id: 1, done: true }, context);

  expect(tasks.list()).toEqual([{ id: 1, title: 'Invite people', done: true }]);
  expect(notified).toEqual(['tasks.changed']);
});

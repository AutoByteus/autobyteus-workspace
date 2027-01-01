import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { createTestHandlerContext } from '@autobyteus/application-backend-sdk/testing';
import backend from './index.js';
import { createBriefStore } from './brief-store.js';

let rootPath: string;
let appDatabasePath: string;

// A real, empty application database, created by the same migration AutoByteus runs.
beforeEach(() => {
  rootPath = fs.mkdtempSync(path.join(os.tmpdir(), 'briefs-'));
  appDatabasePath = path.join(rootPath, 'app.sqlite');
  const database = new DatabaseSync(appDatabasePath);
  database.exec(fs.readFileSync(new URL('./migrations/001_create_briefs.sql', import.meta.url), 'utf8'));
  database.close();
});
afterEach(() => fs.rmSync(rootPath, { recursive: true, force: true }));

it('lets a conversation change only its own brief; a revision needs approval again', async () => {
  const store = createBriefStore(appDatabasePath);
  const id = store.start('City gardens', 'first');
  store.start('Street markets', 'second');
  expect(store.write('missing', 'Other', 'Other')).toBe(false);
  store.write('first', 'Gardens', 'A first draft.');
  const notified: string[] = [];
  const context = createTestHandlerContext({
    storage: { rootPath, runtimePath: rootPath, logsPath: rootPath, appDatabasePath, appDatabaseUrl: '', assetsPath: null },
    publishNotification: async (topic) => { notified.push(topic); },
  });

  await backend.commands.approveBrief({ id }, context);
  expect(store.read('first')?.status).toBe('approved');
  expect(notified).toEqual(['briefs.changed']);
  store.write('first', 'Community gardens', 'A revision.');
  expect(store.read('first')?.status).toBe('draft');
  expect(store.read('second')?.status).toBe('writing');
  store.remove(id);
  expect(store.list().map((brief) => brief.topic)).toEqual(['Street markets']);
});

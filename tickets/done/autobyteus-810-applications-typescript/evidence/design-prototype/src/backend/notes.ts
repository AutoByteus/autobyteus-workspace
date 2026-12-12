import { readFile } from 'node:fs/promises';
export type Note = { id: string; title: string; createdAt: Date; tags?: string[] };
export const loadSeed = async (root: string): Promise<string> => readFile(`${root}/seed.txt`, 'utf8').catch(() => '');


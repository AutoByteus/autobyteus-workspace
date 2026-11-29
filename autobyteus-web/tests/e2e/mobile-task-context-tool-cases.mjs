// The Project Task tools' local context copies have no size limit and no setting (autobyteus-673 SR-004: REQ-001,
// REQ-002). A case of `pnpm -C autobyteus-web test:e2e:mobile-shell`, run by `mobile-shell-probe.mjs` (`--cases=MSP-123`
// runs only it), on the probe's own node alpha: its Project Task Manager calls the real `create_task` tool through the
// scripted AGY CLI (`stack.agentCall`), with `context_files` naming local files.
//
//   MSP-123 REQ-001, REQ-002  A local 600 MiB `.pptx` (sparse, synthesized) is copied into a new Task whole (its stored
//                  size). With both removed keys (`AUTOBYTEUS_CONTEXT_FILE_OTHER_MAX_MB`,
//                  `AUTOBYTEUS_CONTEXT_FILE_AUDIO_VIDEO_MAX_MB`) stored at 1 MiB, they change nothing: an 11 MiB `.pdf` and a
//                  3 MiB `.mp4` are copied too, and no answer names a limit. The keys are deleted and the source files and the
//                  copies removed at the end.
import fs from 'node:fs/promises';
import path from 'node:path';

const MiB = 1024 * 1024;
const OLD_KEYS = ['AUTOBYTEUS_CONTEXT_FILE_OTHER_MAX_MB', 'AUTOBYTEUS_CONTEXT_FILE_AUDIO_VIDEO_MAX_MB'];

/** @param probe `runCase`, `stack` (`ptm`, `project`, `agentCall`), `alpha`, `root`, `assert`, `selected`. */
export const runTaskContextToolCases = async ({ runCase, stack, alpha, root, assert, selected }) => {
  if (selected && !selected.has('MSP-123')) return;
  await runCase('MSP-123', async () => {
    const sources = path.join(root, 'msp-123-sources');
    await fs.mkdir(sources, { recursive: true });
    const tasksDir = path.join(alpha.dataDir, 'projects', stack.project, 'tasks');
    /** The stored context files of every Task in the project: `{ task, file, size }`. */
    const storedCopies = async () => {
      const out = [];
      for (const task of await fs.readdir(tasksDir).catch(() => [])) {
        const dir = path.join(tasksDir, task, 'context');
        for (const file of await fs.readdir(dir).catch(() => [])) {
          if (file === 'manifest.json') continue;
          const stat = await fs.stat(path.join(dir, file)).catch(() => null);
          if (stat?.isFile()) out.push({ task, file, size: stat.size });
        }
      }
      return out;
    };
    /** The Task key the tool acknowledges (`taskId` in its answer is the key), escaped or not, as `pickId` reads it. */
    const taskIdOf = (text) => /taskId\\*"\s*:\s*\\*"([^"\\]+)/.exec(String(text ?? ''))?.[1] ?? null;
    const sparse = async (name, bytes) => { const file = path.join(sources, name); const handle = await fs.open(file, 'w'); await handle.truncate(bytes); await handle.close(); return file; };
    const copiesNamed = async (pattern) => (await storedCopies()).filter((c) => pattern.test(c.file)).map(({ file, size }) => ({ file, size }));
    try {
      const deck = await sparse('quarterly-deck.pptx', 600 * MiB);
      const created = await stack.agentCall(stack.ptm, 'create_task', { project_id: stack.project, title: 'MSP-123 big deck', description: 'Read the attached deck.', context_files: [deck] });
      const deckTask = taskIdOf(created);
      const deckCopies = await copiesNamed(/__quarterly-deck\.pptx$/);
      // The removed keys, stored at 1 MiB on the node: ordinary rows that nothing reads.
      for (const key of OLD_KEYS) await alpha.gql('mutation($k:String!,$v:String!){updateServerSetting(key:$k,value:$v)}', { k: key, v: '1' });
      const storedOldKeys = (await alpha.gql('query{getServerSettings{key value isDeletable}}')).getServerSettings.filter((row) => OLD_KEYS.includes(row.key));
      const doc = await sparse('eleven.pdf', 11 * MiB);
      const clip = await sparse('three.mp4', 3 * MiB);
      const withKeys = await stack.agentCall(stack.ptm, 'create_task', { project_id: stack.project, title: 'MSP-123 with the old keys', description: 'Read the attached files.', context_files: [doc, clip] });
      const keysTask = taskIdOf(withKeys);
      const keyCopies = await copiesNamed(/__(eleven\.pdf|three\.mp4)$/);
      const details = {
        defaultCopy: { taskKey: deckTask, stored: deckCopies },
        oldKeys: { rows: storedOldKeys, taskKey: keysTask, copies: keyCopies, answerNamingALimit: /limit|Settings/i.test(String(withKeys)) ? String(withKeys).slice(0, 300) : null },
      };
      assert(deckTask && deckCopies.length === 1 && deckCopies[0].size === 600 * MiB, 'the 600 MiB local file is copied into the Task whole', details);
      assert(storedOldKeys.length === 2 && storedOldKeys.every((row) => row.value === '1' && row.isDeletable), 'the old keys are stored as ordinary removable rows', details);
      assert(keysTask && keyCopies.length === 2 && keyCopies.some((c) => /eleven\.pdf$/.test(c.file) && c.size === 11 * MiB) && keyCopies.some((c) => /three\.mp4$/.test(c.file) && c.size === 3 * MiB),
        'with the old keys at 1 MiB, an 11 MiB document and a 3 MiB video are copied', details);
      assert(details.oldKeys.answerNamingALimit === null, 'no answer names a limit or Settings', details);
      return details;
    } finally {
      for (const key of OLD_KEYS) await alpha.gql('mutation($k:String!){deleteServerSetting(key:$k)}', { k: key }).catch(() => undefined);
      await fs.rm(sources, { recursive: true, force: true });
      // The copies of this case (the 600 MiB one above all) leave the node's disk; the Tasks stay as records.
      for (const copy of (await storedCopies()).filter((c) => /__(quarterly-deck\.pptx|eleven\.pdf|three\.mp4)$/.test(c.file))) {
        await fs.rm(path.join(tasksDir, copy.task, 'context', copy.file), { force: true });
      }
    }
  });
};

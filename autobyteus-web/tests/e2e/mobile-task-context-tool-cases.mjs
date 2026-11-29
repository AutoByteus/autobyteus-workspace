// The Project Task tools' local context copies have no size limit unless the node's owner sets one (autobyteus-673 S-5,
// REQ-001, REQ-002, REQ-004). A case of `pnpm -C autobyteus-web test:e2e:mobile-shell`, run by `mobile-shell-probe.mjs`
// (`--cases=MSP-123` runs only it), on the probe's own node alpha: its Project Task Manager calls the real `create_task`
// tool through the scripted AGY CLI (`stack.agentCall`), with `context_files` naming local files.
//
//   MSP-123 S-5, REQ-001, REQ-002, REQ-004  Default settings: a local 600 MiB `.pptx` (sparse, synthesized) is copied into a
//                  new Task whole (its stored size). With the other-file limit set to 10 MiB, an 11 MiB `.pdf` is refused,
//                  and the agent reads "is larger than the 10 MiB limit set on this node for its file type (Settings →
//                  Server Settings)."; no Task is created for it. Saved empty again, the same file is copied. The source
//                  files and the copies are removed at the end; the limit is left empty.
import fs from 'node:fs/promises';
import path from 'node:path';
import { ownerHeaders } from './fixtures/probe-node-access.mjs';

const MiB = 1024 * 1024;
const OTHER_KEY = 'AUTOBYTEUS_CONTEXT_FILE_OTHER_MAX_MB';

/** @param probe `runCase`, `stack` (`ptm`, `project`, `agentCall`), `alpha`, `root`, `waitFor`, `assert`, `selected`. */
export const runTaskContextToolCases = async ({ runCase, stack, alpha, root, assert, selected }) => {
  if (selected && !selected.has('MSP-123')) return;
  await runCase('MSP-123', async () => {
    const sources = path.join(root, 'msp-123-sources');
    await fs.mkdir(sources, { recursive: true });
    const setOther = (value) => alpha.gql('mutation($k:String!,$v:String!){updateServerSetting(key:$k,value:$v)}', { k: OTHER_KEY, v: value });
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
    /** The Task key the tool acknowledges (`taskId` in its answer is the key), or null. */
    const taskIdOf = (text) => /taskId\\*"\s*:\s*\\*"([^"\\]+)/.exec(String(text ?? ''))?.[1] ?? null; // escaped or not, as `pickId`
    const sparse = async (name, bytes) => { const file = path.join(sources, name); const handle = await fs.open(file, 'w'); await handle.truncate(bytes); await handle.close(); return file; };
    try {
      const limits = await (await fetch(`${alpha.baseUrl}/rest/context-files/size-limits`, { headers: ownerHeaders() })).json().catch(() => null);
      const deck = await sparse('quarterly-deck.pptx', 600 * MiB);
      const before = await storedCopies();
      const created = await stack.agentCall(stack.ptm, 'create_task', { project_id: stack.project, title: 'MSP-123 big deck', description: 'Read the attached deck.', context_files: [deck] });
      const bigTask = taskIdOf(created);
      const afterBig = (await storedCopies()).filter((c) => !before.some((b) => b.task === c.task && b.file === c.file) && /__quarterly-deck\.pptx$/.test(c.file));
      // A set limit: an 11 MiB document is refused with the agent-facing text, and no Task is made for it.
      await setOther('10');
      const doc = await sparse('eleven.pdf', 11 * MiB);
      const tasksBeforeRefusal = (await fs.readdir(tasksDir).catch(() => [])).length;
      const refused = await stack.agentCall(stack.ptm, 'create_task', { project_id: stack.project, title: 'MSP-123 over the limit', description: 'Read the attached file.', context_files: [doc] });
      const tasksAfterRefusal = (await fs.readdir(tasksDir).catch(() => [])).length;
      // Saved empty: no limit again, with no restart.
      await setOther('');
      const accepted = await stack.agentCall(stack.ptm, 'create_task', { project_id: stack.project, title: 'MSP-123 after empty', description: 'Read the attached file.', context_files: [doc] });
      const docTask = taskIdOf(accepted);
      const afterEmpty = (await storedCopies()).filter((c) => /__eleven\.pdf$/.test(c.file));
      const details = {
        publishedLimits: limits && { otherFileMaxBytes: limits.otherFileMaxBytes, audioVideoMaxBytes: limits.audioVideoMaxBytes },
        defaultCopy: { taskId: bigTask, stored: afterBig.map(({ file, size }) => ({ file, size })) },
        refusal: { text: String(refused).slice(0, 400), tasksBefore: tasksBeforeRefusal, tasksAfter: tasksAfterRefusal },
        afterEmpty: { taskId: docTask, stored: afterEmpty.map(({ file, size }) => ({ file, size })) },
      };
      assert(limits?.otherFileMaxBytes === null && limits?.audioVideoMaxBytes === null, 'alpha runs on the default settings (no limits)', details);
      assert(bigTask && afterBig.length === 1 && afterBig[0].size === 600 * MiB, 'default settings: the 600 MiB local file is copied into the Task whole', details);
      assert(/is larger than the 10 MiB limit set on this node for its file type \(Settings → Server Settings\)\./.test(String(refused)) && !taskIdOf(refused), 'a set limit: the agent reads the limit and where to change it; no Task', details);
      assert(tasksAfterRefusal === tasksBeforeRefusal, 'no Task folder for the refused call', details);
      assert(docTask && afterEmpty.length === 1 && afterEmpty[0].size === 11 * MiB, 'saved empty: the same file is copied, no restart', details);
      return details;
    } finally {
      await setOther('').catch(() => undefined);
      await fs.rm(sources, { recursive: true, force: true });
      // The copies of this case (the 600 MiB one above all) leave the node's disk; the Tasks stay as records.
      for (const copy of (await storedCopies()).filter((c) => /quarterly-deck|eleven/.test(c.file))) {
        await fs.rm(path.join(tasksDir, copy.task, 'context', copy.file), { force: true });
      }
    }
  });
};

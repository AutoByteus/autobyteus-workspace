// Case: API-06
// Command: ./run-probe.sh defs-probe.mjs passthrough|broken|leftovers   (head and base side by side, outputs compared after line 1)
// Commit: 272d0f9ca7 (built dist); base = f32d3d37a1 src compiled into a copy of dist, bind-mounted over dist
// Environment: Linux aarch64, Node v22.23.5, uid 0, env -i with scratch HOME and TMPDIR under /var/tmp/api159
// Date: 2026-12-29T23:10Z (file written)
// autobyteus-158 API/E2E probe: the built server, GraphQL, the folder watcher and /ws/agent-package-definitions.
// Usage: env -i PATH=... HOME=<scratch> TMPDIR=<scratch> node probe.mjs <head|base> <leftovers|broken|passthrough>
// `base` runs with the base-compiled dist bind-mounted over dist/. Every line of output is one JSON observation;
// a `check` line says whether the approved behaviour of this ticket held (the base is expected to fail those).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const [side, part] = process.argv.slice(2);
const W = '/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-5';
const S = `${W}/autobyteus-server-ts`;
const boot = await import(`${W}/test-support/live-e2e/test-runtime-bootstrap.mjs`);
const { default: WebSocket } = await import(`${S}/node_modules/ws/wrapper.mjs`);

const root = `${S}/tests/.tmp/api159-defs-${side}-${part}`;
const data = `${root}/data`;
const pkg = `${root}/pkg`;
fs.rmSync(root, { recursive: true, force: true });

const normalize = (text) => text
  .replace(/api159-defs-(head|base)-/g, 'api159-defs-X-')
  .replace(/127\.0\.0\.1:\d+/g, '127.0.0.1:PORT')
  .replace(/\.stage\.\d+\.[0-9a-f-]{36}/g, '.stage.PID.UUID')
  .replace(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z/g, 'TIMESTAMP');
const emit = (value) => console.log(normalize(JSON.stringify(value)));
let failures = 0;
const check = (label, ok, detail) => { if (!ok) failures += 1; emit({ check: label, ok: Boolean(ok), ...(detail === undefined ? {} : { detail }) }); };
const note = (label, value) => emit({ label, value });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const SETTLE_MS = 4000; // the reloader's quiet window is 1 s, capped at 3 s

const write = (file, content) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, content); };
const read = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null);
const md = (name, body = 'Do things.') => `---\nname: ${name}\ndescription: ${name} description\n---\n\n${body}\n`;
const agent = (dir, name) => { write(`${dir}/agent.md`, md(name)); write(`${dir}/agent-config.json`, '{"toolNames":[]}'); };
const entries = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).sort() : []);
const tree = (dir) => {
  const out = {};
  const walk = (current) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = `${current}/${entry.name}`;
      if (entry.isDirectory()) { out[`${path.relative(dir, full)}/`] = 'dir'; walk(full); }
      else out[path.relative(dir, full)] = crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex').slice(0, 12);
    }
  };
  if (fs.existsSync(dir)) walk(dir);
  return out;
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

agent(`${data}/agents/worker`, 'P158 Worker');
agent(`${pkg}/agent-teams/shipped/agents/lead`, 'P158 Shipped Lead');
write(`${pkg}/agent-teams/shipped/team.md`, md('P158 Shipped Team'));
write(`${pkg}/agent-teams/shipped/team-config.json`, JSON.stringify({ coordinatorMemberName: 'lead', members: [{ memberName: 'lead', ref: 'lead', refScope: 'team_local' }], handoffs: [], avatarUrl: null, defaultLaunchConfig: null }));
write(`${pkg}/agent-orgs/shippedorg/org.md`, md('P158 Shipped Org', 'Run the org.'));
write(`${pkg}/agent-orgs/shippedorg/org-config.json`, JSON.stringify({ members: [{ memberName: 'solo', ref: 'worker', refType: 'agent', refScope: 'shared' }], handoffs: [], avatarUrl: null, defaultLaunchConfig: null }));

let server; let socket; let url; let onFrame = null; const frames = [];
const gql = async (query, variables = {}) => {
  const response = await fetch(`${url}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) });
  const payload = await response.json();
  return payload.errors?.length
    ? { errors: payload.errors.map((e) => ({ message: e.message, code: e.extensions?.code ?? null })) }
    : { data: payload.data };
};
const must = async (query, variables) => {
  const result = await gql(query, variables);
  if (result.errors) throw new Error(`GraphQL failed: ${JSON.stringify(result.errors)}`);
  return result.data;
};

const ISSUE = 'kind definitionId code reason definitionPath usingLastGood';
const FIELDS = `id name description revision loadIssues { ${ISSUE} } defaultLaunchConfig { runtimeKind llmModelIdentifier }`;
const KIND = {
  org: {
    enum: 'AGENT_ORG', dir: 'agent-orgs', md: 'org.md', config: 'org-config.json', packageId: 'shippedorg',
    create: async (name) => gql(`mutation($input: CreateAgentOrgDefinitionInput!) { createAgentOrgDefinition(input: $input) { ${FIELDS} } }`,
      { input: { name, description: 'd', instructions: 'Run.', handoffs: [], members: [{ memberName: 'solo', ref: 'worker', refType: 'AGENT', refScope: 'SHARED' }] } }),
    update: async (input) => gql(`mutation($input: UpdateAgentOrgDefinitionInput!) { updateAgentOrgDefinition(input: $input) { ${FIELDS} } }`, { input }),
    remove: async (id) => gql('mutation($id: String!) { deleteAgentOrgDefinition(id: $id) }', { id }),
    one: async (id) => (await gql(`query($id: String!) { agentOrgDefinition(id: $id) { ${FIELDS} } }`, { id })).data?.agentOrgDefinition ?? null,
    list: async () => (await must(`{ agentOrgDefinitions { ${FIELDS} } }`)).agentOrgDefinitions,
    created: 'createAgentOrgDefinition', updated: 'updateAgentOrgDefinition',
  },
  team: {
    enum: 'AGENT_TEAM', dir: 'agent-teams', md: 'team.md', config: 'team-config.json', packageId: 'shipped',
    create: async (name) => gql(`mutation($input: CreateAgentTeamDefinitionInput!) { createAgentTeamDefinition(input: $input) { ${FIELDS} } }`,
      { input: { name, description: 'd', instructions: 'Run.', coordinatorMemberName: 'lead', nodes: [{ memberName: 'lead', ref: 'worker', refScope: 'SHARED' }] } }),
    update: async (input) => gql(`mutation($input: UpdateAgentTeamDefinitionInput!) { updateAgentTeamDefinition(input: $input) { ${FIELDS} } }`, { input }),
    remove: async (id) => gql('mutation($id: String!) { deleteAgentTeamDefinition(id: $id) { success message } }', { id }),
    one: async (id) => (await gql(`query($id: String!) { agentTeamDefinition(id: $id) { ${FIELDS} } }`, { id })).data?.agentTeamDefinition ?? null,
    list: async () => (await must(`{ agentTeamDefinitions { ${FIELDS} } }`)).agentTeamDefinitions,
    created: 'createAgentTeamDefinition', updated: 'updateAgentTeamDefinition',
  },
};
const problems = async (kind) => (await must(`query($kind: DefinitionKind!) { definitionProblems(kind: $kind) { ${ISSUE} packageRoot } }`, { kind: KIND[kind].enum })).definitionProblems;
const listed = async (kind) => (await KIND[kind].list()).map((d) => d.id).sort();
const create = async (kind, name) => {
  const result = await KIND[kind].create(name);
  if (result.errors) throw new Error(`create ${kind} ${name}: ${JSON.stringify(result.errors)}`);
  return result.data[KIND[kind].created];
};
const dirOf = (kind) => `${data}/${KIND[kind].dir}`;

const start = async () => {
  server = await boot.startBuiltTestServer({ runtimeRoot: data });
  url = `http://${server.host}:${server.port}`;
  socket = new WebSocket(`ws://${server.host}:${server.port}/ws/agent-package-definitions`);
  socket.on('message', (raw) => { const frame = JSON.parse(raw.toString()); frames.push(frame); onFrame?.(frame); });
  await new Promise((resolve, reject) => { socket.once('open', resolve); socket.once('error', reject); });
};
const stop = async () => { socket.close(); await server.stop(); };
const importPackage = async () => {
  await must('mutation($input: ImportAgentPackageInput!) { importAgentPackage(input: $input) { packageId } }', { input: { sourceKind: 'LOCAL_PATH', source: pkg } });
  await sleep(1500);
};

// ---------------------------------------------------------------- API-01: a refused save leaves nothing (AC-003)
const leftovers = async () => {
  await importPackage();
  for (const kind of ['org', 'team']) {
    const clean = async (label, expectedEntries) => {
      await sleep(SETTLE_MS);
      const found = await problems(kind);
      const ids = await listed(kind);
      check(`${kind}: ${label}: the folder holds exactly ${JSON.stringify(expectedEntries)}`, same(entries(dirOf(kind)), expectedEntries), entries(dirOf(kind)));
      check(`${kind}: ${label}: definitionProblems lists no leftover`, found.length === 0, found.map((p) => ({ definitionId: p.definitionId, code: p.code, reason: p.reason, definitionPath: p.definitionPath })));
      note(`${kind}: ${label}: listed definitions`, ids);
    };

    const refusedCreate = await KIND[kind].create('   ');
    check(`${kind}: create with a name of only spaces is refused`, refusedCreate.errors, refusedCreate.errors ?? refusedCreate.data);
    await clean('after the refused create', []);

    const kept = await create(kind, 'Kept');
    await sleep(1500);
    const before = tree(dirOf(kind));
    const refusedUpdate = await KIND[kind].update({ id: kept.id, expectedRevision: kept.revision, name: '   ' });
    check(`${kind}: update to a name of only spaces is refused`, refusedUpdate.errors, refusedUpdate.errors ?? refusedUpdate.data);
    await clean('after the refused update', ['kept']);
    check(`${kind}: after the refused update the saved files are byte-identical`, same(tree(dirOf(kind)), before), tree(dirOf(kind)));

    const packageBefore = tree(pkg);
    const shipped = await KIND[kind].one(KIND[kind].packageId);
    const refusedPackage = await KIND[kind].update({ id: shipped.id, expectedRevision: shipped.revision, name: '   ' });
    check(`${kind}: update of a registered package's definition to a blank name is refused`, refusedPackage.errors, refusedPackage.errors ?? refusedPackage.data);
    await sleep(SETTLE_MS);
    check(`${kind}: after it the package folder is byte-identical, with no added entry`, same(tree(pkg), packageBefore), Object.keys(tree(pkg)).filter((k) => !(k in packageBefore)));
    check(`${kind}: after it definitionProblems lists no leftover`, (await problems(kind)).length === 0, (await problems(kind)).map((p) => p.definitionPath));

    // A client that re-reads on every change-feed message, as the app does, while refused saves run.
    const second = await create(kind, 'Second');
    await sleep(2000);
    const seen = new Set(); let reads = 0; let announced = 0;
    const reread = async () => {
      reads += 1;
      for (const p of await problems(kind)) if (p.definitionPath.includes('.stage.') || p.definitionId.includes('.stage.')) seen.add(p.definitionId);
      for (const d of await KIND[kind].list()) if (d.id.includes('.stage.')) seen.add(d.id);
    };
    const pending = [];
    onFrame = () => { announced += 1; pending.push(reread()); };
    let refused = 0;
    for (let i = 0; i < 10; i += 1) {
      const results = await Promise.all([KIND[kind].create('   '), KIND[kind].update({ id: second.id, expectedRevision: second.revision, name: '   ' }), reread()]);
      refused += results.slice(0, 2).filter((r) => r.errors).length;
    }
    await sleep(SETTLE_MS);
    onFrame = null;
    await Promise.all(pending);
    check(`${kind}: 20 refused saves while a client re-reads are all refused`, refused === 20, { refused });
    note(`${kind}: change-feed messages and re-reads during them`, { announced, reads });
    note(`${kind}: staging folders ever seen in a list during them`, [...seen].length);
    await clean('after 20 refused saves with a re-reading client', ['kept', 'second']);

    for (const id of [kept.id, second.id]) await KIND[kind].remove(id);
    await clean('after deleting the definitions', []);
  }
};

// ---------------------------------------------------------------- API-02: a broken file is named (AC-004)
const DAMAGE = {
  'broken md': { file: 'md', apply: (file) => fs.writeFileSync(file, '---\ndescription: hand edit\n---\n\nRun.\n') },
  'broken config': { file: 'config', apply: (file) => fs.writeFileSync(file, '{ broken') },
  'missing md': { file: 'md', apply: (file) => fs.rmSync(file) },
  'missing config': { file: 'config', apply: (file) => fs.rmSync(file) },
};
const reported = async (kind, id, present, timeoutMs = 20000) => {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const found = (await problems(kind)).find((p) => p.definitionId === id) ?? null;
    if (Boolean(found) === present) return { found, ms: timeoutMs - (deadline - Date.now()) };
    if (Date.now() > deadline) return { found, ms: null };
    await sleep(200);
  }
};
const broken = async () => {
  let n = 0;
  for (const kind of ['org', 'team']) {
    const names = [];
    for (const [damageName, damage] of Object.entries(DAMAGE)) {
      for (const timing of ['saved at once', 'saved after the app reported it']) {
        const label = `${kind}, ${damageName}, ${timing}`;
        const created = await create(kind, `K${n += 1}`);
        names.push(created.id);
        await sleep(2500); // the created definition is loaded and watched before its file is damaged
        const files = { md: `${dirOf(kind)}/${created.id}/${KIND[kind].md}`, config: `${dirOf(kind)}/${created.id}/${KIND[kind].config}` };
        const originals = { md: read(files.md), config: read(files.config) };
        const file = files[damage.file];
        damage.apply(file);
        const damaged = { md: read(files.md), config: read(files.config) };
        if (timing === 'saved after the app reported it') {
          const wait = await reported(kind, created.id, true);
          note(`${label}: reported by the watcher`, { ms: wait.ms, reason: wait.found?.reason });
        }
        const result = await KIND[kind].update({ id: created.id, expectedRevision: created.revision, description: 'Edited' });
        const error = result.errors?.[0];
        note(`${label}: refusal`, error ?? result.data);
        const shown = (await problems(kind)).find((p) => p.definitionId === created.id);
        check(`${label}: refused with DEFINITION_CONTRACT_INVALID`, error?.code === 'DEFINITION_CONTRACT_INVALID', error?.code);
        check(`${label}: the message has the file's path and the reason the app shows`, Boolean(shown) && shown.definitionPath === file && error?.message.includes(`${file}: ${shown.reason}`), { shown: shown && { path: shown.definitionPath, reason: shown.reason }, message: error?.message });
        check(`${label}: nothing was written over the damaged files`, same({ md: read(files.md), config: read(files.config) }, damaged));
        check(`${label}: no folder of the refused save stays`, entries(dirOf(kind)).every((e) => names.includes(e)), entries(dirOf(kind)));
        const inList = (await KIND[kind].list()).find((d) => d.id === created.id);
        check(`${label}: the definition stays listed with its last working version`, inList?.revision === created.revision && shown?.usingLastGood === true, inList ? { revision: inList.revision === created.revision, issues: inList.loadIssues.length } : null);
        // The user repairs the file and presses Save again, with the same draft.
        fs.writeFileSync(file, originals[damage.file]);
        const retry = await KIND[kind].update({ id: created.id, expectedRevision: created.revision, description: 'Edited' });
        check(`${label}: once the file is repaired the same draft saves`, !retry.errors && retry.data[KIND[kind].updated].description === 'Edited' && read(files.md).includes('description: Edited'), retry.errors);
        const gone = await reported(kind, created.id, false);
        check(`${label}: after the save the problem is gone`, gone.ms !== null && gone.found === null, gone.found?.reason);
      }
    }
    // Repaired to different content than the draft was loaded from: still a conflict, nothing overwritten.
    const created = await create(kind, `K${n += 1}`);
    names.push(created.id);
    await sleep(2500);
    const file = `${dirOf(kind)}/${created.id}/${KIND[kind].md}`;
    const original = read(file);
    fs.writeFileSync(file, '{ broken');
    const first = await KIND[kind].update({ id: created.id, expectedRevision: created.revision, description: 'Edited' });
    note(`${kind}: repaired differently: first refusal`, first.errors?.[0] ?? first.data);
    const rewritten = original.replace('description: d', 'description: repaired elsewhere');
    fs.writeFileSync(file, rewritten);
    const second = await KIND[kind].update({ id: created.id, expectedRevision: created.revision, description: 'Edited' });
    check(`${kind}: a file repaired with other content is a revision conflict, and is not overwritten`, second.errors?.[0]?.code === 'DEFINITION_REVISION_CONFLICT' && read(file) === rewritten, second.errors?.[0] ?? second.data);
    for (const id of names) await KIND[kind].remove(id);
  }
  // A definition of a registered package, broken in the user's own package folder.
  await importPackage();
  for (const kind of ['org', 'team']) {
    const id = KIND[kind].packageId;
    const file = `${pkg}/${KIND[kind].dir}/${id}/${KIND[kind].md}`;
    const before = await KIND[kind].one(id);
    const original = read(file);
    fs.writeFileSync(file, '{ broken');
    const result = await KIND[kind].update({ id, expectedRevision: before.revision, description: 'Edited' });
    const error = result.errors?.[0];
    note(`package ${kind}: refusal`, error ?? result.data);
    check(`package ${kind}: refused with DEFINITION_CONTRACT_INVALID, naming the package file`, error?.code === 'DEFINITION_CONTRACT_INVALID' && error.message.includes(`${file}: `), error);
    check(`package ${kind}: the broken file is unchanged and no folder stays`, read(file) === '{ broken' && same(entries(`${pkg}/${KIND[kind].dir}`), [id]), entries(`${pkg}/${KIND[kind].dir}`));
    fs.writeFileSync(file, original);
  }
};

// ---------------------------------------------------------------- API-03: what is passed through (AC-005, AC-006)
const passthrough = async () => {
  for (const kind of ['org', 'team']) {
    const created = await create(kind, 'Plain');
    note(`${kind}: create`, { created, files: tree(dirOf(kind)) });
    const updated = await KIND[kind].update({ id: created.id, expectedRevision: created.revision, description: 'Saved once' });
    check(`${kind}: a valid change saves`, !updated.errors, updated.errors);
    note(`${kind}: valid update`, { result: updated, files: tree(dirOf(kind)) });
    const current = await KIND[kind].one(created.id);
    const stale = await KIND[kind].update({ id: created.id, expectedRevision: 'stale', description: 'Concurrent' });
    check(`${kind}: a stale revision is a conflict`, stale.errors?.[0]?.code === 'DEFINITION_REVISION_CONFLICT', stale.errors?.[0]);
    await sleep(2500);
    const file = `${dirOf(kind)}/${created.id}/${KIND[kind].md}`;
    fs.writeFileSync(file, read(file).replace('description: Saved once', 'description: changed on disk'));
    const atOnce = await KIND[kind].update({ id: created.id, expectedRevision: current.revision, description: 'Old draft' });
    check(`${kind}: an old draft over readable changed files, saved at once, is a conflict`, atOnce.errors?.[0]?.code === 'DEFINITION_REVISION_CONFLICT', atOnce.errors?.[0] ?? atOnce.data);
    await sleep(SETTLE_MS);
    const later = await KIND[kind].update({ id: created.id, expectedRevision: current.revision, description: 'Old draft' });
    check(`${kind}: and after the app has read them`, later.errors?.[0]?.code === 'DEFINITION_REVISION_CONFLICT', later.errors?.[0] ?? later.data);
    check(`${kind}: the changed file is not overwritten`, read(file).includes('description: changed on disk'));
    note(`${kind}: conflicts`, { stale: stale.errors, atOnce: atOnce.errors, later: later.errors });
    const removed = await KIND[kind].remove(created.id);
    note(`${kind}: delete`, { result: removed, left: entries(dirOf(kind)) });
  }
  await importPackage();
  for (const kind of ['org', 'team']) {
    const id = KIND[kind].packageId;
    const folder = `${pkg}/${KIND[kind].dir}/${id}`;
    const file = `${folder}/${KIND[kind].md}`;
    const before = await KIND[kind].one(id);
    const saved = await KIND[kind].update({ id, expectedRevision: before.revision, description: 'Saved into the package' });
    check(`package ${kind}: a valid change is saved into the package folder`, !saved.errors && read(file).includes('Saved into the package'), saved.errors);
    note(`package ${kind}: valid update`, { result: saved, files: tree(folder) });
    await sleep(2500);
    const current = await KIND[kind].one(id);
    const original = read(file);
    fs.writeFileSync(file, '{ broken');
    const launch = { runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.5' };
    const personal = await KIND[kind].update({ id, expectedRevision: current.revision, defaultLaunchConfig: launch });
    check(`package ${kind}: a runtime and model change while its file is broken is kept as a personal setting`, !personal.errors && personal.data[KIND[kind].updated].defaultLaunchConfig?.llmModelIdentifier === 'gpt-5.5' && read(file) === '{ broken', personal.errors);
    note(`package ${kind}: personal-only save`, { result: personal, files: tree(folder), folders: entries(`${pkg}/${KIND[kind].dir}`) });
    fs.writeFileSync(file, original);
  }
};

// What the change feed says, one refused save at a time (and one valid save for comparison).
const feed = async () => {
  for (const kind of ['team', 'org']) {
    const second = await create(kind, 'Second');
    await sleep(SETTLE_MS);
    const snapshot = async () => JSON.stringify({ problems: await problems(kind), list: (await KIND[kind].list()).map((d) => [d.id, d.revision]), folder: entries(dirOf(kind)) });
    const one = async (label, action) => {
      const before = await snapshot(); frames.length = 0;
      const result = await action();
      await sleep(SETTLE_MS);
      const after = await snapshot();
      note(`${kind}: ${label}`, { refused: Boolean(result.errors), frames: frames.map((f) => f.changedLists ?? f.type), listsOrFolderChanged: before !== after });
    };
    for (let i = 1; i <= 4; i += 1) await one(`refused create ${i}`, () => KIND[kind].create('   '));
    for (let i = 1; i <= 4; i += 1) await one(`refused update ${i}`, () => KIND[kind].update({ id: second.id, expectedRevision: second.revision, name: '   ' }));
    await one('valid update', () => KIND[kind].update({ id: second.id, expectedRevision: second.revision, description: 'Saved' }));
    await one('nothing at all', async () => ({}));
    await KIND[kind].remove(second.id);
    await sleep(SETTLE_MS);
  }
};

// Which part of the re-reading loop makes the feed speak: overlapping refused saves, or reads during them.
const overlap = async () => {
  for (const kind of ['team', 'org']) {
    const second = await create(kind, 'Second');
    await sleep(SETTLE_MS);
    const refusedCreate = () => KIND[kind].create('   ');
    const refusedUpdate = () => KIND[kind].update({ id: second.id, expectedRevision: second.revision, name: '   ' });
    const read = async () => { await problems(kind); await KIND[kind].list(); };
    const staged = new Set();
    for (const [label, round] of [
      ['one after another, no reads', async () => { await refusedCreate(); await refusedUpdate(); }],
      ['one after another, reading during each', async () => { await Promise.all([refusedCreate(), read()]); await Promise.all([refusedUpdate(), read()]); }],
      ['two at once, no reads', async () => { await Promise.all([refusedCreate(), refusedUpdate()]); }],
      ['two at once, reading during them', async () => { await Promise.all([refusedCreate(), refusedUpdate(), read()]); }],
    ]) {
      frames.length = 0;
      for (let i = 0; i < 20; i += 1) await round();
      await sleep(SETTLE_MS);
      for (const p of await problems(kind)) if (p.definitionPath.includes('.stage.')) staged.add(p.definitionId);
      note(`${kind}: ${label} (20 rounds)`, { frames: frames.length, folder: entries(dirOf(kind)).length, problemsAfter: (await problems(kind)).length });
    }
    await KIND[kind].remove(second.id);
    await sleep(SETTLE_MS);
  }
};

const marker = !fs.readFileSync(`${S}/dist/agent-packages/installers/github-agent-package-installer.js`, 'utf8').includes('buildTarExtractionCommandSpecs');
note('which code', { removedExportGone: marker });
try {
  if (marker !== (side === 'head')) throw new Error(`the dist under test is not the ${side} build`);
  await start();
  await { leftovers, broken, passthrough, feed, overlap }[part]();
  const log = server.output().split('\n').filter((line) => /AGENT_PACKAGE_DEFINITIONS_|unhandled/i.test(line));
  note('server log: watcher or reload warnings', log.slice(0, 20));
  note('done', { failures });
} catch (error) {
  emit({ label: 'PROBE FAILED', value: String(error?.stack ?? error), server: server?.output().slice(-2000) });
  process.exitCode = 1;
} finally {
  await stop().catch((error) => emit({ label: 'stop failed', value: String(error) }));
}

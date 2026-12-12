// Graph owner of the module-cycles check (autobyteus-98): one revision's resolved occurrences become, once, every view the
// comparison reads: per source root the file graph with and without type-only imports (D retained), the folder graphs at
// depths 1, 2 and 3 with their reciprocal pairs, and the package graph. Each view keeps directed edges with their T/V/D
// counts and source witnesses, and its nontrivial strongly connected components (one iterative routine, no cycle
// enumeration). It knows no Git, parser or pass policy: compare.mjs decides what a difference means.
// Run the tests: node --test scripts/module-cycles/*.test.mjs
export const DEPTHS = [1, 2, 3];
export const SEPARATOR = '\0'; // never in a Git path, so a joined key cannot collide with another
const KIND_ORDER = { V: 0, D: 1, T: 2 };

export const edgeKey = (from, to) => from + SEPARATOR + to;
export const pairKey = (root, depth, left, right) => [root, depth, left, right].join(SEPARATOR);
export const occurrenceIdentity = (o) => [o.file, o.target, o.kind].join(SEPARATOR);
export const fileViewId = (root) => `file${SEPARATOR}${root}`;
export const valueFileViewId = (root) => `value-file${SEPARATOR}${root}`;
export const folderViewId = (root, depth) => `folder${SEPARATOR}${root}${SEPARATOR}${depth}`;
export const PACKAGE_VIEW = 'package';

const folderOf = (relativePath, depth) => relativePath.split('/').slice(0, -1).slice(0, depth).join('/') || '.';
const compareText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** Strongly connected components with more than one node: sorted member lists, larger first. */
export function stronglyConnected(nodes, edges) {
  const adjacency = new Map([...nodes].sort(compareText).map((node) => [node, []]));
  for (const edge of edges.values()) adjacency.get(edge.from).push(edge.to);
  const index = new Map();
  const low = new Map();
  const onStack = new Set();
  const stack = [];
  const groups = [];
  const open = (node) => {
    index.set(node, index.size);
    low.set(node, index.get(node));
    stack.push(node);
    onStack.add(node);
  };
  for (const start of adjacency.keys()) {
    if (index.has(start)) continue;
    open(start);
    const work = [[start, 0]];
    while (work.length > 0) {
      const frame = work[work.length - 1];
      const node = frame[0];
      const targets = adjacency.get(node);
      if (frame[1] < targets.length) {
        const target = targets[frame[1]];
        frame[1] += 1;
        if (!index.has(target)) {
          open(target);
          work.push([target, 0]);
        } else if (onStack.has(target)) low.set(node, Math.min(low.get(node), index.get(target)));
        continue;
      }
      work.pop();
      if (work.length > 0) {
        const parent = work[work.length - 1][0];
        low.set(parent, Math.min(low.get(parent), low.get(node)));
      }
      if (low.get(node) !== index.get(node)) continue;
      const group = [];
      for (let member = null; member !== node;) {
        member = stack.pop();
        onStack.delete(member);
        group.push(member);
      }
      if (group.length > 1) groups.push(group.sort(compareText));
    }
  }
  return groups.sort((a, b) => b.length - a.length || compareText(a[0], b[0]));
}

function buildView(id, nodes, items) {
  const edges = new Map();
  for (const item of items) {
    if (item.from === item.to) continue;
    const key = edgeKey(item.from, item.to);
    let edge = edges.get(key);
    if (!edge) edges.set(key, (edge = { from: item.from, to: item.to, kinds: { T: 0, V: 0, D: 0 }, occurrences: [] }));
    edge.kinds[item.occurrence.kind] += 1;
    edge.occurrences.push(item.occurrence);
  }
  return { id, nodes, edges, components: stronglyConnected(nodes, edges) };
}

/**
 * The best witness of an edge: preferred ones first (`isPreferred`, for example the occurrences a change introduced), then
 * a value import, a dynamic import, a type-only import, then the smallest file, line and target.
 */
export function chooseWitness(edge, isPreferred = () => false) {
  const rank = (o) => [isPreferred(o) ? 0 : 1, KIND_ORDER[o.kind], o.file, o.line, o.target];
  let best = null;
  for (const candidate of edge.occurrences) {
    if (best === null) { best = candidate; continue; }
    const a = rank(candidate);
    const b = rank(best);
    for (let i = 0; i < a.length; i += 1) {
      if (a[i] === b[i]) continue;
      if (a[i] < b[i]) best = candidate;
      break;
    }
  }
  return best;
}

function noteSite(map, key, site) {
  const entry = map.get(key);
  if (entry) {
    entry.count += 1;
    entry.lines.push(...site.lines);
  } else map.set(key, { ...site, count: 1 });
}

/**
 * `roots`: Map(id -> { id, packageDir, files }) of one revision; `resolved`: `resolveImports` results of its files.
 * Returns `{ commit, counts, views, pairs, computed, assets, occurrences }`; a root with no edge is still counted.
 */
export function projectRevision({ commit, roots, resolved }) {
  const sameRoot = new Map([...roots.keys()].map((id) => [id, []]));
  const packageItems = [];
  const computed = new Map();
  const assets = new Map();
  const occurrences = [];
  for (const file of resolved) {
    const packageDir = roots.get(file.root).packageDir;
    for (const f of file.files) {
      const occurrence = { file: file.path, line: f.line, kind: f.kind, target: f.target };
      if (f.targetRoot === file.root) {
        sameRoot.get(file.root).push(occurrence);
        occurrences.push(occurrence);
      } else packageItems.push({ from: packageDir, to: roots.get(f.targetRoot).packageDir, occurrence });
    }
    for (const p of file.packages) packageItems.push({ from: packageDir, to: p.package, occurrence: { file: file.path, line: p.line, kind: p.kind, target: p.specifier } });
    for (const c of file.computed) noteSite(computed, [file.path, c.form, c.id].join(SEPARATOR), { file: file.path, form: c.form, id: c.id, lines: [c.line] });
    for (const a of file.assets) noteSite(assets, [file.path, a.target].join(SEPARATOR), { file: file.path, target: a.target, lines: [a.line] });
  }
  for (const map of [computed, assets]) for (const site of map.values()) site.lines = [...new Set(site.lines)].sort((a, b) => a - b);

  const views = new Map();
  const pairs = new Map();
  const counts = new Map();
  for (const root of roots.values()) {
    const own = sameRoot.get(root.id);
    const nodes = new Set(root.files);
    views.set(fileViewId(root.id), buildView(fileViewId(root.id), nodes, own.map((o) => ({ from: o.file, to: o.target, occurrence: o }))));
    views.set(valueFileViewId(root.id), buildView(valueFileViewId(root.id), nodes, own.filter((o) => o.kind !== 'T').map((o) => ({ from: o.file, to: o.target, occurrence: o }))));
    const depthCounts = {};
    for (const depth of DEPTHS) {
      const folder = (path) => folderOf(path.slice(root.id.length + 1), depth);
      const view = buildView(folderViewId(root.id, depth), new Set(root.files.map(folder)), own.map((o) => ({ from: folder(o.file), to: folder(o.target), occurrence: o })));
      views.set(view.id, view);
      let pairCount = 0;
      for (const edge of view.edges.values()) {
        const backward = view.edges.get(edgeKey(edge.to, edge.from));
        if (!backward || !(edge.from < edge.to)) continue;
        pairs.set(pairKey(root.id, depth, edge.from, edge.to), { root: root.id, depth, left: edge.from, right: edge.to, forward: edge, backward });
        pairCount += 1;
      }
      depthCounts[depth] = { modules: view.nodes.size, edges: view.edges.size, pairs: pairCount };
    }
    counts.set(root.id, { files: root.files.length, depths: depthCounts });
  }
  const packageNodes = new Set([...roots.values()].map((r) => r.packageDir));
  for (const item of packageItems) { packageNodes.add(item.from); packageNodes.add(item.to); }
  views.set(PACKAGE_VIEW, buildView(PACKAGE_VIEW, packageNodes, packageItems));
  return { commit, counts, views, pairs, computed, assets, occurrences };
}

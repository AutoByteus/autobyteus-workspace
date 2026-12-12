// Verdict owner of the module-cycles check (autobyteus-98): two projections of the same measurement in, the differences and
// what fails out. It compares identities, never totals: an unordered folder pair is new when its (root, depth, left, right)
// key is in the candidate and not in the base, so an exchanged pair, a returning pair or a rename fails like any other.
// Only a new reciprocal folder pair blocks a complete comparison; every other structural change (a larger or merged cyclic
// group by membership, a new edge inside a cyclic group, a type-only direction that now carries values, a package direction,
// a computed site, an asset reference, an inventory change) is a review finding for a human to dispose of. It recomputes no
// path, component or key: it reads dependency-graph.mjs's views. Run the tests: node --test scripts/module-cycles/*.test.mjs
import { PACKAGE_VIEW, SEPARATOR, chooseWitness, edgeKey, occurrenceIdentity } from './dependency-graph.mjs';

const byKey = (a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);

function describeView(id) {
  const [kind, root, depth] = id.split(SEPARATOR);
  if (id === PACKAGE_VIEW) return 'the package graph';
  if (kind === 'folder') return `folders at depth ${depth} of ${root}`;
  if (kind === 'value-file') return `files of ${root} without type-only imports`;
  return `files of ${root}`;
}

function componentFindings(id, baseView, candidateView, introduced) {
  const priorOf = new Map();
  (baseView?.components ?? []).forEach((group, i) => group.forEach((node) => priorOf.set(node, i)));
  const currentOf = new Map();
  candidateView.components.forEach((group, i) => group.forEach((node) => currentOf.set(node, i)));
  const newEdges = candidateView.components.map(() => []);
  for (const edge of candidateView.edges.values()) {
    const group = currentOf.get(edge.from);
    if (group !== undefined && group === currentOf.get(edge.to) && !baseView?.edges.has(edgeKey(edge.from, edge.to))) newEdges[group].push(edge);
  }
  const findings = [];
  candidateView.components.forEach((members, i) => {
    const priors = members.map((node) => priorOf.get(node));
    const contained = priors.every((p) => p !== undefined && p === priors[0]);
    if (contained && newEdges[i].length === 0) return;
    const priorIds = [...new Set(priors.filter((p) => p !== undefined))];
    const edges = newEdges[i].sort((a, b) => (edgeKey(a.from, a.to) < edgeKey(b.from, b.to) ? -1 : 1));
    findings.push({
      key: `${id}${SEPARATOR}${members[0]}`,
      view: describeView(id),
      membership: contained ? 'unchanged' : priorIds.length === 0 ? 'new' : 'enlarged or merged',
      size: members.length,
      priorSizes: priorIds.map((p) => baseView.components[p].length).sort((a, b) => b - a),
      newMembers: members.filter((node) => !priorOf.has(node)),
      internalEdges: edges.map((edge) => ({ from: edge.from, to: edge.to, kinds: edge.kinds, witness: chooseWitness(edge, introduced) })),
    });
  });
  return findings;
}

function addedSites(baseSites, candidateSites) {
  const added = [];
  for (const [key, site] of candidateSites) {
    const delta = site.count - (baseSites.get(key)?.count ?? 0);
    if (delta > 0) added.push({ key, ...site, added: delta });
  }
  return added.sort(byKey);
}

/** The comparison of two `projectRevision` results: `base` is what the stage compares against, `candidate` is HEAD. */
export function compareRevisions(base, candidate) {
  const known = new Set(base.occurrences.map(occurrenceIdentity));
  const introduced = (occurrence) => !known.has(occurrenceIdentity(occurrence));

  const addedPairs = [];
  const removedPairs = [];
  const flips = [];
  for (const [key, pair] of candidate.pairs) {
    const prior = base.pairs.get(key);
    if (!prior) {
      addedPairs.push({ key, ...pair, witnesses: { forward: chooseWitness(pair.forward, introduced), backward: chooseWitness(pair.backward, introduced) } });
      continue;
    }
    for (const direction of ['forward', 'backward']) {
      const before = prior[direction].kinds;
      const now = pair[direction].kinds;
      if (before.T > 0 && before.V + before.D === 0 && now.V + now.D > 0) {
        const edge = pair[direction];
        flips.push({ key: `${key}${SEPARATOR}${direction}`, pair, from: edge.from, to: edge.to, kinds: now, witness: chooseWitness({ occurrences: edge.occurrences.filter((o) => o.kind !== 'T') }, introduced) });
      }
    }
  }
  for (const [key, pair] of base.pairs) if (!candidate.pairs.has(key)) removedPairs.push({ key, ...pair });

  const components = [];
  for (const [id, view] of candidate.views) components.push(...componentFindings(id, base.views.get(id), view, introduced));

  const baseEdges = base.views.get(PACKAGE_VIEW).edges;
  const candidateEdges = candidate.views.get(PACKAGE_VIEW).edges;
  const packageDirections = {
    added: [...candidateEdges].filter(([key]) => !baseEdges.has(key)).map(([key, edge]) => ({ key, from: edge.from, to: edge.to, count: edge.occurrences.length, witness: chooseWitness(edge, introduced) })).sort(byKey),
    removed: [...baseEdges].filter(([key]) => !candidateEdges.has(key)).map(([key, edge]) => ({ key, from: edge.from, to: edge.to, count: edge.occurrences.length })).sort(byKey),
  };
  const inventory = {
    added: [...candidate.counts.keys()].filter((root) => !base.counts.has(root)).sort(),
    removed: [...base.counts.keys()].filter((root) => !candidate.counts.has(root)).sort(),
  };
  const computed = addedSites(base.computed, candidate.computed);
  const assets = addedSites(base.assets, candidate.assets);
  const reviewItems = flips.length + components.length + packageDirections.added.length + packageDirections.removed.length
    + computed.length + assets.length + inventory.added.length + inventory.removed.length;
  return {
    addedPairs: addedPairs.sort(byKey),
    removedPairs: removedPairs.sort(byKey),
    flips: flips.sort(byKey),
    components: components.sort(byKey),
    packageDirections,
    inventory,
    computed,
    assets,
    reviewItems,
    exitCode: addedPairs.length > 0 ? 1 : 0,
  };
}

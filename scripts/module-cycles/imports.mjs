// Syntax owner of the module-cycles check (autobyteus-98): the import, re-export, require and literal dynamic-import
// occurrences of one selected source file, tagged once as type-only (T), static value (V) or literal dynamic (D), and the
// resolution of each literal through the source index of that revision. TypeScript parses script files; vue/compiler-sfc
// gives the script blocks of .vue files with their line offsets. Source text is input: nothing it names is loaded.
// Computed targets are review sites (never executed, never printed). Run the tests: node --test scripts/module-cycles/*.test.mjs
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { join } from 'node:path';

/** The parsers declared by `autobyteus-web/package.json` of the tool's own checkout (a frozen install provides them). */
export function loadParsers(toolRoot) {
  const load = createRequire(join(toolRoot, 'autobyteus-web', 'package.json'));
  try {
    const ts = load('typescript');
    const vue = load('vue/compiler-sfc');
    return { ts, vue, identity: `typescript ${ts.version}, vue compiler-sfc ${vue.version}` };
  } catch (error) {
    throw new Error(`cannot load the TypeScript and Vue parsers that autobyteus-web/package.json declares, from ${toolRoot}: ${String(error.message).split('\n')[0]}; run pnpm install --frozen-lockfile in the tool's checkout`);
  }
}

function scan(ts, path, text, lineOffset, scriptKind, out) {
  const file = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, scriptKind);
  if (file.parseDiagnostics.length > 0) {
    throw new Error(`${path}: syntax error: ${ts.flattenDiagnosticMessageText(file.parseDiagnostics[0].messageText, ' ')}`);
  }
  const lineOf = (node) => lineOffset + 1 + file.getLineAndCharacterOfPosition(node.getStart(file)).line;
  const add = (node, target, kind, form) => {
    if (target && ts.isStringLiteralLike(target)) out.occurrences.push({ line: lineOf(node), kind, specifier: target.text });
    else out.computed.push({ line: lineOf(node), form, id: createHash('sha256').update(target ? target.getText(file) : '').digest('hex').slice(0, 12) });
  };
  const onlyTypes = (bindings) => Boolean(bindings?.elements?.length) && bindings.elements.every((element) => element.isTypeOnly);
  const visit = (node) => {
    if (ts.isImportDeclaration(node)) {
      const clause = node.importClause;
      add(node, node.moduleSpecifier, clause?.isTypeOnly || (!clause?.name && onlyTypes(clause?.namedBindings)) ? 'T' : 'V', 'import');
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier) {
      add(node, node.moduleSpecifier, node.isTypeOnly || onlyTypes(node.exportClause) ? 'T' : 'V', 'export-from');
    } else if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference)) {
      add(node, node.moduleReference.expression, node.isTypeOnly ? 'T' : 'V', 'import-equals');
    } else if (ts.isImportTypeNode(node)) {
      add(node, node.argument.literal, 'T', 'import-type');
    } else if (ts.isCallExpression(node)) {
      if (node.expression.kind === ts.SyntaxKind.ImportKeyword) add(node, node.arguments[0], 'D', 'import()');
      if (ts.isIdentifier(node.expression) && node.expression.text === 'require') add(node, node.arguments[0], 'V', 'require()');
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
}

/** `{ occurrences: [{ line, kind, specifier }], computed: [{ line, form, id }] }` for one source file's text. */
export function parseSource(parsers, path, text) {
  const { ts, vue } = parsers;
  const out = { occurrences: [], computed: [] };
  if (!path.endsWith('.vue')) {
    scan(ts, path, text, 0, undefined, out);
    return out;
  }
  const { descriptor, errors } = vue.parse(text, { filename: path });
  if (errors.length > 0) throw new Error(`${path}: Vue syntax error: ${errors[0].message ?? errors[0]}`);
  for (const block of [descriptor.script, descriptor.scriptSetup].filter(Boolean)) {
    if (block.src) throw new Error(`${path}: an external <script src> block is not supported`);
    const kind = typeof block.lang === 'string' && /sx$/.test(block.lang) ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
    scan(ts, path, block.content, block.loc.start.line - 1, kind, out);
  }
  return out;
}

/**
 * One invocation's reader: a blob that two revisions share is parsed once per script family. The syntax of a blob does
 * not depend on the revision, only its resolution does, which `resolveImports` does per path and per inventory.
 */
export function createImportReader(parsers) {
  const parsed = new Map();
  const keyOf = (path, oid) => `${oid}|${path.slice(path.lastIndexOf('.') + 1).toLowerCase()}`;
  return {
    has: (path, oid) => parsed.has(keyOf(path, oid)),
    read(path, oid, text) {
      const key = keyOf(path, oid);
      if (!parsed.has(key)) parsed.set(key, parseSource(parsers, path, text));
      return parsed.get(key);
    },
    get: (path, oid) => parsed.get(keyOf(path, oid)),
  };
}

/** Resolves every literal of a file; a local literal that points at nothing tracked is a coverage failure with its location. */
export function resolveImports({ path, root, syntax, resolver }) {
  const resolved = { path, root, files: [], packages: [], assets: [], computed: syntax.computed };
  for (const occurrence of syntax.occurrences) {
    let target;
    try {
      target = resolver.resolve(path, occurrence.specifier);
    } catch (error) {
      throw new Error(`${path}:${occurrence.line}: ${error.message}`);
    }
    const { line, kind } = occurrence;
    if (target.type === 'file') resolved.files.push({ line, kind, target: target.file, targetRoot: target.root });
    else if (target.type === 'package') resolved.packages.push({ line, kind, specifier: occurrence.specifier, package: target.package });
    else if (target.type === 'asset') resolved.assets.push({ line, kind, target: target.path });
  }
  return resolved;
}

// A node:test reporter for the before/after comparison: one line per test, `<file>\t<full name>\t<status>`, where the
// full name joins the names of its suites and the test with " > " and the status is passed, failed or skipped (a todo
// counts as skipped). Suites themselves are not lines. Use it beside the usual reporter:
//   NODE_OPTIONS="--test-reporter=<this file> --test-reporter-destination=<out> --test-reporter=spec --test-reporter-destination=stdout" npm test
export default async function* names(source) {
  const stacks = new Map(); // file -> names of the open suites and tests by nesting level
  for await (const event of source) {
    if (event.type !== 'test:start' && event.type !== 'test:pass' && event.type !== 'test:fail') continue;
    const { file = '?', name, nesting } = event.data;
    const stack = stacks.get(file) ?? [];
    stacks.set(file, stack);
    if (event.type === 'test:start') { stack.length = nesting; stack[nesting] = name; continue; }
    if (event.data.details?.type === 'suite') continue;
    const full = [...stack.slice(0, nesting), name].join(' > ');
    const status = event.data.skip !== undefined || event.data.todo !== undefined ? 'skipped' : event.type === 'test:pass' ? 'passed' : 'failed';
    yield `${file}\t${full}\t${status}\n`;
  }
}

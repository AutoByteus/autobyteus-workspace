// Design prototype (autobyteus-902): with a field resolver for `AgentRuntime.key`, a query that doesn't select the key never
// looks it up, so the phone's reading doesn't wait for a shared Key Vault that is away. Reads only the library.
// Run: node lazy-key-prototype.cjs <folder of an installed autobyteus-server-ts>
const { createRequire } = require('node:module');
const path = require('node:path');
const load = createRequire(path.join(path.resolve(process.argv[2]), 'package.json'));
load('reflect-metadata');
const { ObjectType, Field, Resolver, Query, FieldResolver, Root, buildSchema } = load('type-graphql');
const { graphql } = load('graphql');
const on = (target, name, ...decorators) => {
  const descriptor = Object.getOwnPropertyDescriptor(target, name);
  for (const decorate of decorators) decorate(target, name, descriptor);
};
class Runtime {}
on(Runtime.prototype, 'runtimeKind', Field(() => String));
// The class declares no `key`: the field resolver alone defines the field, with its type.
ObjectType()(Runtime);
let lookups = 0;
class Runtimes {
  runtimes() { return [{ runtimeKind: 'codex_app_server' }, { runtimeKind: 'deepseek_harness' }]; }
  async key(runtime) { lookups++; await new Promise((done) => setTimeout(done, 500)); return `key of ${runtime.runtimeKind}`; }
}
Reflect.defineMetadata('design:paramtypes', [], Runtimes.prototype, 'runtimes');
Reflect.defineMetadata('design:paramtypes', [Runtime], Runtimes.prototype, 'key');
on(Runtimes.prototype, 'runtimes', Query(() => [Runtime]));
Root()(Runtimes.prototype, 'key', 0);
on(Runtimes.prototype, 'key', FieldResolver(() => String, { nullable: true }));
Resolver(() => Runtime)(Runtimes);
(async () => {
  const schema = await buildSchema({ resolvers: [Runtimes], validate: false });
  for (const [who, source] of [['phone, no key', '{ runtimes { runtimeKind } }'], ['desktop, with key', '{ runtimes { runtimeKind key } }']]) {
    lookups = 0;
    const began = Date.now();
    const { data, errors } = await graphql({ schema, source });
    console.log(`${who}: ${lookups} lookups, ${Date.now() - began} ms, ${errors ? errors.join('; ') : JSON.stringify(data)}`);
  }
})();

import { gql } from './env.mjs'
const t = await gql('{ __type(name: "ExtensionView") { fields { name } } __schema { mutationType { fields { name args { name type { name kind ofType { name } } } type { name kind ofType { name } } } } } }')
console.log(JSON.stringify(t.__schema.mutationType.fields.filter((f) => f.name === 'installExtension')))
for (const q of ['mutation { installExtension(id: "desktop-control") { __typename } }']) {
  try { console.log(JSON.stringify(await gql(q))) } catch (e) { console.log(e.message.slice(0, 400)) }
}

import { buildSchema, NoUnusedFragmentsRule, validate, type DocumentNode, type FragmentDefinitionNode } from 'graphql'
import { describe, expect, it } from 'vitest'

/** The node refuses an operation that carries a fragment it does not use; codegen does not check it. */
const modules = import.meta.glob<Record<string, unknown>>(['../../**/*.ts', '!../../**/__tests__/**'], { eager: true })
const operations = Object.entries(modules).flatMap(([file, exported]) => Object.entries(exported)
  .filter((entry): entry is [string, DocumentNode] => (entry[1] as DocumentNode | null)?.kind === 'Document'
    && (entry[1] as DocumentNode).definitions.some(({ kind }) => kind === 'OperationDefinition'))
  .map(([name, document]) => ({ name: `${file.replace('../../', '')} ${name}`, document })))

describe('GraphQL operations', () => {
  it('use every fragment they carry', () => {
    const schema = buildSchema('type Query { none: Boolean }')
    expect(operations.length).toBeGreaterThan(50)
    expect(operations.filter(({ document }) => validate(schema, document, [NoUnusedFragmentsRule]).length).map(({ name }) => name)).toEqual([])
  })

  it('ask for every figure of a usage row wherever they ask for rows: a field left out would read as not known (autobyteus-687)', () => {
    const fieldsOf = (name: string) => {
      const fragment = operations.flatMap(({ document }) => document.definitions)
        .find((definition): definition is FragmentDefinitionNode => definition.kind === 'FragmentDefinition' && definition.name.value === name)
      return fragment!.selectionSet.selections.flatMap((selection) => (selection.kind === 'Field' ? [selection.name.value] : []))
    }
    expect(fieldsOf('TokenUsageAnalyticsRowFields')).toEqual(expect.arrayContaining(fieldsOf('RuntimeModelUsageFields')))
  })
})

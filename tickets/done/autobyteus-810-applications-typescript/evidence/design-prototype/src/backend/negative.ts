import { defineApplication } from '../../sdk/backend-types.js';
export const a = defineApplication({ definitionContractVersion: '7', queries: {
  // @ts-expect-error undeclared input stays unknown: property access is an error
  bad: async (input) => input.id,
}});
// @ts-expect-error the backend has no DOM
document.title = 'x';

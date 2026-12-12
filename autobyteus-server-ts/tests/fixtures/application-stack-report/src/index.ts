// Backend of the stack-report fixture application (autobyteus-810, AC-004): one query whose error is thrown in another
// `.ts` file. `entry.mjs` is its bundle with an inline source map, as `autobyteus-app dev` builds it.
import { priceOf } from "./pricing.js";

export default {
  definitionContractVersion: "7",
  queries: {
    price: async (input: unknown) => ({ total: priceOf(input as { quantity: number }) }),
  },
};

import type { UsageBillingResolver } from "../../src/agent-execution/events/processors/token-usage/usage-billing-resolver.js";

/** For tests that are not about who paid: what the adapter reported stands, and no key is known. */
export const reportedBilling: Pick<UsageBillingResolver, "resolve"> = {
  resolve: async (call) => ({ billing: call.reported, providerOrganizationId: null }),
};

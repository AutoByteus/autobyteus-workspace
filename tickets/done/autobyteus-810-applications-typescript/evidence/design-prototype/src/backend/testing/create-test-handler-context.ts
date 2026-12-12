// Prototype of @autobyteus/application-backend-sdk/testing
import type { ApplicationHandlerContext } from '@autobyteus/application-backend-sdk';
export const createTestHandlerContext = (parts: Partial<ApplicationHandlerContext> = {}): ApplicationHandlerContext => {
  const provided: Partial<ApplicationHandlerContext> = { requestContext: { applicationId: 'test-application' }, ...parts };
  return new Proxy(provided, {
    get(target, key) {
      if (typeof key === 'symbol' || key === 'then') return undefined;
      if (key in target) return target[key as keyof ApplicationHandlerContext];
      throw new Error(`context.${key} is not part of this test context: pass it to createTestHandlerContext({ ${key}: … }).`);
    },
  }) as ApplicationHandlerContext;
};

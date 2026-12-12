// Throws on purpose: the stack-report test expects this file and the line of the `throw` in the worker's stack.
export const priceOf = (input: { quantity: number }): number => {
  if (input.quantity < 0) {
    throw new Error(`quantity must not be negative: ${input.quantity}`);
  }
  return input.quantity * 3;
};

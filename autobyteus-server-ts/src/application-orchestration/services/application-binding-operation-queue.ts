/**
 * One operation at a time per application binding (autobyteus-789): input, reopen, idle shutdown, terminate, end and
 * delete of one binding run one after another, in call order, so an idle shutdown never runs between an admitted input
 * and its turn and a reopen never runs beside a stop. An operation runs after the previous one settled, whatever its
 * outcome. The terminal transition service's `tails` pattern, keyed by application and binding.
 */
export class ApplicationBindingOperationQueue {
  private readonly tails = new Map<string, Promise<unknown>>();

  run<T>(applicationId: string, bindingId: string, operation: () => Promise<T>): Promise<T> {
    const key = `${applicationId}\u0000${bindingId}`;
    const previous = this.tails.get(key) ?? Promise.resolve();
    const result = previous.then(operation, operation);
    const tail = result.then(() => undefined, () => undefined);
    this.tails.set(key, tail);
    void tail.then(() => {
      if (this.tails.get(key) === tail) this.tails.delete(key);
    });
    return result;
  }
}

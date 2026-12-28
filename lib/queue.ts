// An action must see the result of the previous write. Ignore polling while busy.
export class WriteQueue {
  private tail = Promise.resolve();
  private size = 0;
  get busy() {
    return this.size > 0;
  }

  enqueue<T>(write: () => Promise<T>): Promise<T> {
    this.size++;
    const result = this.tail.then(write).finally(() => {
      this.size--;
    });
    this.tail = result.then(
      () => {},
      () => {},
    );
    return result;
  }
}

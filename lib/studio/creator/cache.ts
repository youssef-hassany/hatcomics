/** Remembers the last `size` things made, by key. */
export class Cache<T> {
  private map = new Map<string, T>();
  constructor(private size = 400) {}

  get(key: string, make: () => T): T {
    const hit = this.map.get(key);
    if (hit !== undefined) {
      // Used again: move it to the young end.
      this.map.delete(key);
      this.map.set(key, hit);
      return hit;
    }
    const value = make();
    this.map.set(key, value);
    if (this.map.size > this.size) this.map.delete(this.map.keys().next().value!);
    return value;
  }

  clear() {
    this.map.clear();
  }
}

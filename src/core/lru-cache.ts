interface Entry<V> {
  value: V;
  expiresAt: number;
}

/** Cache trong bộ nhớ: bỏ mục ít dùng nhất khi đầy, mục quá TTL coi như không có. */
export class LruCache<V> {
  private readonly map = new Map<string, Entry<V>>();

  constructor(
    private readonly max = 80,
    private readonly ttlMs = 5 * 60 * 1000,
  ) {}

  get(key: string): V | undefined {
    const entry = this.map.get(key);
    if (!entry) return undefined;
    this.map.delete(key);
    if (entry.expiresAt <= Date.now()) return undefined;
    this.map.set(key, entry); // đưa về cuối = mới dùng nhất
    return entry.value;
  }

  set(key: string, value: V): void {
    this.map.delete(key);
    this.map.set(key, { value, expiresAt: Date.now() + this.ttlMs });
    if (this.map.size > this.max) {
      const oldest = this.map.keys().next().value;
      if (oldest !== undefined) this.map.delete(oldest);
    }
  }

  clear(): void {
    this.map.clear();
  }
}

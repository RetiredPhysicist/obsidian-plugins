interface Judgment {
  filePath: string;
  judgedAt: number;
}

interface Entry<T> {
  value: T;
  key: string;
  index: number;
  order: number;
}

export async function endpointFingerprint(endpoint: string): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(endpoint));
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
}

/** One result per file. A min-heap keeps eviction logarithmic even when saved timestamps arrive out of order. */
export class JudgmentCache<T extends Judgment> {
  private readonly files = new Map<string, Entry<T>>();
  private readonly heap: Entry<T>[] = [];
  private sequence = 0;

  constructor(private readonly keyOf: (value: T) => string, private readonly capacity = 20_000) {}

  load(entries: T[]): void {
    this.files.clear();
    this.heap.length = 0;
    this.sequence = 0;
    for (const entry of entries) this.set(entry);
  }

  dump(): T[] {
    return Array.from(this.files.values(), entry => entry.value);
  }

  get(path: string, key: string): T | undefined {
    const entry = this.files.get(path);
    return entry?.key === key ? entry.value : undefined;
  }

  set(value: T): void {
    if (this.capacity <= 0) return;
    const key = this.keyOf(value);
    let entry = this.files.get(value.filePath);
    if (entry) {
      if (entry.key !== key) {
        this.files.delete(value.filePath);
        entry.order = this.sequence++;
      }
      entry.key = key;
      entry.value = value;
    } else {
      entry = { value, key, index: this.heap.length, order: this.sequence++ };
      this.heap.push(entry);
    }
    this.files.set(value.filePath, entry);
    this.reorder(entry, entry.index);
    if (this.heap.length <= this.capacity) return;

    this.files.delete(this.heap[0].value.filePath);
    const last = this.heap.pop()!;
    this.reorder(last, 0);
  }

  private older(a: Entry<T>, b: Entry<T>): boolean {
    return a.value.judgedAt < b.value.judgedAt ||
      (a.value.judgedAt === b.value.judgedAt && a.order < b.order);
  }

  private reorder(entry: Entry<T>, index: number): void {
    while (index > 0) {
      const parent = (index - 1) >>> 1;
      if (!this.older(entry, this.heap[parent])) break;
      this.heap[index] = this.heap[parent];
      this.heap[index].index = index;
      index = parent;
    }
    for (let child = index * 2 + 1; child < this.heap.length; child = index * 2 + 1) {
      const right = child + 1;
      if (right < this.heap.length && this.older(this.heap[right], this.heap[child])) child = right;
      if (!this.older(this.heap[child], entry)) break;
      this.heap[index] = this.heap[child];
      this.heap[index].index = index;
      index = child;
    }
    this.heap[index] = entry;
    entry.index = index;
  }
}

/** A row of the draft store's small key/value store (draft-store.ts kvPut). */
export type KvRow = { v: unknown; exp: number };

/**
 * What the nightly tidy-up does to the key/value rows: delete the ones past their time, and give
 * connector registrations saved before they had a time limit (exp 0) `clientTtl` from now.
 */
export function planSweep(rows: Iterable<[string, KvRow | undefined]>, now: number, clientTtl: number): { remove: string[]; limit: [string, KvRow][] } {
  const remove: string[] = [];
  const limit: [string, KvRow][] = [];
  for (const [key, row] of rows) {
    if (!row) continue;
    if (row.exp && row.exp < now) remove.push(key);
    else if (!row.exp && key.startsWith("kv:oauth:client:")) limit.push([key, { ...row, exp: now + clientTtl }]);
  }
  return { remove, limit };
}

/**
 * Module-scope cache for reference data that changes rarely (curricula, courses, requirement
 * trees). A warm Lambda execution environment keeps it between requests, so a graduation check
 * skips the queries for its rules and course names (V6, ADR-V6-3).
 *
 * - CACHE_TTL_SECONDS (default 300; 0 disables the cache, used for the V6 baseline).
 * - Writes in this environment call invalidate(); other environments may serve data up to the TTL
 *   old. Requests with ?fresh=1 (the curriculum editor) bypass the cache to read their own writes.
 * - Personal data (students, course records) is never cached here.
 */
interface Entry {
  value: unknown;
  expires: number;
}

const store = new Map<string, Entry>();
let bypass = false;
let hits = 0;
let misses = 0;

export const cacheTtlSeconds = () => Number(process.env.CACHE_TTL_SECONDS ?? 300);

/** Called by the API handler at the start of each request. */
export function beginRequest(options: { bypass: boolean }) {
  bypass = options.bypass;
  hits = 0;
  misses = 0;
}

export const cacheStats = () => ({ cacheHits: hits, cacheMisses: misses });

export async function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const ttl = cacheTtlSeconds() * 1000;
  if (ttl <= 0 || bypass) return load();
  const now = Date.now();
  const hit = store.get(key);
  if (hit && hit.expires > now) {
    hits++;
    return hit.value as T;
  }
  misses++;
  const value = await load();
  if (value !== null && value !== undefined) store.set(key, { value, expires: now + ttl });
  return value;
}

/** Drop every entry (after a curriculum edit) or those whose key starts with prefix. */
export function invalidate(prefix = '') {
  for (const key of [...store.keys()]) if (key.startsWith(prefix)) store.delete(key);
}

/**
 * 极简内存缓存。
 *
 * 为什么必须有：hot_list 额度只有 2 次/日，页面每次刷新都回源会立刻打空。
 * 这里做「过期才回源」+「并发请求合并」，把回源次数压到最低。
 */

interface Entry<T> {
  value: T;
  expiresAt: number;
}

const store = new Map<string, Entry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();

export async function cached<T>(
  key: string,
  ttlMs: number,
  loader: () => Promise<T>
): Promise<{ value: T; hit: boolean }> {
  const now = Date.now();
  const hit = store.get(key) as Entry<T> | undefined;
  if (hit && now < hit.expiresAt) {
    return { value: hit.value, hit: true };
  }

  // 并发合并：同一个 key 同时来多个请求，只回源一次
  const running = inflight.get(key) as Promise<T> | undefined;
  if (running) {
    return { value: await running, hit: true };
  }

  const p = (async () => {
    try {
      const value = await loader();
      store.set(key, { value, expiresAt: Date.now() + ttlMs });
      return value;
    } finally {
      inflight.delete(key);
    }
  })();

  inflight.set(key, p);
  return { value: await p, hit: false };
}

/** 强制失效某个 key，用于「手动刷新」按钮 */
export function invalidate(key: string): void {
  store.delete(key);
}

export function cacheInfo(key: string): { ttlLeftMs: number } | null {
  const e = store.get(key);
  if (!e) return null;
  return { ttlLeftMs: Math.max(0, e.expiresAt - Date.now()) };
}

// A small in-memory stand-in for the Redis client. Only the commands the app uses.
type Entry = { value: string; expiresAt: number | null };

const store = new Map<string, Entry>();

function live(key: string): Entry | undefined {
  const entry = store.get(key);
  if (entry && entry.expiresAt !== null && entry.expiresAt <= Date.now()) {
    store.delete(key);
    return undefined;
  }
  return entry;
}

export const redis = {
  status: 'ready',
  async connect() {},
  async ping() {
    return 'PONG';
  },
  async get(key: string) {
    return live(key)?.value ?? null;
  },
  async set(key: string, value: string, mode?: 'EX', seconds?: number) {
    const expiresAt = mode === 'EX' && seconds ? Date.now() + seconds * 1000 : null;
    store.set(key, { value, expiresAt });
    return 'OK';
  },
  async incr(key: string) {
    const entry = live(key);
    const next = Number(entry?.value ?? 0) + 1;
    store.set(key, { value: String(next), expiresAt: entry?.expiresAt ?? null });
    return next;
  },
  async expire(key: string, seconds: number) {
    const entry = live(key);
    if (!entry) return 0;
    entry.expiresAt = Date.now() + seconds * 1000;
    return 1;
  },
  async ttl(key: string) {
    const entry = live(key);
    if (!entry) return -2;
    if (entry.expiresAt === null) return -1;
    return Math.ceil((entry.expiresAt - Date.now()) / 1000);
  },
  async del(key: string) {
    return store.delete(key) ? 1 : 0;
  },
};

export function clearFakeRedis() {
  store.clear();
}

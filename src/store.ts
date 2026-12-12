import type { FeedCache, Snapshot } from "./types";

const KEY = "snapshot:v1";
const LOCK = "snapshot:lock";

let memorySnapshot: Snapshot | null = null;

export function resetSnapshotMemory(): void {
  memorySnapshot = null;
}

function isSnapshot(value: unknown): value is Snapshot {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  if (typeof record.generatedAt !== "string" || !Array.isArray(record.items)) return false;
  if (!record.stats || typeof record.stats !== "object") return false;
  return record.source === "github" || record.source === "mock" || record.source === "unconfigured";
}

export async function readSnapshot(kv: FeedCache | undefined): Promise<Snapshot | null> {
  if (!kv) return memorySnapshot;
  try {
    const text = await kv.get(KEY);
    if (!text) return memorySnapshot;
    const parsed: unknown = JSON.parse(text);
    if (!isSnapshot(parsed)) return memorySnapshot;
    return parsed;
  } catch {
    return memorySnapshot;
  }
}

export async function writeSnapshot(kv: FeedCache | undefined, snapshot: Snapshot): Promise<void> {
  memorySnapshot = snapshot;
  if (!kv) return;
  try {
    await kv.put(KEY, JSON.stringify(snapshot));
  } catch {
    // The in-isolate copy still serves this instance if KV is unavailable.
  }
}

export async function withRefreshLock(kv: FeedCache | undefined, run: () => Promise<Snapshot>): Promise<Snapshot> {
  if (!kv) return run();
  try {
    const existing = await kv.get(LOCK);
    if (existing) {
      const cached = await readSnapshot(kv);
      if (cached) return cached;
    }
    await kv.put(LOCK, "1", { expirationTtl: 120 });
  } catch {
    return run();
  }
  try {
    return await run();
  } finally {
    try {
      await kv.delete(LOCK);
    } catch {
      // The lock TTL clears it if delete fails.
    }
  }
}

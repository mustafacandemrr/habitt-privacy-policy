import type { FinanceData } from './types';

/**
 * Cloud backup rules (Miva Plus, owner decision 2026-12-18). The whole FinanceData is one row per user. After
 * every sync the phone remembers a fingerprint of what it sent or received and the server's `updated_at`, so the
 * next sync can tell who changed: only the phone → upload, only the cloud → download, both → ask the user.
 */
export type SyncMeta = { userId: string; hash: string; remoteAt: string; syncedAt: string };
export type Remote = { data: FinanceData; at: string };
export type Decision = 'push' | 'pull' | 'same' | 'conflict';

/** FNV-1a over the JSON text: cheap, stable, and enough to notice any change. */
export function hashData(data: unknown): string {
  const text = JSON.stringify(data) ?? '';
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `${text.length.toString(36)}-${h.toString(36)}`;
}

export function decide(meta: SyncMeta | null, userId: string, localHash: string, remote: { hash: string; at: string } | null): Decision {
  if (!remote) return 'push';
  if (remote.hash === localHash) return 'same';
  const known = meta?.userId === userId;
  const localChanged = !known || meta!.hash !== localHash;
  const remoteChanged = !known || meta!.remoteAt !== remote.at;
  if (localChanged && remoteChanged) return 'conflict';
  return remoteChanged ? 'pull' : 'push';
}

/** A cloud row is only used when it looks like Miva data (the server is trusted, but old or broken rows are not). */
export function isFinanceData(d: unknown): d is FinanceData {
  const x = d as Partial<FinanceData> | null;
  return !!x && typeof x === 'object' && Array.isArray(x.transactions) && !!x.budget && typeof x.budget === 'object';
}

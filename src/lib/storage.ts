import type { Entry, Winner } from '../types';

const KEY = 'raffle:v1';

interface Stored {
  entries: Entry[];
  winners: Winner[];
  pasteText: string;
}

export function loadStorage(): Stored | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!Array.isArray(parsed.entries) || !Array.isArray(parsed.winners)) return null;
    return parsed as unknown as Stored;
  } catch {
    return null;
  }
}

export function saveStorage(data: Stored): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // storage full or unavailable — continue silently
  }
}

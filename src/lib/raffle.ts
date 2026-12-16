import type { Entry, Winner } from '../types';

export interface Candidate {
  name: string;
  count: number;
}

export function findCandidates(
  entries: Entry[],
  word: string,
  winners: Winner[],
): { eligible: Candidate[]; excluded: Candidate[] } {
  if (!word.trim()) return { eligible: [], excluded: [] };

  const lower = word.toLowerCase();
  const matchMap = new Map<string, number>();

  for (const e of entries) {
    if (e.text.toLowerCase().includes(lower)) {
      matchMap.set(e.name, (matchMap.get(e.name) ?? 0) + 1);
    }
  }

  const winnerNames = new Set(winners.map(w => w.name));
  const eligible: Candidate[] = [];
  const excluded: Candidate[] = [];

  for (const [name, count] of matchMap) {
    if (winnerNames.has(name)) {
      excluded.push({ name, count });
    } else {
      eligible.push({ name, count });
    }
  }

  return { eligible, excluded };
}

// crypto.getRandomValues + rejection sampling to avoid modulo bias
export function pickRandom<T>(list: T[]): T {
  if (list.length === 0) throw new Error('Empty list');
  const max = Math.floor(0x1_0000_0000 / list.length) * list.length;
  const buf = new Uint32Array(1);
  let n: number;
  do {
    crypto.getRandomValues(buf);
    n = buf[0];
  } while (n >= max);
  return list[n % list.length];
}

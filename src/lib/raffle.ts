import type { Entry, Winner } from '../types';

export interface Candidate {
  name: string;
  posts: string[];
}

export function parseWords(input: string): string[] {
  return [
    ...new Set(
      input
        .split(',')
        .map(w => w.trim())
        .filter(w => w.length > 0),
    ),
  ];
}

export function findCandidates(
  entries: Entry[],
  words: string[],
  winners: Winner[],
): { eligible: Candidate[]; excluded: Candidate[] } {
  if (words.length === 0) return { eligible: [], excluded: [] };

  const lowers = words.map(w => w.toLowerCase());
  const matchMap = new Map<string, string[]>();

  for (const e of entries) {
    const textLower = e.text.toLowerCase();
    if (lowers.some(w => textLower.includes(w))) {
      const posts = matchMap.get(e.name) ?? [];
      posts.push(e.text);
      matchMap.set(e.name, posts);
    }
  }

  const winnerNames = new Set(winners.map(w => w.name));
  const eligible: Candidate[] = [];
  const excluded: Candidate[] = [];

  for (const [name, posts] of matchMap) {
    if (winnerNames.has(name)) {
      excluded.push({ name, posts });
    } else {
      eligible.push({ name, posts });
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

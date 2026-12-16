import { describe, it, expect } from 'vitest';
import { findCandidates, pickRandom } from './raffle';
import type { Entry, Winner } from '../types';

const entries: Entry[] = [
  { name: 'Alice', text: 'I love events' },
  { name: 'Alice', text: 'Events are fun' },
  { name: 'Bob', text: 'Join the event' },
  { name: 'Carol', text: 'No keyword here' },
];

describe('findCandidates', () => {
  it('deduplicates same person', () => {
    const { eligible } = findCandidates(entries, 'event', []);
    expect(eligible.find(c => c.name === 'Alice')?.count).toBe(2);
    expect(eligible.length).toBe(2); // Alice and Bob
  });

  it('is case-insensitive', () => {
    const { eligible } = findCandidates(entries, 'EVENT', []);
    expect(eligible.length).toBe(2);
  });

  it('excludes previous winners', () => {
    const winners: Winner[] = [{ name: 'Alice', word: 'event', at: 0 }];
    const { eligible, excluded } = findCandidates(entries, 'event', winners);
    expect(eligible.find(c => c.name === 'Alice')).toBeUndefined();
    expect(excluded.find(c => c.name === 'Alice')).toBeDefined();
    expect(eligible.find(c => c.name === 'Bob')).toBeDefined();
  });

  it('non-winners from previous round stay eligible', () => {
    const winners: Winner[] = [{ name: 'Bob', word: 'event', at: 0 }];
    const { eligible } = findCandidates(entries, 'event', winners);
    expect(eligible.find(c => c.name === 'Alice')).toBeDefined();
  });

  it('returns empty for blank word', () => {
    const { eligible, excluded } = findCandidates(entries, '', []);
    expect(eligible).toHaveLength(0);
    expect(excluded).toHaveLength(0);
  });

  it('returns empty for whitespace-only word', () => {
    const { eligible } = findCandidates(entries, '   ', []);
    expect(eligible).toHaveLength(0);
  });
});

describe('pickRandom', () => {
  it('always returns a value from the list', () => {
    const list = ['a', 'b', 'c'];
    for (let i = 0; i < 100; i++) {
      expect(list).toContain(pickRandom(list));
    }
  });

  it('throws on empty list', () => {
    expect(() => pickRandom([])).toThrow();
  });
});

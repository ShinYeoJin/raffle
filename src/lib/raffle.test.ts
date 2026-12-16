import { describe, it, expect } from 'vitest';
import { findCandidates, parseWords, pickRandom } from './raffle';
import type { Entry, Winner } from '../types';

const entries: Entry[] = [
  { name: 'Alice', text: 'I love events' },
  { name: 'Alice', text: 'Events are fun' },
  { name: 'Bob', text: 'Join the event' },
  { name: 'Carol', text: 'No keyword here' },
];

describe('parseWords', () => {
  it('splits on commas', () => {
    expect(parseWords('길동, 홍길동')).toEqual(['길동', '홍길동']);
  });

  it('trims whitespace around each word', () => {
    expect(parseWords('  hello ,  world  ')).toEqual(['hello', 'world']);
  });

  it('filters empty segments', () => {
    expect(parseWords(',,')).toEqual([]);
    expect(parseWords('')).toEqual([]);
  });

  it('removes duplicates', () => {
    expect(parseWords('abc, abc, abc')).toEqual(['abc']);
  });

  it('single word with no comma', () => {
    expect(parseWords('event')).toEqual(['event']);
  });
});

describe('findCandidates', () => {
  it('deduplicates same person — posts contains all matching texts', () => {
    const { eligible } = findCandidates(entries, ['event'], []);
    const alice = eligible.find(c => c.name === 'Alice');
    expect(alice?.posts).toHaveLength(2);
    expect(eligible.length).toBe(2); // Alice and Bob
  });

  it('is case-insensitive', () => {
    const { eligible } = findCandidates(entries, ['EVENT'], []);
    expect(eligible.length).toBe(2);
  });

  it('excludes previous winners', () => {
    const winners: Winner[] = [{ name: 'Alice', word: 'event', at: 0 }];
    const { eligible, excluded } = findCandidates(entries, ['event'], winners);
    expect(eligible.find(c => c.name === 'Alice')).toBeUndefined();
    expect(excluded.find(c => c.name === 'Alice')).toBeDefined();
    expect(eligible.find(c => c.name === 'Bob')).toBeDefined();
  });

  it('non-winners from previous round stay eligible', () => {
    const winners: Winner[] = [{ name: 'Bob', word: 'event', at: 0 }];
    const { eligible } = findCandidates(entries, ['event'], winners);
    expect(eligible.find(c => c.name === 'Alice')).toBeDefined();
  });

  it('returns empty for empty words array', () => {
    const { eligible, excluded } = findCandidates(entries, [], []);
    expect(eligible).toHaveLength(0);
    expect(excluded).toHaveLength(0);
  });

  it('OR logic — matches if any word hits', () => {
    const orEntries: Entry[] = [
      { name: 'Dan', text: '길동이 왔어요' },
      { name: 'Eve', text: '홍길동 참여' },
      { name: 'Frank', text: '관계없는 글' },
    ];
    const { eligible } = findCandidates(orEntries, ['길동', '홍길동'], []);
    expect(eligible.map(c => c.name).sort()).toEqual(['Dan', 'Eve']);
  });

  it('person matching both words counts as one candidate', () => {
    const orEntries: Entry[] = [
      { name: 'Grace', text: '길동 그리고 홍길동' },
    ];
    const { eligible } = findCandidates(orEntries, ['길동', '홍길동'], []);
    expect(eligible.length).toBe(1);
    expect(eligible[0].posts).toHaveLength(1);
  });

  it('posts only contain matching texts', () => {
    const { eligible } = findCandidates(entries, ['love'], []);
    const alice = eligible.find(c => c.name === 'Alice');
    expect(alice?.posts).toHaveLength(1);
    expect(alice?.posts[0]).toBe('I love events');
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

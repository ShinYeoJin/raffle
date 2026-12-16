import { describe, it, expect } from 'vitest';
import { raffleReducer, computeWordsDirty, SAMPLE_PASTE, type RaffleReducerState } from './raffleReducer';
import type { Entry, Winner } from '../types';

const entries: Entry[] = [
  { name: 'Alice', text: 'event 참여' },
  { name: 'Bob', text: 'event 좋아요' },
  { name: 'Carol', text: '이벤트 최고' },
];

const base: RaffleReducerState = {
  entries: [],
  pasteText: SAMPLE_PASTE,
  winners: [],
  word: '',
  activeWords: [],
  searched: false,
  spinning: false,
  spinName: '',
  lastWinner: '',
  isSample: true,
  confirmReset: false,
};

describe('raffleReducer', () => {
  it('LOAD_ENTRIES resets search state', () => {
    const s = raffleReducer(
      { ...base, word: 'hello', activeWords: ['hello'], searched: true, lastWinner: 'Alice' },
      { type: 'LOAD_ENTRIES', entries },
    );
    expect(s.entries).toBe(entries);
    expect(s.word).toBe('');
    expect(s.activeWords).toEqual([]);
    expect(s.searched).toBe(false);
    expect(s.lastWinner).toBe('');
    expect(s.isSample).toBe(false);
  });

  it('SEARCH parses word into activeWords', () => {
    const s = raffleReducer({ ...base, word: '길동, 영수' }, { type: 'SEARCH' });
    expect(s.activeWords).toEqual(['길동', '영수']);
    expect(s.searched).toBe(true);
    expect(s.lastWinner).toBe('');
  });

  it('DRAW_END adds winner and sets lastWinner', () => {
    const winner: Winner = { name: 'Alice', word: 'event', at: 1 };
    const s = raffleReducer(
      { ...base, spinning: true },
      { type: 'DRAW_END', winner },
    );
    expect(s.winners).toEqual([winner]);
    expect(s.lastWinner).toBe('Alice');
    expect(s.spinning).toBe(false);
    expect(s.spinName).toBe('');
  });

  it('scenario: search → draw → next search shows winner as excluded', () => {
    // 1. load entries
    let s = raffleReducer(base, { type: 'LOAD_ENTRIES', entries });
    // 2. set word and search
    s = raffleReducer(s, { type: 'SET_WORD', word: 'event' });
    s = raffleReducer(s, { type: 'SEARCH' });
    expect(s.activeWords).toEqual(['event']);
    // 3. draw
    const winner: Winner = { name: 'Alice', word: 'event', at: 1 };
    s = raffleReducer(s, { type: 'DRAW_END', winner });
    expect(s.winners).toHaveLength(1);
    // 4. search again — Alice should now be in excluded set (tested via findCandidates separately)
    s = raffleReducer(s, { type: 'SEARCH' });
    expect(s.winners[0].name).toBe('Alice');
  });

  it('UNDO removes last winner and clears lastWinner', () => {
    const winner: Winner = { name: 'Alice', word: 'event', at: 1 };
    const s = raffleReducer(
      { ...base, winners: [winner], lastWinner: 'Alice' },
      { type: 'UNDO' },
    );
    expect(s.winners).toHaveLength(0);
    expect(s.lastWinner).toBe('');
  });

  it('UNDO is ignored while spinning', () => {
    const winner: Winner = { name: 'Alice', word: 'event', at: 1 };
    const s = raffleReducer(
      { ...base, winners: [winner], spinning: true },
      { type: 'UNDO' },
    );
    expect(s.winners).toHaveLength(1);
  });

  it('ASK_RESET is ignored while spinning', () => {
    const s = raffleReducer(
      { ...base, spinning: true },
      { type: 'ASK_RESET' },
    );
    expect(s.confirmReset).toBe(false);
  });

  it('RESET clears winners, activeWords, searched', () => {
    const winner: Winner = { name: 'Alice', word: 'event', at: 1 };
    const s = raffleReducer(
      { ...base, winners: [winner], activeWords: ['event'], searched: true, lastWinner: 'Alice', confirmReset: true },
      { type: 'RESET' },
    );
    expect(s.winners).toHaveLength(0);
    expect(s.activeWords).toEqual([]);
    expect(s.searched).toBe(false);
    expect(s.lastWinner).toBe('');
    expect(s.confirmReset).toBe(false);
  });

  it('SPIN_TICK updates spinName', () => {
    const s = raffleReducer({ ...base, spinning: true }, { type: 'SPIN_TICK', spinName: 'Bob' });
    expect(s.spinName).toBe('Bob');
  });

  it('SET_PASTE sets isSample false', () => {
    const s = raffleReducer(base, { type: 'SET_PASTE', text: '커스텀 텍스트' });
    expect(s.pasteText).toBe('커스텀 텍스트');
    expect(s.isSample).toBe(false);
  });
});

describe('computeWordsDirty', () => {
  it('false when not yet searched', () => {
    expect(computeWordsDirty('anything', [], false)).toBe(false);
  });

  it('false when searched and word matches activeWords', () => {
    expect(computeWordsDirty('길동', ['길동'], true)).toBe(false);
  });

  it('true when searched and word changed after search', () => {
    expect(computeWordsDirty('영수', ['길동'], true)).toBe(true);
  });

  it('false when different formatting produces same parsed words', () => {
    // "길동,영수" and "길동, 영수" both parse to ['길동','영수']
    expect(computeWordsDirty('길동,영수', ['길동', '영수'], true)).toBe(false);
  });
});

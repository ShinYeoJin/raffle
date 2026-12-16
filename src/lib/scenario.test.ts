import { describe, it, expect } from 'vitest';
import { parseWords } from './raffle';

// Verifies that the wordsDirty gate (computed in useRaffle) would block draw
// when the input box has changed from the last committed search.
describe('wordsDirty scenario', () => {
  function isDirty(currentWord: string, activeWords: string[]): boolean {
    return parseWords(currentWord).join('\x00') !== activeWords.join('\x00');
  }

  it('clean right after search', () => {
    const word = '길동';
    const activeWords = parseWords(word);
    expect(isDirty(word, activeWords)).toBe(false);
  });

  it('dirty when input changes after search', () => {
    const activeWords = parseWords('길동');
    expect(isDirty('영수', activeWords)).toBe(true);
  });

  it('dirty when a new word is appended', () => {
    const activeWords = parseWords('길동');
    expect(isDirty('길동, 영수', activeWords)).toBe(true);
  });

  it('clean when re-typing produces identical parsed words', () => {
    const activeWords = parseWords('길동, 영수');
    // extra spaces around comma still parse to the same set
    expect(isDirty('길동,영수', activeWords)).toBe(false);
  });
});

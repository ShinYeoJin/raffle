import { describe, it, expect } from 'vitest';
import { parsePaste, parseCsv, normalizeName } from './parse';

describe('normalizeName', () => {
  it('trims and collapses spaces', () => {
    expect(normalizeName('  hello  world  ')).toBe('hello world');
  });
});

describe('parsePaste', () => {
  it('parses colon-separated lines', () => {
    const result = parsePaste('Alice: hello\nBob: world');
    expect(result).toEqual([
      { name: 'Alice', text: 'hello' },
      { name: 'Bob', text: 'world' },
    ]);
  });

  it('parses full-width colon', () => {
    const result = parsePaste('Alice：안녕');
    expect(result).toEqual([{ name: 'Alice', text: '안녕' }]);
  });

  it('parses tab-separated lines', () => {
    const result = parsePaste('Alice\thello');
    expect(result).toEqual([{ name: 'Alice', text: 'hello' }]);
  });

  it('appends continuation lines to previous entry', () => {
    const result = parsePaste('Alice: first\nsecond line\nBob: hi');
    expect(result[0].text).toBe('first\nsecond line');
    expect(result[1].name).toBe('Bob');
  });

  it('ignores empty lines', () => {
    const result = parsePaste('Alice: hi\n\nBob: hey\n');
    expect(result).toHaveLength(2);
  });

  it('drops entries with empty nickname', () => {
    const result = parsePaste(': no name');
    expect(result).toHaveLength(0);
  });

  it('treats "ㅋㅋ :)" as a continuation line, not a new author', () => {
    const result = parsePaste('Alice: 안녕하세요\nㅋㅋ :)');
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Alice');
    expect(result[0].text).toBe('안녕하세요\nㅋㅋ :)');
  });

  it('rejects names longer than 80 chars before colon', () => {
    const longName = 'a'.repeat(81);
    const result = parsePaste(`${longName}: hello`);
    // treated as continuation — no prior entry, so discarded
    expect(result).toHaveLength(0);
  });

  it('allows names with internal spaces — "하늘 고래: 영수"', () => {
    const result = parsePaste('하늘 고래: 영수');
    expect(result).toEqual([{ name: '하늘 고래', text: '영수' }]);
  });

  it('allows multi-word English names — "John Kim: hi"', () => {
    const result = parsePaste('John Kim: hi');
    expect(result).toEqual([{ name: 'John Kim', text: 'hi' }]);
  });

  it('recognises X-style "이름(@아이디)" nickname longer than 20 chars', () => {
    const result = parsePaste('w/♥가나다라♥(@sample_user_01): 길동');
    expect(result).toEqual([{ name: 'w/♥가나다라♥(@sample_user_01)', text: '길동' }]);
  });

  it('recognises nickname with emoji — counts by code points, not bytes', () => {
    const result = parsePaste('테스트유저🐺(@sample_user_02): 영수');
    expect(result).toEqual([{ name: '테스트유저🐺(@sample_user_02)', text: '영수' }]);
  });

  it('long X-style nickname is not merged into the previous entry', () => {
    const result = parsePaste('Alice: 안녕\nw/♥가나다라♥(@sample_user_01): 길동');
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({ name: 'Alice', text: '안녕' });
    expect(result[1]).toEqual({ name: 'w/♥가나다라♥(@sample_user_01)', text: '길동' });
  });

  it('treats a URL line as a continuation, not a new author', () => {
    const result = parsePaste('Alice: 안녕\nhttps://example.com/abc');
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Alice');
    expect(result[0].text).toContain('https://example.com/abc');
  });
});

describe('parseCsv', () => {
  it('auto-detects header columns', () => {
    const csv = 'username,content\nAlice,hello\nBob,world';
    const result = parseCsv(csv);
    expect(result).toEqual([
      { name: 'Alice', text: 'hello' },
      { name: 'Bob', text: 'world' },
    ]);
  });

  it('uses first column as name when no header matches', () => {
    const csv = 'Alice,hello\nBob,world';
    const result = parseCsv(csv);
    expect(result).toEqual([
      { name: 'Alice', text: 'hello' },
      { name: 'Bob', text: 'world' },
    ]);
  });

  it('handles quoted commas inside cells', () => {
    const csv = 'name,text\nAlice,"hello, world"';
    const result = parseCsv(csv);
    expect(result[0].text).toBe('hello, world');
  });

  it('handles quoted newlines inside cells', () => {
    const csv = 'name,text\nAlice,"line1\nline2"';
    const result = parseCsv(csv);
    expect(result[0].text).toBe('line1\nline2');
  });

  it('removes BOM', () => {
    const csv = '﻿name,text\nAlice,hi';
    const result = parseCsv(csv);
    expect(result[0].name).toBe('Alice');
  });

  it('detects Korean header', () => {
    const csv = '닉네임,내용\n홍길동,안녕하세요';
    const result = parseCsv(csv);
    expect(result[0].name).toBe('홍길동');
    expect(result[0].text).toBe('안녕하세요');
  });

  it('partial header: only name column recognised — second column is text', () => {
    const csv = '닉네임,comments\nAlice,안녕';
    const result = parseCsv(csv);
    expect(result[0].name).toBe('Alice');
    expect(result[0].text).toBe('안녕');
  });

  it('partial header: only text column recognised — first column is name', () => {
    const csv = 'users,내용\nAlice,안녕';
    const result = parseCsv(csv);
    expect(result[0].name).toBe('Alice');
    expect(result[0].text).toBe('안녕');
  });
});

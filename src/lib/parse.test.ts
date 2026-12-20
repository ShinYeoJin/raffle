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

  it('recognises "이름(@아이디)" nicknames longer than 20 chars', () => {
    const result = parsePaste('w/♥위랑해♥(@happy_wego_day): 시우');
    expect(result).toEqual([{ name: 'w/♥위랑해♥(@happy_wego_day)', text: '시우' }]);
  });

  it('recognises nickname with emoji — "위고집사🐺(@wego6_wolf)"', () => {
    const result = parsePaste('위고집사🐺(@wego6_wolf): 시우');
    expect(result).toEqual([{ name: '위고집사🐺(@wego6_wolf)', text: '시우' }]);
  });

  it('parses 14-line X-format paste with correct authors and texts', () => {
    const input = [
      '백숙(@qortnr_qortnr_): 시우, 우연, 태강, 제로, 쿠우타',
      '구리누나(@kutagool): 쿠우타',
      'Gonumber(@Wego0404): 시우, 우연, 태강, 제로, 쿠우타',
      '땡구르르(@wegoDDaeng): 시우',
      '먼지ᯓ★(@Dust_sprite_): 시우',
      '피노`*｡･(@pine_noir4): 시우, 우연, 태강, 제로, 쿠우타',
      '위고해(@wego6_hae): 시우',
      'w/♥위랑해♥(@happy_wego_day): 시우',
      '위고집사🐺(@wego6_wolf): 시우, 우연, 태강, 제로, 쿠우타',
      '시로(@siro_wHearts): 시우, 우연, 태강, 제로, 쿠우타',
      '황금사과(@mamui79): 시우, 우연, 태강, 제로, 쿠우타',
      '과묵(@_GwaMuk): 태강',
      '움뭄21(@ummum21): 시우, 우연, 태강, 제로, 쿠우타',
      '두부상은진리다(@Tofufacetrue): 시우, 쿠우타',
    ].join('\n');

    const result = parsePaste(input);
    expect(result).toHaveLength(14);
    expect(result[6]).toEqual({ name: '위고해(@wego6_hae)', text: '시우' });
    expect(result[7]).toEqual({ name: 'w/♥위랑해♥(@happy_wego_day)', text: '시우' });
    expect(result[12]).toEqual({ name: '움뭄21(@ummum21)', text: '시우, 우연, 태강, 제로, 쿠우타' });
    expect(result[13]).toEqual({ name: '두부상은진리다(@Tofufacetrue)', text: '시우, 쿠우타' });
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

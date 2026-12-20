import Papa from 'papaparse';
import type { Entry } from '../types';

const NAME_HEADERS = /닉네임|이름|작성자|아이디|계정|name|user|author|handle|username/i;
const TEXT_HEADERS = /내용|본문|글|댓글|text|content|comment|post|tweet|body/i;

export function normalizeName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export function parsePaste(text: string): Entry[] {
  const entries: Entry[] = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;

    // tab-separated (spreadsheet paste)
    const tabIdx = line.indexOf('\t');
    if (tabIdx !== -1) {
      const name = normalizeName(line.slice(0, tabIdx));
      const content = line.slice(tabIdx + 1).trim();
      if (name) entries.push({ name, text: content });
      continue;
    }

    // colon separator (full-width ： included)
    // Only treat as a new entry when the pre-colon part looks like a name:
    // ≤20 chars and the line does not start with whitespace (guards against
    // lines like "ㅋㅋ :)" being split into a fake new author).
    const colonIdx = line.search(/[：:]/);
    if (colonIdx !== -1 && [...line.slice(0, colonIdx)].length <= 80) {
      const rawBefore = line.slice(0, colonIdx);
      const afterColon = line.slice(colonIdx + 1, colonIdx + 3);
      // Reject if the character immediately before the colon is a space
      // ("ㅋㅋ :)" → continuation) while still allowing "하늘 고래: ..." as a name.
      // Also reject URL-like patterns where the colon is followed by "//".
      const charBeforeColon = rawBefore.at(-1) ?? '';
      if (charBeforeColon !== ' ' && charBeforeColon !== '\t' && afterColon !== '//') {
        const name = normalizeName(rawBefore);
        const content = line.slice(colonIdx + 1).trim();
        if (name) {
          entries.push({ name, text: content });
          continue;
        }
      }
    }

    // continuation line — append to previous entry
    if (entries.length > 0) {
      entries[entries.length - 1] = {
        ...entries[entries.length - 1],
        text: entries[entries.length - 1].text + '\n' + line.trim(),
      };
    }
  }
  return entries;
}

export function parseCsv(csvText: string): Entry[] {
  const result = Papa.parse<string[]>(csvText.replace(/^﻿/, ''), {
    skipEmptyLines: true,
  });
  const rows = result.data;
  if (rows.length === 0) return [];

  const firstRow = rows[0];
  let nameIdx = 0;
  let textIdx = 1;
  let dataStart = 0;

  const headerNameIdx = firstRow.findIndex(h => NAME_HEADERS.test(h));
  const headerTextIdx = firstRow.findIndex(h => TEXT_HEADERS.test(h));

  // Treat as a header row when at least one column is recognised.
  // The unrecognised column falls back to the first column not taken by the other.
  if (headerNameIdx !== -1 || headerTextIdx !== -1) {
    dataStart = 1;
    nameIdx = headerNameIdx !== -1 ? headerNameIdx : (headerTextIdx === 0 ? 1 : 0);
    textIdx = headerTextIdx !== -1 ? headerTextIdx : (nameIdx === 0 ? 1 : 0);
  }

  const entries: Entry[] = [];
  for (let i = dataStart; i < rows.length; i++) {
    const row = rows[i];
    const name = normalizeName(row[nameIdx] ?? '');
    const text = (row[textIdx] ?? '').trim();
    if (name) entries.push({ name, text });
  }
  return entries;
}

export async function decodeFile(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buf);
  } catch {
    return new TextDecoder('euc-kr').decode(buf);
  }
}

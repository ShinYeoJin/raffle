import { useRef, useState } from 'react';
import { parsePaste, parseCsv, decodeFile } from '../lib/parse';
import type { Entry } from '../types';

interface Props {
  entries: Entry[];
  pasteText: string;
  isSample: boolean;
  onPasteChange: (t: string) => void;
  onLoad: (entries: Entry[]) => void;
}

export function DataInput({ entries, pasteText, isSample, onPasteChange, onLoad }: Props) {
  const [tab, setTab] = useState<'paste' | 'csv'>('paste');
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Computed from the entries prop so it persists across page refresh
  const entryStatus = entries.length > 0
    ? `글 ${entries.length}개, 작성자 ${new Set(entries.map(e => e.name)).size}명`
    : '';

  function applyEntries(next: Entry[]) {
    if (next.length === 0) {
      setError('읽을 수 있는 글이 없습니다.');
      return;
    }
    setError('');
    onLoad(next);
  }

  function handlePasteLoad() {
    applyEntries(parsePaste(pasteText));
  }

  async function handleFile(file: File) {
    if (!file.name.endsWith('.csv') && file.type !== 'text/csv') {
      setError('CSV 파일만 지원합니다.');
      return;
    }
    try {
      const text = await decodeFile(file);
      applyEntries(parseCsv(text));
    } catch {
      setError('파일을 읽지 못했어요.');
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }

  return (
    <section className="data-input">
      <div role="tablist" className="tabs">
        {(['paste', 'csv'] as const).map(t => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
          >
            {t === 'paste' ? '붙여넣기' : 'CSV 업로드'}
          </button>
        ))}
      </div>

      {tab === 'paste' && (
        <div className="tab-panel">
          {isSample && <p className="badge-sample">예시 데이터</p>}
          <textarea
            value={pasteText}
            onChange={e => onPasteChange(e.target.value)}
            placeholder={'닉네임: 글 내용\n닉네임: 글 내용'}
            rows={10}
          />
          <button className="btn-primary" onClick={handlePasteLoad}>불러오기</button>
        </div>
      )}

      {tab === 'csv' && (
        <div className="tab-panel">
          <div
            className={`drop-zone${dragging ? ' dragging' : ''}`}
            onDragOver={e => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileRef.current?.click()}
          >
            <p>CSV 파일을 여기에 드래그하거나 클릭해서 선택하세요</p>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              style={{ display: 'none' }}
              onChange={e => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
                e.target.value = '';
              }}
            />
          </div>
        </div>
      )}

      {entryStatus && <p className="status-ok">{entryStatus}</p>}
      {error && <p className="status-err">{error}</p>}
    </section>
  );
}

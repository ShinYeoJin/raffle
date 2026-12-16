import type { Candidate } from '../lib/raffle';
import type { Entry } from '../types';

interface Props {
  entries: Entry[];
  word: string;
  eligible: Candidate[];
  excluded: Candidate[];
  spinning: boolean;
  spinName: string;
  lastWinner: string;
  hasEntries: boolean;
  onWordChange: (w: string) => void;
  onSearch: () => void;
  onDraw: () => void;
}

export function DrawStage({
  entries, word, eligible, excluded,
  spinning, spinName, lastWinner, hasEntries,
  onWordChange, onSearch, onDraw,
}: Props) {
  const searched = eligible.length > 0 || excluded.length > 0;

  function getMatchingTexts(name: string): string[] {
    const lower = word.toLowerCase();
    return entries
      .filter(e => e.name === name && e.text.toLowerCase().includes(lower))
      .map(e => e.text);
  }

  return (
    <section className="draw-stage">
      <div className="search-row">
        <input
          type="text"
          value={word}
          onChange={e => onWordChange(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && onSearch()}
          placeholder="추첨 단어 입력"
          disabled={!hasEntries}
        />
        <button
          className="btn-primary"
          onClick={onSearch}
          disabled={!hasEntries || !word.trim()}
        >
          찾기
        </button>
      </div>

      {searched && (
        <>
          {eligible.length === 0 && !spinning && (
            <p className="no-candidates">후보가 없습니다. 다른 단어를 입력해 보세요.</p>
          )}

          {eligible.length > 0 && (
            <div className="candidates">
              <p className="section-label">후보 {eligible.length}명</p>
              <ul className="chip-list">
                {eligible.map(c => (
                  <li key={c.name} className="chip">
                    {c.name} <span className="chip-count">글 {c.count}개</span>
                    <details className="match-details">
                      <summary>원문 보기</summary>
                      <ul>
                        {getMatchingTexts(c.name).map((t, i) => (
                          <li key={i}>{t}</li>
                        ))}
                      </ul>
                    </details>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {excluded.length > 0 && (
            <div className="excluded">
              <p className="section-label">이미 당첨으로 제외 {excluded.length}명</p>
              <ul className="chip-list">
                {excluded.map(c => (
                  <li key={c.name} className="chip excluded-chip">
                    <s>{c.name}</s>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="spin-area" aria-live="polite">
            {spinning && <p className="spin-name">{spinName}</p>}
            {!spinning && lastWinner && (
              <p className="winner-reveal">🎉 {lastWinner}</p>
            )}
          </div>

          <button
            className="btn-draw"
            onClick={onDraw}
            disabled={eligible.length === 0 || spinning}
          >
            {spinning ? '추첨 중…' : '추첨하기'}
          </button>
        </>
      )}
    </section>
  );
}

import type { Candidate } from '../lib/raffle';

interface Props {
  word: string;
  activeWords: string[];
  searched: boolean;
  eligible: Candidate[];
  excluded: Candidate[];
  spinning: boolean;
  spinName: string;
  lastWinner: string;
  wordsDirty: boolean;
  hasEntries: boolean;
  onWordChange: (w: string) => void;
  onSearch: () => void;
  onDraw: () => void;
}

export function DrawStage({
  word, activeWords, searched,
  eligible, excluded, spinning, spinName, lastWinner,
  wordsDirty, hasEntries,
  onWordChange, onSearch, onDraw,
}: Props) {
  const noMatches = searched && activeWords.length > 0
    && eligible.length === 0 && excluded.length === 0;

  return (
    <section className="draw-stage">
      <div className="search-row">
        <input
          type="text"
          value={word}
          onChange={e => onWordChange(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && onSearch()}
          placeholder="추첨 단어 (여러 개는 쉼표로: 길동, 홍길동)"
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

      {wordsDirty && (
        <p className="hint-dirty">찾기를 눌러 후보를 갱신하세요.</p>
      )}

      {searched && !wordsDirty && (
        <>
          {noMatches && (
            <p className="no-candidates">
              「{activeWords.join(', ')}」가 들어간 글이 없어요.
            </p>
          )}

          {!noMatches && eligible.length === 0 && excluded.length > 0 && (
            <p className="no-candidates">후보가 없습니다. 모두 이미 당첨된 분들이에요.</p>
          )}

          {eligible.length > 0 && (
            <div className="candidates">
              <p className="section-label">후보 {eligible.length}명</p>
              <ul className="chip-list">
                {eligible.map(c => (
                  <li key={c.name} className="chip">
                    {c.name} <span className="chip-count">글 {c.posts.length}개</span>
                    <details className="match-details">
                      <summary>원문 보기</summary>
                      <ul>
                        {c.posts.map((t, i) => (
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

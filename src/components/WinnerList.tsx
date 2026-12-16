import { useState } from 'react';
import type { Winner } from '../types';

interface Props {
  winners: Winner[];
  spinning: boolean;
  confirmReset: boolean;
  onUndo: () => void;
  onAskReset: () => void;
  onCancelReset: () => void;
  onConfirmReset: () => void;
}

export function WinnerList({
  winners, spinning, confirmReset,
  onUndo, onAskReset, onCancelReset, onConfirmReset,
}: Props) {
  const [copyMsg, setCopyMsg] = useState('');

  async function handleCopy() {
    const text = winners
      .map((w, i) => `${i + 1}. ${w.word} → ${w.name}`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopyMsg('복사됨!');
    } catch {
      setCopyMsg('복사 실패');
    }
    setTimeout(() => setCopyMsg(''), 2000);
  }

  return (
    <section className="winner-list">
      <h2>당첨 기록</h2>

      {winners.length === 0 ? (
        <p className="empty-hint">아직 당첨자가 없습니다.</p>
      ) : (
        <ol aria-live="polite" aria-atomic="false">
          {winners.map((w, i) => (
            <li key={w.at}>
              <span className="winner-num">{i + 1}</span>
              <span className="winner-word">{w.word}</span>
              <span className="winner-name">{w.name}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="winner-actions">
        <button onClick={handleCopy} disabled={winners.length === 0}>
          결과 복사
        </button>
        {copyMsg && <span className="copy-msg">{copyMsg}</span>}
        <button onClick={onUndo} disabled={winners.length === 0 || spinning}>
          마지막 취소
        </button>
        <button onClick={onAskReset} disabled={winners.length === 0 || spinning}>
          전체 초기화
        </button>
      </div>

      {confirmReset && (
        <div className="confirm-dialog" role="alertdialog" aria-modal="true">
          <p>당첨 기록을 모두 삭제할까요?</p>
          <button className="btn-danger" onClick={onConfirmReset}>삭제</button>
          <button onClick={onCancelReset}>취소</button>
        </div>
      )}
    </section>
  );
}

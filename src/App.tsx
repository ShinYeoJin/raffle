import { useRaffle } from './hooks/useRaffle';
import { DataInput } from './components/DataInput';
import { DrawStage } from './components/DrawStage';
import { WinnerList } from './components/WinnerList';

export default function App() {
  const raffle = useRaffle();

  return (
    <div className="layout">
      <header>
        <h1>랜덤 추첨</h1>
        <p className="subtitle">어떤 플랫폼의 글이든 붙여넣어 단어별로 추첨하세요</p>
      </header>

      <main className="main-grid">
        <div className="col-left">
          <DataInput
            entries={raffle.entries}
            pasteText={raffle.pasteText}
            isSample={raffle.isSample}
            onPasteChange={raffle.setPasteText}
            onLoad={raffle.loadEntries}
          />
        </div>

        <div className="col-right">
          <DrawStage
            word={raffle.word}
            activeWords={raffle.activeWords}
            searched={raffle.searched}
            eligible={raffle.eligible}
            excluded={raffle.excluded}
            spinning={raffle.spinning}
            spinName={raffle.spinName}
            lastWinner={raffle.lastWinner}
            wordsDirty={raffle.wordsDirty}
            hasEntries={raffle.entries.length > 0}
            onWordChange={raffle.setWord}
            onSearch={raffle.search}
            onDraw={raffle.draw}
          />

          <WinnerList
            winners={raffle.winners}
            spinning={raffle.spinning}
            confirmReset={raffle.confirmReset}
            onUndo={raffle.undo}
            onAskReset={raffle.askReset}
            onCancelReset={raffle.cancelReset}
            onConfirmReset={raffle.confirmResetAction}
          />
        </div>
      </main>
    </div>
  );
}

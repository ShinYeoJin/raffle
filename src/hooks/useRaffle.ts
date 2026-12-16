import { useCallback, useEffect, useState } from 'react';
import type { Entry, Winner } from '../types';
import { findCandidates, pickRandom, type Candidate } from '../lib/raffle';
import { loadStorage, saveStorage } from '../lib/storage';

const SAMPLE_PASTE = `알파: 오늘 이벤트 정말 기대돼요!
베타: 경품 이벤트 참여합니다 :)
감마: 이벤트 꼭 당첨되고 싶어요
델타: 오늘 행사 너무 좋아요
알파: 또 참여할게요!
엡실론: 경품 이벤트 최고예요`;

function initialState() {
  const stored = loadStorage();
  if (stored) {
    return { ...stored, isSample: false };
  }
  return {
    entries: [] as Entry[],
    pasteText: SAMPLE_PASTE,
    winners: [] as Winner[],
    isSample: true,
  };
}

export interface RaffleState {
  entries: Entry[];
  pasteText: string;
  winners: Winner[];
  word: string;
  eligible: Candidate[];
  excluded: Candidate[];
  spinning: boolean;
  spinName: string;
  lastWinner: string;
  isSample: boolean;
  confirmReset: boolean;
  setWord: (w: string) => void;
  setPasteText: (t: string) => void;
  loadEntries: (entries: Entry[]) => void;
  search: () => void;
  draw: () => void;
  undo: () => void;
  askReset: () => void;
  cancelReset: () => void;
  confirmResetAction: () => void;
}

export function useRaffle(): RaffleState {
  const init = initialState();

  const [entries, setEntries] = useState<Entry[]>(init.entries);
  const [pasteText, setPasteTextState] = useState(init.pasteText);
  const [winners, setWinners] = useState<Winner[]>(init.winners);
  const [isSample, setIsSample] = useState(init.isSample);
  const [word, setWord] = useState('');
  const [eligible, setEligible] = useState<Candidate[]>([]);
  const [excluded, setExcluded] = useState<Candidate[]>([]);
  const [spinning, setSpinning] = useState(false);
  const [spinName, setSpinName] = useState('');
  const [lastWinner, setLastWinner] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    saveStorage({ entries, winners, pasteText });
  }, [entries, winners, pasteText]);

  const loadEntries = useCallback((next: Entry[]) => {
    setEntries(next);
    setIsSample(false);
    setEligible([]);
    setExcluded([]);
    setWord('');
    setLastWinner('');
  }, []);

  const setPasteText = useCallback((t: string) => {
    setPasteTextState(t);
    setIsSample(false);
  }, []);

  const search = useCallback(() => {
    const { eligible: el, excluded: ex } = findCandidates(entries, word, winners);
    setEligible(el);
    setExcluded(ex);
    setLastWinner('');
  }, [entries, word, winners]);

  const draw = useCallback(() => {
    if (eligible.length === 0 || spinning) return;

    // Pick winner before animation so the result is fixed
    const winner = pickRandom(eligible);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const newWinner: Winner = { name: winner.name, word, at: Date.now() };

    if (reduced) {
      setLastWinner(winner.name);
      setWinners(prev => [...prev, newWinner]);
      const { eligible: el, excluded: ex } = findCandidates(entries, word, [
        ...winners,
        newWinner,
      ]);
      setEligible(el);
      setExcluded(ex);
      return;
    }

    setSpinning(true);
    const names = eligible.map(c => c.name);
    let tick = 0;
    const interval = setInterval(() => {
      setSpinName(names[tick % names.length]);
      tick++;
    }, 80);

    setTimeout(() => {
      clearInterval(interval);
      setSpinName('');
      setSpinning(false);
      setLastWinner(winner.name);
      setWinners(prev => [...prev, newWinner]);
      const { eligible: el, excluded: ex } = findCandidates(entries, word, [
        ...winners,
        newWinner,
      ]);
      setEligible(el);
      setExcluded(ex);
    }, 1500);
  }, [eligible, entries, spinning, winners, word]);

  const undo = useCallback(() => {
    setWinners(prev => {
      const next = prev.slice(0, -1);
      const { eligible: el, excluded: ex } = findCandidates(entries, word, next);
      setEligible(el);
      setExcluded(ex);
      return next;
    });
  }, [entries, word]);

  const askReset = useCallback(() => setConfirmReset(true), []);
  const cancelReset = useCallback(() => setConfirmReset(false), []);
  const confirmResetAction = useCallback(() => {
    setWinners([]);
    setEligible([]);
    setExcluded([]);
    setWord('');
    setSpinName('');
    setLastWinner('');
    setConfirmReset(false);
  }, []);

  return {
    entries, pasteText, winners, word, eligible, excluded,
    spinning, spinName, lastWinner, isSample, confirmReset,
    setWord, setPasteText, loadEntries, search, draw,
    undo, askReset, cancelReset, confirmResetAction,
  };
}

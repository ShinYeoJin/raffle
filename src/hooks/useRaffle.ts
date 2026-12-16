import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Entry, Winner } from '../types';
import { findCandidates, parseWords, pickRandom, type Candidate } from '../lib/raffle';
import { loadStorage, saveStorage } from '../lib/storage';

const SAMPLE_PASTE = `알파: 오늘 이벤트 정말 기대돼요!
베타: 경품 이벤트 참여합니다 :)
감마: 이벤트 꼭 당첨되고 싶어요
델타: 오늘 행사 너무 좋아요
알파: 또 참여할게요!
엡실론: 경품 이벤트 최고예요`;

export interface RaffleState {
  entries: Entry[];
  pasteText: string;
  winners: Winner[];
  word: string;
  activeWords: string[];
  searched: boolean;
  eligible: Candidate[];
  excluded: Candidate[];
  spinning: boolean;
  spinName: string;
  lastWinner: string;
  wordsDirty: boolean;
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

// Shared across the four lazy initializers below; holds the result of a single
// loadStorage() call so we don't hit localStorage four times on mount.
let _stored: ReturnType<typeof loadStorage> | undefined;

export function useRaffle(): RaffleState {
  // Each lazy initializer runs exactly once at mount (React guarantee).
  // _stored is populated by the first one and reused by the rest.
  const [entries, setEntries] = useState<Entry[]>(() => {
    _stored = loadStorage();
    return _stored?.entries ?? [];
  });
  const [pasteText, setPasteTextState] = useState<string>(
    () => _stored?.pasteText ?? SAMPLE_PASTE,
  );
  const [winners, setWinners] = useState<Winner[]>(() => _stored?.winners ?? []);
  const [isSample, setIsSample] = useState<boolean>(() => _stored === null);

  const [word, setWord] = useState('');
  const [activeWords, setActiveWords] = useState<string[]>([]);
  const [searched, setSearched] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [spinName, setSpinName] = useState('');
  const [lastWinner, setLastWinner] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  useEffect(() => {
    saveStorage({ entries, winners, pasteText });
  }, [entries, winners, pasteText]);

  // eligible/excluded are derived — never stored in state
  const { eligible, excluded } = useMemo(
    () => findCandidates(entries, activeWords, winners),
    [entries, activeWords, winners],
  );

  // Draw is blocked when the input box differs from last searched words
  const wordsDirty = searched && parseWords(word).join('\x00') !== activeWords.join('\x00');

  const loadEntries = useCallback((next: Entry[]) => {
    setEntries(next);
    setIsSample(false);
    setWord('');
    setActiveWords([]);
    setSearched(false);
    setLastWinner('');
  }, []);

  const setPasteText = useCallback((t: string) => {
    setPasteTextState(t);
    setIsSample(false);
  }, []);

  const search = useCallback(() => {
    const words = parseWords(word);
    setActiveWords(words);
    setSearched(true);
    setLastWinner('');
  }, [word]);

  const draw = useCallback(() => {
    if (eligible.length === 0 || spinning || wordsDirty) return;

    // Pick winner before animation so the result is determined upfront
    const winner = pickRandom(eligible);
    const newWinner: Winner = { name: winner.name, word: activeWords.join(', '), at: Date.now() };
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      setWinners(prev => [...prev, newWinner]);
      setLastWinner(winner.name);
      return;
    }

    setSpinning(true);
    const names = eligible.map(c => c.name);
    let tick = 0;
    intervalRef.current = setInterval(() => {
      setSpinName(names[tick % names.length]);
      tick++;
    }, 80);

    timeoutRef.current = setTimeout(() => {
      clearInterval(intervalRef.current!);
      intervalRef.current = null;
      setSpinName('');
      setSpinning(false);
      setWinners(prev => [...prev, newWinner]);
      setLastWinner(winner.name);
    }, 1500);
  }, [eligible, activeWords, spinning, wordsDirty]);

  const undo = useCallback(() => {
    setWinners(prev => prev.slice(0, -1));
    setLastWinner('');
  }, []);

  const askReset = useCallback(() => setConfirmReset(true), []);
  const cancelReset = useCallback(() => setConfirmReset(false), []);
  const confirmResetAction = useCallback(() => {
    setWinners([]);
    setWord('');
    setActiveWords([]);
    setSearched(false);
    setSpinName('');
    setLastWinner('');
    setConfirmReset(false);
  }, []);

  return {
    entries, pasteText, winners, word, activeWords, searched,
    eligible, excluded, spinning, spinName, lastWinner,
    wordsDirty, isSample, confirmReset,
    setWord, setPasteText, loadEntries, search, draw,
    undo, askReset, cancelReset, confirmResetAction,
  };
}

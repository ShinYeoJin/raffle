import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { Winner } from '../types';
import { findCandidates, pickRandom, type Candidate } from '../lib/raffle';
import { loadStorage, saveStorage } from '../lib/storage';
import {
  raffleReducer,
  computeWordsDirty,
  SAMPLE_PASTE,
  type RaffleReducerState,
} from '../lib/raffleReducer';

export interface RaffleState {
  entries: RaffleReducerState['entries'];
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
  loadEntries: (entries: RaffleReducerState['entries']) => void;
  search: () => void;
  draw: () => void;
  undo: () => void;
  askReset: () => void;
  cancelReset: () => void;
  confirmResetAction: () => void;
}

export function useRaffle(): RaffleState {
  const [stored] = useState(loadStorage);

  const [state, dispatch] = useReducer(raffleReducer, null, (): RaffleReducerState => ({
    entries: stored?.entries ?? [],
    pasteText: stored?.pasteText ?? SAMPLE_PASTE,
    winners: stored?.winners ?? [],
    word: '',
    activeWords: [],
    searched: false,
    spinning: false,
    spinName: '',
    lastWinner: '',
    confirmReset: false,
  }));

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  useEffect(() => {
    saveStorage({ entries: state.entries, winners: state.winners, pasteText: state.pasteText });
  }, [state.entries, state.winners, state.pasteText]);

  const { eligible, excluded } = useMemo(
    () => findCandidates(state.entries, state.activeWords, state.winners),
    [state.entries, state.activeWords, state.winners],
  );

  const wordsDirty = computeWordsDirty(state.word, state.activeWords, state.searched);

  const draw = useCallback(() => {
    if (eligible.length === 0 || state.spinning || wordsDirty) return;

    // Determine winner before animation so the outcome is fixed upfront
    const winner = pickRandom(eligible);
    const newWinner: Winner = {
      name: winner.name,
      word: state.activeWords.join(', '),
      at: Date.now(),
    };
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      dispatch({ type: 'DRAW_END', winner: newWinner });
      return;
    }

    dispatch({ type: 'DRAW_START' });
    const names = eligible.map(c => c.name);
    let tick = 0;
    intervalRef.current = setInterval(() => {
      dispatch({ type: 'SPIN_TICK', spinName: names[tick % names.length] });
      tick++;
    }, 80);
    timeoutRef.current = setTimeout(() => {
      clearInterval(intervalRef.current!);
      intervalRef.current = null;
      dispatch({ type: 'DRAW_END', winner: newWinner });
    }, 1500);
  }, [eligible, state.spinning, state.activeWords, wordsDirty]);

  return {
    entries: state.entries,
    pasteText: state.pasteText,
    winners: state.winners,
    word: state.word,
    activeWords: state.activeWords,
    searched: state.searched,
    eligible,
    excluded,
    spinning: state.spinning,
    spinName: state.spinName,
    lastWinner: state.lastWinner,
    wordsDirty,
    // isSample is derived: show sample badge whenever the textarea still holds the
    // original sample text and no entries have been loaded yet.
    isSample: state.entries.length === 0 && state.pasteText === SAMPLE_PASTE,
    confirmReset: state.confirmReset,
    setWord: (w) => dispatch({ type: 'SET_WORD', word: w }),
    setPasteText: (t) => dispatch({ type: 'SET_PASTE', text: t }),
    loadEntries: (entries) => dispatch({ type: 'LOAD_ENTRIES', entries }),
    search: () => dispatch({ type: 'SEARCH' }),
    draw,
    undo: () => dispatch({ type: 'UNDO' }),
    askReset: () => dispatch({ type: 'ASK_RESET' }),
    cancelReset: () => dispatch({ type: 'CANCEL_RESET' }),
    confirmResetAction: () => dispatch({ type: 'RESET' }),
  };
}

import type { Entry, Winner } from '../types';
import { parseWords } from './raffle';

export const SAMPLE_PASTE = `알파: 오늘 이벤트 정말 기대돼요!
베타: 경품 이벤트 참여합니다 :)
감마: 이벤트 꼭 당첨되고 싶어요
델타: 오늘 행사 너무 좋아요
알파: 또 참여할게요!
엡실론: 경품 이벤트 최고예요`;

export interface RaffleReducerState {
  entries: Entry[];
  pasteText: string;
  winners: Winner[];
  word: string;
  activeWords: string[];
  searched: boolean;
  spinning: boolean;
  spinName: string;
  lastWinner: string;
  isSample: boolean;
  confirmReset: boolean;
}

export type RaffleAction =
  | { type: 'LOAD_ENTRIES'; entries: Entry[] }
  | { type: 'SET_PASTE'; text: string }
  | { type: 'SET_WORD'; word: string }
  | { type: 'SEARCH' }
  | { type: 'DRAW_START' }
  | { type: 'SPIN_TICK'; spinName: string }
  | { type: 'DRAW_END'; winner: Winner }
  | { type: 'UNDO' }
  | { type: 'ASK_RESET' }
  | { type: 'CANCEL_RESET' }
  | { type: 'RESET' };

export function computeWordsDirty(
  word: string,
  activeWords: string[],
  searched: boolean,
): boolean {
  return searched && parseWords(word).join('\x00') !== activeWords.join('\x00');
}

export function raffleReducer(
  state: RaffleReducerState,
  action: RaffleAction,
): RaffleReducerState {
  switch (action.type) {
    case 'LOAD_ENTRIES':
      return {
        ...state,
        entries: action.entries,
        isSample: false,
        word: '',
        activeWords: [],
        searched: false,
        lastWinner: '',
      };
    case 'SET_PASTE':
      return { ...state, pasteText: action.text, isSample: false };
    case 'SET_WORD':
      return { ...state, word: action.word };
    case 'SEARCH':
      return {
        ...state,
        activeWords: parseWords(state.word),
        searched: true,
        lastWinner: '',
      };
    case 'DRAW_START':
      return { ...state, spinning: true, lastWinner: '' };
    case 'SPIN_TICK':
      return { ...state, spinName: action.spinName };
    case 'DRAW_END':
      return {
        ...state,
        spinning: false,
        spinName: '',
        winners: [...state.winners, action.winner],
        lastWinner: action.winner.name,
      };
    case 'UNDO':
      if (state.spinning) return state;
      return { ...state, winners: state.winners.slice(0, -1), lastWinner: '' };
    case 'ASK_RESET':
      if (state.spinning) return state;
      return { ...state, confirmReset: true };
    case 'CANCEL_RESET':
      return { ...state, confirmReset: false };
    case 'RESET':
      return {
        ...state,
        winners: [],
        word: '',
        activeWords: [],
        searched: false,
        spinName: '',
        lastWinner: '',
        confirmReset: false,
      };
    default:
      return state;
  }
}

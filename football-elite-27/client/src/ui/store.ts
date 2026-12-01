// Estado global de la interfaz (sin dependencias externas).
import { useSyncExternalStore } from 'react';
import type { MatchInit, MatchResult, RoomInfo } from '../../../shared/protocol';
import { ControllerManager, PadInfo } from '../game/ControllerManager';
import { SaveManager } from '../game/SaveManager';
import { NetState, NetworkManager, defaultServerUrl } from '../net/NetworkManager';

export type Screen = 'home' | 'join' | 'lobby' | 'match' | 'results' | 'settings';

export interface AppState {
  screen: Screen;
  back: Screen;
  net: NetState;
  room: RoomInfo | null;
  slot: 0 | 1 | null;
  match: MatchInit | null;
  matchKey: number;
  result: MatchResult | null;
  toast: { text: string; kind: 'error' | 'info'; id: number } | null;
  pad: PadInfo;
  pause: { active: boolean; by: string; reason: string; left: number } | null;
  joinCode: string;
  rematchSent: boolean;
}

let state: AppState = {
  screen: 'home',
  back: 'home',
  net: 'idle',
  room: null,
  slot: null,
  match: null,
  matchKey: 0,
  result: null,
  toast: null,
  pad: { connected: false, label: 'Teclado y ratón', kind: 'none', index: -1, id: '', standard: true, vibration: false },
  pause: null,
  joinCode: '',
  rematchSent: false,
};
const listeners = new Set<() => void>();

export function getState(): AppState {
  return state;
}
export function setState(patch: Partial<AppState>) {
  state = { ...state, ...patch };
  for (const l of listeners) l();
}
export function useApp<T>(sel: (s: AppState) => T): T {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => sel(state),
  );
}

let toastId = 0;
export function toast(text: string, kind: 'error' | 'info' = 'info') {
  setState({ toast: { text, kind, id: ++toastId } });
  const id = toastId;
  setTimeout(() => {
    if (state.toast?.id === id) setState({ toast: null });
  }, 3800);
}

export const net = new NetworkManager(typeof location !== 'undefined' ? defaultServerUrl(SaveManager.get().serverUrl) : '');
export const controller = new ControllerManager(() => SaveManager.get());

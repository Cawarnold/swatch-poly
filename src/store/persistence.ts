import { deserializeGameState, serializeGameState, type DeserializeResult } from '../logic/saveLoad';
import type { GameState } from '../types/game';

const QUICK_SAVE_KEY = 'swatch-poly-quicksave-v1';
const AUTOSAVE_KEY = 'swatch-poly-autosave-v1';

export function hasQuickSaveInStorage(): boolean {
  try {
    return typeof window !== 'undefined' && Boolean(window.localStorage.getItem(QUICK_SAVE_KEY));
  } catch {
    return false;
  }
}

export function writeAutoSave(game: GameState): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(AUTOSAVE_KEY, serializeGameState(game));
  } catch {
    // Ignore quota or private-mode storage errors
  }
}

export function readAutoSave(): GameState | null {
  try {
    if (typeof window === 'undefined') return null;
    const json = window.localStorage.getItem(AUTOSAVE_KEY);
    if (!json) return null;
    const result = deserializeGameState(json);
    return result.ok ? result.state : null;
  } catch {
    return null;
  }
}

export function writeQuickSave(game: GameState): boolean {
  try {
    window.localStorage.setItem(QUICK_SAVE_KEY, serializeGameState(game));
    return true;
  } catch {
    return false;
  }
}

export function readQuickSave(): DeserializeResult {
  try {
    const json = window.localStorage.getItem(QUICK_SAVE_KEY);
    if (!json) return { ok: false, error: 'No quick save found.' };
    return deserializeGameState(json);
  } catch {
    return { ok: false, error: 'Unable to access browser storage.' };
  }
}

export function exportGameJson(game: GameState): string {
  return serializeGameState(game);
}

export function importGameJson(json: string): DeserializeResult {
  return deserializeGameState(json);
}

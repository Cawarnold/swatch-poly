import {
  applyAiAction,
  chooseNextAiAction,
  isAiActionVisibleToPlayer,
} from '../logic/ai';
import { endTurn as resolveEndTurn } from '../logic/economy';
import type { GameState } from '../types/game';

export interface AiStepResult {
  nextGame: GameState;
  nextActiveIsAi: boolean;
  delayMs: number;
}

export function executeSingleAiStep(
  game: GameState,
  viewingPlayerId: string,
): AiStepResult {
  const action = chooseNextAiAction(game);
  const visible = isAiActionVisibleToPlayer(game, action, viewingPlayerId);
  const nextGame = applyAiAction(game, action);
  const resolvedGame = nextGame === game ? resolveEndTurn(game) : nextGame;
  const nextActiveIsAi = Boolean(
    !resolvedGame.winnerId && resolvedGame.players[resolvedGame.activePlayerId]?.isAI,
  );
  return {
    nextGame: resolvedGame,
    nextActiveIsAi,
    delayMs: visible ? 260 : 35,
  };
}

export function finalizeAiTurn(game: GameState): GameState {
  const activePlayer = game.players[game.activePlayerId];
  return !game.winnerId && activePlayer?.isAI ? resolveEndTurn(game) : game;
}

export interface AiRunner {
  cancel: () => void;
  startTurn: (onStep: (token: number, stepsRemaining: number) => void, maxSteps?: number) => void;
  scheduleNext: (token: number, fn: () => void, delayMs: number) => void;
  isCurrent: (token: number) => boolean;
}

export function createAiRunner(): AiRunner {
  let sessionToken = 0;
  let activeTimer: ReturnType<typeof setTimeout> | null = null;

  const clearTimer = () => {
    if (activeTimer !== null) {
      clearTimeout(activeTimer);
      activeTimer = null;
    }
  };

  return {
    cancel() {
      sessionToken += 1;
      clearTimer();
    },

    startTurn(onStep, maxSteps = 50) {
      sessionToken += 1;
      clearTimer();
      const token = sessionToken;
      activeTimer = setTimeout(() => {
        activeTimer = null;
        if (token === sessionToken) onStep(token, maxSteps);
      }, 180);
    },

    scheduleNext(token, fn, delayMs) {
      if (token !== sessionToken) return;
      clearTimer();
      activeTimer = setTimeout(() => {
        activeTimer = null;
        if (token === sessionToken) fn();
      }, delayMs);
    },

    isCurrent(token) {
      return token === sessionToken;
    },
  };
}


import { create } from 'zustand';
import { MAP_SIZE } from '../config/constants';
import {
  applyAiAction,
  chooseNextAiAction,
  isAiActionVisibleToPlayer,
} from '../logic/ai';
import {
  canCaptureAtUnit,
  canHarvestResource,
  captureAtUnit,
  getPopulationForNextLevel,
  harvestResource,
  type CaptureCheckResult,
  type HarvestCheckResult,
} from '../logic/cities';
import {
  attackUnit,
  getValidAttackTargets,
  previewCombat,
  type CombatPreview,
} from '../logic/combat';
import { parseTileKey, tileKey } from '../logic/coords';
import {
  canTrainUnit,
  endTurn as resolveEndTurn,
  trainUnit,
  type TrainCheckResult,
} from '../logic/economy';
import { createInitialGame } from '../logic/mapGen';
import { getValidMoveTiles, moveUnit } from '../logic/movement';
import {
  getCityAt,
  getCityIncome,
  getPlayerIncome,
  getTile,
  getUnitAt,
  isTileExplored,
} from '../logic/queries';
import type { GameMode, GameState, TileKey, UnitType } from '../types/game';

export interface UIState {
  selectedUnitId: string | null;
  selectedCityId: string | null;
  selectedTileKey: TileKey | null;
  hoveredTileKey: TileKey | null;
  validMoveKeys: TileKey[];
  validAttackKeys: TileKey[];
  viewingPlayerId: string;
  viewingPlayerIncome: number;
  selectedCityIncome: number;
  selectedCityNextLevelPop: number;
  canTrainWarrior: TrainCheckResult;
  canCapture: CaptureCheckResult;
  canHarvest: HarvestCheckResult;
  combatPreview: CombatPreview | null;
  isAiThinking: boolean;
  isNewGameModalOpen: boolean;
}

export interface GameStore {
  game: GameState;
  ui: UIState;
  newGame: (seed?: number, mode?: GameMode) => void;
  rematch: () => void;
  setNewGameModalOpen: (open: boolean) => void;
  clickTile: (x: number, z: number) => void;
  trainUnitInSelectedCity: (unitType: UnitType) => void;
  captureWithSelectedUnit: () => void;
  harvestSelectedTile: () => void;
  endTurn: () => void;
  setHoveredTile: (key: TileKey | null) => void;
  clearSelection: () => void;
}

const DEFAULT_SEED = 2026;
let aiSessionToken = 0;

function getViewingPlayerId(game: GameState): string {
  return game.mode === 'vs-ai' ? 'p1' : game.activePlayerId;
}

function computeCombatPreview(
  game: GameState,
  selectedUnitId: string | null,
  validAttackKeys: TileKey[],
  hoveredTileKey: TileKey | null,
): CombatPreview | null {
  if (!selectedUnitId || !hoveredTileKey) return null;
  if (!validAttackKeys.includes(hoveredTileKey)) return null;
  const { x, z } = parseTileKey(hoveredTileKey);
  const defender = getUnitAt(game, x, z);
  if (!defender) return null;
  return previewCombat(game, selectedUnitId, defender.id);
}

function computeUIState(
  game: GameState,
  selectedUnitId: string | null,
  selectedCityId: string | null,
  selectedTileKey: TileKey | null,
  hoveredTileKey: TileKey | null,
  isAiThinking: boolean,
  isNewGameModalOpen: boolean,
): UIState {
  const viewingPlayerId = getViewingPlayerId(game);
  const validMoveKeys = selectedUnitId ? getValidMoveTiles(game, selectedUnitId) : [];
  const validAttackKeys = selectedUnitId ? getValidAttackTargets(game, selectedUnitId) : [];
  const viewingPlayerIncome = getPlayerIncome(game, viewingPlayerId);
  const selectedCity = selectedCityId ? game.cities[selectedCityId] : undefined;
  const selectedCityIncome = selectedCity ? getCityIncome(selectedCity) : 0;
  const selectedCityNextLevelPop = selectedCity
    ? getPopulationForNextLevel(selectedCity.level)
    : 0;

  const canTrainWarrior: TrainCheckResult = selectedCityId
    ? canTrainUnit(game, selectedCityId, 'warrior')
    : { ok: false, reason: 'No city selected' };

  const canCapture: CaptureCheckResult = selectedUnitId
    ? canCaptureAtUnit(game, selectedUnitId)
    : { ok: false };

  let canHarvest: HarvestCheckResult = { ok: false };
  if (selectedTileKey) {
    const { x, z } = parseTileKey(selectedTileKey);
    canHarvest = canHarvestResource(game, x, z);
  }

  const combatPreview = computeCombatPreview(
    game,
    selectedUnitId,
    validAttackKeys,
    hoveredTileKey,
  );

  return {
    selectedUnitId,
    selectedCityId,
    selectedTileKey,
    hoveredTileKey,
    validMoveKeys,
    validAttackKeys,
    viewingPlayerId,
    viewingPlayerIncome,
    selectedCityIncome,
    selectedCityNextLevelPop,
    canTrainWarrior,
    canCapture,
    canHarvest,
    combatPreview,
    isAiThinking,
    isNewGameModalOpen,
  };
}

const initialGame = createInitialGame(DEFAULT_SEED, MAP_SIZE, 'vs-ai');

export const useGameStore = create<GameStore>((set, get) => {
  const scheduleAiStep = (token: number, stepsRemaining: number) => {
    if (token !== aiSessionToken) return;
    const { game, ui } = get();
    const activePlayer = game.players[game.activePlayerId];

    if (game.winnerId || !activePlayer?.isAI || stepsRemaining <= 0) {
      const finalized =
        !game.winnerId && activePlayer?.isAI ? resolveEndTurn(game) : game;
      set({
        game: finalized,
        ui: computeUIState(
          finalized,
          null,
          null,
          null,
          ui.hoveredTileKey,
          false,
          ui.isNewGameModalOpen,
        ),
      });
      return;
    }

    const action = chooseNextAiAction(game);
    const visible = isAiActionVisibleToPlayer(game, action, getViewingPlayerId(game));
    const nextGame = applyAiAction(game, action);
    const resolvedGame = nextGame === game ? resolveEndTurn(game) : nextGame;
    const nextActiveIsAi = Boolean(
      !resolvedGame.winnerId && resolvedGame.players[resolvedGame.activePlayerId]?.isAI,
    );

    set({
      game: resolvedGame,
      ui: computeUIState(
        resolvedGame,
        null,
        null,
        null,
        ui.hoveredTileKey,
        nextActiveIsAi,
        ui.isNewGameModalOpen,
      ),
    });

    if (nextActiveIsAi) {
      const delayMs = visible ? 260 : 35;
      window.setTimeout(() => scheduleAiStep(token, stepsRemaining - 1), delayMs);
    }
  };

  return {
    game: initialGame,
    ui: computeUIState(initialGame, null, null, null, null, false, false),

    newGame: (seed, mode) => {
      aiSessionToken += 1;
      const currentMode = mode ?? get().game.mode;
      const nextSeed =
        seed ?? ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0);
      const nextGame = createInitialGame(nextSeed, MAP_SIZE, currentMode);
      set({
        game: nextGame,
        ui: computeUIState(nextGame, null, null, null, null, false, false),
      });
    },

    rematch: () => {
      const { game } = get();
      get().newGame(game.seed, game.mode);
    },

    setNewGameModalOpen: (open) => {
      const { ui } = get();
      set({ ui: { ...ui, isNewGameModalOpen: open } });
    },

    clickTile: (x, z) => {
      const { game, ui } = get();
      if (ui.isAiThinking || game.winnerId) return;
      const key = tileKey(x, z);

      // 1. Attack enemy unit if selected unit can strike target
      if (ui.selectedUnitId && ui.validAttackKeys.includes(key)) {
        const nextGame = attackUnit(game, ui.selectedUnitId, x, z);
        set({
          game: nextGame,
          ui: computeUIState(
            nextGame,
            null,
            null,
            null,
            ui.hoveredTileKey,
            false,
            ui.isNewGameModalOpen,
          ),
        });
        return;
      }

      // 2. Move selected unit if target is a valid move tile
      if (ui.selectedUnitId && ui.validMoveKeys.includes(key)) {
        const nextGame = moveUnit(game, ui.selectedUnitId, x, z);
        const followUpAttacks = getValidAttackTargets(nextGame, ui.selectedUnitId);
        const keepSelected = followUpAttacks.length > 0 ? ui.selectedUnitId : null;
        set({
          game: nextGame,
          ui: computeUIState(
            nextGame,
            keepSelected,
            null,
            null,
            ui.hoveredTileKey,
            false,
            ui.isNewGameModalOpen,
          ),
        });
        return;
      }

      // 3. Unexplored tiles clear selection
      if (!isTileExplored(game, ui.viewingPlayerId, x, z)) {
        set({
          ui: computeUIState(
            game,
            null,
            null,
            null,
            ui.hoveredTileKey,
            false,
            ui.isNewGameModalOpen,
          ),
        });
        return;
      }

      const unit = getUnitAt(game, x, z);
      const ownedUnit = unit && unit.ownerId === game.activePlayerId ? unit : undefined;
      const city = getCityAt(game, x, z);
      const ownedCity = city && city.ownerId === game.activePlayerId ? city : undefined;
      const tile = getTile(game, x, z);

      // 4. Shared-tile Polytopia toggle: ready unit first, click again -> city
      if (ownedUnit && ownedCity) {
        const unitCanAct = !ownedUnit.hasMoved || !ownedUnit.hasAttacked;
        if (unitCanAct && ui.selectedUnitId !== ownedUnit.id) {
          set({
            ui: computeUIState(
              game,
              ownedUnit.id,
              null,
              null,
              ui.hoveredTileKey,
              false,
              ui.isNewGameModalOpen,
            ),
          });
        } else if (ui.selectedCityId !== ownedCity.id) {
          set({
            ui: computeUIState(
              game,
              null,
              ownedCity.id,
              null,
              ui.hoveredTileKey,
              false,
              ui.isNewGameModalOpen,
            ),
          });
        } else {
          set({
            ui: computeUIState(
              game,
              ownedUnit.id,
              null,
              null,
              ui.hoveredTileKey,
              false,
              ui.isNewGameModalOpen,
            ),
          });
        }
        return;
      }

      if (ownedUnit) {
        set({
          ui: computeUIState(
            game,
            ownedUnit.id,
            null,
            null,
            ui.hoveredTileKey,
            false,
            ui.isNewGameModalOpen,
          ),
        });
        return;
      }

      if (ownedCity) {
        set({
          ui: computeUIState(
            game,
            null,
            ownedCity.id,
            null,
            ui.hoveredTileKey,
            false,
            ui.isNewGameModalOpen,
          ),
        });
        return;
      }

      // 5. Inspect harvestable resource tile
      if (tile?.resource) {
        set({
          ui: computeUIState(
            game,
            null,
            null,
            key,
            ui.hoveredTileKey,
            false,
            ui.isNewGameModalOpen,
          ),
        });
        return;
      }

      set({
        ui: computeUIState(
          game,
          null,
          null,
          null,
          ui.hoveredTileKey,
          false,
          ui.isNewGameModalOpen,
        ),
      });
    },

    trainUnitInSelectedCity: (unitType) => {
      const { game, ui } = get();
      if (ui.isAiThinking || game.winnerId || !ui.selectedCityId) return;
      const nextGame = trainUnit(game, ui.selectedCityId, unitType);
      if (nextGame === game) return;
      set({
        game: nextGame,
        ui: computeUIState(
          nextGame,
          null,
          ui.selectedCityId,
          null,
          ui.hoveredTileKey,
          false,
          ui.isNewGameModalOpen,
        ),
      });
    },

    captureWithSelectedUnit: () => {
      const { game, ui } = get();
      if (ui.isAiThinking || game.winnerId || !ui.selectedUnitId) return;
      const nextGame = captureAtUnit(game, ui.selectedUnitId);
      if (nextGame === game) return;
      set({
        game: nextGame,
        ui: computeUIState(
          nextGame,
          null,
          null,
          null,
          ui.hoveredTileKey,
          false,
          ui.isNewGameModalOpen,
        ),
      });
    },

    harvestSelectedTile: () => {
      const { game, ui } = get();
      if (ui.isAiThinking || game.winnerId || !ui.selectedTileKey) return;
      const { x, z } = parseTileKey(ui.selectedTileKey);
      const nextGame = harvestResource(game, x, z);
      if (nextGame === game) return;
      set({
        game: nextGame,
        ui: computeUIState(
          nextGame,
          null,
          null,
          null,
          ui.hoveredTileKey,
          false,
          ui.isNewGameModalOpen,
        ),
      });
    },

    endTurn: () => {
      const { game, ui } = get();
      if (ui.isAiThinking || game.winnerId) return;
      const nextGame = resolveEndTurn(game);
      const nextActiveIsAi = Boolean(
        !nextGame.winnerId && nextGame.players[nextGame.activePlayerId]?.isAI,
      );

      set({
        game: nextGame,
        ui: computeUIState(
          nextGame,
          null,
          null,
          null,
          ui.hoveredTileKey,
          nextActiveIsAi,
          ui.isNewGameModalOpen,
        ),
      });

      if (nextActiveIsAi) {
        aiSessionToken += 1;
        const token = aiSessionToken;
        window.setTimeout(() => scheduleAiStep(token, 50), 180);
      }
    },

    setHoveredTile: (key) => {
      const { game, ui } = get();
      if (ui.hoveredTileKey === key) return;
      const combatPreview = computeCombatPreview(
        game,
        ui.selectedUnitId,
        ui.validAttackKeys,
        key,
      );
      set({
        ui: {
          ...ui,
          hoveredTileKey: key,
          combatPreview,
        },
      });
    },

    clearSelection: () => {
      const { game, ui } = get();
      set({
        ui: computeUIState(
          game,
          null,
          null,
          null,
          ui.hoveredTileKey,
          ui.isAiThinking,
          ui.isNewGameModalOpen,
        ),
      });
    },
  };
});

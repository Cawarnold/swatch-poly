import { create } from 'zustand';
import { tileKey } from '../logic/coords';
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
  getUnitAt,
  isTileExplored,
} from '../logic/queries';
import type { GameState, TileKey, UnitType } from '../types/game';

export interface UIState {
  selectedUnitId: string | null;
  selectedCityId: string | null;
  hoveredTileKey: TileKey | null;
  validMoveKeys: TileKey[];
  activePlayerIncome: number;
  selectedCityIncome: number;
  canTrainWarrior: TrainCheckResult;
}

export interface GameStore {
  game: GameState;
  ui: UIState;
  newGame: (seed?: number) => void;
  clickTile: (x: number, z: number) => void;
  trainUnitInSelectedCity: (unitType: UnitType) => void;
  endTurn: () => void;
  setHoveredTile: (key: TileKey | null) => void;
  clearSelection: () => void;
}

const DEFAULT_SEED = 2026;

function computeUIState(
  game: GameState,
  selectedUnitId: string | null,
  selectedCityId: string | null,
  hoveredTileKey: TileKey | null,
): UIState {
  const validMoveKeys = selectedUnitId ? getValidMoveTiles(game, selectedUnitId) : [];
  const activePlayerIncome = getPlayerIncome(game, game.activePlayerId);
  const selectedCity = selectedCityId ? game.cities[selectedCityId] : undefined;
  const selectedCityIncome = selectedCity ? getCityIncome(selectedCity) : 0;
  const canTrainWarrior: TrainCheckResult = selectedCityId
    ? canTrainUnit(game, selectedCityId, 'warrior')
    : { ok: false, reason: 'No city selected' };

  return {
    selectedUnitId,
    selectedCityId,
    hoveredTileKey,
    validMoveKeys,
    activePlayerIncome,
    selectedCityIncome,
    canTrainWarrior,
  };
}

const initialGame = createInitialGame(DEFAULT_SEED);

export const useGameStore = create<GameStore>((set, get) => ({
  game: initialGame,
  ui: computeUIState(initialGame, null, null, null),

  newGame: (seed) => {
    const nextSeed = seed ?? ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0);
    const nextGame = createInitialGame(nextSeed);
    set({
      game: nextGame,
      ui: computeUIState(nextGame, null, null, null),
    });
  },

  clickTile: (x, z) => {
    const { game, ui } = get();
    const key = tileKey(x, z);

    // 1. If a unit is selected and the clicked tile is a valid move target, move there.
    if (ui.selectedUnitId && ui.validMoveKeys.includes(key)) {
      const nextGame = moveUnit(game, ui.selectedUnitId, x, z);
      set({
        game: nextGame,
        ui: computeUIState(nextGame, null, null, ui.hoveredTileKey),
      });
      return;
    }

    // 2. Ignore unexplored tiles for selection.
    if (!isTileExplored(game, game.activePlayerId, x, z)) {
      set({
        ui: computeUIState(game, null, null, ui.hoveredTileKey),
      });
      return;
    }

    const unit = getUnitAt(game, x, z);
    const ownedUnit = unit && unit.ownerId === game.activePlayerId ? unit : undefined;
    const city = getCityAt(game, x, z);
    const ownedCity = city && city.ownerId === game.activePlayerId ? city : undefined;

    // 3. Shared-tile Polytopia toggle: ready unit first, click again (or moved unit) -> city.
    if (ownedUnit && ownedCity) {
      if (!ownedUnit.hasMoved && ui.selectedUnitId !== ownedUnit.id) {
        set({
          ui: computeUIState(game, ownedUnit.id, null, ui.hoveredTileKey),
        });
      } else if (ui.selectedCityId !== ownedCity.id) {
        set({
          ui: computeUIState(game, null, ownedCity.id, ui.hoveredTileKey),
        });
      } else {
        set({
          ui: computeUIState(game, ownedUnit.id, null, ui.hoveredTileKey),
        });
      }
      return;
    }

    if (ownedUnit) {
      set({
        ui: computeUIState(game, ownedUnit.id, null, ui.hoveredTileKey),
      });
      return;
    }

    if (ownedCity) {
      set({
        ui: computeUIState(game, null, ownedCity.id, ui.hoveredTileKey),
      });
      return;
    }

    set({
      ui: computeUIState(game, null, null, ui.hoveredTileKey),
    });
  },

  trainUnitInSelectedCity: (unitType) => {
    const { game, ui } = get();
    if (!ui.selectedCityId) return;
    const nextGame = trainUnit(game, ui.selectedCityId, unitType);
    if (nextGame === game) return;
    set({
      game: nextGame,
      ui: computeUIState(nextGame, null, ui.selectedCityId, ui.hoveredTileKey),
    });
  },

  endTurn: () => {
    const { game, ui } = get();
    const nextGame = resolveEndTurn(game);
    set({
      game: nextGame,
      ui: computeUIState(nextGame, null, null, ui.hoveredTileKey),
    });
  },

  setHoveredTile: (key) => {
    const { ui } = get();
    if (ui.hoveredTileKey === key) return;
    set({ ui: { ...ui, hoveredTileKey: key } });
  },

  clearSelection: () => {
    const { game, ui } = get();
    set({
      ui: computeUIState(game, null, null, ui.hoveredTileKey),
    });
  },
}));

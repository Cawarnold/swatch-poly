import { create } from 'zustand';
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
import type { GameState, TileKey, UnitType } from '../types/game';

export interface UIState {
  selectedUnitId: string | null;
  selectedCityId: string | null;
  selectedTileKey: TileKey | null;
  hoveredTileKey: TileKey | null;
  validMoveKeys: TileKey[];
  validAttackKeys: TileKey[];
  activePlayerIncome: number;
  selectedCityIncome: number;
  selectedCityNextLevelPop: number;
  canTrainWarrior: TrainCheckResult;
  canCapture: CaptureCheckResult;
  canHarvest: HarvestCheckResult;
  combatPreview: CombatPreview | null;
}

export interface GameStore {
  game: GameState;
  ui: UIState;
  newGame: (seed?: number) => void;
  clickTile: (x: number, z: number) => void;
  trainUnitInSelectedCity: (unitType: UnitType) => void;
  captureWithSelectedUnit: () => void;
  harvestSelectedTile: () => void;
  endTurn: () => void;
  setHoveredTile: (key: TileKey | null) => void;
  clearSelection: () => void;
}

const DEFAULT_SEED = 2026;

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
): UIState {
  const validMoveKeys = selectedUnitId ? getValidMoveTiles(game, selectedUnitId) : [];
  const validAttackKeys = selectedUnitId ? getValidAttackTargets(game, selectedUnitId) : [];
  const activePlayerIncome = getPlayerIncome(game, game.activePlayerId);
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
    activePlayerIncome,
    selectedCityIncome,
    selectedCityNextLevelPop,
    canTrainWarrior,
    canCapture,
    canHarvest,
    combatPreview,
  };
}

const initialGame = createInitialGame(DEFAULT_SEED);

export const useGameStore = create<GameStore>((set, get) => ({
  game: initialGame,
  ui: computeUIState(initialGame, null, null, null, null),

  newGame: (seed) => {
    const nextSeed = seed ?? ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0);
    const nextGame = createInitialGame(nextSeed);
    set({
      game: nextGame,
      ui: computeUIState(nextGame, null, null, null, null),
    });
  },

  clickTile: (x, z) => {
    const { game, ui } = get();
    const key = tileKey(x, z);

    // 1. Attack enemy unit if a unit is selected and target is in attack range.
    if (ui.selectedUnitId && ui.validAttackKeys.includes(key)) {
      const nextGame = attackUnit(game, ui.selectedUnitId, x, z);
      set({
        game: nextGame,
        ui: computeUIState(nextGame, null, null, null, ui.hoveredTileKey),
      });
      return;
    }

    // 2. Move selected unit if clicked tile is a valid move target.
    if (ui.selectedUnitId && ui.validMoveKeys.includes(key)) {
      const nextGame = moveUnit(game, ui.selectedUnitId, x, z);
      // Keep unit selected if it can immediately attack an adjacent enemy!
      const followUpAttacks = getValidAttackTargets(nextGame, ui.selectedUnitId);
      const keepSelected = followUpAttacks.length > 0 ? ui.selectedUnitId : null;
      set({
        game: nextGame,
        ui: computeUIState(nextGame, keepSelected, null, null, ui.hoveredTileKey),
      });
      return;
    }

    // 3. Unexplored tiles clear selection.
    if (!isTileExplored(game, game.activePlayerId, x, z)) {
      set({
        ui: computeUIState(game, null, null, null, ui.hoveredTileKey),
      });
      return;
    }

    const unit = getUnitAt(game, x, z);
    const ownedUnit = unit && unit.ownerId === game.activePlayerId ? unit : undefined;
    const city = getCityAt(game, x, z);
    const ownedCity = city && city.ownerId === game.activePlayerId ? city : undefined;
    const tile = getTile(game, x, z);

    // 4. Shared-tile Polytopia toggle: ready unit first, click again -> city.
    if (ownedUnit && ownedCity) {
      const unitCanAct = !ownedUnit.hasMoved || !ownedUnit.hasAttacked;
      if (unitCanAct && ui.selectedUnitId !== ownedUnit.id) {
        set({
          ui: computeUIState(game, ownedUnit.id, null, null, ui.hoveredTileKey),
        });
      } else if (ui.selectedCityId !== ownedCity.id) {
        set({
          ui: computeUIState(game, null, ownedCity.id, null, ui.hoveredTileKey),
        });
      } else {
        set({
          ui: computeUIState(game, ownedUnit.id, null, null, ui.hoveredTileKey),
        });
      }
      return;
    }

    if (ownedUnit) {
      set({
        ui: computeUIState(game, ownedUnit.id, null, null, ui.hoveredTileKey),
      });
      return;
    }

    if (ownedCity) {
      set({
        ui: computeUIState(game, null, ownedCity.id, null, ui.hoveredTileKey),
      });
      return;
    }

    // 5. Inspect harvestable resource tile.
    if (tile?.resource) {
      set({
        ui: computeUIState(game, null, null, key, ui.hoveredTileKey),
      });
      return;
    }

    set({
      ui: computeUIState(game, null, null, null, ui.hoveredTileKey),
    });
  },

  trainUnitInSelectedCity: (unitType) => {
    const { game, ui } = get();
    if (!ui.selectedCityId) return;
    const nextGame = trainUnit(game, ui.selectedCityId, unitType);
    if (nextGame === game) return;
    set({
      game: nextGame,
      ui: computeUIState(nextGame, null, ui.selectedCityId, null, ui.hoveredTileKey),
    });
  },

  captureWithSelectedUnit: () => {
    const { game, ui } = get();
    if (!ui.selectedUnitId) return;
    const nextGame = captureAtUnit(game, ui.selectedUnitId);
    if (nextGame === game) return;
    set({
      game: nextGame,
      ui: computeUIState(nextGame, null, null, null, ui.hoveredTileKey),
    });
  },

  harvestSelectedTile: () => {
    const { game, ui } = get();
    if (!ui.selectedTileKey) return;
    const { x, z } = parseTileKey(ui.selectedTileKey);
    const nextGame = harvestResource(game, x, z);
    if (nextGame === game) return;
    set({
      game: nextGame,
      ui: computeUIState(nextGame, null, null, null, ui.hoveredTileKey),
    });
  },

  endTurn: () => {
    const { game, ui } = get();
    const nextGame = resolveEndTurn(game);
    set({
      game: nextGame,
      ui: computeUIState(nextGame, null, null, null, ui.hoveredTileKey),
    });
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
      ui: computeUIState(game, null, null, null, ui.hoveredTileKey),
    });
  },
}));
